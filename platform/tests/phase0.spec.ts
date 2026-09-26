import { test, expect, type Page, type Response } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const rpcPath = "/rest/v1/rpc/platform_health";
const expectedHealth = {
  service: "algorithmics-thailand",
  status: "ok",
  phase: 0,
};
const roles = [
  {
    path: "/learn",
    en: "Student",
    th: "นักเรียน",
    heading: "A little curiosity. A world of ideas.",
  },
  {
    path: "/family",
    en: "Parent",
    th: "ผู้ปกครอง",
    heading: "A window into their discoveries",
  },
  {
    path: "/teach",
    en: "Teacher",
    th: "ครู",
    heading: "More room for teaching",
  },
  {
    path: "/admin",
    en: "Admin",
    th: "ผู้ดูแล",
    heading: "A clear view of the school",
  },
] as const;

function healthResponse(page: Page) {
  return page.waitForResponse(
    (response) =>
      new URL(response.url()).pathname === rpcPath &&
      response.request().method() === "POST",
  );
}

async function verifyRealHealth(response: Response) {
  // This gate never substitutes an intercepted success or skips an unavailable backend.
  expect(["127.0.0.1", "localhost"]).toContain(
    new URL(response.url()).hostname,
  );
  expect(response.ok()).toBe(true);
  expect(await response.json()).toEqual(expectedHealth);
}

async function openConnected(page: Page, path: string) {
  const response = healthResponse(page);
  await page.goto(path);
  await verifyRealHealth(await response);
  await expect(page.getByTestId("platform-health")).toHaveAttribute(
    "data-state",
    "connected",
  );
}

async function checkLayoutAndAccessibility(page: Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBe(true);
  const targets = page.locator(
    'nav a, .platform-topbar select, .perspective-links a, [data-testid="platform-health"] button',
  );
  for (const target of await targets.all()) {
    await expect(target).toBeVisible();
    const box = await target.boundingBox();
    expect(box, "Visible controls need a measurable target").not.toBeNull();
    expect(box!.width, "Interactive target width").toBeGreaterThanOrEqual(44);
    expect(box!.height, "Interactive target height").toBeGreaterThanOrEqual(44);
  }
  const result = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(result.violations).toEqual([]);
}

for (const language of ["th", "en"] as const) {
  for (const role of roles) {
    test(`${language} ${role.path} is an accessible preview with real local database connectivity`, async ({
      page,
    }, info) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await openConnected(page, role.path);
      await expect(page.locator("html")).toHaveAttribute("lang", "th");
      if (language === "en")
        await page
          .getByRole("combobox", { name: "ภาษา", exact: true })
          .selectOption("en");
      await expect(page.locator("html")).toHaveAttribute("lang", language);
      const nav = page.getByRole("navigation", {
        name: language === "th" ? "มุมมองตัวอย่าง" : "Preview perspectives",
      });
      await expect(
        nav.getByRole("link", { name: role[language], exact: true }),
      ).toHaveAttribute("aria-current", "page");
      await expect(page.locator(".preview-chip")).toHaveText(
        language === "th" ? "ตัวอย่างระยะที่ 0" : "Phase 0 preview",
      );
      if (language === "en") {
        await expect(page.getByRole("heading", { level: 1 })).toHaveText(
          role.heading,
        );
        await expect(page.locator(".preview-notice")).toHaveText(
          "Explore the layout. Accounts, lessons and school data are not connected yet.",
        );
        await expect(page.locator(".sidebar-note")).toContainText(
          "They do not sign you in or grant access.",
        );
      } else {
        await expect(page.getByRole("heading", { level: 1 })).toContainText(
          /[\u0e00-\u0e7f]/,
        );
        await expect(page.locator(".preview-notice")).toContainText(
          "ยังไม่เชื่อมต่อ",
        );
        await expect(page.locator(".sidebar-note")).toContainText(
          "ไม่ใช่การเข้าสู่ระบบหรือการให้สิทธิ์",
        );
      }
      await checkLayoutAndAccessibility(page);
      expect(errors).toEqual([]);
      await page.screenshot({
        path: info.outputPath(`${language}-${role.path.slice(1)}.png`),
        fullPage: true,
        animations: "disabled",
      });
    });
  }
}

test("language preference persists across reload and role-preview navigation; keyboard reaches content", async ({
  page,
}) => {
  await openConnected(page, "/learn");
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "ข้ามไปยังเนื้อหา", exact: true }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
  const language = page.getByRole("combobox", { name: "ภาษา", exact: true });
  await language.focus();
  await language.press("End");
  await page.keyboard.press("Enter");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  const response = healthResponse(page);
  await page.reload();
  await verifyRealHealth(await response);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  const nav = page.getByRole("navigation", { name: "Preview perspectives" });
  for (const role of roles.slice(1)) {
    const link = nav.getByRole("link", { name: role.en, exact: true });
    await link.focus();
    await link.press("Enter");
    await expect(page).toHaveURL(new RegExp(`${role.path}$`));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      role.heading,
    );
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
  }
  await page
    .getByRole("combobox", { name: "Language", exact: true })
    .selectOption("th");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "th");
});

test("malformed health response is not reported connected and retry reaches the real database", async ({
  page,
}) => {
  // Only the failure is fabricated. The retry must make a genuine local RPC round trip.
  const pattern = "**/rest/v1/rpc/platform_health";
  await page.route(pattern, (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ status: "ok" }),
    }),
  );
  await page.goto("/learn");
  const health = page.getByTestId("platform-health");
  await expect(health).toHaveAttribute("data-state", "unavailable");
  await expect(health.getByRole("status")).toContainText(
    "ยังเชื่อมต่อ Supabase ไม่ได้",
  );
  await page.unroute(pattern);
  const response = healthResponse(page);
  await health
    .getByRole("button", { name: "ตรวจสอบอีกครั้ง", exact: true })
    .click();
  await verifyRealHealth(await response);
  await expect(health).toHaveAttribute("data-state", "connected");
  await expect(health.getByRole("status")).toContainText(
    "เชื่อมต่อ Supabase แล้ว",
  );
});
