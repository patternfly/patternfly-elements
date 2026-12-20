import type { TemplateResult } from 'lit';
import { LitElement, html, isServer, noChange } from 'lit';
import { customElement } from 'lit/decorators/custom-element.js';
import { property } from 'lit/decorators/property.js';
import { InternalsController } from '@patternfly/pfe-core/controllers/internals-controller.js';
import { SlotController } from '@patternfly/pfe-core/controllers/slot-controller.js';

import styles from './pf-v6-radio.css';

/**
 * Radio-group registry, keyed by root node then by `name`.
 * Mutual exclusion, arrow-key cycling, and roving tabindex are computed
 * over members of the same group, i.e. radios which share a root node
 * and a `name`, with mutual exclusion scoped to the owning form.
 */
const groups = new WeakMap<Node, Map<string, Set<PfV6Radio>>>();

function getGroup(radio: PfV6Radio): Set<PfV6Radio> {
  const root = radio.getRootNode();
  let byName = groups.get(root);
  if (!byName) {
    byName = new Map();
    groups.set(root, byName);
  }
  const name = radio.name ?? '';
  let group = byName.get(name);
  if (!group) {
    group = new Set();
    byName.set(name, group);
  }
  return group;
}

/**
 * Members of `radio`'s group, in document order.
 * @param radio - Radio whose group to enumerate
 */
function getGroupMembers(radio: PfV6Radio): PfV6Radio[] {
  if (!radio.name) {
    return radio.isConnected ? [radio] : [];
  }
  return Array.from(getGroup(radio))
      .filter(member => member.isConnected
          && member.name === radio.name
          && member.form === radio.form)
      .sort((a, b) => a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1);
}

/** Position of the label relative to the radio button. */
export type RadioLabelPosition = 'start' | 'end';

const radioLabelPositionConverter = {
  fromAttribute(value: string | null): RadioLabelPosition | undefined {
    const normalized = value?.toLowerCase();
    return normalized === 'start' || normalized === 'end' ? normalized : undefined;
  },
  toAttribute(value: RadioLabelPosition | undefined): string | null {
    return value?.toLowerCase() ?? null;
  },
};

/**
 * Whether `radio` is disabled by its author or by an ancestor
 * `<fieldset disabled>`.
 */
const formDisabled = new WeakSet<PfV6Radio>();

// Keep author intent separate from the tabindex written by roving focus.
// In particular, a generated -1 must never become an authored exclusion when
// an element is updated or moved to another parent.
const authoredTabIndexes = new WeakMap<PfV6Radio, number>();
const updatingTabIndex = new WeakSet<PfV6Radio>();

/** Shared focus listeners per window, removed when its last radio disconnects. */
const focusViewports = new WeakMap<Window, {
  radios: Set<PfV6Radio>;
  onResize: () => void;
  onKeydown: (event: KeyboardEvent) => void;
}>();

function isDisabled(radio: PfV6Radio): boolean {
  return radio.disabled || formDisabled.has(radio);
}

/**
 * Ancestors in the rendered tree, including assigned slots and shadow hosts.
 * @param element - Element at which to start
 */
function* composedAncestors(element: Element): IterableIterator<Element> {
  let current: Element | null = element;
  while (current) {
    yield current;
    const root: Node = current.getRootNode();
    current = current.assignedSlot ?? current.parentElement
      ?? (root instanceof ShadowRoot ? root.host : null);
  }
}

/**
 * Visibility affects focus, not radio-group membership or form submission.
 * @param radio - Radio to check
 */
function isAvailableForFocus(radio: PfV6Radio): boolean {
  if (isDisabled(radio) || !radio.checkVisibility({ visibilityProperty: true })) {
    return false;
  }
  return !Array.from(composedAncestors(radio)).some(element => element.hasAttribute('inert'));
}

function textAlternative(node: Node, excluded?: Element): string {
  // A wrapping label must not copy this control's generated name back into itself.
  if (node === excluded) {
    return '';
  }
  if (node.nodeType === Node.TEXT_NODE) {
    return node.textContent ?? '';
  }
  if (!(node instanceof Element) || node.hasAttribute('hidden')
      || node.getAttribute('aria-hidden')?.toLowerCase() === 'true') {
    return '';
  }
  const ariaLabel = node.getAttribute('aria-label')?.trim();
  if (ariaLabel) {
    return ariaLabel;
  }
  if (node instanceof HTMLImageElement) {
    return node.alt;
  }
  return Array.from(node.childNodes).map(child => textAlternative(child, excluded)).join(' ');
}

