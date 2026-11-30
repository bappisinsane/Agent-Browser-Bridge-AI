import { afterAll, beforeAll, describe, expect, it, type TestContext } from 'vitest';
import { chromium, type Browser, type Page } from 'playwright';
import { annotateInteractive } from '../src/browser/agent.js';

let browser: Browser | undefined;
let page: Page | undefined;
let launchError: Error | undefined;

beforeAll(async () => {
  try {
    browser = await chromium.launch({ headless: true });
    page = await browser.newPage();
  } catch (err) {
    launchError = err instanceof Error ? err : new Error(String(err));
  }
});

afterAll(async () => {
  await browser?.close();
});

function requirePage(ctx: TestContext): Page {
  if (!page) {
    ctx.skip(
      `chromium unavailable (run 'npx playwright install chromium'): ${launchError?.message ?? 'no page'}`,
    );
  }
  return page!;
}

describe('annotateInteractive', () => {
  it('annotates a blank page without a browser-side __name global', async (ctx) => {
    const page = requirePage(ctx);
    await page.goto('about:blank');
    await page.evaluate(() => {
      delete (globalThis as any).__name;
    });

    const result = await annotateInteractive(page, 'test-blank');

    expect(result.elements).toEqual([]);
    expect(result.imageB64.length).toBeGreaterThan(100);
  });

  it('annotates simple interactive content', async (ctx) => {
    const page = requirePage(ctx);
    await page.setContent(`
      <main>
        <a href="/alpha">Alpha link</a>
        <button>Beta button</button>
        <input aria-label="Gamma input" />
      </main>
    `);

    const result = await annotateInteractive(page, 'test-simple');

    expect(result.elements.map((el) => el.name)).toEqual(expect.arrayContaining([
      'Alpha link',
      'Beta button',
      'Gamma input',
    ]));
  });
});
