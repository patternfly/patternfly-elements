# Radio

A **radio** is used to present a user with a single choice from a set of two
or more mutually exclusive options. Radios that share a non-empty `name`, a
form owner, and a DOM root behave as one selection group; they do not need to
be siblings. To expose that group to assistive technology, place the related
radios in a labelled `radiogroup`, such as a `<fieldset>` with a `<legend>`.

## Usage

```html
<fieldset role="radiogroup" aria-labelledby="time-zone-legend">
  <legend id="time-zone-legend">Time zone</legend>
  <pf-v6-radio name="time-zone" value="eastern">Eastern</pf-v6-radio>
  <pf-v6-radio name="time-zone" value="central" checked>Central</pf-v6-radio>
  <pf-v6-radio name="time-zone" value="pacific">Pacific</pf-v6-radio>
</fieldset>
```

### Without visible label

```html
<pf-v6-radio name="time-zone" accessible-label="Eastern"></pf-v6-radio>
```

### With external label

```html
<pf-v6-radio id="eastern" name="time-zone"></pf-v6-radio>
<label for="eastern">Eastern</label>
```

### Accessible names and descriptions

The accessible name is resolved in this order:

1. A non-empty native `aria-labelledby` or `aria-label` attribute, using the
   browser's normal accessible-name order
2. Visible label text in the default slot
3. An associated external `<label for="id">`
4. `accessible-label`, which names a radio that has no visible label text

Empty naming attributes are ignored, and adding or removing a native naming
attribute re-resolves the name automatically. Because `accessible-label` never
replaces visible text, it cannot put the component in conflict with WCAG
*Label in Name*; use the native `aria-label` attribute when an intentional
override is required.

An author-provided `aria-describedby` replaces, rather than merges with, the
component's description. Removing it restores the component description. The
element never removes or takes ownership of the author's attribute.

If none of the four sources supply a name, the element reports a `console.error`
on the frame after its first update, so label content added asynchronously is
not falsely reported.

Both an omitted `slot` attribute and an explicit `slot=""` assign label content
to the default slot. Description and body slots are not used as label text.

### Tab order

By default, a group has one sequential Tab stop: its checked enabled radio,
or its first available radio when nothing focusable is checked. Hidden or inert
members, including those affected by ancestors across shadow/slot boundaries,
are skipped by both Tab-entry selection and arrow navigation.

Right and Down move to and select the next available radio; Left and Up move
to and select the previous one. Navigation wraps at either end. Horizontal
arrows follow visual order in right-to-left groups. Space selects the focused
radio without unchecking it.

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

Form reset restores the `checked` state captured when the radio first connects.
This includes a `checked` property set before insertion. Later selection changes,
reconnections, and browser restoration do not replace that baseline.

When a browser invokes `formStateRestoreCallback`, the radio restores its saved
checked state without firing `change` or replacing the original form-reset
defaults. The saved selection is separate from the submission value, so an
unchecked or disabled radio is not ambiguous. Disabled controls remain excluded
from submission. Saving/restoring history and autofill state is browser-dependent.

## Divergences from React `Radio`

### Intentionally omitted

| React prop | Notes |
|---|---|
| `className`, `inputClassName` | Not applicable to shadow DOM |
| `ouiaId`, `ouiaSafe` | OUIA analytics is not implemented in web components |

### Changed API

| React prop | Web component | Difference |
|---|---|---|
| `label` | Default slot | Visible label text is slotted, not a prop. Also supports external `<label for="id">` |
| `description` | `description` attribute or `slot="description"` | Attribute/slot pair; attribute for plain text, slot for rich content |
| `body` | `slot="body"` | Slotted rather than a prop |
| `isChecked` / `checked` | `checked` | Boolean attribute; setting the property is the controlled pattern |
| `defaultChecked` | Initial `checked` state | Captured at first connection, whether set in markup or through the property before insertion |
| `isDisabled` | `disabled` | Dropped `is-` prefix per web component convention. Also propagates from a disabled `<fieldset>` |
| `isValid` | `invalid` | Boolean flag with reversed polarity; sets the accessible invalid state |
| `onChange` | `change` event | Standard DOM event; cancelable via `preventDefault()` to reject the state change |
| `aria-label` | Native `aria-label` or `accessible-label` | The native attribute overrides internal naming; `accessible-label` names a radio that has no visible label text |
| `aria-labelledby` | Native `aria-labelledby` or external `<label for="id">` | Native ID references work within the same DOM root |
| `id` | Standard HTML `id` | Optional for slotted labels; use it to associate an external `<label for>` |
| `isLabelWrapped` | Always enabled | The whole non-interactive row activates the radio; nested native controls retain their own behavior |
| `component` | Fixed internal wrapper | Not configurable; the shadow wrapper is always a `div` |

### Added

| Web component API | Notes |
|---|---|
| Form association | Form-Associated Custom Element (FACE) via `ElementInternals`; submits the checked radio's `value` only |
| Form reset | `formResetCallback` restores the `checked` state captured at first connection |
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

The entire non-interactive row is clickable without `isLabelWrapped`; nested
native links, buttons, form controls, and editable content retain their own
interaction, even when the radio is disabled. Native controls still obey their
own disabled state, including a surrounding disabled fieldset.
The `label-wraps` demo demonstrates this web-native equivalent. `invalid` sets the
accessible invalid state; it does not itself prevent form submission.
`required` is not yet supported.

Changes to `checked`, `name`, and `value` update selection and native form data
synchronously; callers do not need to await rendering before reading `FormData`
or requesting submission.

The element emits the documented, cancelable `change` event. Programmatic changes
to `checked` do not fire `change`, matching native radio behavior.

Typography uses the PatternFly body-font token with a sans-serif fallback.
Applications should load the PatternFly Red Hat Text font faces, as they would
for PatternFly React, to obtain the identical typeface.
The radio inherits the surrounding `color-scheme` so its text and native visual
stay aligned with the application's light or dark surface.

For Lit server rendering, use the repository's `SlotController` hints:
`ssr-hint-has-slotted="description body"` when those named slots are populated.
The hints keep the slot containers visible before client JavaScript runs.
The body and slots demos include them.

Do not combine `accessible-label` with visible label text or an associated
external `<label>`: the visible label names the control and `accessible-label`
is used only as a fallback. If it is present alongside default-slot content,
add `ssr-hint-has-slotted-default`, because the server cannot inspect slotted
children and would otherwise treat the radio as standalone and hide the label
container until hydration.
