# React Integration

`@authsphere/sdk` includes built-in React 19 context bindings: `AuthSphereProvider`, `useAuth`, and `AuthContext`.

## 1. Initialize & Wrap Your App

Call `initAuth()` once before rendering, then wrap your app routes with `<AuthSphereProvider>`. On mount, the provider automatically checks the current session and refreshes tokens if needed.

> **Important:** Keep your `/callback` and `/verify-otp` routes **outside** `<AuthSphereProvider>` (or complete `handleAuthCallback()` before mounting it). Because `<AuthSphereProvider>` calls `refreshSession()` on mount, a stale refresh token in storage can race `handleAuthCallback()` — or trigger `clearAll()` and wipe pending PKCE `code_verifier`/`state` before OTP verification finishes.

```tsx
import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import AuthSphere, { AuthSphereProvider } from "@authsphere/sdk";
import App from "./App";
import { Callback } from "./Callback";
import { VerifyOtp } from "./VerifyOtp";

AuthSphere.initAuth({
  publicKey: import.meta.env.VITE_AUTHSPHERE_PUBLIC_KEY,
  projectId: import.meta.env.VITE_AUTHSPHERE_PROJECT_ID,
  redirectUri: `${window.location.origin}/callback`,
  baseUrl: import.meta.env.VITE_AUTHSPHERE_BASE_URL,
});

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/callback" element={<Callback />} />
        <Route path="/verify-otp" element={<VerifyOtp />} />
        <Route
          path="/*"
          element={
            <AuthSphereProvider>
              <App />
            </AuthSphereProvider>
          }
        />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>,
);
```

## 2. Read Auth State with `useAuth()`

`useAuth()` returns:

| Property         | Type                  | Description                                            |
| ---------------- | --------------------- | ------------------------------------------------------ |
| `user`           | `AuthUser \| null`    | Current authenticated user profile.                    |
| `isAuthenticated`| `boolean`             | Whether a valid session is active.                     |
| `isLoading`      | `boolean`             | `true` while verifying or refreshing the session.      |
| `error`          | `Error \| null`       | Session verification error, if any.                    |
| `refreshSession` | `() => Promise<void>` | Re-checks and refreshes the session state.             |
| `logout`         | `() => Promise<void>` | Logs out, clears storage, and resets React auth state. |

```tsx
import { useAuth, redirectToLogin } from "@authsphere/sdk";

export function Header() {
  const { user, isAuthenticated, isLoading, logout } = useAuth();

  if (isLoading) return <span>Loading...</span>;

  if (!isAuthenticated) {
    return (
      <button onClick={() => redirectToLogin("google")}>
        Sign in with Google
      </button>
    );
  }

  return (
    <div>
      <span>Signed in as {user?.username}</span>
      <button onClick={logout}>Log out</button>
    </div>
  );
}
```

## 3. Protected Route Example

```tsx
import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "@authsphere/sdk";

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) return <div>Checking session...</div>;
  if (!isAuthenticated) return <Navigate to="/login" replace />;

  return <>{children}</>;
}
```

## 4. Callback Route Example

Mount `Callback` **outside** `<AuthSphereProvider>` so the provider's mount-time `refreshSession()` never races `handleAuthCallback()`. Use a ref guard so React StrictMode's double effect invocation does not exchange the one-time authorization code twice; once tokens are stored, navigate to `/dashboard` where `<AuthSphereProvider>` mounts with the fresh session.

```tsx
import { useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import AuthSphere from "@authsphere/sdk";

export function Callback() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const processed = useRef(false);

  useEffect(() => {
    if (processed.current) return;
    processed.current = true;

    if (params.get("error") === "email_not_verified") {
      const query = new URLSearchParams({
        email: params.get("email") ?? "",
        sdk_request: params.get("sdk_request") ?? "",
      });
      navigate(`/verify-otp?${query.toString()}`, { replace: true });
      return;
    }

    AuthSphere.handleAuthCallback()
      .then((result) => {
        navigate(result ? "/dashboard" : "/login", { replace: true });
      })
      .catch((err) => {
        console.error("Callback failed:", err);
        navigate("/login", { replace: true });
      });
  }, [navigate, params]);

  return <div>Authenticating...</div>;
}
```
