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
    return window.localStorage.getItem(DENSITY_KEY) === "compact" ? "compact" : "comfortable";
  } catch {
    return "comfortable";
  }
}

export function setDensity(value: Density) {
  try {
    window.localStorage.setItem(DENSITY_KEY, value);
  } catch {
    /* local storage can be blocked; the attribute still applies */
  }
  document.documentElement.dataset.density = value;
}

export function readReducedMotion(): boolean {
  try {
    return window.localStorage.getItem(MOTION_KEY) === "reduced";
  } catch {
    return false;
  }
}

export function setReducedMotion(value: boolean) {
  try {
    window.localStorage.setItem(MOTION_KEY, value ? "reduced" : "full");
  } catch {
    /* local storage can be blocked; the attribute still applies */
  }
  document.documentElement.dataset.motion = value ? "reduced" : "full";
}
