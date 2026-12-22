import {
  getUser as getUserFromStorage,
  getAccessToken,
  getRefreshToken,
  clearSession,
  isTokenExpired,
} from "../utils/storage.js";
import { refreshTokens } from "./refresh.js";
import { getConfig, isInitialized } from "../config/options.js";
import { normalizeBaseUrl } from "../utils/http.js";
import type { AuthUser } from "../types.js";

/** Get current user from storage */
export function getUser(): AuthUser | null {
  return getUserFromStorage();
}

/** Get current access token from storage (may be expired) */
export function getToken(): string | null {
  return getAccessToken();
}

/** Check if user is authenticated and token is valid */
export function isAuthenticated(): boolean {
  const token = getAccessToken();
  if (!token) return false;
  if (isTokenExpired()) return false;
  return true;
}

/** Ensure valid token and refresh if needed */
export async function ensureAuthenticated(): Promise<boolean> {
  if (isAuthenticated()) return true;

  const refreshToken = getRefreshToken();
  if (!refreshToken) return false;

  try {
    await refreshTokens();
    return true;
  } catch {
    clearSession();
    return false;
  }
}

/** Logout user, clear local session, and best-effort notify backend */
export async function logout(): Promise<void> {
  const accessToken = getAccessToken();
  const refreshToken = getRefreshToken();
  const baseUrl = isInitialized() ? normalizeBaseUrl(getConfig().baseUrl) : "";

  clearSession();

  if (!baseUrl) return;

  try {
    const headers = new Headers({ "Content-Type": "application/json" });
    if (accessToken) {
      headers.set("Authorization", `Bearer ${accessToken}`);
    }
    await fetch(`${baseUrl}/sdk/logout`, {
      method: "POST",
      headers,
      credentials: "include",
      body: JSON.stringify(refreshToken ? { refreshToken } : {}),
    });
  } catch {
    // Best-effort server logout; local session is already cleared
  }
}

/** Get valid token, ensuring refresh if needed */
export async function getValidToken(): Promise<string | null> {
  const valid = await ensureAuthenticated();
  return valid ? getAccessToken() : null;
}
