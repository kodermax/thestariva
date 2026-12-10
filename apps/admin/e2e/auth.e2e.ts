import { type Browser, expect, type Page, test } from "@playwright/test";
import { closeDb, db } from "@thestariva/db";

const PASSWORD = "e2e-password-123";

function uniqueEmail() {
  return `e2e-${crypto.randomUUID()}@example.com`;
}

// Better Auth limits code requests per client IP. Each test gets its own
// address so a retried run is not throttled by the attempts of the last one.
async function newContext(browser: Browser, tag: string) {
  return browser.newContext({
    extraHTTPHeaders: { "x-forwarded-for": `203.0.113.${tag}` },
  });
}

async function fillPasswordForm(page: Page, email: string) {
  // Scope to the "Пароль" tab: the OTP tab has its own email field, and the
  // tab panel itself is labelled "Пароль" via aria-labelledby.
  const panel = page.getByRole("tabpanel", { name: "Пароль" });
  await panel.getByLabel("Электронная почта").fill(email);
  await panel.getByLabel("Пароль", { exact: true }).fill(PASSWORD);
}

// Password sign-up is closed, so an account is created by entering the code
// mailed to its address. The code is read from the database instead of an
// inbox; the app reaches the /auth/otp page only once the code is stored.
async function signInWithCode(page: Page, email: string) {
  const panel = page.getByRole("tabpanel", { name: "Код из письма" });
  await panel.getByLabel("Электронная почта").fill(email);
  // "Отправить код" when signing in, "Прислать код для создания аккаунта"
  // when signing up.
  await panel
    .getByRole("button", {
      name: /^(?:Отправить код|Прислать код для создания аккаунта)$/,
    })
    .click();

  await expect(page).toHaveURL(/\/auth\/otp/);
  const stored = await db.query.verification.findFirst({
    where: (row, { eq }) => eq(row.identifier, `sign-in-otp-${email}`),
  });
  // The row holds "<code>:<failed attempts>".
  const code = stored?.value.split(":")[0];
  if (!code) {
    throw new Error(`No sign-in code was stored for ${email}`);
  }

  // Entering the last digit submits the form by itself.
  await page.getByLabel("Код подтверждения").fill(code);
}

// The app uses next-intl with localePrefix "always", so the dashboard lands
// on /<locale> rather than the bare root. Generous timeouts: the dev database
// is remote, so a sign-up round trip takes seconds.
const DASHBOARD_URL = /\/ru\/?$/;
const URL_TIMEOUT = 15_000;

test.afterAll(async () => {
  await closeDb();
});

test("signs up with a code, keeps the session and signs back in", async ({
  browser,
}) => {
  test.setTimeout(90_000);
  const email = uniqueEmail();

  const context = await newContext(browser, "10");
  const page = await context.newPage();
  await page.goto("/auth/signup");
  await signInWithCode(page, email);

  await expect(page).toHaveURL(DASHBOARD_URL, { timeout: URL_TIMEOUT });
  await page.reload();
  await expect(page).toHaveURL(DASHBOARD_URL, { timeout: URL_TIMEOUT });
  await context.close();

  // A fresh browser context has no cookies: sign in with the same account.
  const freshContext = await newContext(browser, "11");
  const fresh = await freshContext.newPage();
  await fresh.goto("/auth/login");
  await fresh.getByRole("tab", { name: "Код из письма" }).click();
  await signInWithCode(fresh, email);

  await expect(fresh).toHaveURL(DASHBOARD_URL, { timeout: URL_TIMEOUT });
  await freshContext.close();
});

test("offers no password sign-up", async ({ page }) => {
  await page.goto("/auth/signup");

  await expect(page.getByRole("tab", { name: "Пароль" })).toHaveCount(0);
  await expect(
    page.getByRole("tabpanel", { name: "Код из письма" }),
  ).toBeVisible();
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
