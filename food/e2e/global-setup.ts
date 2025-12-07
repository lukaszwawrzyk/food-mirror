import type { FullConfig } from '@playwright/test';

import { resetEnvironment } from './support/testEnvironment';

const globalSetup = async (_config: FullConfig): Promise<void> => {
  resetEnvironment();
};

export default globalSetup;
