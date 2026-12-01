export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://ravaniroshan.github.io/backstop/";

export const siteBase = SITE_URL.endsWith("/") ? SITE_URL : `${SITE_URL}/`;

export function absoluteUrl(path = "") {
  return new URL(path.replace(/^\//, ""), siteBase).toString();
}
