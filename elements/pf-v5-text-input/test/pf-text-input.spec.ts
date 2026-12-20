import { expect, html } from '@open-wc/testing';
import { createFixture } from '@patternfly/pfe-tools/test/create-fixture.js';
import { PfV5TextInput } from '@patternfly/elements/pf-v5-text-input/pf-v5-text-input.js';
import { sendKeys } from '@web/test-runner-commands';
import { nothing } from 'lit';

describe('<pf-v5-text-input>', function() {
  describe('simply instantiating', function() {
    let element: PfV5TextInput;
    it('imperatively instantiates', function() {
      expect(document.createElement('pf-v5-text-input')).to.be.an.instanceof(PfV5TextInput);
    });

    it('should upgrade', async function() {
      element = await createFixture<PfV5TextInput>(html`<pf-v5-text-input></pf-v5-text-input>`);
      const klass = customElements.get('pf-v5-text-input');
      expect(element)
          .to.be.an.instanceOf(klass)
          .and
          .to.be.an.instanceOf(PfV5TextInput);
    });
  });

  for (const scenario of ['valid', 'empty', 'other-invalid', 'explicit-owner', 'no-owner']) {
    describe(`Enter-to-submit with ${scenario}`, function() {
      let submissions: { owner: string; data: FormData; submitter: HTMLElement | null }[];
      beforeEach(async function() {
        submissions = [];
        const container = await createFixture<HTMLElement>(html`
          <div>
            <form id="input-owner">
              <pf-v5-text-input name="text" required accessible-label="Text"
                               form=${scenario === 'explicit-owner' ? 'external-owner'
                                  : scenario === 'no-owner' ? 'missing-owner' : nothing}>
              </pf-v5-text-input>
              <input name="other" ?required=${scenario === 'other-invalid'}>
              <button type="submit">Submit</button>
            </form>
            <form id="external-owner"></form>
          </div>
        `);
        container.addEventListener('submit', function(event) {
          event.preventDefault();
          submissions.push({
            owner: (event.target as HTMLFormElement).id,
            data: new FormData(event.target as HTMLFormElement),
            submitter: (event as SubmitEvent).submitter,
          });
        });
        const input = container.querySelector<PfV5TextInput>('pf-v5-text-input')!;
        input.focus();
        if (scenario !== 'empty') {
          await sendKeys({ type: 'Value' });
        }
        await sendKeys({ press: 'Enter' });
      });

      it('submits the native owner once only when the form is valid', function() {
        if (scenario === 'valid' || scenario === 'explicit-owner') {
          expect(submissions).to.have.lengthOf(1);
          expect(submissions[0].owner)
              .to.equal(scenario === 'explicit-owner' ? 'external-owner' : 'input-owner');
          expect(submissions[0].data.get('text')).to.equal('Value');
          expect(submissions[0].submitter).to.be.null;
        } else {
          expect(submissions).to.have.lengthOf(0);
        }
      });
    });
  }
});
