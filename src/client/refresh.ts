import { getConfig } from "../config/options.js";
import { AuthError, NetworkError } from "../utils/errors.js";
import { normalizeBaseUrl, parseJsonSafely } from "../utils/http.js";
import {
  getRefreshToken,
  setAccessToken,
  setRefreshToken,
  setExpiresAt,
  clearSession,
} from "../utils/storage.js";

let refreshPromise: Promise<void> | null = null;

interface TokenRefreshPayload {
  accessToken: string;
  refreshToken: string;
  expiresAt?: number;
}

export async function refreshTokens(): Promise<void> {
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    const { publicKey, baseUrl, onTokenRefresh, onAuthError } = getConfig();
    const refreshToken = getRefreshToken();

    if (!refreshToken) {
      throw new AuthError("No refresh token available", "NO_REFRESH_TOKEN", 401);
    }

    let refreshedTokens: TokenRefreshPayload;
    let expiresAt: number;

    try {
      const res = await fetch(`${normalizeBaseUrl(baseUrl)}/sdk/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          refreshToken,
          publicKey,
        }),
      });

      const data = await parseJsonSafely<
        TokenRefreshPayload & {
          success?: boolean;
          data?: TokenRefreshPayload;
          message?: string;
          error_description?: string;
        }
      >(res);

      if (!res.ok) {
        throw new AuthError(
          data?.message ||
            data?.error_description ||
            `HTTP ${res.status}: Token refresh failed`,
          "TOKEN_REFRESH_FAILED",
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

      const tokenData: TokenRefreshPayload =
        data.success && data.data ? data.data : data;

      if (!tokenData.accessToken || !tokenData.refreshToken) {
        throw new AuthError(
          "Invalid token response from server",
          "INVALID_RESPONSE",
          res.status,
        );
      }

      expiresAt = tokenData.expiresAt || Date.now() + 24 * 60 * 60 * 1000;
      refreshedTokens = {
        accessToken: tokenData.accessToken,
        refreshToken: tokenData.refreshToken,
        expiresAt,
      };

      setAccessToken(refreshedTokens.accessToken);
      setRefreshToken(refreshedTokens.refreshToken);
      setExpiresAt(expiresAt);
    } catch (err) {
      clearSession();
      const error =
        err instanceof AuthError
          ? err
          : new NetworkError(
              "Token refresh failed: " +
                (err instanceof Error ? err.message : String(err)),
            );

      if (onAuthError) {
        try {
          onAuthError(error);
        } catch {
          // Never mask the original auth error if the callback throws
        }
      }
      throw error;
    }

    // Invoke consumer callback outside the session-clearing try/catch so a bug
    // in user code never wipes a freshly refreshed session.
    if (onTokenRefresh) {
      try {
        onTokenRefresh({
          accessToken: refreshedTokens.accessToken,
          refreshToken: refreshedTokens.refreshToken,
          expiresAt,
        });
      } catch {
        // Swallow callback errors to protect valid refreshed tokens
      }
    }
  })().finally(() => {
    refreshPromise = null;
  });

  return refreshPromise;
}
