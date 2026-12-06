import { expect, type Page, test } from "@playwright/test";

const PASSWORD = "e2e-password-123";

function uniqueEmail() {
  return `e2e-${crypto.randomUUID()}@example.com`;
}

async function fillPasswordForm(page: Page, email: string) {
  // Scope to the "Пароль" tab: the OTP tab has its own email field, and the
  // tab panel itself is labelled "Пароль" via aria-labelledby.
  const panel = page.getByRole("tabpanel", { name: "Пароль" });
  await panel.getByLabel("Электронная почта").fill(email);
  await panel.getByLabel("Пароль", { exact: true }).fill(PASSWORD);
}

// The app uses next-intl with localePrefix "always", so the dashboard lands
// on /<locale> rather than the bare root. Generous timeouts: the dev database
// is remote, so a sign-up round trip takes seconds.
const DASHBOARD_URL = /\/ru\/?$/;
const URL_TIMEOUT = 15_000;

test("signs up, keeps the session and signs back in", async ({
  page,
  browser,
}) => {
  test.setTimeout(90_000);
  const email = uniqueEmail();

  await page.goto("/auth/signup");
  await fillPasswordForm(page, email);
  await page.getByRole("button", { name: "Создать аккаунт" }).click();

  await expect(page).toHaveURL(DASHBOARD_URL, { timeout: URL_TIMEOUT });
  await page.reload();
  await expect(page).toHaveURL(DASHBOARD_URL, { timeout: URL_TIMEOUT });

  // A fresh browser context has no cookies: sign in with the same account.
  const context = await browser.newContext();
  const fresh = await context.newPage();
  await fresh.goto("/auth/login");
  await fillPasswordForm(fresh, email);
  await fresh.getByRole("button", { name: "Войти" }).click();

  await expect(fresh).toHaveURL(DASHBOARD_URL, { timeout: URL_TIMEOUT });
  await context.close();
});

test("rejects unknown credentials", async ({ page }) => {
  await page.goto("/auth/login");
  await fillPasswordForm(page, uniqueEmail());
  await page.getByRole("button", { name: "Войти" }).click();

  await expect(
    page.locator("[data-sonner-toast][data-type='error']"),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/auth\/login$/);
});
