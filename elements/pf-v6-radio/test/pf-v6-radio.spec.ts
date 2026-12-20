import type { A11yTreeSnapshot } from '@patternfly/pfe-tools/test/a11y-snapshot.js';
import { expect, html, nextFrame } from '@open-wc/testing';
import { createFixture } from '@patternfly/pfe-tools/test/create-fixture.js';
import { a11ySnapshot } from '@patternfly/pfe-tools/test/a11y-snapshot.js';
import { sendKeys } from '@web/test-runner-commands';
import { nothing } from 'lit';

import { PfV6Radio } from '@patternfly/elements/pf-v6-radio/pf-v6-radio.js';

function fixtures(): Promise<HTMLElement> {
  return createFixture<HTMLElement>(html`
    <div>
      <fieldset>
        <legend>Group</legend>
        <pf-v6-radio id="first" name="group" value="first">First</pf-v6-radio>
        <pf-v6-radio id="second" name="group" value="second">Second</pf-v6-radio>
        <pf-v6-radio id="third" name="group" value="third">Third</pf-v6-radio>
      </fieldset>
    </div>
  `);
}

describe('<pf-v6-radio>', function() {
  it('imperatively instantiates', function() {
    expect(document.createElement('pf-v6-radio')).to.be.an.instanceof(PfV6Radio);
  });

  describe('simply instantiating', function() {
    let element: PfV6Radio;
    let snapshot: A11yTreeSnapshot;
    beforeEach(async function() {
      element = await createFixture<PfV6Radio>(html`
        <pf-v6-radio accessible-label="Test"></pf-v6-radio>
      `);
      snapshot = await a11ySnapshot({ selector: 'pf-v6-radio' });
    });

    it('should upgrade', function() {
      const klass = customElements.get('pf-v6-radio');
      expect(element)
          .to.be.an.instanceOf(klass)
          .and
          .to.be.an.instanceOf(PfV6Radio);
    });

    it('has accessible role', function() {
      expect(snapshot.role).to.equal('radio');
    });

    it('has accessible name', function() {
      expect(snapshot.name).to.equal('Test');
    });

    it('is not checked by default', function() {
      expect(snapshot.checked).to.be.false;
    });
  });

  describe('without a name', function() {
    let first: PfV6Radio;
    let second: PfV6Radio;
    beforeEach(async function() {
      const container = await createFixture<HTMLElement>(html`
        <div>
          <pf-v6-radio id="unnamed-first">First</pf-v6-radio>
          <pf-v6-radio id="unnamed-second" name="">Second</pf-v6-radio>
        </div>
      `);
      first = container.querySelector('#unnamed-first')!;
      second = container.querySelector('#unnamed-second')!;
      await first.updateComplete;
      await second.updateComplete;
    });

    it('keeps each radio independently tabbable', function() {
      expect(first.tabIndex).to.equal(0);
      expect(second.tabIndex).to.equal(0);
    });

    it('allows both radios to be checked independently', async function() {
      first.click();
      second.click();
      await first.updateComplete;
      await second.updateComplete;
      expect(first.checked).to.be.true;
      expect(second.checked).to.be.true;
    });
  });

  describe('label-position', function() {
    let element: PfV6Radio;
    beforeEach(async function() {
      element = await createFixture<PfV6Radio>(html`
        <pf-v6-radio accessible-label="Position test">Label</pf-v6-radio>
      `);
      await element.updateComplete;
    });

    it('defaults to the end position without adding an attribute', function() {
      expect(element.labelPosition).to.be.undefined;
      expect(element.hasAttribute('label-position')).to.be.false;
    });

    it('reflects an explicitly set position', async function() {
      element.labelPosition = 'start';
      await element.updateComplete;
      expect(element.getAttribute('label-position')).to.equal('start');
    });

    it('normalizes enum attribute values for the property', async function() {
      element.setAttribute('label-position', 'START');
      await element.updateComplete;
      expect(element.labelPosition).to.equal('start');
      expect(element.getAttribute('label-position')).to.equal('START');
    });
  });

  describe('with slotted label text', function() {
    let element: PfV6Radio;
    let snapshot: A11yTreeSnapshot;
    beforeEach(async function() {
      element = await createFixture<PfV6Radio>(html`
        <pf-v6-radio>Wi-Fi</pf-v6-radio>
      `);
      await element.updateComplete;
      snapshot = await a11ySnapshot({ selector: 'pf-v6-radio' });
    });

    it('renders the label text', function() {
      expect(element.textContent?.trim()).to.equal('Wi-Fi');
    });

    it('displays the label in the accessibility tree', function() {
      expect(snapshot.name).to.equal('Wi-Fi');
    });
  });

  describe('an explicit empty default-slot name', function() {
    let radio: PfV6Radio;
    let label: HTMLSpanElement;
    let snapshot: A11yTreeSnapshot;
    beforeEach(async function() {
      radio = await createFixture<PfV6Radio>(html`
        <pf-v6-radio id="explicit-default-slot" description="Secondary text">
          <span slot="">Choice</span>
        </pf-v6-radio>
      `);
      label = radio.querySelector('span')!;
      snapshot = await a11ySnapshot({ selector: '#explicit-default-slot' });
    });

    it('keeps the visible label displayed', function() {
      expect(label.getClientRects().length).to.be.greaterThan(0);
    });

    it('uses the label, not the description, as its accessible name', function() {
      expect(snapshot.name).to.equal('Choice');
      expect(snapshot.description).to.equal('Secondary text');
    });

    describe('moving the label to a named slot and back', function() {
      beforeEach(async function() {
        radio.setAttribute('aria-label', 'Temporary name');
        label.slot = 'description';
        await nextFrame();
        label.slot = '';
        radio.removeAttribute('aria-label');
        snapshot = await a11ySnapshot({ selector: '#explicit-default-slot' });
      });

      it('restores default-slot visibility and naming', function() {
        expect(label.getClientRects().length).to.be.greaterThan(0);
        expect(snapshot.name).to.equal('Choice');
        expect(snapshot.description).to.equal('Secondary text');
      });
    });
  });

  for (const attribute of ['aria-label', 'aria-labelledby']) {
    describe(`author-provided ${attribute}`, function() {
      let radio: PfV6Radio;
      let snapshot: A11yTreeSnapshot;
      beforeEach(async function() {
        const container = await createFixture<HTMLElement>(html`
          <div>
            <span id="author-name">Author name</span>
            <pf-v6-radio id="author-radio"
                         aria-label=${attribute === 'aria-label' ? 'Author name' : nothing}
                         aria-labelledby=${attribute === 'aria-labelledby' ? 'author-name' : nothing}>
              Visible label
            </pf-v6-radio>
          </div>
        `);
        radio = container.querySelector('pf-v6-radio')!;
        snapshot = await a11ySnapshot({ selector: '#author-radio' });
      });

      it('takes precedence over the visible label', function() {
        expect(snapshot.name).to.equal('Author name');
      });

      describe('removing the author-provided name', function() {
        beforeEach(async function() {
          radio.removeAttribute(attribute);
          snapshot = await a11ySnapshot({ selector: '#author-radio' });
        });

        it('falls back to the visible label', function() {
          expect(snapshot.name).to.equal('Visible label');
        });

        describe('adding the author-provided name again', function() {
          beforeEach(async function() {
            radio.setAttribute(attribute,
              attribute === 'aria-label' ? 'Author name' : 'author-name');
            snapshot = await a11ySnapshot({ selector: '#author-radio' });
          });

          it('restores the author-provided name', function() {
            expect(snapshot.name).to.equal('Author name');
          });
        });
      });
    });
  }

  describe('native ARIA names and accessible-label together', function() {
    let radio: PfV6Radio;
    let snapshot: A11yTreeSnapshot;
    beforeEach(async function() {
      radio = await createFixture<PfV6Radio>(html`
        <pf-v6-radio id="custom-name" accessible-label="Unlabelled fallback" aria-label="Author name">
          Visible label
        </pf-v6-radio>
      `);
      snapshot = await a11ySnapshot({ selector: '#custom-name' });
    });

    it('uses the native ARIA name first', function() {
      expect(snapshot.name).to.equal('Author name');
    });

    describe('clearing the native ARIA name', function() {
      beforeEach(async function() {
        radio.removeAttribute('aria-label');
        snapshot = await a11ySnapshot({ selector: '#custom-name' });
      });

      it('falls back to the visible label rather than accessible-label', function() {
        expect(snapshot.name).to.equal('Visible label');
      });
    });

    describe('removing the visible label', function() {
      beforeEach(async function() {
        radio.removeAttribute('aria-label');
        radio.textContent = '';
        await nextFrame();
        await radio.updateComplete;
        snapshot = await a11ySnapshot({ selector: '#custom-name' });
      });

      it('names the control with accessible-label', function() {
        expect(snapshot.name).to.equal('Unlabelled fallback');
      });
    });
  });

  describe('author-provided descriptions', function() {
    let radio: PfV6Radio;
    let snapshot: A11yTreeSnapshot;
    beforeEach(async function() {
      const container = await createFixture<HTMLElement>(html`
        <div>
          <span id="author-description">Author description</span>
          <pf-v6-radio id="author-description-radio"
                       description="Internal description"
                       aria-describedby="author-description">Choice</pf-v6-radio>
        </div>
      `);
      radio = container.querySelector('pf-v6-radio')!;
      snapshot = await a11ySnapshot({ selector: '#author-description-radio' });
    });

    it('lets the author description win without taking over the attribute', function() {
      expect(snapshot.description).to.equal('Author description');
      expect(radio.getAttribute('aria-describedby')).to.equal('author-description');
    });

    describe('removing the author description reference', function() {
      beforeEach(async function() {
        radio.removeAttribute('aria-describedby');
        snapshot = await a11ySnapshot({ selector: '#author-description-radio' });
      });

      it('restores the internal description', function() {
        expect(snapshot.description).to.equal('Internal description');
      });
    });
  });

  describe('empty naming attributes', function() {
    let snapshot: A11yTreeSnapshot;
    beforeEach(async function() {
      const radio = await createFixture<PfV6Radio>(html`
        <pf-v6-radio id="empty-name" accessible-label=" ">
          <span>Plan <img alt="Pro"></span>
        </pf-v6-radio>
      `);
      radio.setAttribute('aria-label', '');
      radio.setAttribute('aria-labelledby', '');
      snapshot = await a11ySnapshot({ selector: '#empty-name' });
    });

    it('retains the visible label and its text alternatives', function() {
      expect(snapshot.name).to.equal('Plan Pro');
    });
  });

  describe('with description and body content', function() {
    let snapshot: A11yTreeSnapshot;
    beforeEach(async function() {
      await createFixture<PfV6Radio>(html`
        <pf-v6-radio id="radio-with-description"
                     name="plan"
                     value="pro"
                     description="Hosted and managed by Red Hat.">
          Pro
          <div slot="body">Custom body content here.</div>
        </pf-v6-radio>
      `);
      snapshot = await a11ySnapshot({ selector: '#radio-with-description' });
    });

    it('uses only the label as its accessible name', function() {
      expect(snapshot.role).to.equal('radio');
      expect(snapshot.name).to.equal('Pro');
    });

    it('associates the description without including body text', function() {
      expect(snapshot.description).to.equal('Hosted and managed by Red Hat.');
    });
  });

  describe('slotted description precedence and updates', function() {
    let radio: PfV6Radio;
    let description: HTMLElement;
    let snapshot: A11yTreeSnapshot;
    beforeEach(async function() {
      radio = await createFixture<PfV6Radio>(html`
        <pf-v6-radio id="slotted-description" description="Attribute fallback">
          Plan
          <span slot="description">Rich description</span>
        </pf-v6-radio>
      `);
      description = radio.querySelector('span')!;
      snapshot = await a11ySnapshot({ selector: '#slotted-description' });
    });

    it('prefers the slot to the attribute', function() {
      expect(snapshot.name).to.equal('Plan');
      expect(snapshot.description).to.equal('Rich description');
    });

    describe('editing text in place', function() {
      beforeEach(async function() {
        description.firstChild!.textContent = 'Updated description';
        await nextFrame();
        snapshot = await a11ySnapshot({ selector: '#slotted-description' });
      });

      it('updates the accessible description', function() {
        expect(snapshot.description).to.equal('Updated description');
      });
    });

    describe('removing the slotted description', function() {
      beforeEach(async function() {
        description.remove();
        await nextFrame();
        snapshot = await a11ySnapshot({ selector: '#slotted-description' });
      });

      it('restores the attribute fallback', function() {
        expect(snapshot.description).to.equal('Attribute fallback');
      });
    });
  });

  describe('editing label text in place', function() {
    let radio: PfV6Radio;
    let snapshot: A11yTreeSnapshot;
    beforeEach(async function() {
      radio = await createFixture<PfV6Radio>(html`
        <pf-v6-radio id="dynamic-label"><span>Original</span></pf-v6-radio>
      `);
      radio.querySelector('span')!.firstChild!.textContent = 'Updated';
      await nextFrame();
      snapshot = await a11ySnapshot({ selector: '#dynamic-label' });
    });

    it('updates the accessible name', function() {
      expect(snapshot.name).to.equal('Updated');
    });
  });

  describe('rich label text alternatives', function() {
    let snapshot: A11yTreeSnapshot;
    beforeEach(async function() {
      await createFixture<PfV6Radio>(html`
        <pf-v6-radio id="rich-label" description="Not part of the label">
          <span>Plan <img alt="Pro"></span>
        </pf-v6-radio>
      `);
      snapshot = await a11ySnapshot({ selector: '#rich-label' });
    });

    it('retains text alternatives without including the description in the name', function() {
      expect(snapshot.name).to.equal('Plan Pro');
      expect(snapshot.description).to.equal('Not part of the label');
    });
  });

  for (const attribute of ['alt', 'aria-hidden']) {
    describe(`editing a label image's ${attribute}`, function() {
      let snapshot: A11yTreeSnapshot;
      beforeEach(async function() {
        const radio = await createFixture<PfV6Radio>(html`
          <pf-v6-radio id="updated-image"><span>Plan <img alt="Pro"></span></pf-v6-radio>
        `);
        radio.querySelector('img')!.setAttribute(attribute, attribute === 'alt' ? 'Plus' : 'true');
        await nextFrame();
        snapshot = await a11ySnapshot({ selector: '#updated-image' });
      });

      it('refreshes the accessible name without a radio property change', function() {
        expect(snapshot.name.trim()).to.equal(attribute === 'alt' ? 'Plan Plus' : 'Plan');
      });
    });
  }

  describe('invalid state', function() {
    let radio: PfV6Radio;
    beforeEach(async function() {
      radio = await createFixture<PfV6Radio>(html`
        <pf-v6-radio invalid>Unavailable plan</pf-v6-radio>
      `);
    });

    it('accepts the invalid attribute', function() {
      expect(radio.invalid).to.be.true;
    });

    describe('clearing the invalid property', function() {
      beforeEach(async function() {
        radio.invalid = false;
        await radio.updateComplete;
      });

      it('removes the invalid attribute', function() {
        expect(radio.hasAttribute('invalid')).to.be.false;
      });
    });
  });

  describe('with external label', function() {
    let element: PfV6Radio;
    let snapshot: A11yTreeSnapshot;
    beforeEach(async function() {
      const container = await createFixture<HTMLElement>(html`
        <div>
          <pf-v6-radio id="radio"
                       description="Additional description">
            <div slot="body">Additional body content</div>
          </pf-v6-radio>
          <label for="radio">Dark Mode</label>
        </div>
      `);
      element = container.querySelector('pf-v6-radio')!;
      snapshot = await a11ySnapshot({ selector: '#radio' });
    });

    it('is accessible', function() {
      expect(snapshot.role).to.equal('radio');
      expect(snapshot.name).to.equal('Dark Mode');
    });

    describe('clicking the label', function() {
      beforeEach(async function() {
        const label = element.parentElement!.querySelector('label')!;
        label.click();
        await element.updateComplete;
        await nextFrame();
        snapshot = await a11ySnapshot({ selector: '#radio' });
      });

      it('checks the radio', function() {
        expect(element.checked).to.be.true;
        expect(snapshot.checked).to.be.true;
      });
    });
  });

  describe('with external label and accessible-label', function() {
    let snapshot: A11yTreeSnapshot;
    beforeEach(async function() {
      await createFixture<HTMLElement>(html`
        <div>
          <pf-v6-radio id="external-fallback"
                       accessible-label="Fallback name"></pf-v6-radio>
          <label for="external-fallback">Visible external label</label>
        </div>
      `);
      snapshot = await a11ySnapshot({ selector: '#external-fallback' });
    });

    it('uses the visible external label before accessible-label', function() {
      expect(snapshot.name).to.equal('Visible external label');
    });
  });

  describe('external label updates', function() {
    let container: HTMLElement;
    let radio: PfV6Radio;
    let label: HTMLLabelElement;
    let snapshot: A11yTreeSnapshot;
    beforeEach(async function() {
      container = await createFixture<HTMLElement>(html`
        <div>
          <pf-v6-radio id="observed-label" accessible-label="Fallback"></pf-v6-radio>
          <label for="observed-label">Original</label>
        </div>
      `);
      radio = container.querySelector('pf-v6-radio')!;
      label = container.querySelector('label')!;
    });

    describe('editing label text', function() {
      beforeEach(async function() {
        label.firstChild!.textContent = 'Updated';
        await nextFrame();
        snapshot = await a11ySnapshot({ selector: '#observed-label' });
      });

      it('refreshes the copied accessible name', function() {
        expect(snapshot.name).to.equal('Updated');
      });
    });

    for (const change of ['for', 'id', 'remove']) {
      describe(`changing the label association through ${change}`, function() {
        beforeEach(async function() {
          if (change === 'for') {
            label.htmlFor = 'another-radio';
          } else if (change === 'id') {
            radio.id = 'another-radio';
          } else {
            label.remove();
          }
          await nextFrame();
          snapshot = await a11ySnapshot({ selector: 'pf-v6-radio' });
        });

        it('falls back when the external label no longer applies', function() {
          expect(snapshot.name).to.equal('Fallback');
        });
      });
    }

    describe('adding a new associated label', function() {
      beforeEach(async function() {
        label.remove();
        await nextFrame();
        const replacement = document.createElement('label');
        replacement.htmlFor = radio.id;
        replacement.textContent = 'Replacement';
        container.append(replacement);
        await nextFrame();
        snapshot = await a11ySnapshot({ selector: '#observed-label' });
      });

      it('uses the new external label without a radio property change', function() {
        expect(snapshot.name).to.equal('Replacement');
      });
    });

    describe('retargeting a previously unrelated label', function() {
      beforeEach(async function() {
        label.htmlFor = 'unrelated-radio';
        const replacement = document.createElement('label');
        replacement.htmlFor = 'another-radio';
        replacement.textContent = 'Newly associated';
        container.append(replacement);
        await nextFrame();
        replacement.htmlFor = radio.id;
        await nextFrame();
        snapshot = await a11ySnapshot({ selector: '#observed-label' });
      });

      it('finds the newly associated label', function() {
        expect(snapshot.name).to.equal('Newly associated');
      });
    });

    describe('an author-provided accessible name', function() {
      beforeEach(async function() {
        radio.setAttribute('aria-label', 'Author name');
        await radio.updateComplete;
        label.textContent = 'Updated external name';
        await nextFrame();
        snapshot = await a11ySnapshot({ selector: '#observed-label' });
      });

      it('retains author precedence when the external label changes', function() {
        expect(snapshot.name).to.equal('Author name');
      });
    });

    describe('reconnecting the radio', function() {
      beforeEach(async function() {
        radio.remove();
        label.textContent = 'While disconnected';
        container.prepend(radio);
        await nextFrame();
        label.textContent = 'After reconnecting';
        await nextFrame();
        snapshot = await a11ySnapshot({ selector: '#observed-label' });
      });

      it('resumes observing its external label', function() {
        expect(snapshot.name).to.equal('After reconnecting');
      });
    });
  });

  describe('a wrapping external label without slotted label text', function() {
    let snapshot: A11yTreeSnapshot;
    beforeEach(async function() {
      const label = await createFixture<HTMLLabelElement>(html`
        <label>Wrapped name<pf-v6-radio id="wrapped-name"></pf-v6-radio></label>
      `);
      label.firstChild!.textContent = 'Updated wrapped name';
      await nextFrame();
      snapshot = await a11ySnapshot({ selector: '#wrapped-name' });
    });

    it('does not copy the radio name back into its own external label', function() {
      expect(snapshot.name).to.equal('Updated wrapped name');
    });
  });

  describe('in a group', function() {
    let first: PfV6Radio;
    let second: PfV6Radio;
    let third: PfV6Radio;

    beforeEach(async function() {
      const container = await fixtures();
      first = container.querySelector('#first')!;
      second = container.querySelector('#second')!;
      third = container.querySelector('#third')!;
      await first.updateComplete;
      await second.updateComplete;
      await third.updateComplete;
    });

    it('renders a radio for each element', async function() {
      const snapshots = await Promise.all([
        a11ySnapshot({ selector: '#first' }),
        a11ySnapshot({ selector: '#second' }),
        a11ySnapshot({ selector: '#third' }),
      ]);
      for (const snapshot of snapshots) {
        expect(snapshot.role).to.equal('radio');
      }
    });

    describe('when one radio is checked', function() {
      beforeEach(async function() {
        second.checked = true;
        await second.updateComplete;
      });

      it('unchecks the other radios', function() {
        expect(first.checked).to.be.false;
        expect(third.checked).to.be.false;
      });

      it('gives the checked radio tabindex 0', function() {
        expect(second.tabIndex).to.equal(0);
        expect(first.tabIndex).to.equal(-1);
        expect(third.tabIndex).to.equal(-1);
      });
    });

    describe('when none is checked', function() {
      it('gives the first radio tabindex 0', function() {
        expect(first.tabIndex).to.equal(0);
        expect(second.tabIndex).to.equal(-1);
        expect(third.tabIndex).to.equal(-1);
      });
    });

    describe('when the first radio is removed', function() {
      beforeEach(async function() {
        first.remove();
        await nextFrame();
      });

      it('keeps the remaining radio in the tab order', function() {
        expect(second.tabIndex).to.equal(0);
        expect(third.tabIndex).to.equal(-1);
      });
    });

    describe('clicking a radio', function() {
      let changeCount: number;
      beforeEach(async function() {
        changeCount = 0;
        second.addEventListener('change', () => changeCount++);
        second.click();
        await second.updateComplete;
      });

      it('checks it', function() {
        expect(second.checked).to.be.true;
      });

      it('unchecks the others', function() {
        expect(first.checked).to.be.false;
      });

      it('fires a single change event', function() {
        expect(changeCount).to.equal(1);
      });

      describe('clicking the checked radio again', function() {
        beforeEach(async function() {
          second.click();
          await second.updateComplete;
        });

        it('does not uncheck it', function() {
          expect(second.checked).to.be.true;
        });

        it('does not fire another change event', function() {
          expect(changeCount).to.equal(1);
        });
      });
    });

    describe('keyboard interaction', function() {
      describe('pressing ArrowDown', function() {
        beforeEach(async function() {
          first.focus();
          await sendKeys({ press: 'ArrowDown' });
          await second.updateComplete;
        });

        it('checks and focuses the next radio', function() {
          expect(document.activeElement).to.equal(second);
          expect(second.checked).to.be.true;
        });

        it('unchecks the previous radio', function() {
          expect(first.checked).to.be.false;
        });
      });

      describe('pressing ArrowUp from the first radio', function() {
        beforeEach(async function() {
          first.focus();
          await sendKeys({ press: 'ArrowUp' });
          await third.updateComplete;
        });

        it('wraps to check and focus the last radio', function() {
          expect(document.activeElement).to.equal(third);
          expect(third.checked).to.be.true;
        });
      });

      describe('pressing ArrowRight', function() {
        beforeEach(async function() {
          first.focus();
          await sendKeys({ press: 'ArrowRight' });
          await second.updateComplete;
        });

        it('checks and focuses the next radio in left-to-right direction', function() {
          expect(document.activeElement).to.equal(second);
          expect(second.checked).to.be.true;
          expect(first.checked).to.be.false;
        });
      });

      describe('pressing ArrowLeft from the first radio', function() {
        beforeEach(async function() {
          first.focus();
          await sendKeys({ press: 'ArrowLeft' });
          await third.updateComplete;
        });

        it('wraps to check and focus the last radio in left-to-right direction', function() {
          expect(document.activeElement).to.equal(third);
          expect(third.checked).to.be.true;
        });
      });

      describe('in a right-to-left group', function() {
        beforeEach(function() {
          first.closest('fieldset')!.setAttribute('dir', 'rtl');
        });

        describe('pressing ArrowRight', function() {
          beforeEach(async function() {
            first.focus();
            await sendKeys({ press: 'ArrowRight' });
            await third.updateComplete;
          });

          it('checks and focuses the previous radio in right-to-left direction', function() {
            expect(document.activeElement).to.equal(third);
            expect(third.checked).to.be.true;
            expect(first.checked).to.be.false;
          });
        });

        describe('pressing ArrowLeft', function() {
          beforeEach(async function() {
            first.focus();
            await sendKeys({ press: 'ArrowLeft' });
            await second.updateComplete;
          });

          it('checks and focuses the next radio in right-to-left direction', function() {
            expect(document.activeElement).to.equal(second);
            expect(second.checked).to.be.true;
            expect(first.checked).to.be.false;
          });
        });
      });

      describe('pressing Space', function() {
        beforeEach(async function() {
          second.focus();
          await sendKeys({ press: ' ' });
          await second.updateComplete;
        });

        it('checks the focused radio', function() {
          expect(second.checked).to.be.true;
        });
      });
    });

    describe('when disabled', function() {
      let snapshot: A11yTreeSnapshot;
      beforeEach(async function() {
        first.disabled = true;
        await first.updateComplete;
        snapshot = await a11ySnapshot({ selector: '#first' });
      });

      it('reports disabled in accessibility tree', function() {
        expect(snapshot.disabled).to.be.true;
      });

      it('does not check when clicked', async function() {
        first.click();
        await first.updateComplete;
        expect(first.checked).to.be.false;
      });

      describe('when disabled and checked', function() {
        beforeEach(async function() {
          first.checked = true;
          await first.updateComplete;
          await second.updateComplete;
        });

        it('gives the first enabled radio tabindex 0', function() {
          expect(first.tabIndex).to.equal(-1);
          expect(second.tabIndex).to.equal(0);
        });
      });
    });

    describe('preventing default on the change event', function() {
      beforeEach(async function() {
        second.checked = true;
        await second.updateComplete;
        first.addEventListener('change', e => e.preventDefault());
        first.click();
        await first.updateComplete;
      });

      it('reverts the checked state', function() {
        expect(first.checked).to.be.false;
        expect(second.checked).to.be.true;
      });
    });
  });

  describe('authored tabindex in a radio group', function() {
    let first: PfV6Radio;
    let second: PfV6Radio;
    beforeEach(async function() {
      const container = await createFixture<HTMLElement>(html`
        <div>
          <pf-v6-radio name="tab-policy" tabindex="-1" checked>First</pf-v6-radio>
          <pf-v6-radio name="tab-policy">Second</pf-v6-radio>
        </div>
      `);
      [first, second] = [...container.querySelectorAll('pf-v6-radio')];
      await nextFrame();
    });

    it('keeps an explicitly negative member out of the sequential tab order', function() {
      expect(first.tabIndex).to.equal(-1);
      expect(second.tabIndex).to.equal(0);
    });

    describe('arrowing to the excluded member', function() {
      beforeEach(async function() {
        second.focus();
        await sendKeys({ press: 'ArrowUp' });
        await nextFrame();
      });

      it('allows arrow focus without making the member a tab stop', function() {
        expect(document.activeElement).to.equal(first);
        expect(first.checked).to.be.true;
        expect(first.tabIndex).to.equal(-1);
        expect(second.tabIndex).to.equal(0);
      });
    });

    describe('removing the authored exclusion', function() {
      beforeEach(async function() {
        first.removeAttribute('tabindex');
        await nextFrame();
      });

      it('restores ordinary group tabbing', function() {
        expect(first.tabIndex).to.equal(0);
        expect(second.tabIndex).to.equal(-1);
      });

      describe('authoring -1 on a member already assigned -1 by the component', function() {
        beforeEach(async function() {
          second.tabIndex = -1;
          second.checked = true;
          await nextFrame();
        });

        it('distinguishes the author request from the generated value', function() {
          expect(second.tabIndex).to.equal(-1);
          expect(first.tabIndex).to.equal(0);
        });
      });
    });
  });

  for (const exclusion of ['hidden', 'inert', 'visibility'] as const) {
    describe(`a group member under a ${exclusion} ancestor`, function() {
      let form: HTMLFormElement;
      let wrapper: HTMLDivElement;
      let first: PfV6Radio;
      let second: PfV6Radio;
      let third: PfV6Radio;
      beforeEach(async function() {
        form = await createFixture<HTMLFormElement>(html`
          <form>
            <div id="excluded-wrapper">
              <pf-v6-radio name="visibility-group" value="first">First</pf-v6-radio>
            </div>
            <pf-v6-radio name="visibility-group" value="second">Second</pf-v6-radio>
            <pf-v6-radio name="visibility-group" value="third">Third</pf-v6-radio>
          </form>
        `);
        wrapper = form.querySelector('#excluded-wrapper')!;
        [first, second, third] = [...form.querySelectorAll('pf-v6-radio')];
        if (exclusion === 'visibility') {
          wrapper.style.visibility = 'hidden';
        } else {
          wrapper.setAttribute(exclusion, '');
        }
        await nextFrame();
        await nextFrame();
      });

      it('assigns the Tab entry point to a visible, interactive member', function() {
        expect(first.tabIndex).to.equal(-1);
        expect(second.tabIndex).to.equal(0);
        expect(third.tabIndex).to.equal(-1);
      });

      describe('pressing ArrowUp from the first visible option', function() {
        beforeEach(async function() {
          second.focus();
          await sendKeys({ press: 'ArrowUp' });
          await nextFrame();
        });

        it('skips the excluded option and selects the last visible member', function() {
          expect(document.activeElement).to.equal(third);
          expect(third.checked).to.be.true;
          expect(first.checked).to.be.false;
        });
      });

      describe('checking the excluded member programmatically', function() {
        beforeEach(async function() {
          first.checked = true;
          await first.updateComplete;
        });

        it('preserves selection and form data without giving it the Tab stop', function() {
          expect(first.checked).to.be.true;
          expect(new FormData(form).get('visibility-group')).to.equal('first');
          expect(second.tabIndex).to.equal(0);
          expect(first.tabIndex).to.equal(-1);
        });
      });

      describe('removing the exclusion without changing radio properties', function() {
        beforeEach(async function() {
          if (exclusion === 'visibility') {
            wrapper.style.visibility = '';
          } else {
            wrapper.removeAttribute(exclusion);
          }
          await nextFrame();
          await nextFrame();
        });

        it('returns the first option to the automatic Tab entry point', function() {
          expect(first.tabIndex).to.equal(0);
          expect(second.tabIndex).to.equal(-1);
        });
      });

      describe('hiding the entire group', function() {
        beforeEach(async function() {
          form.hidden = true;
          await nextFrame();
          await nextFrame();
        });

        it('leaves no member in the sequential Tab order', function() {
          expect([first.tabIndex, second.tabIndex, third.tabIndex]).to.deep.equal([-1, -1, -1]);
        });

        describe('showing the group again', function() {
          beforeEach(async function() {
            form.hidden = false;
            await nextFrame();
            await nextFrame();
          });

          it('restores a reachable Tab entry point', function() {
            expect(first.tabIndex).to.equal(-1);
            expect(second.tabIndex).to.equal(0);
          });
        });
      });
    });
  }

  describe('a radio with its own hidden attribute', function() {
    let first: PfV6Radio;
    let second: PfV6Radio;
    beforeEach(async function() {
      const container = await createFixture<HTMLElement>(html`
        <div>
          <pf-v6-radio name="self-hidden" hidden>Hidden option</pf-v6-radio>
          <pf-v6-radio name="self-hidden">Visible option</pf-v6-radio>
        </div>
      `);
      [first, second] = [...container.querySelectorAll('pf-v6-radio')];
      await nextFrame();
    });

    it('honors native hidden styling and skips the option', function() {
      expect(first.getClientRects().length).to.equal(0);
      expect(first.tabIndex).to.equal(-1);
      expect(second.tabIndex).to.equal(0);
    });
  });

  describe('inert ancestors across a shadow boundary', function() {
    let host: HTMLElement;
    let first: PfV6Radio;
    let second: PfV6Radio;
    beforeEach(async function() {
      host = await createFixture<HTMLElement>(html`<div></div>`);
      const root = host.attachShadow({ mode: 'open' });
      root.innerHTML = `
        <pf-v6-radio name="shadow-inert">First</pf-v6-radio>
        <pf-v6-radio name="shadow-inert">Second</pf-v6-radio>
      `;
      [first, second] = [...root.querySelectorAll('pf-v6-radio')];
      await nextFrame();
      host.inert = true;
      await nextFrame();
    });

    it('removes all shadow-root members from the Tab order', function() {
      expect(first.tabIndex).to.equal(-1);
      expect(second.tabIndex).to.equal(-1);
    });

    describe('enabling the shadow host again', function() {
      beforeEach(async function() {
        host.inert = false;
        await nextFrame();
      });

      it('restores the group entry point', function() {
        expect(first.tabIndex).to.equal(0);
        expect(second.tabIndex).to.equal(-1);
      });
    });
  });

  describe('a radio assigned to an inert slot', function() {
    let slot: HTMLSlotElement;
    let first: PfV6Radio;
    let second: PfV6Radio;
    beforeEach(async function() {
      const form = await createFixture<HTMLFormElement>(html`
        <form>
          <div id="slot-host"></div>
          <pf-v6-radio name="slotted-focus">Second</pf-v6-radio>
        </form>
      `);
      const host = form.querySelector('#slot-host')!;
      const root = host.attachShadow({ mode: 'open' });
      root.innerHTML = '<slot name="choice" inert></slot>';
      host.innerHTML = '<pf-v6-radio name="slotted-focus" slot="choice">First</pf-v6-radio>';
      slot = root.querySelector('slot')!;
      [first, second] = [...form.querySelectorAll('pf-v6-radio')];
      await nextFrame();
      await nextFrame();
    });

    it('uses flat-tree ancestry, not only the light-DOM parent', function() {
      expect(first.getClientRects().length).to.be.greaterThan(0);
      expect(first.tabIndex).to.equal(-1);
      expect(second.tabIndex).to.equal(0);
    });

    describe('enabling the slot', function() {
      beforeEach(async function() {
        slot.inert = false;
        await nextFrame();
      });

      it('updates the entry point when the shadow ancestor changes', function() {
        expect(first.tabIndex).to.equal(0);
        expect(second.tabIndex).to.equal(-1);
      });
    });
  });

  describe('positive authored tabindex values', function() {
    let first: PfV6Radio;
    let second: PfV6Radio;
    beforeEach(async function() {
      const container = await createFixture<HTMLElement>(html`
        <div>
          <pf-v6-radio name="positive-tab">First</pf-v6-radio>
          <pf-v6-radio name="positive-tab">Second</pf-v6-radio>
        </div>
      `);
      [first, second] = [...container.querySelectorAll('pf-v6-radio')];
      first.tabIndex = 2;
      second.tabIndex = 3;
      await nextFrame();
    });

    it('uses the authored value only on the group entry point', function() {
      expect(first.tabIndex).to.equal(2);
      expect(second.tabIndex).to.equal(-1);
    });

    describe('selecting the other member', function() {
      beforeEach(async function() {
        second.checked = true;
        await nextFrame();
      });

      it('restores that member’s authored index rather than the generated -1', function() {
        expect(first.tabIndex).to.equal(-1);
        expect(second.tabIndex).to.equal(3);
      });
    });
  });

  for (const authored of [false, true]) {
    const context = authored ? 'with' : 'without';
    describe(`reconnecting a disabled radio ${context} authored tabindex`, function() {
      let radio: PfV6Radio;
      beforeEach(async function() {
        const container = await createFixture<HTMLElement>(html`
          <div><pf-v6-radio tabindex=${authored ? '-1' : nothing}>Choice</pf-v6-radio></div>
        `);
        radio = container.querySelector('pf-v6-radio')!;
        radio.disabled = true;
        await radio.updateComplete;
        radio.remove();
        container.append(radio);
        radio.disabled = false;
        await nextFrame();
      });

      it('restores the original tabbing policy rather than capturing generated -1', function() {
        expect(radio.tabIndex).to.equal(authored ? -1 : 0);
      });
    });
  }

  describe('change event', function() {
    let element: PfV6Radio;
    let changeCount: number;
    beforeEach(async function() {
      changeCount = 0;
      element = await createFixture<PfV6Radio>(html`
        <pf-v6-radio accessible-label="Event test"></pf-v6-radio>
      `);
      element.addEventListener('change', () => changeCount++);
    });

    describe('clicking the radio', function() {
      beforeEach(async function() {
        element.click();
        await element.updateComplete;
      });

      it('fires change event', function() {
        expect(changeCount).to.equal(1);
      });
    });

    describe('clicking a disabled radio', function() {
      beforeEach(async function() {
        element.disabled = true;
        element.click();
        await element.updateComplete;
      });

      it('does not fire change event', function() {
        expect(changeCount).to.equal(0);
      });
    });
  });

  describe('focus observation after reconnection', function() {
    let first: PfV6Radio;
    let second: PfV6Radio;
    beforeEach(async function() {
      const form = await createFixture<HTMLFormElement>(html`
        <form>
          <div id="reconnected-wrapper">
            <pf-v6-radio name="reconnected" checked>First</pf-v6-radio>
          </div>
          <pf-v6-radio name="reconnected">Second</pf-v6-radio>
        </form>
      `);
      [first, second] = [...form.querySelectorAll('pf-v6-radio')];
      const wrapper = form.querySelector<HTMLElement>('#reconnected-wrapper')!;
      first.remove();
      wrapper.append(first);
      await nextFrame();
      wrapper.inert = true;
      await nextFrame();
      await nextFrame();
    });

    it('resumes observing ancestors and keeps an available entry point', function() {
      expect(first.tabIndex).to.equal(-1);
      expect(second.tabIndex).to.equal(0);
      expect(first.checked).to.be.true;
    });
  });

  describe('form association', function() {
    let form: HTMLFormElement;
    let first: PfV6Radio;
    let second: PfV6Radio;
    let submitData: FormData | null;
    beforeEach(async function() {
      submitData = null;
      const container = await createFixture<HTMLElement>(html`
        <form>
          <fieldset>
            <legend>Plan</legend>
            <pf-v6-radio name="plan" value="free">Free</pf-v6-radio>
            <pf-v6-radio name="plan" value="pro" checked>Pro</pf-v6-radio>
          </fieldset>
          <button type="submit">Submit</button>
        </form>
      `);
      form = container as HTMLFormElement;
      first = form.querySelectorAll('pf-v6-radio')[0]!;
      second = form.querySelectorAll('pf-v6-radio')[1]!;
      await first.updateComplete;
      await second.updateComplete;
      form.addEventListener('submit', function(e) {
        e.preventDefault();
        submitData = new FormData(form);
      });
    });

    describe('submitting', function() {
      beforeEach(function() {
        form.requestSubmit();
      });

      it('includes only the checked radio value', function() {
        expect(submitData!.get('plan')).to.equal('pro');
      });
    });

    describe('checking another radio then submitting', function() {
      beforeEach(async function() {
        first.click();
        await first.updateComplete;
        form.requestSubmit();
      });

      it('includes the newly checked value', function() {
        expect(submitData!.get('plan')).to.equal('free');
      });
    });

    describe('reading form data inside change', function() {
      let data: FormData;
      beforeEach(function() {
        first.addEventListener('change', function() {
          data = new FormData(form);
        });
        first.click();
      });

      it('has only the newly selected value before rendering', function() {
        expect(data.getAll('plan')).to.deep.equal(['free']);
      });
    });

    describe('resetting the form', function() {
      beforeEach(async function() {
        first.click();
        await first.updateComplete;
        form.reset();
        await second.updateComplete;
        await nextFrame();
      });

      it('restores the initial checked state', function() {
        expect(second.checked).to.be.true;
        expect(first.checked).to.be.false;
      });
    });

    describe('moving the checked radio after user selection', function() {
      beforeEach(async function() {
        first.click();
        await first.updateComplete;
        first.parentElement!.append(first);
        await first.updateComplete;
        form.reset();
        await nextFrame();
      });

      it('keeps the original reset baseline', function() {
        expect(first.checked).to.be.false;
        expect(second.checked).to.be.true;
      });
    });
  });

  describe('browser form-state restoration', function() {
    let form: HTMLFormElement;
    let first: PfV6Radio;
    let second: PfV6Radio;
    let changes: number;
    beforeEach(async function() {
      form = await createFixture<HTMLFormElement>(html`
        <form>
          <pf-v6-radio name="restored" value="free">Free</pf-v6-radio>
          <pf-v6-radio name="restored" value="pro" checked>Pro</pf-v6-radio>
        </form>
      `);
      [first, second] = [...form.querySelectorAll('pf-v6-radio')];
      changes = 0;
      form.addEventListener('change', () => changes++);
      first.formStateRestoreCallback('checked', 'restore');
      second.formStateRestoreCallback('unchecked', 'restore');
      await nextFrame();
    });

    it('restores a mutually exclusive selection and native form value', function() {
      expect(first.checked).to.be.true;
      expect(second.checked).to.be.false;
      expect(new FormData(form).getAll('restored')).to.deep.equal(['free']);
    });

    it('does not emit user change events', function() {
      expect(changes).to.equal(0);
    });

    describe('resetting after restoration', function() {
      beforeEach(async function() {
        form.reset();
        await nextFrame();
      });

      it('still restores the first-connection defaults', function() {
        expect(first.checked).to.be.false;
        expect(second.checked).to.be.true;
      });
    });

    describe('browser autocomplete restoration', function() {
      beforeEach(function() {
        first.formStateRestoreCallback('unchecked', 'autocomplete');
        second.formStateRestoreCallback('checked', 'autocomplete');
      });

      it('uses the same exclusive selection and form-value rules', function() {
        expect(first.checked).to.be.false;
        expect(second.checked).to.be.true;
        expect(new FormData(form).getAll('restored')).to.deep.equal(['pro']);
      });
    });

    describe('restoring while disabled', function() {
      beforeEach(async function() {
        first.disabled = true;
        await first.updateComplete;
        first.formStateRestoreCallback('checked', 'restore');
      });

      it('keeps selection separate from successful form submission', function() {
        expect(first.checked).to.be.true;
        expect(new FormData(form).has('restored')).to.be.false;
      });

      describe('enabling the restored radio', function() {
        beforeEach(async function() {
          first.disabled = false;
          await first.updateComplete;
        });

        it('submits the preserved selection', function() {
          expect(new FormData(form).getAll('restored')).to.deep.equal(['free']);
        });
      });
    });

    describe('ignoring malformed restoration state', function() {
      beforeEach(function() {
        first.formStateRestoreCallback(new FormData(), 'restore');
        first.formStateRestoreCallback('unexpected', 'restore');
      });

      it('does not corrupt the current selection', function() {
        expect(first.checked).to.be.true;
        expect(second.checked).to.be.false;
      });
    });
  });

  describe('group boundaries', function() {
    let container: HTMLElement;
    let first: PfV6Radio;
    let second: PfV6Radio;
    beforeEach(async function() {
      container = await createFixture<HTMLElement>(html`
        <div>
          <form id="form-a">
            <pf-v6-radio name="plan" value="a" checked>A</pf-v6-radio>
          </form>
          <form id="form-b">
            <pf-v6-radio name="plan" value="b" checked>B</pf-v6-radio>
          </form>
        </div>
      `);
      [first, second] = [...container.querySelectorAll('pf-v6-radio')];
      await nextFrame();
    });

    it('allows the same name to be selected in different forms', function() {
      expect(first.checked).to.be.true;
      expect(second.checked).to.be.true;
      expect(first.tabIndex).to.equal(0);
      expect(second.tabIndex).to.equal(0);
    });

    describe('changing the form owner explicitly', function() {
      beforeEach(async function() {
        second.setAttribute('form', 'form-a');
        await nextFrame();
      });

      it('unchecks its new form peer', function() {
        expect(first.checked).to.be.false;
        expect(second.checked).to.be.true;
        expect(second.form).to.equal(first.form);
      });
    });
  });

  describe('renaming a checked radio', function() {
    let first: PfV6Radio;
    let second: PfV6Radio;
    beforeEach(async function() {
      const container = await createFixture<HTMLElement>(html`
        <div>
          <pf-v6-radio name="old" checked>First</pf-v6-radio>
          <pf-v6-radio name="new" checked>Second</pf-v6-radio>
        </div>
      `);
      [first, second] = [...container.querySelectorAll('pf-v6-radio')];
      first.name = 'new';
      await first.updateComplete;
      await second.updateComplete;
    });

    it('enforces mutual exclusion in its new group', function() {
      expect(first.checked).to.be.true;
      expect(second.checked).to.be.false;
      expect(first.getAttribute('name')).to.equal('new');
    });
  });

  for (const source of ['property', 'attribute']) {
    describe(`synchronous ${source} name changes`, function() {
      let form: HTMLFormElement;
      let first: PfV6Radio;
      let second: PfV6Radio;
      let submitted: string[];
      beforeEach(async function() {
        form = await createFixture<HTMLFormElement>(html`
          <form>
            <pf-v6-radio name="old" value="first" checked>First</pf-v6-radio>
            <pf-v6-radio name="new" value="second" checked>Second</pf-v6-radio>
          </form>
        `);
        [first, second] = [...form.querySelectorAll('pf-v6-radio')];
        if (source === 'property') {
          first.name = 'new';
        } else {
          first.setAttribute('name', 'new');
        }
        form.addEventListener('submit', function(event) {
          event.preventDefault();
          submitted = new FormData(form).getAll('new') as string[];
        });
        form.requestSubmit();
      });

      it('immediately submits only the renamed checked radio', function() {
        expect(submitted).to.deep.equal(['first']);
        expect(new FormData(form).has('old')).to.be.false;
        expect(first.getAttribute('name')).to.equal('new');
        expect(second.checked).to.be.false;
      });

      describe('explicitly selecting the destination peer before rendering', function() {
        beforeEach(async function() {
          first.name = 'old';
          await first.updateComplete;
          first.checked = true;
          second.checked = true;
          if (source === 'property') {
            first.name = 'new';
          } else {
            first.setAttribute('name', 'new');
          }
          second.checked = true;
          await first.updateComplete;
          await second.updateComplete;
        });

        it('does not override the newer selection in a pending update', function() {
          expect(first.checked).to.be.false;
          expect(second.checked).to.be.true;
          expect(new FormData(form).getAll('new')).to.deep.equal(['second']);
        });
      });

      describe('removing the name before rendering', function() {
        let data: FormData;
        beforeEach(function() {
          if (source === 'property') {
            first.name = undefined;
          } else {
            first.removeAttribute('name');
          }
          second.checked = true;
          data = new FormData(form);
        });

        it('immediately makes the unnamed radio independent and excludes it from submission', function() {
          expect(first.checked).to.be.true;
          expect(second.checked).to.be.true;
          expect(data.getAll('new')).to.deep.equal(['second']);
          expect(first.hasAttribute('name')).to.be.false;
        });
      });
    });

    for (const checked of [false, true]) {
      describe(`synchronous ${source} value changes while ${checked ? 'checked' : 'unchecked'}`, function() {
        let data: FormData;
        beforeEach(async function() {
          const form = await createFixture<HTMLFormElement>(html`
            <form>
              <pf-v6-radio name="value-test" value="old" ?checked=${checked}>Choice</pf-v6-radio>
            </form>
          `);
          const radio = form.querySelector('pf-v6-radio')!;
          if (source === 'property') {
            radio.value = 'updated';
          } else {
            radio.setAttribute('value', 'updated');
          }
          data = new FormData(form);
        });

        it('immediately updates the successful form value only when checked', function() {
          expect(data.getAll('value-test')).to.deep.equal(checked ? ['updated'] : []);
        });
      });
    }
  }

  describe('scripted initial selection before insertion', function() {
    let radio: PfV6Radio;
    beforeEach(async function() {
      const form = await createFixture<HTMLFormElement>(html`<form></form>`);
      radio = document.createElement('pf-v6-radio');
      radio.textContent = 'Scripted initial choice';
      radio.checked = true;
      form.append(radio);
      await radio.updateComplete;
      radio.checked = false;
      form.reset();
    });

    it('resets to the checked state captured at first connection', function() {
      expect(radio.checked).to.be.true;
    });
  });

  describe('removing the value attribute', function() {
    let data: FormData;
    let radio: PfV6Radio;
    beforeEach(async function() {
      const form = await createFixture<HTMLFormElement>(html`
        <form>
          <pf-v6-radio name="default-value" value="explicit" checked>Choice</pf-v6-radio>
        </form>
      `);
      radio = form.querySelector('pf-v6-radio')!;
      radio.removeAttribute('value');
      data = new FormData(form);
    });

    it('immediately restores the native on default', function() {
      expect(radio.value).to.equal('on');
      expect(data.getAll('default-value')).to.deep.equal(['on']);
    });
  });

  describe('separate shadow roots', function() {
    let first: PfV6Radio;
    let second: PfV6Radio;
    beforeEach(async function() {
      const container = await createFixture<HTMLElement>(html`<div><div></div><div></div></div>`);
      const [a, b] = [...container.children].map(host => host.attachShadow({ mode: 'open' }));
      a.innerHTML = '<pf-v6-radio name="same" checked>First root</pf-v6-radio>';
      b.innerHTML = '<pf-v6-radio name="same" checked>Second root</pf-v6-radio>';
      first = a.querySelector('pf-v6-radio')!;
      second = b.querySelector('pf-v6-radio')!;
      await nextFrame();
    });

    it('keeps same-named radios independent across roots', function() {
      expect(first.checked).to.be.true;
      expect(second.checked).to.be.true;
      expect(first.tabIndex).to.equal(0);
      expect(second.tabIndex).to.equal(0);
    });
  });

  describe('interactive body content', function() {
    let radio: PfV6Radio;
    let button: HTMLButtonElement;
    beforeEach(async function() {
      radio = await createFixture<PfV6Radio>(html`
        <pf-v6-radio>
          Label
          <div slot="body"><button type="button">Body action</button></div>
        </pf-v6-radio>
      `);
      button = radio.querySelector('button')!;
    });

    describe('clicking the body button', function() {
      beforeEach(function() {
        button.click();
      });

      it('does not select the radio', function() {
        expect(radio.checked).to.be.false;
      });
    });

    describe('pressing Space on the body button', function() {
      beforeEach(async function() {
        button.focus();
        await sendKeys({ press: ' ' });
      });

      it('leaves the radio unchecked', function() {
        expect(radio.checked).to.be.false;
      });
    });
  });

  describe('fieldset disabled', function() {
    let element: PfV6Radio;
    let fieldset: HTMLFieldSetElement;
    let snapshot: A11yTreeSnapshot;
    beforeEach(async function() {
      const container = await createFixture<HTMLElement>(html`
        <form>
          <fieldset disabled>
            <pf-v6-radio name="plan" value="free">Free</pf-v6-radio>
          </fieldset>
        </form>
      `);
      fieldset = container.querySelector('fieldset')!;
      element = fieldset.querySelector('pf-v6-radio')!;
      await element.updateComplete;
      await nextFrame();
      snapshot = await a11ySnapshot({ selector: 'pf-v6-radio' });
    });

    it('reports disabled in the accessibility tree', function() {
      expect(snapshot.disabled).to.be.true;
    });

    it('does not check when clicked', function() {
      element.click();
      expect(element.checked).to.be.false;
    });

    describe('enabling the fieldset', function() {
      beforeEach(async function() {
        fieldset.disabled = false;
        await element.updateComplete;
        await nextFrame();
        element.click();
        await element.updateComplete;
        snapshot = await a11ySnapshot({ selector: 'pf-v6-radio' });
      });

      it('enables the radio', function() {
        expect(snapshot.disabled).to.not.be.true;
        expect(element.checked).to.be.true;
      });
    });
  });
});
