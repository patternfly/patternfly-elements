import { expect, test } from '@playwright/test';
import { SSRPage } from '@patternfly/pfe-tools/test/playwright/SSRPage.js';
import type { PfV6Radio } from '../pf-v6-radio.js';

const origin = 'http://localhost:8080';

test.describe('pf-v6-radio', () => {
  test('exposes one accessible radio per option in a named group', async ({ page }) => {
    await page.goto(`${origin}/components/v6-radio/demo/?rendering=chromeless`);
    const group = page.getByRole('radiogroup', { name: 'Uncontrolled radio example' });
    await page.evaluate(() => {
      const after = document.createElement('button');
      after.id = 'after-group';
      after.textContent = 'After group';
      document.body.append(after);
    });
    // Playwright's DOM-derived role locators do not read ElementInternals.
    // Use the public element API here; the CDP test below checks the real AX tree.
    const radios = group.locator('pf-v6-radio');
    await expect(radios).toHaveCount(2);
    await expect(radios.nth(0)).toHaveJSProperty('checked', true);
    await radios.nth(0).focus();
    await page.keyboard.press('ArrowDown');
    await expect(radios.nth(1)).toBeFocused();
    await expect(radios.nth(1)).toHaveJSProperty('checked', true);
    await expect(radios.nth(0)).toHaveJSProperty('checked', false);
    await page.keyboard.press('ArrowDown');
    await expect(radios.nth(0)).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(radios.nth(0)).not.toBeFocused();
    await expect(radios.nth(1)).not.toBeFocused();
    await expect(page.locator('#after-group')).toBeFocused();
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
    expect(radios).toHaveLength(2);
    expect(nodes.some(node => node.role?.value === 'radiogroup'
      && node.name?.value === 'Radio with description and body')).toBe(true);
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
    await page.locator('pf-v6-radio[value="pro"]').click();
    await page.getByRole('button', { name: 'Submit', exact: true }).click();
    await expect(page.locator('#submitted-plan')).toHaveText('Submitted plan: pro');
    await page.getByRole('button', { name: 'Reset', exact: true }).click();
    await expect(page.locator('pf-v6-radio[value="free"]')).toHaveJSProperty('checked', true);
  });

  test('supports application-controlled property updates', async ({ page }) => {
    await page.goto(`${origin}/components/v6-radio/demo/controlled/?rendering=chromeless`);
    await page.getByRole('button', { name: 'Select second option programmatically' }).click();
    await expect(page.locator('#controlled-b')).toHaveJSProperty('checked', true);
    await expect(page.locator('#controlled-value')).toHaveText('Selected: b');
  });

  test('restores history selection without changing reset defaults', async ({ page }) => {
    await page.goto(`${origin}/components/v6-radio/demo/form-associated/?rendering=chromeless`);
    await page.locator('pf-v6-radio[value="pro"]').click();
    await page.getByRole('link', { name: 'open the basic demo', exact: true }).click();
    await page.waitForURL(`${origin}/components/v6-radio/demo/?rendering=chromeless`);
    await page.goBack();
    await expect(page.locator('pf-v6-radio[value="pro"]')).toHaveJSProperty('checked', true);
    await expect(page.locator('pf-v6-radio[value="free"]')).toHaveJSProperty('checked', false);
    await page.getByRole('button', { name: 'Reset', exact: true }).click();
    await expect(page.locator('pf-v6-radio[value="free"]')).toHaveJSProperty('checked', true);
  });

  test('keeps body controls accessible and independent', async ({ page, browserName }) => {
    await page.goto(`${origin}/components/v6-radio/demo/interactive-body/?rendering=chromeless`);
    const free = page.locator('pf-v6-radio[value="free"]');
    const pro = page.locator('pf-v6-radio[value="pro"]');
    const action = page.getByRole('button', { name: 'Show plan details', exact: true });
    await action.click();
    await expect(free).toHaveJSProperty('checked', true);
    await expect(pro).toHaveJSProperty('checked', false);
    await expect(page.locator('#plan-details-output'))
        .toContainText('Your selection has not changed');
    await action.focus();
    await page.keyboard.press('Space');
    await expect(pro).toHaveJSProperty('checked', false);
    if (browserName === 'chromium') {
      const cdp = await page.context().newCDPSession(page);
      const { nodes } = await cdp.send('Accessibility.getFullAXTree');
      const roles = nodes.filter(node => !node.ignored)
          .map(node => `${node.role?.value}: ${node.name?.value}`);
      expect(roles).toContain('radio: Pro tier');
      expect(roles).toContain('button: Show plan details');
      expect(roles).toContain('link: Read plan details');
      expect(roles).toContain('heading: Pro plan details');
      await cdp.detach();
    }
  });

  test('ssr', async ({ browser }) => {
    const fixture = new SSRPage({
      tagName: 'pf-v6-radio',
      browser,
      demoDir: new URL('../demo/', import.meta.url),
      importSpecifiers: ['@patternfly/elements/pf-v6-radio/pf-v6-radio.js'],
    });
    await fixture.snapshots();
  });

  test('ssr keeps named slot content visible without client JavaScript', async ({ browser }) => {
    const fixture = new SSRPage({
      tagName: 'pf-v6-radio',
      browser,
      demoContent: `
        <pf-v6-radio ssr-hint-has-slotted="description body">
          Plan
          <span slot="description">Visible description</span>
          <div slot="body">Visible body</div>
        </pf-v6-radio>
      `,
      importSpecifiers: ['@patternfly/elements/pf-v6-radio/pf-v6-radio.js'],
    });
    await fixture.snapshots();
    await expect(fixture.page.getByText('Visible description')).toBeVisible();
    await expect(fixture.page.getByText('Visible body')).toBeVisible();
  });
});
