import type { TokenPair } from '../../api/gen/types.gen';

const REFRESH_TOKEN_STORAGE_KEY = 'food.auth.refreshToken';

let accessToken: string | null = null;
let volatileRefreshToken: string | null = null;
let persistRefreshToken = false;

const isBrowser = (): boolean => typeof window !== 'undefined';

const readFromStorage = (): string | null => {
  if (!isBrowser()) {
    return null;
  }
  try {
    return window.localStorage.getItem(REFRESH_TOKEN_STORAGE_KEY);
  } catch (error) {
    console.warn('Unable to access localStorage', error);
    return null;
  }
};

const writeToStorage = (token: string | null): void => {
  if (!isBrowser()) {
    return;
  }
  try {
    if (!token) {
      window.localStorage.removeItem(REFRESH_TOKEN_STORAGE_KEY);
      return;
    }
    window.localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, token);
  } catch (error) {
    console.warn('Unable to persist refresh token', error);
  }
};

export const tokenStorage = {
  hydrate(): string | null {
    const storedToken = readFromStorage();
    if (storedToken) {
      volatileRefreshToken = storedToken;
      persistRefreshToken = true;
      return storedToken;
    }
    return null;
  },
  setTokens(tokens: TokenPair): void {
    accessToken = tokens.accessToken;
    volatileRefreshToken = tokens.refreshToken;
    if (persistRefreshToken) {
      writeToStorage(tokens.refreshToken);
    }
  },
  setPersist(shouldPersist: boolean): void {
    persistRefreshToken = shouldPersist;
    if (!shouldPersist) {
      writeToStorage(null);
    } else if (volatileRefreshToken) {
      writeToStorage(volatileRefreshToken);
    }
  },
  clear(): void {
    accessToken = null;
    volatileRefreshToken = null;
    persistRefreshToken = false;
    writeToStorage(null);
  },
  getAccessToken(): string | null {
    return accessToken;
  },
  getRefreshToken(): string | null {
    if (persistRefreshToken) {
      const stored = readFromStorage();
      if (stored) {
        volatileRefreshToken = stored;
        return stored;
      }
    }
    if (volatileRefreshToken) {
      return volatileRefreshToken;
    }
    const stored = readFromStorage();
    if (stored) {
      persistRefreshToken = true;
      volatileRefreshToken = stored;
      return stored;
    }
    return null;
  },
  hasSession(): boolean {
    return Boolean(accessToken || this.getRefreshToken());
  },
  shouldPersist(): boolean {
    return persistRefreshToken;
  },
};