/** One observer per root tracks external-label association changes. */
const labelRoots = new WeakMap<Node, {
  listeners: Set<(labels: HTMLLabelElement[]) => void>;
  observer: MutationObserver;
}>();

/**
 * Watches label insertion/removal and changes affecting native label.control.
 * Label content itself is observed only on each radio's associated labels.
 * @param radio - Radio whose root to watch
 * @param onChange - Refreshes the radio's label associations
 */
function watchLabelAssociations(
  radio: PfV6Radio,
  onChange: (labels: HTMLLabelElement[]) => void,
): () => void {
  const root = radio.getRootNode();
  let registration = labelRoots.get(root);
  if (!registration) {
    const listeners = new Set<(labels: HTMLLabelElement[]) => void>();
    const observer = new MutationObserver(records => {
      const associationChanged = records.some(record => record.type === 'attributes'
        || record.target instanceof Element && record.target.closest('label')
        || [...record.addedNodes, ...record.removedNodes].some(node =>
          node instanceof Element && (node.localName === 'label' || node.querySelector('label'))));
      if (associationChanged) {
        const labels = Array.from((root as ParentNode).querySelectorAll<HTMLLabelElement>('label'));
        for (const listener of listeners) {
          listener(labels);
        }
      }
    });
    observer.observe(root, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['for', 'id', 'type'],
    });
    registration = { listeners, observer };
    labelRoots.set(root, registration);
  }
  const current = registration;
  current.listeners.add(onChange);
  return () => {
    current.listeners.delete(onChange);
    if (!current.listeners.size) {
      current.observer.disconnect();
      labelRoots.delete(root);
    }
  };
}

/**
 * Refresh media-query changes and recheck focus before native Tab navigation.
 * @param radio - Radio joining its window's focus registry
 */
function watchViewport(radio: PfV6Radio): (() => void) | undefined {
  const view = radio.ownerDocument.defaultView;
  if (!view) {
    return;
  }
  let viewport = focusViewports.get(view);
  if (!viewport) {
    const radios = new Set<PfV6Radio>();
    const onResize = () => {
      for (const member of radios) {
        updateTabIndexes(member);
      }
    };
    const onKeydown = (event: KeyboardEvent) => {
      if (event.key === 'Tab') {
        // CSSOM updates and newly assigned slots need not mutate an observed
        // attribute or resize a box. Recheck before the browser chooses focus.
        onResize();
      }
    };
    viewport = { radios, onResize, onKeydown };
    focusViewports.set(view, viewport);
    view.addEventListener('resize', onResize);
    view.addEventListener('keydown', onKeydown, true);
  }
  const registration = viewport;
  registration.radios.add(radio);
  return () => {
    registration.radios.delete(radio);
    if (!registration.radios.size) {
      view.removeEventListener('resize', registration.onResize);
      view.removeEventListener('keydown', registration.onKeydown, true);
      focusViewports.delete(view);
    }
  };
}

/**
 * Applies the roving-tabindex pattern to `radio`'s group:
 * the checked focusable radio is tabbable; otherwise the first available
 * member is tabbable. All others are removed from sequential tab order.
 * @param radio - Radio whose group to update
 */
function updateTabIndexes(radio: PfV6Radio): void {
  const members = getGroupMembers(radio);
  for (const member of members) {
    if (!authoredTabIndexes.has(member)) {
      authoredTabIndexes.set(member, member.hasAttribute('tabindex') ? member.tabIndex : 0);
    }
  }
  const candidates = members.filter(member =>
    isAvailableForFocus(member) && (authoredTabIndexes.get(member) ?? 0) >= 0);
  const target = candidates.find(member => member.checked) ?? candidates[0];
  for (const member of members) {
    const tabIndex = member === target ? authoredTabIndexes.get(member) ?? 0 : -1;
    if (!member.hasAttribute('tabindex') || member.tabIndex !== tabIndex) {
      updatingTabIndex.add(member);
      try {
        member.tabIndex = tabIndex;
      } finally {
        updatingTabIndex.delete(member);
      }
    }
  }
}

