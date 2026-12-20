# Getting Started

This guide covers installing `@authsphere/sdk`, configuring the client, and completing an OAuth 2.0 + PKCE login flow.

## Installation

```bash
npm install @authsphere/sdk
```

```bash
pnpm add @authsphere/sdk
```

```bash
yarn add @authsphere/sdk
```

### Peer Dependencies

Because the root entry point re-exports the React bindings, install React 19 in all projects that consume `@authsphere/sdk` (in environments that do not auto-install peer dependencies):

- `react` `^19.2.8`
- `react-dom` `^19.2.8`

## Configuration

Call `initAuth()` once at your application entry point before calling any other SDK method.

```ts
import AuthSphere from "@authsphere/sdk";

AuthSphere.initAuth({
  publicKey: "YOUR_PROJECT_PUBLIC_KEY",
  projectId: "YOUR_PROJECT_ID",
  redirectUri: `${window.location.origin}/callback`,
  baseUrl: "https://auth-sphere-6s2v.vercel.app",
  onTokenRefresh: (tokens) => {
    console.log("Tokens refreshed, expires at:", tokens.expiresAt);
  },
  onAuthError: (error) => {
    console.error("Auth error:", error.message);
  },
});
```

### `AuthConfig` Options

| Option           | Type                           | Required | Default                  | Description                                            |
| ---------------- | ------------------------------ | -------- | ------------------------ | ------------------------------------------------------ |
| `publicKey`      | `string`                       | Yes      | —                        | Project public key from the AuthSphere dashboard.      |
| `projectId`      | `string`                       | Yes      | —                        | Unique project identifier.                             |
| `redirectUri`    | `string`                       | Yes      | —                        | Valid callback URL registered in your project settings.|
| `baseUrl`        | `string`                       | No       | `http://localhost:8000`  | AuthSphere API server base URL.                        |
| `onTokenRefresh` | `(tokens: AuthTokens) => void` | No       | —                        | Optional callback invoked after tokens are refreshed.  |
| `onAuthError`    | `(error: Error) => void`       | No       | —                        | Optional callback invoked on authentication errors.    |

> `redirectUri` is validated with `new URL(...)` — always pass a full URL including the protocol (e.g. `https://example.com/callback`).

## Social Login (OAuth 2.0 + PKCE)

Initiate a login redirect using any supported provider (`"google" | "github" | "discord"`). The SDK generates a PKCE `code_verifier`, SHA-256 `code_challenge`, and CSRF `state` automatically.

```ts
import AuthSphere from "@authsphere/sdk";

// Named exports work too:
// import { redirectToLogin } from "@authsphere/sdk";

document.getElementById("google-btn")?.addEventListener("click", () => {
  AuthSphere.redirectToLogin("google");
});

document.getElementById("github-btn")?.addEventListener("click", () => {
  AuthSphere.redirectToLogin("github");
});

document.getElementById("discord-btn")?.addEventListener("click", () => {
  AuthSphere.redirectToLogin("discord");
});
```

## Handling the OAuth Callback

On your `redirectUri` route, call `handleAuthCallback()` to validate `state`, exchange the authorization code with the stored `code_verifier`, persist tokens and user profile, and clean query parameters from the URL.

```ts
import AuthSphere, { AuthError } from "@authsphere/sdk";

async function processCallback() {
  try {
    const response = await AuthSphere.handleAuthCallback();

    if (!response) {
      // No authorization code in URL (not an OAuth callback)
      return;
    }

    console.log("Signed in as:", response.user.email);
    window.location.replace("/dashboard");
  } catch (err) {
    if (err instanceof AuthError) {
      console.error(`Auth failed (${err.code}):`, err.message);
    } else {
      console.error("Unexpected callback error:", err);
    }
  }
}

processCallback();
```

## Next Steps

- [Local Auth & OTP](./local-auth.md)
- [React Integration](./react.md)
- [Session & Authenticated Requests](./session-and-api.md)
- [API Reference](./api-reference.md)
