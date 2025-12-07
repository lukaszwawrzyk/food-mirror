import { test } from '@playwright/test';
import { randomUUID } from 'node:crypto';

import { HomePage } from '../po/HomePage';
import { RegisterPage } from '../po/RegisterPage';

test.describe('user onboarding', () => {
  test('allows creating a new account and viewing the dashboard preview', async ({ page }) => {
    const registerPage = new RegisterPage(page);
    const homePage = new HomePage(page);

    const user = {
      email: `e2e-${randomUUID()}@example.com`,
      password: 'Password123!',
      displayName: 'E2E Planner',
    };

    await registerPage.goto();
    await registerPage.register(user);
    await page.waitForURL('**/');

    await homePage.expectGreeting(user.displayName);
    await homePage.expectDashboardShortcuts();
  });
});
