import { expect, Locator, Page } from "@playwright/test";

export class HomePage {
  private readonly header: Locator;
  private readonly plannerLink: Locator;
  private readonly shoppingLink: Locator;

  constructor(private readonly page: Page) {
    this.header = page.getByTestId("home-greeting");
    this.plannerLink = page.getByTestId("home-plan-meals");
    this.shoppingLink = page.getByTestId("home-shopping-list");
  }

  async expectGreeting(displayName: string): Promise<void> {
    await expect(this.header).toContainText(displayName);
  }

  async expectDashboardShortcuts(): Promise<void> {
    await expect(this.plannerLink).toBeVisible();
    await expect(this.shoppingLink).toBeVisible();
  }
}
