import { teardownEnvironment } from './support/testEnvironment';

const globalTeardown = async (): Promise<void> => {
  teardownEnvironment();
};

export default globalTeardown;
