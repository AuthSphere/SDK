<div align="center">
  <img src="assets/AuthSphere(colored).png" alt="AuthSphere Logo" width="108" />

# `@authsphere/sdk`

TypeScript SDK for AuthSphere authentication — OAuth 2.0 with PKCE, local auth, OTP verification, session management, and React bindings.

[![npm version](https://img.shields.io/npm/v/@authsphere/sdk.svg?style=flat-square&logo=npm&color=CB3837)](https://www.npmjs.com/package/@authsphere/sdk)
[![license](https://img.shields.io/npm/l/@authsphere/sdk.svg?style=flat-square&color=blue)](./LICENSE)
[![bundle size](https://img.shields.io/bundlephobia/minzip/@authsphere/sdk?style=flat-square)](https://bundlephobia.com/package/@authsphere/sdk)
[![GitHub](https://img.shields.io/badge/GitHub-AuthSphere%2FSDK-181717?style=flat-square&logo=github)](https://github.com/AuthSphere/SDK)

</div>

---

## Features

- **OAuth 2.0 + PKCE (`S256`)** — Automatic `code_verifier`, SHA-256 `code_challenge`, and CSRF `state` validation for Google, GitHub, and Discord.
- **Local Auth & OTP** — Built-in email/password registration, login, OTP verification, and resend flows.
- **Session & Auto-Refresh** — Token lifecycle management and `fetchWithAuth()` with automatic refresh and `401` retry.
- **React 19 Bindings** — Drop-in `<AuthSphereProvider>` and `useAuth()` hook.
- **TypeScript First** — Zero runtime dependencies with full type definitions.

## Install

```bash
npm install @authsphere/sdk
```

## Quick Start

```ts
import AuthSphere from "@authsphere/sdk";

// 1. Initialize once at app startup
AuthSphere.initAuth({
  publicKey: "YOUR_PROJECT_PUBLIC_KEY",
  projectId: "YOUR_PROJECT_ID",
  redirectUri: `${window.location.origin}/callback`,
  baseUrl: "https://auth-sphere-6s2v.vercel.app",
});

// 2. Start OAuth login ("google" | "github" | "discord")
AuthSphere.redirectToLogin("google");

// 3. Handle the callback on your redirectUri route
const session = await AuthSphere.handleAuthCallback();
```

## Documentation

| Guide | Description |
| --- | --- |
| [Getting Started](./docs/getting-started.md) | Installation, `AuthConfig` options, OAuth redirects, and callback handling |
| [Local Auth & OTP](./docs/local-auth.md) | Email/password registration, login, OTP verification, and resending codes |
| [React Integration](./docs/react.md) | `AuthSphereProvider`, `useAuth()`, protected routes, and callback component |
| [Session & API Requests](./docs/session-and-api.md) | Session helpers, `fetchWithAuth()`, logout, and `AuthError` handling |
| [API Reference](./docs/api-reference.md) | Full reference for all exports, management APIs, and TypeScript types |

## Links

- **Platform Documentation:** [AuthSphere/Docs](https://github.com/AuthSphere/Docs)
- **Reference App:** [AuthSphere/Test](https://github.com/AuthSphere/Test)
- **Issues:** [AuthSphere/SDK/issues](https://github.com/AuthSphere/SDK/issues)

## Security

Built around RFC 7636 PKCE (`S256`) and CSRF `state` verification to prevent authorization code injection and cross-site request forgery in browser applications.

## License

[MIT](./LICENSE) © 2026 AuthSphere Team
