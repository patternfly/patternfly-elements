---
"@patternfly/elements": minor
---

Added `<pf-v6-radio>` implementing the PatternFly v6 Radio component.

```html
<fieldset role="radiogroup" aria-labelledby="title-legend">
  <legend id="title-legend">Title</legend>
  <pf-v6-radio name="title" value="mr">Mr</pf-v6-radio>
  <pf-v6-radio name="title" value="miss" checked>Miss</pf-v6-radio>
</fieldset>
```

- Form-Associated Custom Element (FACE) via `ElementInternals`: the checked
  radio's `value` participates in native form submission, `form.reset()`, and
  disabled state propagates from `<fieldset disabled>`
- Name-based radio behavior: mutual exclusion, arrow-key cycling, and roving
  tabindex across radios sharing a root node, form owner, and non-empty `name`; group
  semantics and labeling are provided by the containing element
- `label-position` (`start`/`end`), `description` attribute or
  `slot="description"`, `slot="body"`, standalone radios with
  `accessible-label`
- Cancelable `change` event: `preventDefault()` rejects the selection
- Browser form-state restoration preserves selection without replacing reset
  defaults or firing user change events
- Native ARIA naming overrides and authored tabindex exclusions are respected,
  including dynamic changes and DOM reconnection
- Explicit `slot=""` labels remain visible and accessible. Hidden/inert members
  are skipped by keyboard navigation without clearing selection or form values
- Server-rendered controls use valid boolean checked attributes, so unchecked
  options remain unchecked before client JavaScript runs
- `invalid` flag for the accessible invalid state, plus automatically associated
  labels and descriptions
- CSS custom properties use `--pf-v6-c-radio--*` names based on the
  PatternFly v6 radio styles
