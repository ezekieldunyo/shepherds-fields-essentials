import { expect, test, type Page } from "@playwright/test";

// Reads pages only: nothing here places an order or changes any data.
test.use({ viewport: { width: 360, height: 740 } });

const PHONE_LINK = /^tel:\+233\d{9}$/;
const WHATSAPP_LINK = /^https:\/\/wa\.me\/233\d{9}(\?text=.+)?$/;
const OTHER_SITES = [
  "https://www.google.com/maps/",
  "https://www.dataprotection.org.gh",
];

async function hrefs(page: Page): Promise<string[]> {
  return page
    .locator("a[href]")
    .evaluateAll((links) => links.map((a) => a.getAttribute("href")!));
}

/** How many pixels the page can scroll sideways. It should be none. */
async function sidewaysScroll(page: Page): Promise<number> {
  return page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
}

test("every link in the shop works and every page fits a small phone", async ({
  page,
}) => {
  test.setTimeout(300_000);
  const queue = ["/", "/cart", "/checkout", "/search?q=zzzz"];
  const seen = new Set(queue);
  const problems: string[] = [];

  for (let path = queue.shift(); path; path = queue.shift()) {
    const response = await page.goto(path);
    if (response?.status() !== 200) {
      problems.push(`${path}: status ${response?.status()}`);
      continue;
    }
    await expect(page.locator("h1, h2").first()).toBeVisible();
    const extra = await sidewaysScroll(page);
    if (extra > 0) problems.push(`${path}: ${extra}px too wide`);

    for (const href of await hrefs(page)) {
      if (href.startsWith("#")) continue;
      if (href.startsWith("/")) {
        if (!seen.has(href)) {
          seen.add(href);
          queue.push(href);
        }
      } else if (
        !PHONE_LINK.test(href) &&
        !WHATSAPP_LINK.test(href) &&
        !OTHER_SITES.some((site) => href.startsWith(site))
      ) {
        problems.push(`${path}: unexpected link ${href}`);
      }
    }
  }

  expect(problems).toEqual([]);
  for (const path of ["/shop", "/about", "/privacy", "/track"]) {
    expect(seen).toContain(path);
  }
});

test("home shelves swipe sideways on phones and show 4 across on desktop", async ({
  page,
}) => {
  await page.goto("/");
  const shelves = page.locator("main section");
  expect(await shelves.count()).toBeGreaterThan(0);
  for (const shelf of await shelves.all()) {
    const count = await shelf.getByRole("listitem").count();
    expect(count).toBeGreaterThan(0);
    expect(count).toBeLessThanOrEqual(4);
  }

  const row = shelves.first().getByRole("list");
  const items = row.getByRole("listitem");
  const hidden = () => row.evaluate((el) => el.scrollWidth - el.clientWidth);
  if ((await items.count()) > 2) expect(await hidden()).toBeGreaterThan(0);

  await page.setViewportSize({ width: 1280, height: 800 });
  expect(await hidden()).toBeLessThanOrEqual(0);
  const tops = await items.evaluateAll((all) =>
    all.map((el) => el.getBoundingClientRect().top),
  );
  expect(new Set(tops).size).toBe(1);
});

test("See all opens the category", async ({ page }) => {
  await page.goto("/");
  const shelf = page.locator("main section").first();
  const name = await shelf.getByRole("heading").innerText();
  await shelf.getByRole("link", { name: `See all ${name}` }).click();
  await expect(page).toHaveURL(/\/c\/[a-z-]+$/);
  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
});

test("a wrong address shows the shop's own page", async ({ page }) => {
  for (const path of ["/nothing-here", "/p/nothing-here", "/c/nothing-here"]) {
    await page.goto(path);
    await expect(
      page.getByRole("heading", { name: "Sorry, we can't find that page" }),
    ).toBeVisible();
    expect(await sidewaysScroll(page)).toBeLessThanOrEqual(0);
  }
});

test("the empty cart leads back to the products", async ({ page }) => {
  await page.goto("/cart");
  await expect(page.getByText("Your cart is empty")).toBeVisible();
  await page.getByRole("link", { name: "Start shopping" }).click();
  await expect(page).toHaveURL("/shop");
});

test("home and products have a preview picture for WhatsApp", async ({
  page,
  request,
}) => {
  await page.goto("/shop");
  const product = await page
    .locator('main a[href^="/p/"]')
    .first()
    .getAttribute("href");
  for (const path of ["/", product!]) {
    const html = await (await request.get(path)).text();
    const image = html.match(/property="og:image" content="([^"]+)"/)?.[1];
    expect(image, `og:image on ${path}`).toBeTruthy();
    const picture = await request.get(image!.replaceAll("&amp;", "&"));
    expect(picture.status()).toBe(200);
    expect(picture.headers()["content-type"]).toMatch(/^image\//);
    // WhatsApp skips large pictures.
    expect((await picture.body()).length).toBeLessThan(300_000);
  }
});
