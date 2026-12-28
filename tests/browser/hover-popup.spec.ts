import { expect, storyUrl, test } from "./fixtures";
import type { Page } from "@playwright/test";

async function openPopupStory(page: Page) {
  await page.goto(storyUrl);
  const drawer = page.locator("sugarcube-inspector");
  await drawer.getByRole("button", { name: "Resize SugarCube Inspector" }).press("Enter");
  await drawer.getByRole("button", { name: "Switch to click-to-toggle mode", exact: true }).click();
  await drawer.getByRole("tab", { name: "Variables", exact: true }).click();
  return { drawer, score: drawer.getByRole("button", { name: /^score\s*:/ }),
    popup: drawer.getByRole("dialog", { name: "Variable details popup" }) };
}

test("mouse-opened details close on mouse leave even after clicking a control", async ({ page }) => {
  const { score, popup } = await openPopupStory(page);
  await score.hover();
  await expect(popup).toBeVisible();
  const copy = popup.getByRole("button", { name: "Copy Value" });
  await copy.click();
  await expect(copy).toBeFocused();
  await page.mouse.move(100, 500);
  await expect(popup).toHaveCount(0);
});

test("keyboard-opened details ignore mouse leave and close when focus leaves", async ({ page }) => {
  const { drawer, score, popup } = await openPopupStory(page);
  await score.hover();
  await expect(popup).toBeVisible();
  await page.mouse.move(100, 500);
  await expect(popup).toHaveCount(0);
  await score.focus();
  await score.press("Tab");
  await page.keyboard.press("Shift+Tab");
  await expect(score).toBeFocused();
  await expect(popup).toBeVisible();
  await score.press("F2");
  await expect(popup).toBeFocused();
  await popup.getByRole("button", { name: "Copy Value" }).click();
  await page.mouse.move(100, 500);
  // Wait beyond the mouse-leave delay to verify keyboard focus keeps it open.
  await page.waitForTimeout(300);
  await expect(popup).toBeVisible();
  await popup.getByRole("button", { name: "Copy Value" }).click();
  await drawer.getByRole("tab", { name: "Variables", exact: true }).focus();
  await expect(popup).toHaveCount(0);
  await page.waitForTimeout(350);
  await expect(popup).toHaveCount(0);
  await score.focus();
  await expect(popup).toBeVisible();
  await drawer.getByRole("tab", { name: "Variables", exact: true }).focus();
  await expect(popup).toHaveCount(0);
});

test("opens interactive details at the pointer and dismisses them with Escape", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(storyUrl);
  const drawer = page.locator("sugarcube-inspector");
  const handle = drawer.getByRole("button", { name: "Resize SugarCube Inspector" });
  await handle.press("Enter");
  await drawer.getByRole("button", { name: "Switch to click-to-toggle mode", exact: true }).click();
  await drawer.getByRole("tab", { name: "Variables", exact: true }).click();
  for (let index = 0; index < 10; index++) await handle.press("ArrowLeft");
  await expect(drawer.getByRole("button", { name: /^Show full value for/ })).toHaveCount(0);
  const score = drawer.getByRole("button", { name: /^score\s*:/ });
  const bounds = await score.boundingBox();
  await score.hover({ position: { x: 30, y: 10 } });
  const popup = drawer.getByRole("dialog", { name: "Variable details popup" });
  await expect(popup).toBeVisible();
  await expect(handle).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(popup).toHaveCount(0);
  await expect(handle).toBeFocused();
  await page.mouse.move(100, 500);
  await score.hover({ position: { x: 30, y: 10 } });
  await expect(popup).toBeVisible();
  await score.focus();
  await score.press("F2");
  await expect(popup).toBeFocused();
  const popupBounds = await popup.boundingBox();
  const distanceX = Math.min(Math.abs(popupBounds!.x - bounds!.x - 30),
    Math.abs(popupBounds!.x + popupBounds!.width - bounds!.x - 30));
  expect(distanceX).toBeLessThan(30);
  await popup.hover();
  await popup.getByRole("button", { name: "Copy Path" }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("$score");
  await popup.getByRole("button", { name: "Copy Value" }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("7");
  await page.screenshot({ path: "output/playwright/hover-details.png" });
  await page.keyboard.press("Escape");
  await expect(popup).toHaveCount(0);
  await expect(score).toBeFocused();
  await score.press("F2");
  await expect(popup).toBeVisible();
  await expect(popup).toBeFocused();
  await page.keyboard.press("Escape");
  await drawer.getByRole("button", { name: /^inventory\s*:/ }).hover();
  await expect(drawer.getByRole("tooltip").filter({ hasText: "Array" })).toBeVisible();
  await page.screenshot({ path: "output/playwright/hover-type.png" });
  await page.mouse.move(100, 500);
  await expect(drawer.getByRole("tooltip", { name: "Variable type" })).toHaveCount(0);
});
