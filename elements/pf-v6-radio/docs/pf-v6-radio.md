{% renderOverview %}
  <fieldset role="radiogroup" aria-labelledby="overview-title">
    <legend id="overview-title">Title</legend>
    <pf-v6-radio name="title" value="mr">Mr</pf-v6-radio>
    <pf-v6-radio name="title" value="miss" checked>Miss</pf-v6-radio>
  </fieldset>
{% endrenderOverview %}

{% band header="Usage" %}
  {% htmlexample %}
  <fieldset role="radiogroup" aria-labelledby="usage-title">
    <legend id="usage-title">Title</legend>
    <pf-v6-radio name="title" value="mr">Mr</pf-v6-radio>
    <pf-v6-radio name="title" value="miss" checked>Miss</pf-v6-radio>
  </fieldset>
  {% endhtmlexample %}

  ### Radio group semantics
  Radios with the same non-empty `name` share selection and keyboard behavior.
  As with PatternFly React's `FormGroup`, provide group semantics and an
  accessible name on the containing element.

  {% htmlexample %}
  <div role="radiogroup" aria-labelledby="plan-label">
    <span id="plan-label">Plan</span>
    <pf-v6-radio name="plan-group" value="free">Free</pf-v6-radio>
    <pf-v6-radio name="plan-group" value="pro">Pro</pf-v6-radio>
  </div>
  {% endhtmlexample %}


  ### Reversed
  Use the `label-position="start"` attribute to place the label before the
  radio button.

  {% htmlexample %}
  <fieldset role="radiogroup" aria-labelledby="reversed-title">
    <legend id="reversed-title">Title</legend>
    <pf-v6-radio name="title2" value="mr" label-position="start">Mr</pf-v6-radio>
    <pf-v6-radio name="title2" value="miss" label-position="start" checked>Miss</pf-v6-radio>
  </fieldset>
  {% endhtmlexample %}


  ### With description
  Secondary text below the label. Use the `description` attribute for plain
  text, or `slot="description"` for rich content.

  {% htmlexample %}
  <fieldset role="radiogroup" aria-labelledby="description-plan">
    <legend id="description-plan">Plan</legend>
    <pf-v6-radio name="plan" value="pro" checked
                 description="Single-tenant cloud service hosted and managed by Red Hat.">
      Pro
    </pf-v6-radio>
  </fieldset>
  {% endhtmlexample %}


  ### With body
  Additional content below the description.

  {% htmlexample %}
  <fieldset role="radiogroup" aria-labelledby="body-plan">
    <legend id="body-plan">Plan</legend>
    <pf-v6-radio name="plan2" value="pro" ssr-hint-has-slotted="body" checked>
      Pro
      <div slot="body">This is where custom content goes.</div>
    </pf-v6-radio>
  </fieldset>
  {% endhtmlexample %}


  ### Standalone input
  A radio without a visible label must have an accessible name, for example
  through `accessible-label` or native label/ARIA association.

  {% htmlexample %}
  <fieldset role="radiogroup" aria-labelledby="standalone-title">
    <legend id="standalone-title">Standalone</legend>
    <pf-v6-radio name="standalone" accessible-label="Standalone input"></pf-v6-radio>
  </fieldset>
  {% endhtmlexample %}


  ### Disabled

  {% htmlexample %}
  <fieldset role="radiogroup" aria-labelledby="disabled-title">
    <legend id="disabled-title">Disabled</legend>
    <pf-v6-radio name="disabled" disabled>Disabled radio example</pf-v6-radio>
    <pf-v6-radio name="disabled" disabled checked>Disabled and checked radio example</pf-v6-radio>
  </fieldset>
  {% endhtmlexample %}

  ### Accessible naming

  Native, non-empty `aria-labelledby` and `aria-label` values override the
  internal label. `accessible-label` supplies a fallback for controls without
  visible text. Removing a native naming attribute restores the fallback.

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
               description="Select an available plan.">Unavailable plan</pf-v6-radio>
  {% endhtmlexample %}

{% endband %}

{% renderSlots %}{% endrenderSlots %}

{% renderAttributes %}{% endrenderAttributes %}

{% renderMethods %}{% endrenderMethods %}

{% renderEvents %}{% endrenderEvents %}

{% renderCssCustomProperties %}{% endrenderCssCustomProperties %}

{% renderCssParts %}{% endrenderCssParts %}
