import { expect, test } from '@visualtests/playwright';

const pages = [
  { name: 'home', path: '/', heading: /I build the infrastructure/ },
  { name: 'writing', path: '/writing/', heading: 'Writing' },
  { name: 'projects', path: '/projects/', heading: 'Projects' },
  { name: 'about', path: '/about/', heading: 'About' },
];

for (const { name, path, heading } of pages) {
  test(name, async ({ page, visualtests }) => {
    const response = await page.goto(path);
    expect(response?.ok()).toBe(true);
    await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
    await visualtests.screenshot(name, {
      fullPage: true,
      // Ignore live values so routine stats refreshes don't count as design changes.
      ignore: ['.facts .num', '.sparkline-wrap', '.freshness', '.stars', '.stars-inline'],
    });
  });
}
