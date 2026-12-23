import { expect, test } from "./test-fixtures.js";

const siteUrl = "https://codesesh.xingkaixin.me";

test("serves one English site", async ({ page }) => {
  await page.goto("/");

  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `${siteUrl}/`);
  await expect(page.locator('link[rel="alternate"][hreflang="x-default"]')).toHaveAttribute(
    "href",
    `${siteUrl}/`,
  );
  await expect(page.locator('a[href^="/ja/"]')).toHaveCount(0);
});

test("copies the install command with the clipboard API", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: (value: string) => {
          Reflect.set(window, "__copiedCommand", value);
          return Promise.resolve();
        },
      },
    });
  });
  await page.goto("/");

  const copy = page.locator(".hero [data-copy-command]");
  await copy.click();

  await expect(copy.locator("[data-copy-text]")).toHaveText("Copied");
  await expect
    .poll(() =>
      page.evaluate(() => ("__copiedCommand" in window ? window.__copiedCommand : undefined)),
    )
    .toBe("npx codesesh");

  await page.locator("#cta-install-panel-npm [data-copy-command]").click();
  await expect
    .poll(() =>
      page.evaluate(() => ("__copiedCommand" in window ? window.__copiedCommand : undefined)),
    )
    .toBe("npx codesesh@latest");
});
