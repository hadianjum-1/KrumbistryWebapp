import { NextRequest, NextResponse } from "next/server";

function getAdminSecret(): string | null {
  const secret = process.env.AUTH_SECRET;
  if (secret && secret.length >= 16) return secret;
  if (process.env.NODE_ENV !== "production") {
    return "krumbistry-default-development-secret-key-32b";
  }
  return null;
}

function getPosSecret(): string | null {
  const secret = process.env.AUTH_SECRET;
  if (secret && secret.length >= 16) return secret;
  if (process.env.NODE_ENV !== "production") {
    return "krumbistry-pos-default-secret-key-32b";
  }
  return null;
}

function base64UrlToUint8Array(base64Url: string): Uint8Array {
  const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
  const pad = base64.length % 4 === 0 ? "" : "=".repeat(4 - (base64.length % 4));
  const binary = atob(base64 + pad);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function uint8ArrayToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let mismatch = 0;
  for (let i = 0; i < a.length; i++) {
    mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return mismatch === 0;
}

async function verifySignedSessionCookie(
  token: string | undefined,
  secret: string | null
): Promise<boolean> {
  if (!token || !secret) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;

  const [base64Payload, signature] = parts;
  if (!base64Payload || !signature) return false;

  try {
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
      "raw",
      encoder.encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"]
    );

    const expectedSigBuffer = await crypto.subtle.sign(
      "HMAC",
      key,
      encoder.encode(base64Payload)
    );
    const expectedSig = uint8ArrayToBase64Url(new Uint8Array(expectedSigBuffer));

    if (!constantTimeEqual(signature, expectedSig)) {
      return false;
    }

    const payloadBytes = base64UrlToUint8Array(base64Payload);
    const payloadStr = new TextDecoder().decode(payloadBytes);
    const payload = JSON.parse(payloadStr) as { expiresAt?: number };

    if (
      typeof payload.expiresAt !== "number" ||
      payload.expiresAt < Math.floor(Date.now() / 1000)
    ) {
      return false;
    }

    return true;
  } catch {
    return false;
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Protect /pos routes (except /pos/login)
  if (pathname.startsWith("/pos") && pathname !== "/pos/login") {
    const posToken = request.cookies.get("krumbistry_pos_session")?.value;
    const isValid = await verifySignedSessionCookie(posToken, getPosSecret());

    if (!isValid) {
      const loginUrl = new URL("/pos/login", request.url);
      const response = NextResponse.redirect(loginUrl);
      if (posToken) {
        response.cookies.delete("krumbistry_pos_session");
      }
      return response;
    }
  }

  // Protect /admin routes (except /admin/login)
  if (pathname.startsWith("/admin") && pathname !== "/admin/login") {
    const adminToken = request.cookies.get("krumbistry_admin_session")?.value;
    const isValid = await verifySignedSessionCookie(adminToken, getAdminSecret());

    if (!isValid) {
      const loginUrl = new URL("/admin/login", request.url);
      const response = NextResponse.redirect(loginUrl);
      if (adminToken) {
        response.cookies.delete("krumbistry_admin_session");
      }
      return response;
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/pos/:path*", "/admin/:path*"],
};
