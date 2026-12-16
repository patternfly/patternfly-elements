{% renderOverview %}
  <fieldset role="radiogroup" aria-labelledby="overview-title">
    <legend id="overview-title">Time zone</legend>
    <pf-v6-radio name="time-zone-overview" value="eastern">Eastern</pf-v6-radio>
    <pf-v6-radio name="time-zone-overview" value="central" checked>Central</pf-v6-radio>
    <pf-v6-radio name="time-zone-overview" value="pacific">Pacific</pf-v6-radio>
  </fieldset>
{% endrenderOverview %}

{% band header="Usage" %}
  {% htmlexample %}
  <fieldset role="radiogroup" aria-labelledby="usage-title">
    <legend id="usage-title">Time zone</legend>
    <pf-v6-radio name="time-zone-usage" value="eastern">Eastern</pf-v6-radio>
    <pf-v6-radio name="time-zone-usage" value="central" checked>Central</pf-v6-radio>
    <pf-v6-radio name="time-zone-usage" value="pacific">Pacific</pf-v6-radio>
  </fieldset>
  {% endhtmlexample %}

  ### Label wraps
  The host is the form control, so clicking its label or non-interactive row
  selects it without a separate `isLabelWrapped` option. Nested native controls
  retain their own behavior.

  {% htmlexample %}
  <pf-v6-radio name="label-wraps">Label wraps input example</pf-v6-radio>
  {% endhtmlexample %}

  ### Reversed
  Use the `label-position="start"` attribute to place the label before the
  radio button.

  {% htmlexample %}
  <pf-v6-radio name="radio-reversed" label-position="start">Reversed radio example</pf-v6-radio>
  {% endhtmlexample %}


  ### With description
  Secondary text below the label. Use the `description` attribute for plain
  text, or `slot="description"` for rich content.

  {% htmlexample %}
  <pf-v6-radio name="radio-description"
               description="Single-tenant cloud service hosted and managed by Red Hat that offers high-availability enterprise-grade clusters in a virtual private cloud on AWS or GCP.">
    Radio with description example
  </pf-v6-radio>
  {% endhtmlexample %}


  ### With body
  Additional content below the description.

  {% htmlexample %}
  <pf-v6-radio name="radio-body" ssr-hint-has-slotted="body">
    Radio with body
    <div slot="body">This is where custom content goes.</div>
  </pf-v6-radio>
  {% endhtmlexample %}

  ### With description and body
  Combine a secondary description with additional slotted content.

  {% htmlexample %}
  <pf-v6-radio name="radio-description-body" ssr-hint-has-slotted="body"
               description="Single-tenant cloud service hosted and managed by Red Hat that offers high-availability enterprise-grade clusters in a virtual private cloud on AWS or GCP.">
    Radio with description and body
    <div slot="body">This is where custom content goes.</div>
  </pf-v6-radio>
  {% endhtmlexample %}


  ### Standalone input
  A radio without a visible label must have an accessible name, for example
  through `accessible-label` or native label/ARIA association.

  {% htmlexample %}
  <pf-v6-radio name="radio-standalone" accessible-label="Standalone input"></pf-v6-radio>
  {% endhtmlexample %}


  ### Disabled

  {% htmlexample %}
  <pf-v6-radio name="radio-disabled" disabled>Disabled radio example</pf-v6-radio>
  <pf-v6-radio name="radio-disabled-checked" disabled checked>Disabled and checked radio example</pf-v6-radio>
  {% endhtmlexample %}

  ### Accessible naming

  Native, non-empty `aria-labelledby` and `aria-label` values override the
  internal label. Otherwise visible slotted text or an associated external
  `<label for="id">` names the control; `accessible-label` is used only when
  neither is present. Removing a native naming attribute re-resolves the name
  from the remaining sources.

  ### Keyboard focus

  By default, Tab enters at the checked enabled radio, or the first enabled radio.
  Hidden and inert members (including those inside hidden/inert ancestors) are
  skipped for Tab entry and arrow navigation without clearing their selection.
  An authored `tabindex="-1"` keeps a member out of sequential Tab navigation
  without disabling click, arrow-key selection, or programmatic focus. Removing
  that attribute restores normal group behavior. Avoid positive tabindex values.

  ### Form history and reset

  When the browser restores saved form state, the selected option is restored
  without a `change` event. Form reset still returns to the original markup
  defaults. The form-associated demo includes a link for checking Back navigation.

  ### Validation

  Set `invalid` when the selected value is invalid. This communicates the
  invalid state to assistive technology; application validation remains
  responsible for deciding whether to allow submission.

  {% htmlexample %}
  <pf-v6-radio name="validation-example" invalid
               description="Select an available option.">Unavailable option</pf-v6-radio>
  {% endhtmlexample %}

{% endband %}

{% renderSlots %}{% endrenderSlots %}

{% renderAttributes %}{% endrenderAttributes %}

{% renderMethods %}{% endrenderMethods %}

{% renderEvents %}{% endrenderEvents %}

{% renderCssCustomProperties %}{% endrenderCssCustomProperties %}

{% renderCssParts %}{% endrenderCssParts %}
