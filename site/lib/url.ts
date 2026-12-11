import type { NextRequest } from "next/server";

const LOCALHOST_HOSTS = new Set(["localhost", "127.0.0.1", "::1"]);

function normalizeOrigin(value: string | undefined) {
  if (!value) return null;

  try {
    return new URL(value).origin;
  } catch {
    return null;
  }
}

export function getConfiguredAppOrigin() {
  return normalizeOrigin(process.env.NEXT_PUBLIC_APP_URL) ?? normalizeOrigin(process.env.NEXT_PUBLIC_SITE_URL);
}

export function getBrowserAppOrigin() {
  return getConfiguredAppOrigin() ?? window.location.origin;
}

export function getRequestAppOrigin(request: NextRequest) {
  const configuredOrigin = getConfiguredAppOrigin();
  if (configuredOrigin) return configuredOrigin;

  const forwardedHost = request.headers.get("x-forwarded-host");
  const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  if (forwardedHost) {
    return `${forwardedProto || request.nextUrl.protocol.replace(":", "")}://${forwardedHost.split(",")[0].trim()}`;
  }

  if (!LOCALHOST_HOSTS.has(request.nextUrl.hostname)) return request.nextUrl.origin;

  const host = request.headers.get("host");
  if (host) {
    return `${request.nextUrl.protocol}//${host}`;
  }

  return request.nextUrl.origin;
}

export function getAppUrl(path: string, request: NextRequest) {
  return new URL(path, getRequestAppOrigin(request));
}
