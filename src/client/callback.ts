import { getConfig } from "../config/options.js";
import {
  AuthError,
  NetworkError,
  PKCEError,
  StateValidationError,
} from "../utils/errors.js";
import { normalizeBaseUrl, parseJsonSafely } from "../utils/http.js";
import {
  getCodeVerifier,
  clearCodeVerifier,
  getState,
  clearState,
  setAccessToken,
  setRefreshToken,
  setUser,
  setExpiresAt,
} from "../utils/storage.js";
import type { AuthResponse } from "../types.js";

function cleanCallbackUrl() {
  if (typeof window !== "undefined" && window.history?.replaceState) {
    window.history.replaceState({}, document.title, window.location.pathname);
  }
}

export async function handleAuthCallback(): Promise<AuthResponse | null> {
  const params = new URLSearchParams(window.location.search);
  const code = params.get("code");
  const state = params.get("state");
  const error = params.get("error");

  if (error) {
    clearState();
    clearCodeVerifier();
    cleanCallbackUrl();
    const errorDescription =
      params.get("error_description") || "Authentication failed";
    throw new AuthError(`${error}: ${errorDescription}`, error.toUpperCase());
  }

  if (!code) return null;

  const storedState = getState();
  clearState();
  if (!storedState || state !== storedState) {
    clearCodeVerifier();
    cleanCallbackUrl();
    throw new StateValidationError(
      "Invalid state parameter - possible CSRF attack",
    );
  }

  const codeVerifier = getCodeVerifier();
  clearCodeVerifier();
  if (!codeVerifier) {
    cleanCallbackUrl();
    throw new PKCEError("Missing code verifier - invalid flow");
  }

  const { publicKey, redirectUri, baseUrl } = getConfig();
  const tokenUrl = `${normalizeBaseUrl(baseUrl)}/sdk/token`;

  try {
    const res = await fetch(tokenUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code,
        public_key: publicKey,
        redirect_uri: redirectUri,
        code_verifier: codeVerifier,
      }),
    });

    const data = await parseJsonSafely<
      AuthResponse & {
        data?: AuthResponse;
        message?: string;
        error_description?: string;
      }
    >(res);

    if (!res.ok) {
      throw new AuthError(
        data?.message ||
          data?.error_description ||
          `HTTP ${res.status}: Token exchange failed`,
        "TOKEN_EXCHANGE_FAILED",
        res.status,
      );
    }

    if (!data) {
      throw new AuthError(
        "Invalid JSON response from server",
        "INVALID_RESPONSE",
        res.status,
      );
    }

    const tokenData: AuthResponse =
      data.success && data.data ? data.data : data;

    if (!tokenData.accessToken || !tokenData.user) {
      throw new AuthError(
        "Invalid token response from server",
        "INVALID_RESPONSE",
        res.status,
      );
    }

    setAccessToken(tokenData.accessToken);
    setRefreshToken(tokenData.refreshToken);
    setUser(tokenData.user);

    const expiresAt = tokenData.expiresAt || Date.now() + 24 * 60 * 60 * 1000;
    setExpiresAt(expiresAt);

    cleanCallbackUrl();
    return tokenData;
  } catch (err) {
    cleanCallbackUrl();
    if (err instanceof AuthError) throw err;
    throw new NetworkError(
      `Authentication failed: ${err instanceof Error ? err.message : String(err)}`,
    );
  }
}
