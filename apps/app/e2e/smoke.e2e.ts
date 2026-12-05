import { expect, test } from "@playwright/test";

test("redirects anonymous visitors to the login page", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveURL(/\/auth\/login$/);
});

test("renders the login form", async ({ page }) => {
  await page.goto("/auth/login");

  await expect(page.getByText("Welcome back")).toBeVisible();
  // Labels must be wired to the inputs (FormLabel htmlFor → FormControl id).
  const panel = page.getByRole("tabpanel", { name: "Password" });
  await expect(panel.getByLabel("Email")).toHaveAttribute("type", "email");
  await expect(panel.getByLabel("Password", { exact: true })).toHaveAttribute(
    "type",
    "password",
  );
  await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Forgot password?" }),
  ).toBeVisible();
});
