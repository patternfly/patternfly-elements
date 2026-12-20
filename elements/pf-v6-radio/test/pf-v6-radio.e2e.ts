import { expect, test, type Page } from '@playwright/test';
import { readFile, readdir } from 'node:fs/promises';
import { renderGlobal } from '@patternfly/pfe-tools/ssr/global.js';
import type { PfV6Radio } from '../pf-v6-radio.js';

const origin = 'http://localhost:8080';

async function focusFixture(page: Page, content: string): Promise<void> {
  await page.goto(`${origin}/components/v6-radio/demo/?rendering=chromeless`);
  await page.evaluate(() => customElements.whenDefined('pf-v6-radio'));
  await page.locator('body').evaluate((body, markup) => {
    body.innerHTML = markup;
  }, content);
  await page.locator('pf-v6-radio').first().evaluate(async element => {
    await (element as PfV6Radio).updateComplete;
  });
}

async function ssrFixture(page: Page, content: string): Promise<void> {
  const rendered = await renderGlobal(content, [
    '@patternfly/elements/pf-v6-radio/pf-v6-radio.js',
  ]);
  const url = `${origin}/radio-ssr-fixture.html`;
  // Serve as HTML explicitly so the browser renders the declarative shadow DOM.
  await page.route(url, route => route.fulfill({
    contentType: 'text/html',
    // Bare fixtures do not load the docs typography stylesheet; pin the code font.
    body: `<!doctype html><html lang="en"><head><meta charset="utf-8">
      <link rel="icon" href="data:,">
      <style>code { font-family: "Courier New", monospace; }</style>
      </head><body>${rendered}</body></html>`,
  }), { times: 1 });
  await page.goto(url);
  await expect(page.locator('pf-v6-radio').first()).toBeVisible();
  await expect(page.locator('pf-v6-radio').first()).toHaveCSS('display', 'block');
  expect(await page.evaluate(() => customElements.get('pf-v6-radio'))).toBeUndefined();
}

