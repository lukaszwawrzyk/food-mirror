import { spawnSync, SpawnSyncOptions } from 'node:child_process';
import path from 'node:path';

const repoRoot = path.resolve(__dirname, '..', '..', '..');
const composeFile = path.join(repoRoot, 'food', 'e2e', 'docker-compose.e2e.yml');
const composeEnv = {
  ...process.env,
  COMPOSE_PROJECT_NAME: 'food-e2e-playwright',
};

const defaultOptions: SpawnSyncOptions = {
  cwd: repoRoot,
  env: composeEnv,
  stdio: 'inherit',
  shell: true,
};

const runOrThrow = (command: string, options: SpawnSyncOptions = defaultOptions): void => {
  const result = spawnSync(command, { ...defaultOptions, ...options });
  if (result.status !== 0) {
    throw new Error(`Command failed: ${command}`);
  }
};

export const resetEnvironment = (): void => {
  runOrThrow('bazel run //food/backend:image.load');
  runOrThrow('bazel run //food/frontend:image.load');

  runOrThrow(`docker compose -f ${composeFile} down -v --remove-orphans`);
  runOrThrow(`docker compose -f ${composeFile} up -d --wait --force-recreate`);
};

export const teardownEnvironment = (): void => {
  runOrThrow(`docker compose -f ${composeFile} down -v --remove-orphans`);
};
