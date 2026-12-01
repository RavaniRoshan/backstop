export type Density = "comfortable" | "compact";

const DENSITY_KEY = "backstop-console-density";
const MOTION_KEY = "backstop-console-motion";

export function applyPreferences() {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.dataset.density = readDensity();
  root.dataset.motion = readReducedMotion() ? "reduced" : "full";
}

export function readDensity(): Density {
  try {
    return window.sessionStorage.getItem(DENSITY_KEY) === "compact" ? "compact" : "comfortable";
  } catch {
    return "comfortable";
  }
}

export function setDensity(value: Density) {
  try {
    window.sessionStorage.setItem(DENSITY_KEY, value);
  } catch {
    /* session storage can be blocked; the attribute still applies */
  }
  document.documentElement.dataset.density = value;
}

export function readReducedMotion(): boolean {
  try {
    return window.sessionStorage.getItem(MOTION_KEY) === "reduced";
  } catch {
    return false;
  }
}

export function setReducedMotion(value: boolean) {
  try {
    window.sessionStorage.setItem(MOTION_KEY, value ? "reduced" : "full");
  } catch {
    /* session storage can be blocked; the attribute still applies */
  }
  document.documentElement.dataset.motion = value ? "reduced" : "full";
}
