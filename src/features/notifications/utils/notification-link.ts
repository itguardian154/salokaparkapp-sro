export function resolveNotificationUrl(
  actionUrl: string | null,
  origin = window.location.origin,
): URL | null {
  if (!actionUrl?.trim()) return null;

  try {
    const url = new URL(actionUrl, origin);
    if (url.protocol === "http:" || url.protocol === "https:") return url;
  } catch {
    return null;
  }

  return null;
}

export function getNotificationEntryPath(url: URL): string {
  const fragment = new URLSearchParams(url.hash.slice(1));
  const actionUrl =
    url.searchParams.get("redirect") ||
    url.searchParams.get("action_url") ||
    fragment.get("redirect") ||
    fragment.get("action_url");
  const target = resolveNotificationUrl(actionUrl, url.origin);

  if (
    target &&
    target.origin === url.origin &&
    target.pathname !== "/" &&
    !target.pathname.startsWith("//")
  ) {
    return `${target.pathname}${target.search}${target.hash}`;
  }

  return "/dashboard";
}
