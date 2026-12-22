import { getConfig } from "../config/options.js";
import { ConfigError } from "../utils/errors.js";
import { isSafeHttpUrl, normalizeBaseUrl } from "../utils/http.js";
import {
  generateCodeVerifier,
  generateCodeChallenge,
  generateState,
} from "../utils/pkce.js";
import { setCodeVerifier, setState } from "../utils/storage.js";
import type { Provider } from "../types.js";

export async function redirectToLogin(provider: Provider): Promise<void> {
  const { publicKey, projectId, redirectUri, baseUrl } = getConfig();

  if (!publicKey || !projectId || !redirectUri) {
    throw new ConfigError(
      "AuthConfig missing publicKey, projectId or redirectUri",
    );
  }

  const authBase = normalizeBaseUrl(baseUrl);
  if (!isSafeHttpUrl(authBase)) {
    throw new ConfigError("baseUrl must be a valid http(s) URL");
  }

  const codeVerifier = generateCodeVerifier();
  const codeChallenge = await generateCodeChallenge(codeVerifier);
  const state = generateState();

  setCodeVerifier(codeVerifier);
  setState(state);

  const url = new URL(`${authBase}/sdk/authorize`);
  const params = {
    public_key: publicKey,
    project_id: projectId,
    redirect_uri: redirectUri,
    provider,
    response_type: "code",
    code_challenge: codeChallenge,
    code_challenge_method: "S256",
    state,
  };

  Object.entries(params).forEach(([key, value]) =>
    url.searchParams.set(key, value),
  );

  window.location.href = url.toString();
}