/**
 * Provides mutually exclusive choices for forms. Radios MUST share a name,
 * root, and form owner to group. Authors SHOULD label the radiogroup.
 * AVOID unnamed controls: supply label text, a native label, or accessible-label.
 * Keyboard: Tab enters, arrows navigate and select, Space selects.
 * Uses the ARIA radio role and native form submission.
 *
 * @summary Form control for mutually exclusive choices
 *
 * @slot - Label text displayed beside the radio button
 * @slot description - Secondary text below the label; takes precedence over the `description` attribute
 * @slot body - Additional content below the description
 *
 * @fires {Event} change - Fires when the radio is checked by user interaction.
 *         Cancelable: call `preventDefault()` to reject the state change.
 *         No detail payload; read `checked` and `value` from the event target.
 *
 * @cssprop {<length>} --pf-v6-c-radio--GridGap - Gap between radio button, label, and body rows; defaults to the `--pf-t--global--spacer--sm` design token {@default 0.5rem 0.5rem}
 * @cssprop {<color>} --pf-v6-c-radio--AccentColor - Radio button accent color when checked. Overrides the `--pf-t--global--icon--color--brand--default` design token. {@default light-dark(#0066cc, #92c5f9)}
 * @cssprop {<length>} --pf-v6-c-radio--m-standalone--MinHeight - Minimum height of a standalone radio, derived from the label font-size and line-height tokens {@default 1.3125rem}
 * @cssprop {<length>} --pf-v6-c-radio--m-standalone--before--Inset - Extends the standalone radio's clickable area; defaults from the `--pf-t--global--spacer--sm` design token {@default -0.5rem}
 * @cssprop {<length>} --pf-v6-c-radio__label--FontSize - Label font size. Overrides the `--pf-t--global--font--size--body--default` design token. {@default 0.875rem}
 * @cssprop {<number>} --pf-v6-c-radio__label--LineHeight - Label line height. Overrides the `--pf-t--global--font--line-height--body` design token. {@default 1.5}
 * @cssprop {<font-weight>} --pf-v6-c-radio__label--FontWeight - Label font weight. Overrides the `--pf-t--global--font--weight--body--default` design token. {@default 400}
 * @cssprop {<color>} --pf-v6-c-radio__label--Color - Label text color. Overrides the `--pf-t--global--text--color--regular` design token. {@default light-dark(#151515, #ffffff)}
 * @cssprop {<color>} --pf-v6-c-radio__label--disabled--Color - Label text color when disabled. Overrides the `--pf-t--global--text--color--disabled` design token. {@default light-dark(#a3a3a3, #707070)}
 * @cssprop {<length>} --pf-v6-c-radio__input--TranslateY - Vertical offset aligning the radio button with the first label line, derived from label font-size and line-height tokens
 * @cssprop {<color>} --pf-v6-c-radio__description--Color - Description text color. Overrides the `--pf-t--global--text--color--subtle` design token. {@default light-dark(#4d4d4d, #c7c7c7)}
 * @cssprop {<length>} --pf-v6-c-radio__description--FontSize - Description font size. Overrides the `--pf-t--global--font--size--body--sm` design token. {@default 0.75rem}
 * @cssprop {<length>} --pf-v6-c-radio__body--MarginBlockStart - Body top margin. Overrides the `--pf-t--global--spacer--sm` design token. {@default 0.5rem}
 * @cssprop {<length>} --pf-v6-c-radio__input--first-child--MarginInlineStart - Prevents clipping at the radio's inline-start edge {@default 1px}
 * @cssprop {<length>} --pf-v6-c-radio__input--last-child--MarginInlineEnd - Prevents clipping at the radio's inline-end edge {@default 1px}
 * @cssprop {<length>} --pf-v6-c-radio__input--focus--OutlineWidth - Focus outline width. Overrides the `--pf-t--global--border--width--strong` design token. {@default 2px}
 * @cssprop {<color>} --pf-v6-c-radio__input--focus--OutlineColor - Focus outline color. Overrides the `--pf-t--global--color--brand--default` design token. {@default light-dark(#0066cc, #92c5f9)}
 * @cssprop {<length>} --pf-v6-c-radio__input--focus--OutlineOffset - Focus outline offset. Overrides the `--pf-t--global--spacer--xs` design token. {@default 0.25rem}
 * @cssprop --pf-t--global--font--family--body - Design token for the label, description, and body font family
 * @cssprop --pf-t--global--font--size--body--default - Design token for the label and body font size
 * @cssprop --pf-t--global--font--size--body--sm - Design token for the description font size
 * @cssprop --pf-t--global--font--line-height--body - Design token for text line height
 * @cssprop --pf-t--global--font--weight--body--default - Design token for label font weight
 * @cssprop --pf-t--global--icon--color--brand--default - Design token for the checked radio accent
 * @cssprop --pf-t--global--text--color--regular - Design token for label and body text color
 * @cssprop --pf-t--global--text--color--disabled - Design token for disabled label text color
 * @cssprop --pf-t--global--text--color--subtle - Design token for description text color
 * @cssprop --pf-t--global--spacer--sm - Design token for row gaps and body spacing
 * @cssprop --pf-t--global--spacer--xs - Design token for focus ring offset
 * @cssprop --pf-t--global--color--brand--default - Design token for focus ring color
 * @cssprop --pf-t--global--border--width--strong - Design token for focus ring width
 */
