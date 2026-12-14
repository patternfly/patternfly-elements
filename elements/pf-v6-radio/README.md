# pf-v6-radio

A **radio** is used to present a user with a single choice from a set of two
or more mutually exclusive options. Group radios by giving them the same
non-empty `name` and placing them in a shared parent; a `<fieldset>` with a
`<legend>` is recommended for accessibility.

## Usage

```html
<fieldset role="radiogroup" aria-labelledby="title-legend">
  <legend id="title-legend">Title</legend>
  <pf-v6-radio name="title" value="mr">Mr</pf-v6-radio>
  <pf-v6-radio name="title" value="miss" checked>Miss</pf-v6-radio>
</fieldset>
```

Radios sharing a non-empty `name` form a behavioral group. For explicit
`radiogroup` semantics, follow PatternFly React's composition pattern: put the
radios in a labeled container with `role="radiogroup"`.

```html
<div role="radiogroup" aria-labelledby="plan-label">
  <span id="plan-label">Plan</span>
  <pf-v6-radio name="plan" value="free">Free</pf-v6-radio>
  <pf-v6-radio name="plan" value="pro">Pro</pf-v6-radio>
</div>
```

### Without visible label

```html
<pf-v6-radio name="title" accessible-label="Mr"></pf-v6-radio>
```

### With external label

```html
<pf-v6-radio id="mr" name="title"></pf-v6-radio>
<label for="mr">Mr</label>
```

### Accessible names and descriptions

Non-empty native `aria-labelledby` and `aria-label` attributes take precedence
over internal naming, using the browser's normal accessible-name order.
`accessible-label` supplies a component-level fallback. Otherwise the visible
label or associated native `<label>` names the control. Empty naming attributes
are ignored, and adding or removing a native naming attribute updates the
fallback automatically.

An author-provided `aria-describedby` replaces, rather than merges with, the
component's description. Removing it restores the component description. The
element never removes or takes ownership of the author's attribute.

Both an omitted `slot` attribute and an explicit `slot=""` assign label content
to the default slot. Description and body slots are not used as label text.

### Tab order

By default, a group has one sequential Tab stop: its checked enabled radio,
or its first available radio when nothing focusable is checked. Hidden or inert
members, including those affected by ancestors across shadow/slot boundaries,
are skipped by both Tab-entry selection and arrow navigation.

Changes to ancestor visibility or inert state refresh the entry point. Hiding
or making a radio inert does not clear its checked state or change its submitted
value; disabled-state and mutual-exclusion rules still apply independently.

An explicit negative `tabindex` excludes that member from the sequential Tab
order, but not from click, programmatic focus, or arrow-key selection. If the
checked member is excluded, the first enabled, non-excluded member becomes the
Tab entry point. Set `tabindex="-1"` on every member to exclude the entire group.
Removing an authored tabindex restores automatic group tabbing.

The element distinguishes authored values from its own roving-tabindex writes,
including across disabling and DOM moves. Positive authored indices are
preserved on the current Tab entry point, but prefer `0` or `-1` to avoid
reordering the document's natural focus sequence.

### Browser state restoration

When a browser invokes `formStateRestoreCallback`, the radio restores its saved
checked state without firing `change` or replacing the original form-reset
defaults. The saved selection is separate from the submission value, so an
unchecked or disabled radio is not ambiguous. Disabled controls remain excluded
from submission. Saving/restoring history and autofill state is browser-dependent.

## Divergences from React `Radio`

### Intentionally omitted

| React prop | Notes |
|---|---|
| `id` | Not required for accessibility; the element manages its own label association via ARIA. Still available as the standard HTML `id` attribute for external `<label for>` |
| `isLabelWrapped` | Unnecessary: the whole element is the form control, so the entire row (input, label, description, body) is already clickable |
| `component` | React-only rendering detail; the wrapper element is an implementation detail of the shadow DOM |
| `className`, `inputClassName` | Not applicable to shadow DOM |
| `ouiaId`, `ouiaSafe` | OUIA analytics is not implemented in web components |

### Changed API

| React prop | Web component | Difference |
|---|---|---|
| `label` | Default slot | Visible label text is slotted, not a prop. Also supports external `<label for="id">` |
| `description` | `description` attribute or `slot="description"` | Attribute/slot pair; attribute for plain text, slot for rich content |
| `body` | `slot="body"` | Slotted rather than a prop |
| `labelPosition` | `label-position` | `start` or `end` (default `end`) |
| `isChecked` / `checked` | `checked` | Boolean attribute; setting the property is the controlled pattern |
| `defaultChecked` | `checked` attribute | In markup, present means initially checked; web components need no separate uncontrolled API |
| `isDisabled` | `disabled` | Dropped `is-` prefix per web component convention. Also propagates from a disabled `<fieldset>` |
| `isValid` | `invalid` | Boolean flag with reversed polarity; sets the accessible invalid state |
| `onChange` | `change` event | Standard DOM event; cancelable via `preventDefault()` to reject the state change |
| `aria-label` | Native `aria-label` or `accessible-label` | The native attribute overrides internal naming; `accessible-label` supplies a fallback |
| `aria-labelledby` | Native `aria-labelledby` or external `<label for="id">` | Native ID references work within the same DOM root |
| `name`, `value` | `name`, `value` | `value` defaults to `"on"`, matching native radio inputs |

### Added

| Web component API | Notes |
|---|---|
| Form association | Form-Associated Custom Element (FACE) via `ElementInternals`; submits the checked radio's `value` only |
| Form reset | `formResetCallback` restores the initial `checked` state |
| Browser form-state restoration | Restores the saved selection independently of submission values and original reset defaults |
| `fieldset[disabled]` | `formDisabledCallback` propagates disabled state from an ancestor `<fieldset disabled>` |
| Radio group behavior | Mutual exclusion, arrow-key cycling, and roving tabindex use the same root node, form owner, and non-empty `name`; the containing group and its accessible name remain author-provided |
| Cancelable `change` event | Call `preventDefault()` to reject the selection and restore the previous state |

## Implementation notes

- Implements `role="radio"` and `aria-checked` via `ElementInternals`. An inert,
  accessibility-hidden native input supplies the platform radio visual,
  matching PatternFly React. The host alone owns focus and form submission.
- Group behavior is computed over radios that share a form owner, root node
  (document or shadow root), and non-empty `name`; radios in different shadow roots with
  the same `name` do not conflict. Radios without a `name` act independently
- The radio button is styled with CSS custom properties matching the
  PatternFly React `--pf-v6-c-radio--*` names

Description slots take precedence over the `description` attribute and are
associated using ARIA element references. A string description is also supplied
through ElementInternals for browsers with incomplete cross-root reflection.
Label and description text updates are observed, including edits inside slotted
elements.

The entire non-interactive row is clickable without `isLabelWrapped`; links,
buttons, and other nested controls retain their own interaction. The
`label-wraps` demo demonstrates this web-native equivalent. `invalid` sets the
accessible invalid state; it does not itself prevent form submission.

The element emits the documented, cancelable `change` event. Programmatic changes
to `checked` do not fire `change`, matching native radio behavior.

Typography uses the PatternFly body-font token with a sans-serif fallback.
Applications should load the PatternFly Red Hat Text font faces, as they would
for PatternFly React, to obtain the identical typeface.

For Lit server rendering, use the repository's `SlotController` hints:
`ssr-hint-has-slotted="description body"` when those named slots are populated.
The hints keep the slot containers visible before client JavaScript runs.
The body and slots demos include them.
