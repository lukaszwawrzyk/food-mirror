import { useSyncExternalStore } from 'react';
import { onlineManager as queryOnlineManager } from '@tanstack/react-query';

type Listener = () => void;

const onlineListeners = new Set<Listener>();
const visibilityListeners = new Set<Listener>();

let isOnline = typeof window === 'undefined' ? true : navigator.onLine;
let onlineDebounceTimer: ReturnType<typeof setTimeout> | null = null;

const notifyOnline = () => {
  for (const listener of onlineListeners) {
    listener();
  }
};

const notifyVisibility = () => {
  for (const listener of visibilityListeners) {
    listener();
  }
};

const setOnlineStatusInternal = (nextStatus: boolean, immediate = false) => {
  if (isOnline === nextStatus) {
    return;
  }

  // Clear any existing debounce timer
  if (onlineDebounceTimer) {
    clearTimeout(onlineDebounceTimer);
    onlineDebounceTimer = null;
  }

  if (immediate) {
    // Immediate mode - apply immediately (used for initialization)
    isOnline = nextStatus;
    queryOnlineManager.setOnline(isOnline);
    notifyOnline();
  } else {
    // Debounce both online and offline transitions to avoid flicker
    // Use 2 seconds to ensure stable state during intermittent network issues
    onlineDebounceTimer = setTimeout(() => {
      isOnline = nextStatus;
      queryOnlineManager.setOnline(isOnline);
      notifyOnline();
      onlineDebounceTimer = null;
    }, 2000);
  }
};

const refreshOnlineStatus = () => {
  if (typeof navigator === 'undefined') {
    return;
  }

  setOnlineStatusInternal(navigator.onLine);
};

if (typeof window !== 'undefined') {
  queryOnlineManager.setOnline(isOnline);

  const handleOnline = () => setOnlineStatusInternal(true, false);
  const handleOffline = () => setOnlineStatusInternal(false, false);
  const handleVisibility = () => {
    if (document.hidden) {
      return;
    }

    refreshOnlineStatus();
    notifyVisibility();
  };

  window.addEventListener('online', handleOnline);
  window.addEventListener('offline', handleOffline);
  document.addEventListener('visibilitychange', handleVisibility);
}

export const subscribeOnlineStatus = (listener: Listener) => {
  onlineListeners.add(listener);
  return () => {
    onlineListeners.delete(listener);
  };
};

export const subscribeVisibilityChange = (listener: Listener) => {
  visibilityListeners.add(listener);
  return () => {
    visibilityListeners.delete(listener);
  };
};

export const getIsOnline = () => isOnline;

export const isDocumentVisible = () =>
  typeof document === 'undefined' ? true : !document.hidden;

export const useOnlineStatus = () =>
  useSyncExternalStore(subscribeOnlineStatus, getIsOnline, () => true);

export const setOnlineStatus = (nextStatus: boolean, immediate = false) => {
  setOnlineStatusInternal(nextStatus, immediate);
};
