import { expect, Locator, Page } from "@playwright/test";

type RegistrationData = {
  email: string;
  displayName: string;
  password: string;
  remember?: boolean;
};

export class RegisterPage {
  private readonly emailInput: Locator;
  private readonly displayNameInput: Locator;
  private readonly passwordInput: Locator;
  private readonly rememberCheckbox: Locator;
  private readonly submitButton: Locator;

  constructor(private readonly page: Page) {
    this.emailInput = page.getByTestId("register-email");
    this.displayNameInput = page.getByTestId("register-display-name");
    this.passwordInput = page.getByTestId("register-password");
    this.rememberCheckbox = page.getByTestId("register-remember");
    this.submitButton = page.getByTestId("register-submit");
  }

  async goto(): Promise<void> {
    await this.page.goto("/register");
    await expect(this.submitButton).toBeVisible();
  }

  async register(user: RegistrationData): Promise<void> {
    await this.emailInput.fill(user.email);
    await this.displayNameInput.fill(user.displayName);
    await this.passwordInput.fill(user.password);

    if (user.remember === false) {
      await this.rememberCheckbox.uncheck();
    }

    await this.submitButton.click();
  }
}
