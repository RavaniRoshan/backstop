export const SITE_URL =
  (import.meta as ImportMeta & { env?: Record<string, string> }).env?.SITE_URL ??
  "https://backstop-site-zeta.vercel.app/";

export const siteBase = SITE_URL.endsWith("/") ? SITE_URL : `${SITE_URL}/`;

export function absoluteUrl(path = "") {
  return new URL(path.replace(/^\//, ""), siteBase).toString();
}
