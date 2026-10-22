import { expect, test } from "@playwright/test";

test("login page offers password recovery", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByRole("heading", { name: /sign in/i })).toBeVisible();
  await expect(page.getByRole("link", { name: /forgot password/i })).toHaveAttribute(
    "href",
    "/forgot-password"
  );
});

test("forgot password page asks for an email", async ({ page }) => {
  await page.goto("/forgot-password");
  await expect(page.getByLabel(/email/i)).toBeVisible();
  await expect(page.getByRole("button", { name: /send reset link/i })).toBeVisible();
});

test("registration explains the 8 character minimum", async ({ page }) => {
  await page.goto("/register");
  await expect(page.getByText(/at least 8 characters/i).first()).toBeVisible();
});

test("status board requires sign in", async ({ page }) => {
  await page.goto("/board");
  await expect(page).toHaveURL(/\/login\?redirectTo=%2Fboard|\/login\?redirectTo=\/board/);
});
