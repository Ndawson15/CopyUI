/**
 * Turns `example.com`, `www.example.com/foo`, or `//example.com` into a full URL.
 * Bare hosts default to **https://** (http(s) must still pass SSRF checks).
 */
export function normalizeUrlInput(raw: string): string {
  const s = raw.trim();
  if (!s) {
    throw new Error("Missing URL");
  }
  if (/^https?:\/\//i.test(s)) {
    return s;
  }
  if (s.startsWith("//")) {
    return `https:${s}`;
  }
  // ftp:, mailto:, javascript:, etc. — leave as-is; assertSafePublicUrl will allow only http(s)
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(s)) {
    return s;
  }
  return `https://${s}`;
}

/**
 * Basic URL validation to reduce SSRF risk (hostname literals only).
 */
export function assertSafePublicUrl(raw: string): URL {
  let normalized: string;
  try {
    normalized = normalizeUrlInput(raw);
  } catch (e) {
    throw e instanceof Error ? e : new Error("Invalid URL");
  }

  let u: URL;
  try {
    u = new URL(normalized);
  } catch {
    throw new Error("Invalid URL");
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") {
    throw new Error("Only http(s) URLs are allowed");
  }
  if (u.username || u.password) {
    throw new Error("URLs with credentials are not allowed");
  }

  const host = u.hostname.toLowerCase();

  if (host === "localhost" || host.endsWith(".localhost")) {
    throw new Error("Local addresses are not allowed");
  }
  if (host === "0.0.0.0") {
    throw new Error("Blocked address");
  }

  const ipv4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (ipv4) {
    const parts = [ipv4[1], ipv4[2], ipv4[3], ipv4[4]].map((x) => Number(x));
    if (parts.some((p) => p > 255)) {
      throw new Error("Invalid host");
    }
    const [a, b] = parts;
    if (a === 10) throw new Error("Private network addresses are not allowed");
    if (a === 172 && b >= 16 && b <= 31) {
      throw new Error("Private network addresses are not allowed");
    }
    if (a === 192 && b === 168) {
      throw new Error("Private network addresses are not allowed");
    }
    if (a === 127) throw new Error("Loopback addresses are not allowed");
    if (a === 0) throw new Error("Invalid host");
    if (a === 169 && b === 254) {
      throw new Error("Link-local addresses are not allowed");
    }
  }

  const ipv6 = host.startsWith("[") && host.endsWith("]")
    ? host.slice(1, -1)
    : host;
  const v6 = ipv6.toLowerCase();
  if (v6 === "::1") throw new Error("Loopback addresses are not allowed");
  if (v6.startsWith("fe80:")) throw new Error("Link-local addresses are not allowed");
  if (v6.startsWith("fc") || v6.startsWith("fd")) {
    throw new Error("Private network addresses are not allowed");
  }

  return u;
}
