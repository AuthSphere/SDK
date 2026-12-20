# API Reference

All functions below are available as **named exports** and on the **default `AuthSphere` export** (except React exports, which are named exports only).

## Configuration

### `initAuth(options: AuthConfig): void`
Initializes the SDK singleton. Must be called before any other SDK method. Throws if `publicKey`, `projectId`, or `redirectUri` is missing or if `redirectUri` is not a valid URL.

## OAuth & PKCE

### `redirectToLogin(provider: Provider): Promise<void>`
Generates PKCE parameters (`code_verifier`, SHA-256 `code_challenge`, and CSRF `state`), saves them in storage, and redirects the browser to `${baseUrl}/sdk/authorize`.

- `provider`: `"google" | "github" | "discord"`

### `handleAuthCallback(): Promise<AuthResponse | null>`
Validates the OAuth `state` parameter, exchanges the authorization `code` with the stored `code_verifier` at `${baseUrl}/sdk/token`, stores the tokens and user profile, and cleans query parameters from the URL. Returns `null` when no `code` query parameter is present.

## Local Authentication & OTP

### `register(params): Promise<any>`
Registers a user via `POST ${baseUrl}/sdk/register`.

```ts
params: {
  email: string;
  password: string;
  username: string;
  sdk_request?: string;
}
```

### `loginLocal(params): Promise<any>`
Starts a local PKCE authorization flow and posts credentials to `POST ${baseUrl}/sdk/login-local`. Throws `AuthError` with `code: "EMAIL_NOT_VERIFIED"` (status `403`, plus `sdk_request` and `email`) if email verification is pending.

```ts
params: {
  email: string;
  password: string;
}
```

### `verifyOTP(params): Promise<any>`
Verifies an email OTP via `POST ${baseUrl}/sdk/verify-otp`.

```ts
params: {
  email: string;
  otp: string;
  sdk_request?: string;
}
```

### `resendVerification(email: string): Promise<any>`
Resends a verification OTP via `POST ${baseUrl}/sdk/resend-verification`.

## Session

### `getUser(): AuthUser | null`
Returns the stored user profile, or `null` if none exists.

### `getToken(): string | null`
Returns the stored access token (may be expired), or `null`.

### `isAuthenticated(): boolean`
Returns `true` if a non-expired access token is present in storage.

### `ensureAuthenticated(): Promise<boolean>`
Returns `true` if the session is valid, attempting a token refresh via the stored refresh token if expired. Clears session storage and returns `false` on refresh failure.

### `logout(): Promise<void>`
Clears local session storage and sends `POST ${baseUrl}/sdk/logout`.

## Authenticated Requests

### `fetchWithAuth(url: string, options?: RequestInit): Promise<Response>`
Refreshes the access token if expired, attaches `Authorization: Bearer <token>`, and retries once on a `401` response. Throws `AuthError` if unauthenticated or if refresh fails.

## Project Management API

> Requires a valid **developer JWT** (not an end-user access token).

### `getProjectUsers(projectId: string, developerToken: string): Promise<any>`
Fetches all end-users for a project (`GET ${baseUrl}/projects/${projectId}/users`).

### `deleteProjectUser(projectId: string, userId: string, developerToken: string): Promise<any>`
Deletes an end-user from a project (`DELETE ${baseUrl}/projects/${projectId}/users/${userId}`).

### `toggleUserVerification(projectId: string, userId: string, developerToken: string): Promise<any>`
Toggles an end-user's verification status (`PATCH ${baseUrl}/projects/${projectId}/users/${userId}/verify`).

## React Bindings

- `AuthSphereProvider` — Context provider that verifies and refreshes session state on mount.
- `useAuth(): AuthContextType` — Hook returning `{ user, isAuthenticated, isLoading, error, refreshSession, logout }`.
- `AuthContext` — Underlying React context.

## Errors

- `AuthError` — Error class with `code`, optional `statusCode`, `sdk_request`, and `email`.

## Exported Types

```ts
export type Provider = "google" | "github" | "discord";

export interface AuthConfig {
  publicKey: string;
  projectId: string;
  redirectUri: string;
  baseUrl?: string;
  onTokenRefresh?: (tokens: AuthTokens) => void;
  onAuthError?: (error: Error) => void;
}

export interface AuthUser {
  readonly id: string;
  readonly email: string;
  readonly username: string;
  readonly picture?: string;
  readonly provider: Provider;
}

export interface AuthTokens {
  readonly accessToken: string;
  readonly refreshToken: string;
  readonly expiresAt: number;
}

export interface AuthContextType {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: Error | null;
  refreshSession: () => Promise<void>;
  logout: () => Promise<void>;
}

export interface AuthSphereProviderProps {
  children: ReactNode;
}
```
