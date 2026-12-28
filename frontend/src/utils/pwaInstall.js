let deferredPrompt = null;
const listeners = new Set();

function isStandaloneMode() {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(display-mode: standalone)')?.matches ||
    window.navigator.standalone === true
  );
}

function isIosDevice() {
  if (typeof navigator === 'undefined') return false;
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

let state = {
  canInstallNatively: false,
  isInstalled: isStandaloneMode(),
  isIos: isIosDevice(),
};

function notify() {
  listeners.forEach((cb) => cb({ ...state }));
}

let initialized = false;

export function initPwaInstall() {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  state = {
    ...state,
    isInstalled: isStandaloneMode(),
    isIos: isIosDevice(),
  };

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    state = { ...state, canInstallNatively: true };
    notify();
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    state = { ...state, canInstallNatively: false, isInstalled: true };
    notify();
  });

  const media = window.matchMedia?.('(display-mode: standalone)');
  media?.addEventListener?.('change', (e) => {
    if (e.matches) {
      deferredPrompt = null;
      state = { ...state, canInstallNatively: false, isInstalled: true };
      notify();
    }
  });
}

export function getPwaInstallState() {
  return { ...state };
}

export function subscribePwaInstall(cb) {
  listeners.add(cb);
  cb({ ...state });
  return () => listeners.delete(cb);
}

export async function triggerPwaInstall() {
  if (!deferredPrompt) {
    return { outcome: 'manual', isIos: state.isIos };
  }

  const promptEvent = deferredPrompt;
  deferredPrompt = null;
  state = { ...state, canInstallNatively: false };
  notify();

  await promptEvent.prompt();
  const choice = await promptEvent.userChoice;
  if (choice?.outcome === 'accepted') {
    state = { ...state, isInstalled: true };
    notify();
  }
  return { outcome: choice?.outcome || 'dismissed', isIos: state.isIos };
}
