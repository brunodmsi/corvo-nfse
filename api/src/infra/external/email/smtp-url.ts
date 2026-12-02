export function parseSmtpUrl(value: string): URL | null {
  try {
    const url = new URL(value);
    if (
      !['smtp:', 'smtps:'].includes(url.protocol) ||
      !url.hostname ||
      (url.port && (Number(url.port) < 1 || Number(url.port) > 65535)) ||
      (url.pathname && url.pathname !== '/') ||
      url.search ||
      url.hash ||
      Boolean(url.username) !== Boolean(url.password)
    ) {
      return null;
    }
    decodeURIComponent(url.username);
    decodeURIComponent(url.password);
    return url;
  } catch {
    return null;
  }
}
