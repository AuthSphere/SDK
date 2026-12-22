// package/src/client/api.ts
import {
  getAccessToken,
  getRefreshToken,
  isTokenExpired,
} from "../utils/storage.js";
import { refreshTokens } from "./refresh.js";
import { AuthError, NetworkError } from "../utils/errors.js";

/**
 * Fetch wrapper that automatically handles Authorization header and token refresh.
 */
export async function fetchWithAuth(
  url: string,
  options: RequestInit = {},
): Promise<Response> {
  const attemptFetch = async (token: string): Promise<Response> => {
    const headers = new Headers(options.headers);
    headers.set("Authorization", `Bearer ${token}`);
    return fetch(url, { ...options, headers });
  };

  if (isTokenExpired()) {
    if (!getRefreshToken()) {
      throw new AuthError("Not authenticated", "NOT_AUTHENTICATED", 401);
    }
    await refreshTokens();
  }

  let token = getAccessToken();
  if (!token) {
    throw new AuthError("Not authenticated", "NOT_AUTHENTICATED", 401);
  }

  let response: Response;
  try {
    response = await attemptFetch(token);
  } catch (err) {
    throw new NetworkError(
      "Network error. Please try again: " +
        (err instanceof Error ? err.message : String(err)),
    );
  }

  // Retry once on 401 after refreshing
  if (response.status === 401) {
    if (!getRefreshToken()) {
      throw new AuthError(
        "Session expired. Please log in again.",
        "SESSION_EXPIRED",
        401,
      );
    }
    await refreshTokens();
    token = getAccessToken();
    if (!token) {
      throw new AuthError(
        "Session expired. Please log in again.",
        "SESSION_EXPIRED",
        401,
      );
    }
    try {
      response = await attemptFetch(token);
    } catch (err) {
      throw new NetworkError(
        "Network error during retry: " +
          (err instanceof Error ? err.message : String(err)),
      );
    }
  }

  return response;
}
