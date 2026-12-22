import type { AuthConfig } from "../types.js";
import { ConfigError } from "../utils/errors.js";
import { isSafeHttpUrl, normalizeBaseUrl } from "../utils/http.js";

let config: AuthConfig | null = null;

/** Initialize SDK with required config (does not mutate caller object) */
export function initAuth(options: AuthConfig): void {
  if (!options?.publicKey) throw new ConfigError("publicKey is required");
  if (!options.projectId) throw new ConfigError("projectId is required");
  if (!options.redirectUri) throw new ConfigError("redirectUri is required");

  if (!isSafeHttpUrl(options.redirectUri)) {
    throw new ConfigError("redirectUri must be a valid http(s) URL");
  }

  const baseUrl = normalizeBaseUrl(options.baseUrl);
  if (!isSafeHttpUrl(baseUrl)) {
    throw new ConfigError("baseUrl must be a valid http(s) URL");
  }

  config = {
    publicKey: options.publicKey,
    projectId: options.projectId,
    redirectUri: options.redirectUri,
    baseUrl,
    onTokenRefresh: options.onTokenRefresh,
    onAuthError: options.onAuthError,
  };
}

/** Get current SDK configuration */
export function getConfig(): AuthConfig {
  if (!config) {
    throw new ConfigError("AuthSphere not initialized. Call initAuth() first.");
  }
  return Object.freeze({ ...config });
}

/** Check if SDK has been initialized */
export function isInitialized(): boolean {
  return config !== null;
}