@customElement('pf-v6-radio')
export class PfV6Radio extends LitElement {
  static readonly styles: CSSStyleSheet[] = [styles];

  static readonly formAssociated = true;

  static override get observedAttributes(): string[] {
    // These are native HTMLElement attributes, not additional component
    // properties. Observe them without shadowing the platform's ARIA/tabIndex
    // accessors; Lit still handles all decorated properties via super.
    return [
      ...super.observedAttributes,
      'aria-label',
      'aria-labelledby',
      'aria-describedby',
      'aria-description',
      'tabindex',
    ];
  }

  /**
   * Position of the label relative to the radio button. Defaults to `end`.
   */
  @property({
    reflect: true,
    attribute: 'label-position',
    converter: radioLabelPositionConverter,
  })
  labelPosition?: RadioLabelPosition;

  /** Accessible label for the radio when there is no visible label text. */
  @property({ reflect: true, attribute: 'accessible-label' }) accessibleLabel?: string;

  /** Whether the radio is checked. Setting this property unchecks its group peers. */
  @property({ reflect: true, type: Boolean })
  get checked(): boolean {
    return this.#checked;
  }

  set checked(value: boolean) {
    const previous = this.#checked;
    this.#checked = Boolean(value);
    // Submit-time state must be correct synchronously: reading FormData right
    // after assigning `checked` must not wait for the next update.
    this.#updateFormValue();
    if (!isServer && this.isConnected) {
      this.#enforceSelection();
      updateTabIndexes(this);
    }
    this.requestUpdate('checked', previous);
  }

  /** Whether the radio is disabled. */
  @property({ reflect: true, type: Boolean }) disabled = false;

  /** Group name; radios with the same root, form owner, and non-empty name are mutually exclusive. */
  @property({ reflect: true })
  get name(): string | undefined {
    return this.#name;
  }

  set name(value: string | undefined) {
    const previous = this.#name;
    const name = value ?? undefined;
    if (name === previous) {
      return;
    }
    this.#name = name;
    if (!isServer) {
      // FACE submission reads the content attribute, so Lit's deferred
      // reflection alone would leave property changes with a stale field name.
      if (name === undefined) {
        this.removeAttribute('name');
      } else if (this.getAttribute('name') !== name) {
        this.setAttribute('name', name);
      }
      if (this.isConnected) {
        this.#updateGroup();
      }
    }
    this.requestUpdate('name', previous);
  }

  /** Form value submitted when this radio is checked. Defaults to `on`. */
  @property()
  get value(): string {
    return this.#value;
  }

  set value(value: string) {
    const previous = this.#value;
    this.#value = value ?? 'on';
    this.#updateFormValue();
    this.requestUpdate('value', previous);
  }

  /** Description text below the label. For rich content, use `slot="description"`. */
  @property({ reflect: true }) description?: string;

  /** Whether the radio value should be announced as invalid. */
  @property({ reflect: true, type: Boolean }) invalid = false;

  #internals = InternalsController.of(this, { role: 'radio' });

  #slots = new SlotController(this, null, 'description', 'body');

  #checked = false;

  #name: string | undefined;

  #value = 'on';

  #initialChecked = false;

  #initialized = false;

  #warned = false;

  #labelCheckFrame: number | undefined;

  #authorAriaLabel: string | null = null;

  #authorAriaDescription: string | null = null;

  #reflectingAriaAttributes = new Set<string>();

  #groupRoot: Node | undefined;

  #groupName: string | undefined;

  #contentObserver = new MutationObserver(() => this.requestUpdate());

  #observedLabels: HTMLLabelElement[] | undefined;