test.describe('pf-v6-radio', () => {
  test('exposes one accessible radio per option in a named group', async ({ page }) => {
    await page.goto(`${origin}/components/v6-radio/demo/?rendering=chromeless`);
    const group = page.getByRole('radiogroup', { name: 'Time zone' });
    await page.evaluate(() => {
      const after = document.createElement('button');
      after.id = 'after-group';
      after.textContent = 'After group';
      document.body.append(after);
    });
    // Playwright's DOM-derived role locators do not read ElementInternals.
    // Use the public element API here; the CDP test below checks the real AX tree.
    const radios = group.locator('pf-v6-radio');
    await expect(radios).toHaveCount(3);
    await expect(radios.nth(1)).toHaveJSProperty('checked', true);
    await radios.nth(1).focus();
    await page.keyboard.press('ArrowDown');
    await expect(radios.nth(2)).toBeFocused();
    await expect(radios.nth(2)).toHaveJSProperty('checked', true);
    await expect(radios.nth(1)).toHaveJSProperty('checked', false);
    await page.keyboard.press('ArrowDown');
    await expect(radios.nth(0)).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(radios.nth(0)).not.toBeFocused();
    await expect(radios.nth(1)).not.toBeFocused();
    await expect(radios.nth(2)).not.toBeFocused();
    await expect(page.locator('#after-group')).toBeFocused();
  });

  test('uses bidi-aware horizontal arrow navigation', async ({ page }) => {
    await focusFixture(page, `
      <fieldset id="ltr" role="radiogroup" aria-label="LTR">
        <pf-v6-radio name="ltr" value="one">One</pf-v6-radio>
        <pf-v6-radio name="ltr" value="two">Two</pf-v6-radio>
        <pf-v6-radio name="ltr" value="three">Three</pf-v6-radio>
      </fieldset>
      <fieldset id="rtl" dir="rtl" role="radiogroup" aria-label="RTL">
        <pf-v6-radio name="rtl" value="one">One</pf-v6-radio>
        <pf-v6-radio name="rtl" value="two">Two</pf-v6-radio>
        <pf-v6-radio name="rtl" value="three">Three</pf-v6-radio>
      </fieldset>
    `);
    const ltr = page.locator('#ltr pf-v6-radio');
    const rtl = page.locator('#rtl pf-v6-radio');
    await ltr.nth(0).focus();
    await page.keyboard.press('ArrowRight');
    await expect(ltr.nth(1)).toBeFocused();
    await expect(ltr.nth(1)).toHaveJSProperty('checked', true);
    await page.keyboard.press('ArrowLeft');
    await expect(ltr.nth(0)).toBeFocused();
    await expect(ltr.nth(0)).toHaveJSProperty('checked', true);

    await rtl.nth(0).focus();
    await page.keyboard.press('ArrowRight');
    await expect(rtl.nth(2)).toBeFocused();
    await expect(rtl.nth(2)).toHaveJSProperty('checked', true);
    await page.keyboard.press('ArrowLeft');
    await expect(rtl.nth(0)).toBeFocused();
    await expect(rtl.nth(0)).toHaveJSProperty('checked', true);
  });

  test('exposes radio semantics, names, and states in both browser engines', async ({ page }) => {
    await focusFixture(page, `
      <fieldset role="radiogroup" aria-label="Choices">
        <pf-v6-radio name="semantics" value="selected" checked
                     description="The selected choice.">Selected</pf-v6-radio>
        <pf-v6-radio name="semantics" value="disabled" disabled>Disabled</pf-v6-radio>
        <pf-v6-radio name="semantics" value="invalid" invalid
                     description="Choose an available option.">Unavailable</pf-v6-radio>
      </fieldset>
      <div>
        <pf-v6-radio id="external-label" name="external"
                     accessible-label="Fallback name"></pf-v6-radio>
        <label for="external-label">Visible external label</label>
      </div>
      <pf-v6-radio name="rich-label">
        <span>Plan <img alt="Pro"></span>
      </pf-v6-radio>
    `);

    await expect(page.getByRole('radiogroup', { name: 'Choices' })).toBeVisible();
    const selected = page.getByRole('radio', { name: 'Selected', exact: true });
    await expect(selected).toHaveAttribute('aria-checked', 'true');
    await expect(selected).toHaveAccessibleDescription('The selected choice.');

    const disabled = page.getByRole('radio', { name: 'Disabled', exact: true });
    await expect(disabled).toBeDisabled();

    const invalid = page.getByRole('radio', { name: 'Unavailable', exact: true });
    await expect(invalid).toHaveAttribute('aria-invalid', 'true');
    await expect(invalid).toHaveAccessibleDescription('Choose an available option.');

    await expect(page.getByRole('radio', { name: 'Visible external label', exact: true }))
        .toBeVisible();
    await expect(page.getByRole('radio', { name: 'Fallback name', exact: true })).toHaveCount(0);
    await expect(page.getByRole('radio', { name: 'Plan Pro', exact: true })).toBeVisible();
  });

  test('refreshes external and rich label text alternatives', async ({ page }) => {
    await focusFixture(page, `
      <pf-v6-radio id="observed-name" accessible-label="Fallback"></pf-v6-radio>
      <label for="observed-name">Original</label>
      <pf-v6-radio id="rich-name">Plan <img alt="Pro"></pf-v6-radio>
    `);
    const external = page.locator('#observed-name');
    await expect(external).toHaveAccessibleName('Original');
    await page.locator('label').evaluate(label => {
      label.textContent = 'Updated';
    });
    await expect(external).toHaveAccessibleName('Updated');
    await page.locator('label').evaluate(label => {
      label.setAttribute('for', 'another-radio');
    });
    await expect(external).toHaveAccessibleName('Fallback');
    await page.locator('label').evaluate(label => {
      label.setAttribute('for', 'observed-name');
    });
    await expect(external).toHaveAccessibleName('Updated');

    const rich = page.locator('#rich-name');
    await page.locator('img').evaluate(image => {
      image.setAttribute('alt', 'Plus');
    });
    await expect(rich).toHaveAccessibleName('Plan Plus');
    await page.locator('img').evaluate(image => {
      image.setAttribute('aria-hidden', 'true');
    });
    await expect(rich).toHaveAccessibleName('Plan');
  });

  for (const activation of ['host.click()', 'label.click()', 'label text', 'radio text']) {
    test(`activates a wrapped radio once through ${activation}`, async ({ page }) => {
      await focusFixture(page, `
        <label id="wrapper">
          <span id="wrapper-text">Wrapping label</span>
          <pf-v6-radio id="wrapped-choice" name="wrapped">Wrapped option</pf-v6-radio>
        </label>
      `);
      const radio = page.locator('#wrapped-choice');
      await radio.evaluate(radio => {
        radio.addEventListener('change', () => {
          radio.dataset.changes = String(Number(radio.dataset.changes ?? 0) + 1);
        });
      });
      if (activation === 'host.click()') {
        await radio.evaluate(radio => (radio as HTMLElement).click());
      } else if (activation === 'label.click()') {
        await page.locator('#wrapper').evaluate(label => (label as HTMLLabelElement).click());
      } else {
        await page.getByText(activation === 'label text' ? 'Wrapping label' : 'Wrapped option',
                             { exact: true }).click();
      }
      await expect(radio).toHaveJSProperty('checked', true);
      await expect(radio).toHaveAttribute('data-changes', '1');
      if (activation === 'label text' || activation === 'radio text') {
        await expect(radio).toBeFocused();
      }
    });
  }

  test('rejects a wrapped radio selection only once', async ({ page }) => {
    await focusFixture(page, `
      <label>
        <pf-v6-radio id="rejected-choice">Rejected choice</pf-v6-radio>
      </label>
    `);
    const radio = page.locator('#rejected-choice');
    await radio.evaluate(radio => {
      radio.addEventListener('change', event => {
        event.preventDefault();
        radio.dataset.changes = String(Number(radio.dataset.changes ?? 0) + 1);
      });
    });
    await page.getByText('Rejected choice', { exact: true }).click();
    await expect(radio).toHaveJSProperty('checked', false);
    await expect(radio).toHaveAttribute('data-changes', '1');
  });

  for (const source of ['property', 'attribute']) {
    test(`keeps native form data synchronous after ${source} changes`, async ({ page }) => {
      await focusFixture(page, `
        <form>
          <pf-v6-radio name="old" value="first" checked>First</pf-v6-radio>
          <pf-v6-radio name="new" value="second" checked>Second</pf-v6-radio>
        </form>
      `);
      const result = await page.locator('form').evaluate(async (form, source) => {
        const [first, second] = Array.from(form.querySelectorAll<PfV6Radio>('pf-v6-radio'));
        if (source === 'property') {
          first.name = 'new';
          first.value = 'updated';
        } else {
          first.setAttribute('name', 'new');
          first.setAttribute('value', 'updated');
        }
        const immediate = new FormData(form as HTMLFormElement).getAll('new');
        second.checked = true;
        await first.updateComplete;
        await second.updateComplete;
        return { immediate, settled: new FormData(form as HTMLFormElement).getAll('new') };
      }, source);
      expect(result).toEqual({ immediate: ['updated'], settled: ['second'] });
    });
  }

  test('inherits the surrounding color scheme', async ({ page }) => {
    await focusFixture(page, `
      <div id="light-context" style="color-scheme: light; background: #fff">
        <pf-v6-radio accessible-label="Light choice">Light choice</pf-v6-radio>
      </div>
      <div id="dark-context" style="color-scheme: dark; background: #151515">
        <pf-v6-radio accessible-label="Dark choice">Dark choice</pf-v6-radio>
      </div>
    `);
    await page.emulateMedia({ colorScheme: 'dark' });

    const lightColors = await page.locator('#light-context pf-v6-radio').evaluate(element => ({
      scheme: getComputedStyle(element).colorScheme,
      text: getComputedStyle(element).color,
    }));
    const darkColors = await page.locator('#dark-context pf-v6-radio').evaluate(element => ({
      scheme: getComputedStyle(element).colorScheme,
      text: getComputedStyle(element).color,
    }));
    expect(lightColors).toEqual({ scheme: 'light', text: 'rgb(21, 21, 21)' });
    expect(darkColors).toEqual({ scheme: 'dark', text: 'rgb(255, 255, 255)' });
  });

  test('exposes labels, descriptions and grouping in the browser AX tree', async ({
    page, browserName,
  }) => {
    test.skip(browserName !== 'chromium', 'CDP accessibility snapshots require Chromium');
    await page.goto(`${origin}/components/v6-radio/demo/with-description-and-body/?rendering=chromeless`);
    await page.locator('pf-v6-radio').first().evaluate(async element => {
      await (element as HTMLElement & { updateComplete: Promise<boolean> }).updateComplete;
    });
    const cdp = await page.context().newCDPSession(page);
    const { nodes } = await cdp.send('Accessibility.getFullAXTree');
    const radios = nodes.filter(node => !node.ignored && node.role?.value === 'radio');
    expect(radios).toHaveLength(1);
    expect(radios[0].name?.value).toBe('Radio with description and body');
    expect(radios[0].description?.value).toBe(
      'Single-tenant cloud service hosted and managed by Red Hat that offers '
      + 'high-availability enterprise-grade clusters in a virtual private cloud on AWS or GCP.',
    );
    await page.locator('pf-v6-radio').first().evaluate(async element => {
      (element as PfV6Radio).invalid = true;
      await (element as PfV6Radio).updateComplete;
    });
    const invalidTree = await cdp.send('Accessibility.getFullAXTree');
    const invalidRadio = invalidTree.nodes.find(node =>
      !node.ignored && node.role?.value === 'radio');
    expect(invalidRadio?.properties?.find(property => property.name === 'invalid')?.value.value)
        .toBe('true');
    await cdp.detach();
  });

  test('submits and resets through native forms', async ({ page }) => {
    await page.goto(`${origin}/components/v6-radio/demo/form-associated/?rendering=chromeless`);
    await page.locator('pf-v6-radio[value="pacific"]').click();
    await page.getByRole('button', { name: 'Submit', exact: true }).click();
    await expect(page.locator('#submitted-time-zone')).toHaveText('Submitted time zone: pacific');
    await page.getByRole('button', { name: 'Reset', exact: true }).click();
    await expect(page.locator('pf-v6-radio[value="central"]')).toHaveJSProperty('checked', true);
  });

  test('supports application-controlled property updates', async ({ page }) => {
    await page.goto(`${origin}/components/v6-radio/demo/controlled/?rendering=chromeless`);
    await page.getByRole('button', { name: 'Select Central programmatically' }).click();
    await expect(page.locator('#controlled-central')).toHaveJSProperty('checked', true);
    await expect(page.locator('#controlled-value')).toHaveText('Selected: central');
  });

  test('restores history selection without changing reset defaults', async ({ page }) => {
    await page.goto(`${origin}/components/v6-radio/demo/form-associated/?rendering=chromeless`);
    await page.locator('pf-v6-radio[value="pacific"]').click();
    await page.getByRole('link', { name: 'open the basic demo', exact: true }).click();
    await page.waitForURL(`${origin}/components/v6-radio/demo/?rendering=chromeless`);
    await page.goBack();
    await expect(page.locator('pf-v6-radio[value="pacific"]')).toHaveJSProperty('checked', true);
    await expect(page.locator('pf-v6-radio[value="central"]')).toHaveJSProperty('checked', false);
    await page.getByRole('button', { name: 'Reset', exact: true }).click();
    await expect(page.locator('pf-v6-radio[value="central"]')).toHaveJSProperty('checked', true);
  });

  test('keeps body controls accessible and independent', async ({ page, browserName }) => {
    await focusFixture(page, `
      <fieldset role="radiogroup" aria-label="Options">
        <pf-v6-radio id="body-first" name="body-test" checked>First option</pf-v6-radio>
        <pf-v6-radio id="body-second" name="body-test">
          Second option
          <div slot="body">
            <h3>Additional information</h3>
            <a href="#body-details">Read more</a>
            <button type="button">Body action</button>
          </div>
        </pf-v6-radio>
      </fieldset>
      <p id="body-details">Additional body content.</p>
    `);
    const first = page.locator('#body-first');
    const second = page.locator('#body-second');
    const action = page.getByRole('button', { name: 'Body action', exact: true });
    await action.evaluate(button => {
      button.addEventListener('click', () => {
        button.dataset.activations = String(Number(button.dataset.activations ?? 0) + 1);
      });
    });
    await action.click();
    await expect(action).toHaveAttribute('data-activations', '1');
    await expect(first).toHaveJSProperty('checked', true);
    await expect(second).toHaveJSProperty('checked', false);
    await action.focus();
    await page.keyboard.press('Space');
    await expect(action).toHaveAttribute('data-activations', '2');
    await expect(second).toHaveJSProperty('checked', false);
    await page.getByRole('link', { name: 'Read more', exact: true }).click();
    await expect(first).toHaveJSProperty('checked', true);
    await expect(second).toHaveJSProperty('checked', false);
    if (browserName === 'chromium') {
      const cdp = await page.context().newCDPSession(page);
      const { nodes } = await cdp.send('Accessibility.getFullAXTree');
      const roles = nodes.filter(node => !node.ignored)
          .map(node => `${node.role?.value}: ${node.name?.value}`);
      expect(roles).toContain('radio: Second option');
      expect(roles).toContain('button: Body action');
      expect(roles).toContain('link: Read more');
      expect(roles).toContain('heading: Additional information');
      await cdp.detach();
    }
  });

  for (const disabledBy of ['radio', 'fieldset']) {
    test(`preserves body interaction when disabled by the ${disabledBy}`, async ({ page }) => {
      await focusFixture(page, `
        <fieldset ${disabledBy === 'fieldset' ? 'disabled' : ''}>
          <pf-v6-radio id="disabled-body" ${disabledBy === 'radio' ? 'disabled' : ''}>
            Disabled choice
            <div slot="body">
              <a href="#disabled-details">Body link</a>
              <button type="button">Body button</button>
            </div>
          </pf-v6-radio>
        </fieldset>
        <p id="disabled-details">Details</p>
      `);
      const radio = page.locator('#disabled-body');
      const link = page.getByRole('link', { name: 'Body link', exact: true });
      const button = page.getByRole('button', { name: 'Body button', exact: true });
      await button.evaluate(button => {
        button.addEventListener('click', () => {
          button.dataset.clicks = String(Number(button.dataset.clicks ?? 0) + 1);
        });
      });
      // Exercise browser hit-testing directly. Playwright's enabled check
      // inherits aria-disabled from the radio even for independent body content.
      const linkBox = await link.boundingBox();
      expect(linkBox).not.toBeNull();
      await page.mouse.click(linkBox!.x + linkBox!.width / 2, linkBox!.y + linkBox!.height / 2);
      await expect(page).toHaveURL(/#disabled-details$/);
      await link.focus();
      await page.keyboard.press('Enter');
      if (disabledBy === 'radio') {
        const buttonBox = await button.boundingBox();
        expect(buttonBox).not.toBeNull();
        await page.mouse.click(buttonBox!.x + buttonBox!.width / 2,
                               buttonBox!.y + buttonBox!.height / 2);
        await expect(button).toHaveAttribute('data-clicks', '1');
        await button.focus();
        await page.keyboard.press('Space');
        await expect(button).toHaveAttribute('data-clicks', '2');
      } else {
        await expect(button).toBeDisabled();
        await expect(button).not.toHaveAttribute('data-clicks');
      }
      await radio.evaluate(radio => (radio as HTMLElement).click());
      await expect(radio).toHaveJSProperty('checked', false);
      await expect(radio).toHaveAttribute('tabindex', '-1');
    });
  }

  test('shows and names explicit default-slot labels', async ({ page, browserName }) => {
    await focusFixture(page, `
      <pf-v6-radio id="explicit-default-label" description="Secondary text">
        <span slot="">Choice</span>
      </pf-v6-radio>
    `);
    const radio = page.locator('#explicit-default-label');
    await expect(radio.locator('span[slot=""]')).toBeVisible();
    if (browserName === 'chromium') {
      const cdp = await page.context().newCDPSession(page);
      const { nodes } = await cdp.send('Accessibility.getFullAXTree');
      const control = nodes.find(node => !node.ignored && node.role?.value === 'radio');
      expect(control?.name?.value).toBe('Choice');
      expect(control?.description?.value).toBe('Secondary text');
      await cdp.detach();
    }
  });

  for (const excluded of ['hidden', 'inert', 'style="visibility: hidden"']) {
    test(`skips a member whose ancestor has ${excluded}`, async ({ page }) => {
      await focusFixture(page, `
        <button id="before">Before group</button>
        <form>
          <div ${excluded}>
            <pf-v6-radio name="navigation" value="first">First</pf-v6-radio>
          </div>
          <pf-v6-radio name="navigation" value="second">Second</pf-v6-radio>
          <pf-v6-radio name="navigation" value="third">Third</pf-v6-radio>
        </form>
        <button id="after">After group</button>
      `);
      const first = page.locator('pf-v6-radio[value="first"]');
      const second = page.locator('pf-v6-radio[value="second"]');
      const third = page.locator('pf-v6-radio[value="third"]');
      await page.locator('#before').focus();
      await page.keyboard.press('Tab');
      await expect(second).toBeFocused();
      await page.keyboard.press('ArrowUp');
      await expect(third).toBeFocused();
      await expect(third).toHaveJSProperty('checked', true);
      await expect(first).toHaveJSProperty('checked', false);
      await page.keyboard.press('Tab');
      await expect(page.locator('#after')).toBeFocused();
    });
  }

  test('rechecks CSS-only hiding before native Tab navigation', async ({ page }) => {
    await focusFixture(page, `
      <button id="before">Before group</button>
      <form>
        <div id="css-hidden-wrapper">
          <pf-v6-radio name="css-focus" checked>First</pf-v6-radio>
        </div>
        <pf-v6-radio name="css-focus" id="css-visible">Second</pf-v6-radio>
      </form>
      <button id="after">After group</button>
    `);
    await expect(page.locator('#css-hidden-wrapper pf-v6-radio')).toBeVisible();
    await page.locator('#before').focus();
    // This changes neither an ancestor attribute nor the radio's box size.
    await page.addStyleTag({ content: '#css-hidden-wrapper { visibility: hidden; }' });
    await page.keyboard.press('Tab');
    await expect(page.locator('#css-visible')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('#after')).toBeFocused();
  });

  test('refreshes focus when a media query changes visibility', async ({ page }) => {
    await page.setViewportSize({ width: 900, height: 650 });
    await focusFixture(page, `
      <style>
        form { width: 300px; }
        @media (max-height: 500px) {
          #responsive-wrapper { visibility: hidden; }
        }
      </style>
      <form>
        <div id="responsive-wrapper">
          <pf-v6-radio name="responsive-focus" id="responsive-first">First</pf-v6-radio>
        </div>
        <pf-v6-radio name="responsive-focus" id="responsive-second">Second</pf-v6-radio>
      </form>
    `);
    const first = page.locator('#responsive-first');
    const second = page.locator('#responsive-second');
    await expect(first).toHaveAttribute('tabindex', '0');
    await page.setViewportSize({ width: 900, height: 400 });
    await expect(first).toHaveAttribute('tabindex', '-1');
    await expect(second).toHaveAttribute('tabindex', '0');
    await page.setViewportSize({ width: 900, height: 650 });
    await expect(first).toHaveAttribute('tabindex', '0');
    await expect(second).toHaveAttribute('tabindex', '-1');
  });

  test('ssr renders every demo without client JavaScript', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    try {
      const page = await context.newPage();
      const directory = new URL('../demo/', import.meta.url);
      const demos = (await readdir(directory)).filter(name => name.endsWith('.html')).sort();
      for (const demo of demos) {
        const source = await readFile(new URL(demo, directory), 'utf8');
        const content = source.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, '');
        await ssrFixture(page, content);
        const radios = page.locator('pf-v6-radio');
        expect(await radios.count()).toBeGreaterThan(0);
        for (const radio of await radios.all()) {
          await expect(radio).toBeVisible();
          for (const slotted of await radio.locator('[slot="description"], [slot="body"]').all()) {
            await expect(slotted).toBeVisible();
          }
          const description = await radio.getAttribute('description');
          if (description) {
            await expect(radio.getByText(description, { exact: true })).toBeVisible();
          }
        }
        if (demo === 'index.html') {
          // Inspect the native visual control only for SSR: the host is not
          // upgraded, so its checked property does not exist before hydration.
          expect(await page.locator('pf-v6-radio input').evaluateAll(elements =>
            elements.map(element => (element as HTMLInputElement).checked)))
              .toEqual([false, true, false]);
        }
      }
    } finally {
      await context.close();
    }
  });

  test('ssr keeps named slot content visible without client JavaScript', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    try {
      const page = await context.newPage();
      await ssrFixture(page, `
        <pf-v6-radio ssr-hint-has-slotted="description body">
          Plan
          <span slot="description">Visible description</span>
          <div slot="body">Visible body</div>
        </pf-v6-radio>
      `);
      await expect(page.getByText('Visible description')).toBeVisible();
      await expect(page.getByText('Visible body')).toBeVisible();
    } finally {
      await context.close();
    }
  });
});
