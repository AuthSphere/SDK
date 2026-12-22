import { getConfig } from "../config/options.js";
import { AuthError } from "../utils/errors.js";
import {
  isSafeHttpUrl,
  normalizeBaseUrl,
  parseJsonSafely,
} from "../utils/http.js";
import {
  generateCodeVerifier,
  generateCodeChallenge,
  generateState,
} from "../utils/pkce.js";
import {
  clearCodeVerifier,
  clearState,
  setCodeVerifier,
  setState,
} from "../utils/storage.js";

/**
 * Register a user locally using email and password.
 */
export async function register(params: {
  email: string;
  password: string;
  username: string;
  sdk_request?: string;
}) {
  const options = getConfig();
  const baseUrl = normalizeBaseUrl(options.baseUrl);

  const response = await fetch(`${baseUrl}/sdk/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...params,
      public_key: options.publicKey,
      projectId: options.projectId,
    }),
  });

  const data = await parseJsonSafely<{ message?: string }>(response);
  if (!response.ok) {
    throw new AuthError(
      data?.message || "Registration failed",
      "REGISTER_ERROR",
      response.status,
    );
  }

  return data;
}

/**
 * Login a user locally using email and password.
 */
export async function loginLocal(params: { email: string; password: string }) {
  const options = getConfig();
  const baseUrl = normalizeBaseUrl(options.baseUrl);

  const state = generateState();
  const codeVerifier = generateCodeVerifier();
  const codeChallenge = await generateCodeChallenge(codeVerifier);

  setState(state);
  setCodeVerifier(codeVerifier);

  try {
    const authUrl = new URL(`${baseUrl}/sdk/authorize`);
    authUrl.searchParams.set("public_key", options.publicKey);
    authUrl.searchParams.set("project_id", options.projectId);
    authUrl.searchParams.set("redirect_uri", options.redirectUri);
    authUrl.searchParams.set("provider", "local");
    authUrl.searchParams.set("response_type", "code");
    authUrl.searchParams.set("code_challenge", codeChallenge);
    authUrl.searchParams.set("code_challenge_method", "S256");
    authUrl.searchParams.set("state", state);
    authUrl.searchParams.set("json", "true");

    const authResponse = await fetch(authUrl.toString(), {
      headers: { Accept: "application/json" },
    });

    const authJson = await parseJsonSafely<{
      requestId?: string;
      data?: { requestId?: string };
      error_description?: string;
      message?: string;
    }>(authResponse);

    if (!authResponse.ok) {
      throw new AuthError(
        authJson?.error_description ||
          authJson?.message ||
          "Auth initiation failed",
        "AUTH_ERROR",
        authResponse.status,
      );
    }

    const requestId = authJson?.data?.requestId ?? authJson?.requestId;
    if (!requestId) {
      throw new AuthError(
        "Server did not return an authorization request ID",
        "AUTH_ERROR",
        authResponse.status,
      );
    }

    const loginResponse = await fetch(`${baseUrl}/sdk/login-local`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...params,
        public_key: options.publicKey,
        projectId: options.projectId,
        sdk_request: requestId,
      }),
    });

    const data = await parseJsonSafely<{
      message?: string;
      error_code?: string;
      sdk_request?: string;
      redirect?: string;
      success?: boolean;
    }>(loginResponse);

    if (!loginResponse.ok) {
      if (
        loginResponse.status === 403 &&
        data?.error_code === "EMAIL_NOT_VERIFIED"
      ) {
        // Keep PKCE state intact so OTP verification can complete the flow
        throw new AuthError(
          data.message || "Email not verified",
          "EMAIL_NOT_VERIFIED",
          403,
          {
            sdk_request: data.sdk_request || requestId,
            email: params.email,
          },
        );
      }
      throw new AuthError(
        data?.message || "Login failed",
        data?.error_code || "AUTH_ERROR",
        loginResponse.status,
      );
    }

    return data;
  } catch (err) {
    if (err instanceof AuthError && err.code === "EMAIL_NOT_VERIFIED") {
      throw err;
    }
    clearState();
    clearCodeVerifier();
    throw err;
  }
}

/**
 * Verify email using OTP.
 */
export async function verifyOTP(params: {
  email: string;
  otp: string;
  sdk_request?: string;
}) {
  const options = getConfig();
  const baseUrl = normalizeBaseUrl(options.baseUrl);

  const response = await fetch(`${baseUrl}/sdk/verify-otp`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...params,
      public_key: options.publicKey,
    }),
  });

  if (response.redirected) {
    if (!response.ok) {
      throw new AuthError(
        "Verification redirect failed",
        "OTP_VERIFICATION_ERROR",
        response.status,
      );
    }
    if (!isSafeHttpUrl(response.url)) {
      throw new AuthError(
        "Unsafe redirect URL blocked",
        "UNSAFE_REDIRECT",
        400,
      );
    }
    window.location.href = response.url;
    return undefined;
  }

  const data = await parseJsonSafely<{
    message?: string;
    redirect?: string;
    success?: boolean;
  }>(response);

  if (!response.ok) {
    throw new AuthError(
      data?.message || "Verification failed",
      "OTP_VERIFICATION_ERROR",
      response.status,
    );
  }

  if (data?.redirect && !isSafeHttpUrl(data.redirect)) {
    throw new AuthError("Unsafe redirect URL blocked", "UNSAFE_REDIRECT", 400);
  }

  return data;
}

/**
 * Resend verification OTP.
 */
export async function resendVerification(
  email: string,
  sdk_request?: string,
) {
  const options = getConfig();
  const baseUrl = normalizeBaseUrl(options.baseUrl);

  const response = await fetch(`${baseUrl}/sdk/resend-verification`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email,
      public_key: options.publicKey,
      ...(sdk_request ? { sdk_request } : {}),
    }),
  });

  const data = await parseJsonSafely<{ message?: string; success?: boolean }>(
    response,
  );
  if (!response.ok) {
    throw new AuthError(
      data?.message || "Failed to resend verification OTP",
      "RESEND_OTP_ERROR",
      response.status,
    );
  }

  return data;
}
