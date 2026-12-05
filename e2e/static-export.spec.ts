import { expect, test } from "@e2e/fixtures";

// static export の出力を、拡張子なしの URL や 404 のページも含めて配信できることを確かめる

test("各ページを拡張子なしの URL で開ける", async ({ request }) => {
  for (const path of [
    "/",
    "/rules",
    "/romaji",
    "/tips",
    "/privacy",
    "/about",
    "/contact",
  ]) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
    expect(response.headers()["content-type"], path).toContain("text/html");
  }
});

test("存在しないパスを開くと、日本語の 404 のページが出て、ゲームへ戻れる", async ({
  page,
}) => {
  const response = await page.goto("/no-such-page");
  expect(response?.status()).toBe(404);
  await expect(page).toHaveTitle(
    "ページが見つかりません | ラーメン屋台タイピング",
  );
  await expect(
    page.getByRole("heading", { level: 1, name: "ページが見つかりません" }),
  ).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    "content",
    /noindex/,
  );

  await page.getByRole("link", { name: "トップページでゲームを遊ぶ" }).click();
  await expect(page).toHaveURL("/");
});

test("404 のページはサイトマップに載らない", async ({ request }) => {
  const sitemap = await request.get("/sitemap.xml");
  expect(await sitemap.text()).not.toContain("404");
});

test("sitemap.xml・robots.txt・ads.txt・OGP 画像・アイコンが出力されている", async ({
  request,
}) => {
  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.status()).toBe(200);
  const sitemapText = await sitemap.text();
  expect(sitemapText).toContain("/privacy</loc>");
  expect(sitemapText).toContain("/rules</loc>");
  expect(sitemapText).toContain("/romaji</loc>");
  expect(sitemapText).toContain("/tips</loc>");

  const robots = await request.get("/robots.txt");
  expect(robots.status()).toBe(200);
  expect(await robots.text()).toContain("Sitemap:");

  // E2E のビルドにはダミーのパブリッシャー ID を渡している（playwright.config.ts）
  const adsTxt = await request.get("/ads.txt");
  expect(adsTxt.status()).toBe(200);
  expect(await adsTxt.text()).toBe(
    "google.com, pub-0000000000000000, DIRECT, f08c47fec0942fa0\n",
  );

  for (const [path, contentType] of [
    ["/opengraph-image", "image/png"],
    ["/twitter-image", "image/png"],
    ["/apple-icon", "image/png"],
    ["/icon.svg", "image/svg+xml"],
  ]) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
    expect(response.headers()["content-type"], path).toBe(contentType);
    expect((await response.body()).length, path).toBeGreaterThan(0);
  }
});
