import { expect, test } from '@playwright/test';
import { seedAcceptedCookieConsent } from './helpers/cookieConsent.js';

const FORBIDDEN_DICE_CONTROL_PATTERN = /roll\s*d\d+|roll\s*dice|digital\s*dice|auto[-\s]?roll/i;

test.use({ viewport: { width: 1280, height: 840 } });

test.beforeEach(async ({ page }) => {
  await seedAcceptedCookieConsent(page);
});

test.describe('MH-201 — AuthModal (Google OAuth + Email/Password)', () => {
  test('opens AuthModal from GlobalNav Sign in button with Google OAuth, Email/Password form, mode tabs, and zero dice rollers', async ({
    page,
  }) => {
    await page.goto('/');

    const globalChrome = page.locator('header, nav');
    const signInTrigger = globalChrome.getByRole('button', { name: /Sign in/i }).first();
    await expect(signInTrigger).toBeVisible();
    await signInTrigger.click();

    const modal = page.getByRole('dialog');
    await expect(modal).toBeVisible();

    // Google OAuth action
    const googleAction = modal
      .getByRole('link', { name: /Continue with Google/i })
      .or(modal.getByRole('button', { name: /Continue with Google/i }))
      .first();
    await expect(googleAction).toBeVisible();

    // Tabs to switch between Sign In and Create Account
    const signInTab = modal.getByRole('tab', { name: /Sign In/i });
    const createAccountTab = modal.getByRole('tab', { name: /Create Account/i });
    await expect(signInTab).toBeVisible();
    await expect(createAccountTab).toBeVisible();

    // Email and Password form inputs in Sign In mode
    await expect(modal.getByLabel(/Email/i)).toBeVisible();
    await expect(modal.getByLabel(/Password/i)).toBeVisible();

    // Switch to Create Account tab and back to Sign In
    await createAccountTab.click();
    await expect(createAccountTab).toHaveAttribute('aria-selected', 'true');
    await expect(modal.getByLabel(/Email/i)).toBeVisible();
    await expect(modal.getByLabel(/Password/i)).toBeVisible();

    await signInTab.click();
    await expect(signInTab).toHaveAttribute('aria-selected', 'true');

    // Physical Dice First rule — zero digital dice roller controls inside the AuthModal
    const modalInteractiveTexts = await modal
      .locator('button, a, [role="button"], input[type="button"], input[type="submit"]')
      .allTextContents();

    const offendingControls = modalInteractiveTexts.filter((text) =>
      FORBIDDEN_DICE_CONTROL_PATTERN.test(text),
    );
    expect(offendingControls).toEqual([]);
  });
});
