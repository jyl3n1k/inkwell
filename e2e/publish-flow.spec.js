import { randomUUID } from "node:crypto";
import { test, expect, devices } from "@playwright/test";

const viewports = [
  { name: "mobile", viewport: devices["iPhone 13"].viewport },
  { name: "tablet", viewport: { width: 768, height: 1024 } },
  { name: "desktop", viewport: { width: 1280, height: 800 } },
];

// One UI registration and three logins use four of the five allowed auth requests.
// Keep one journey so every viewport still publishes and checks logout/login without
// weakening the production rate limit or relying on ordering between separate tests.
test("register through the UI, publish at every viewport, log out and log back in", async ({ page }) => {
  const runId = randomUUID();
  const email = `e2e-${runId}@example.com`;
  const displayName = `E2E ${runId}`;
  await page.setViewportSize(viewports[0].viewport);
  await page.goto("/write");
  await expect(page).toHaveURL("/login");
  await page.getByRole("link", { name: "Register", exact: true }).click();
  await page.getByLabel("Display name", { exact: true }).fill(displayName);
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill("correcthorse");
  await page.getByRole("button", { name: "Register", exact: true }).click();
  await expect(page).toHaveURL("/");
  await expect(page.getByText(`Signed in as ${displayName}`)).toBeVisible();
  expect(await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem("inkwell_user"))).sort()))
    .toEqual(["displayName", "id"]);

  for (const { name, viewport } of viewports) {
    await test.step(name, async () => {
      await page.setViewportSize(viewport);
      const title = `Hello from ${name} (${runId})`;
      await page.getByRole("link", { name: "Write", exact: true }).click();
      await page.getByLabel("Title", { exact: true }).fill(title);
      await page.getByLabel("Body", { exact: true }).fill("Published end to end.");
      await page.getByRole("button", { name: "Publish", exact: true }).click();
      await expect(page).toHaveURL("/");
      const post = page.getByRole("listitem").filter({ hasText: title });
      await expect(post.getByRole("heading", { name: title, exact: true })).toBeVisible();
      await expect(post.getByText(`By ${displayName}`, { exact: false })).toBeVisible();
      await expect(post.locator("time")).toHaveAttribute("datetime", /.+/);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      await page.reload();
      await expect(page.getByText(`Signed in as ${displayName}`)).toBeVisible();
      await page.getByRole("button", { name: "Log out" }).click();
      await expect(page.getByRole("link", { name: "Log in", exact: true })).toBeVisible();
      await expect(page.getByRole("link", { name: "Write", exact: true })).toHaveCount(0);
      expect(await page.evaluate(() => localStorage.getItem("inkwell_access_token"))).toBeNull();
      expect(await page.evaluate(() => localStorage.getItem("inkwell_user"))).toBeNull();
      await page.getByRole("link", { name: "Log in", exact: true }).click();
      await page.getByLabel("Email", { exact: true }).fill(email);
      await page.getByLabel("Password", { exact: true }).fill("correcthorse");
      await page.getByRole("button", { name: "Log In", exact: true }).click();
      await expect(page).toHaveURL("/");
      await expect(page.getByText(`Signed in as ${displayName}`)).toBeVisible();
    });
  }
});