  #stopWatchingLabels?: () => void;

  #focusObserver = new MutationObserver(() => this.#refreshFocus());

  #focusResizeObserver = new ResizeObserver(() => this.#refreshFocus());

  #watchingFocus = false;

  #stopWatchingViewport?: () => void;

  /** Native labels associated with the radio via `for` or label nesting. */
  get labels(): NodeListOf<HTMLLabelElement> {
    return this.#internals.labels as NodeListOf<HTMLLabelElement>;
  }

  /** The radio's owning form, including an explicit `form` attribute. */
  get form(): HTMLFormElement | null {
    return this.#internals.form;
  }

  /**
   * Whether the light DOM contains default-slot label content.
   * Computed synchronously from child nodes because `SlotController`
   * initializes only after the first render.
   */
  get #hasLightLabel(): boolean {
    if (isServer) {
      return this.hasAttribute('ssr-hint-has-slotted-default') || !this.accessibleLabel;
    }
    return [...this.childNodes].some(node => {
      if (node instanceof Element) {
        return !node.getAttribute('slot');
      } else {
        return node.nodeType === Node.TEXT_NODE && !!node.textContent?.trim();
      }
    });
  }

  get #lightLabelText(): string {
    if (isServer) {
      return '';
    }
    return [...this.childNodes]
        .filter(node => node.nodeType === Node.TEXT_NODE
          || node instanceof Element && !node.getAttribute('slot'))
        .map(node => textAlternative(node))
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();
  }

  get #externalLabelText(): string {
    if (isServer) {
      return '';
    }
    return (this.#observedLabels ?? Array.from(this.labels))
        .filter(label => label.control === this)
        .map(label => textAlternative(label, this))
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();
  }

  get #hasAuthorName(): boolean {
    return !!(this.#authorAriaLabel?.trim()
      || this.getAttribute('aria-labelledby')?.trim());
  }

  /** Whether any supported source supplies an accessible name. */
  get #hasAccessibleName(): boolean {
    return this.#hasLightLabel
        || !!this.accessibleLabel?.trim()
        || this.#hasAuthorName
        || (this.#observedLabels ?? Array.from(this.labels)).some(label => label.control === this);
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (!isServer) {
      if (!this.#initialized) {
        this.#initialChecked = this.checked;
        if (!authoredTabIndexes.has(this)) {
          authoredTabIndexes.set(this, this.hasAttribute('tabindex') ? this.tabIndex : 0);
        }
        this.#initialized = true;
      }
      this.#observeContent();
      this.#stopWatchingLabels =
        watchLabelAssociations(this, labels => this.#observeContent(labels));
      if (this.name) {
        this.#groupRoot = this.getRootNode();
        this.#groupName = this.name;
        getGroup(this).add(this);
      }
      this.#enforceSelection();
      // Reconnection must also schedule the client-side observer setup.
      this.requestUpdate();
      this.#stopWatchingViewport = watchViewport(this);
      this.addEventListener('click', this.#onClick);
      this.addEventListener('keydown', this.#onKeydown);
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#contentObserver.disconnect();
    this.#observedLabels = undefined;
    this.#stopWatchingLabels?.();
    this.#stopWatchingLabels = undefined;
    this.#focusObserver.disconnect();
    this.#focusResizeObserver.disconnect();
    this.#watchingFocus = false;
    this.#stopWatchingViewport?.();
    this.#stopWatchingViewport = undefined;
    if (this.#labelCheckFrame !== undefined) {
      cancelAnimationFrame(this.#labelCheckFrame);
      this.#labelCheckFrame = undefined;
    }
    if (this.#groupRoot && this.#groupName !== undefined) {
      const group = groups.get(this.#groupRoot)?.get(this.#groupName);
      group?.delete(this);
      for (const member of group ?? []) {
        updateTabIndexes(member);
      }
      if (!group?.size) {
        groups.get(this.#groupRoot)?.delete(this.#groupName);
      }
    }
    this.#groupRoot = undefined;
    this.#groupName = undefined;
    this.removeEventListener('click', this.#onClick);
    this.removeEventListener('keydown', this.#onKeydown);
  }

  override attributeChangedCallback(name: string, old: string | null, value: string | null): void {
    super.attributeChangedCallback(name, old, value);
    if (name === 'tabindex') {
      if (!updatingTabIndex.has(this)) {
        authoredTabIndexes.set(this, value === null ? 0 : this.tabIndex);
        if (this.isConnected) {
          updateTabIndexes(this);
        }
      }
    } else if (name === 'aria-label' || name === 'aria-description') {
      if (!this.#reflectingAriaAttributes.has(name)) {
        if (name === 'aria-label') {
          this.#authorAriaLabel = value;
        } else {
          this.#authorAriaDescription = value;
        }
        this.requestUpdate();
      }
    } else if (name === 'aria-labelledby' || name === 'aria-describedby') {
      this.requestUpdate();
    }
  }

  formDisabledCallback(disabled: boolean): void {
    // FACE elements have native disabled semantics: the browser invokes this
    // callback for ancestor `<fieldset disabled>` changes *and* for the
    // element's own `disabled` attribute. Form-disabled state is tracked
    // separately from the `disabled` property: reflecting the attribute here
    // would pin the element in the natively-disabled state, preventing
    // `formDisabledCallback(false)` from firing when a fieldset is re-enabled.
    if (disabled) {
      formDisabled.add(this);
    } else {
      formDisabled.delete(this);
    }
    this.requestUpdate();
  }

  formResetCallback(): void {
    this.checked = this.#initialChecked;
  }

  /**
   * Restores the browser's saved selection without changing first-connection defaults
   * or emitting a user interaction event. Restoration state is separate from
   * the submitted value so an unchecked or disabled radio is unambiguous.
   * @param state - Selection state previously supplied to setFormValue
   * @param mode - Whether the browser is restoring history or completing a form
   */
  formStateRestoreCallback(
    state: string | File | FormData | null,
    mode: 'restore' | 'autocomplete',
  ): void {
    if ((mode === 'restore' || mode === 'autocomplete')
        && (state === 'checked' || state === 'unchecked')) {
      this.checked = state === 'checked';
    }
  }

  formAssociatedCallback(): void {
    if (!isServer && this.isConnected && this.name) {
      this.#enforceSelection();
      // Refresh the whole name bucket, not just this radio's form-filtered
      // peers: members of the form it just left need a new tab entry point.
      for (const member of getGroup(this)) {
        updateTabIndexes(member);
      }
    }
  }

  override willUpdate(): void {
    if (!isServer) {
      updateTabIndexes(this);
    }

    this.#internals.ariaChecked = String(!!this.checked);
    this.#internals.ariaDisabled = String(isDisabled(this));
    this.#internals.ariaInvalid = String(this.invalid);
    const slottedLabel = !isServer ? this.#lightLabelText : '';
    const externalLabel = !isServer ? this.#externalLabelText : '';
    const hasSSRLabelHint = isServer && this.hasAttribute('ssr-hint-has-slotted-default');
    let fallbackLabel: string | null = null;
    if (!this.#hasAuthorName) {
      if (slottedLabel) {
        fallbackLabel = slottedLabel;
      } else if (externalLabel) {
        fallbackLabel = externalLabel;
      } else if (!hasSSRLabelHint) {
        fallbackLabel = this.accessibleLabel?.trim() || null;
      }
    }
    this.#internals.ariaLabel = fallbackLabel || null;
    // Mirror host semantics for Firefox, where these ElementInternals ARIA
    // properties are not currently exposed in the accessibility tree.
    this.#syncHostAriaAttribute('role', 'radio');
    this.#syncHostAriaAttribute('aria-checked', String(!!this.checked));
    this.#syncHostAriaAttribute('aria-disabled', String(isDisabled(this)));
    this.#syncHostAriaAttribute('aria-invalid', String(this.invalid));
    this.#syncHostAriaAttribute(
      'aria-label',
      this.#hasAuthorName ? this.#authorAriaLabel : fallbackLabel,
    );
    // Also initializes the form/restoration values for an untouched radio.
    this.#updateFormValue();
  }

  override updated(): void {
    if (!isServer) {
      if (!this.#watchingFocus) {
        this.#refreshFocus();
        this.#focusResizeObserver.observe(this);
        this.#watchingFocus = true;
      }
      const label = !this.#hasAuthorName && this.#hasLightLabel ?
        this.renderRoot.querySelector('#label') : null;
      const labelledBy = this.#internals.ariaLabelledByElements;
      if (label ? labelledBy?.length !== 1 || labelledBy[0] !== label : !!labelledBy?.length) {
        this.#internals.ariaLabelledByElements = label ? [label] : null;
      }
      const content = Array.from(this.children)
          .filter(child => child.getAttribute('slot') === 'description');
      const text = content.length ? content.map(node => textAlternative(node)).join(' ').trim()
        : this.description?.trim() || null;
      const hasAuthorDescription = this.hasAttribute('aria-describedby')
          || this.#authorAriaDescription !== null;
      // Same-tree slotted descriptions can be referenced directly. Keep a
      // string fallback for own-shadow references and browsers with incomplete
      // ElementInternals element-reflection support.
      const references = hasAuthorDescription ? null : content.length ? content
        : text ? [this.renderRoot.querySelector('#description')!] : null;
      const current = this.#internals.ariaDescribedByElements;
      if ((current?.length ?? 0) !== (references?.length ?? 0)
          || references?.some((element, index) => current?.[index] !== element)) {
        this.#internals.ariaDescribedByElements = references;
      }
      const ariaDescription = hasAuthorDescription ? this.#authorAriaDescription : text;
      if (this.#internals.ariaDescription !== ariaDescription) {
        this.#internals.ariaDescription = ariaDescription;
      }
      this.#syncHostAriaAttribute('aria-description', ariaDescription);
    }
    if (!isServer) {
      this.#checkLabel();
    }
  }

  override render(): TemplateResult<1> {
    const standalone = !this.#hasLightLabel;
    const classes = [
      this.checked && 'checked',
      isDisabled(this) && 'disabled',
      standalone && 'standalone',
      this.labelPosition === 'start' && 'reversed',
    ].filter(Boolean).join(' ');
    return html`
      <div id="radio" class="${classes}">
        <!-- Use a boolean attribute for SSR; property reflection would emit checked="false".
             The client property binding also handles a native input whose checked state is dirty. -->
        <input id="input"
               type="radio"
               inert
               aria-hidden="true"
               tabindex="-1"
               ?checked=${this.checked}
               .checked=${isServer ? noChange : this.checked}
               ?disabled=${isDisabled(this)}>
        <span id="label" class="${classes}" ?hidden=${standalone}>
          <!-- summary: Visible text that names the radio option unless an author-provided ARIA name takes precedence. -->
          <slot></slot>
        </span>
        <span id="description"
              class="${classes}"
              ?hidden=${!this.description && this.#slots.isEmpty('description')}>
          <!-- summary: Optional supplementary text associated with the radio as its accessible description. -->
          <slot name="description">${this.description}</slot>
        </span>
        <!-- summary: Optional supporting content below the description; keep independently interactive content operable. -->
        <slot id="body" name="body" ?hidden=${this.#slots.isEmpty('body')}></slot>
      </div>
    `;
  }

  #onClick(event: Event) {
    if (event.composedPath().some(node => node !== this
        && node instanceof Element
        && node.matches('a[href], button, input, select, textarea, [contenteditable]'))) {
      return;
    }
    // A wrapping label would otherwise forward another click at this control.
    // Handle activation once without relying on Firefox-only event properties.
    event.preventDefault();
    this.#check();
  }

  #onKeydown(event: KeyboardEvent) {
    if (event.target !== this || !isAvailableForFocus(this)) {
      return;
    }
    switch (event.key) {
      case ' ':
        // prevent page scroll; Space checks a radio but never unchecks it
        event.preventDefault();
        this.#check();
        break;
      case 'ArrowDown':
        event.preventDefault();
        this.#cycle(1);
        break;
      case 'ArrowUp':
        event.preventDefault();
        this.#cycle(-1);
        break;
      case 'ArrowRight':
        event.preventDefault();
        // Horizontal arrow keys follow visual order in RTL groups.
        this.#cycle(getComputedStyle(this).direction === 'rtl' ? -1 : 1);
        break;
      case 'ArrowLeft':
        event.preventDefault();
        this.#cycle(getComputedStyle(this).direction === 'rtl' ? 1 : -1);
        break;
    }
  }

  #cycle(direction: 1 | -1) {
    const members = getGroupMembers(this).filter(isAvailableForFocus);
    if (members.length === 0) {
      return;
    }
    const index = members.indexOf(this);
    const next = members[(index + direction + members.length) % members.length] ?? members[0];
    next.focus();
    next.#check();
  }

  #check() {
    if (isDisabled(this) || this.checked) {
      return;
    }
    const previous = getGroupMembers(this).find(member => member.checked && member !== this);
    this.checked = true;
    if (!this.dispatchEvent(new Event('change', { bubbles: true, cancelable: true }))) {
      this.checked = false;
      if (previous) {
        previous.checked = true;
      }
    }
  }

  /**
   * Restoration state is kept separate from the submitted value so that an
   * unchecked or disabled radio is unambiguous on restore.
   */
  #updateFormValue(): void {
    this.#internals.setFormValue(
      this.#checked ? this.value : null,
      this.#checked ? 'checked' : 'unchecked',
    );
  }

  /**
   * Reflects ElementInternals states onto the host for browsers which do not
   * expose the corresponding ElementInternals ARIA property in their AX tree.
   * @param name - ARIA or role attribute to reflect
   * @param value - Attribute value, or null to remove it
   */
  #syncHostAriaAttribute(name: string, value: string | null): void {
    if (this.getAttribute(name) === value) {
      return;
    }
    this.#reflectingAriaAttributes.add(name);
    try {
      if (value === null) {
        this.removeAttribute(name);
      } else {
        this.setAttribute(name, value);
      }
    } finally {
      this.#reflectingAriaAttributes.delete(name);
    }
  }

  #enforceSelection(): void {
    if (this.checked) {
      for (const member of getGroupMembers(this)) {
        if (member !== this && member.checked) {
          // Native radios silently uncheck peers before firing change.
          member.checked = false;
        }
      }
    }
  }

  /** Reconciles native field naming and peer selection before returning to the caller. */
  #updateGroup(): void {
    if (this.#groupRoot && this.#groupName !== undefined) {
      const oldGroup = groups.get(this.#groupRoot)?.get(this.#groupName);
      oldGroup?.delete(this);
      for (const member of oldGroup ?? []) {
        updateTabIndexes(member);
      }
      if (!oldGroup?.size) {
        groups.get(this.#groupRoot)?.delete(this.#groupName);
      }
    }
    this.#groupRoot = undefined;
    this.#groupName = undefined;
    if (this.name) {
      this.#groupRoot = this.getRootNode();
      this.#groupName = this.name;
      getGroup(this).add(this);
    }
    this.#enforceSelection();
    updateTabIndexes(this);
  }

  /**
   * Refreshes observed labels only when native label associations have changed.
   * @param candidates - Labels found by the shared root observer
   */
  #observeContent(candidates?: HTMLLabelElement[]): void {
    // Firefox 144 can retain stale entries in ElementInternals.labels after
    // `for` changes. The native label.control association stays current.
    const labels = (candidates
      ?? Array.from((this.getRootNode() as ParentNode).querySelectorAll<HTMLLabelElement>('label')))
        .filter(label => label.control === this);
    if (this.#observedLabels?.length === labels.length
        && labels.every((label, index) => label === this.#observedLabels![index])) {
      return;
    }
    this.#observedLabels = labels;
    this.#contentObserver.disconnect();
    for (const target of [this, ...labels]) {
      this.#contentObserver.observe(target, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
        attributeFilter: ['slot', 'aria-label', 'hidden', 'alt', 'aria-hidden'],
      });
    }
    this.requestUpdate();
  }

  /**
   * Reports a radio that no source names. A named control returns here
   * without scheduling work. Only an apparently-unnamed one is rechecked on
   * the next frame, because label content can be appended after an update.
   */
  #checkLabel(): void {
    if (this.#warned || this.#labelCheckFrame !== undefined || this.#hasAccessibleName) {
      return;
    }
    this.#labelCheckFrame = requestAnimationFrame(() => {
      this.#labelCheckFrame = undefined;
      if (this.#warned || !this.isConnected || this.#hasAccessibleName) {
        return;
      }
      this.#warned = true;
      // eslint-disable-next-line no-console
      console.error(`${this.localName}: radio requires a label: slot light-DOM label text, associate a <label for="id">, or set accessible-label`);
    });
  }

  #refreshFocus(): void {
    if (!this.isConnected) {
      return;
    }
    // Observe only the composed ancestor chain, not mutations throughout the
    // document. Rebuild it after slot reassignment or layout changes.
    this.#focusObserver.disconnect();
    for (const ancestor of composedAncestors(this)) {
      this.#focusObserver.observe(ancestor, {
        attributes: true,
        attributeFilter: ['hidden', 'inert', 'class', 'style', 'open', 'slot', 'name'],
      });
    }
    updateTabIndexes(this);
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'pf-v6-radio': PfV6Radio;
  }
}
