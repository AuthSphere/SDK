# React Integration

`@authsphere/sdk` includes built-in React 19 context bindings: `AuthSphereProvider`, `useAuth`, and `AuthContext`.

## 1. Initialize & Wrap Your App

Call `initAuth()` once before rendering, then wrap your app with `<AuthSphereProvider>`. On mount, the provider automatically checks the current session and refreshes tokens if needed.

```tsx
import React from "react";
import ReactDOM from "react-dom/client";
import AuthSphere, { AuthSphereProvider } from "@authsphere/sdk";
import App from "./App";

AuthSphere.initAuth({
  publicKey: import.meta.env.VITE_AUTHSPHERE_PUBLIC_KEY,
  projectId: import.meta.env.VITE_AUTHSPHERE_PROJECT_ID,
  redirectUri: `${window.location.origin}/callback`,
  baseUrl: import.meta.env.VITE_AUTHSPHERE_BASE_URL,
});

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <AuthSphereProvider>
      <App />
    </AuthSphereProvider>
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

Use a ref guard so React StrictMode's double effect invocation does not exchange the one-time authorization code twice. After exchanging the code, call `refreshSession()` so context state updates immediately.

```tsx
import { useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import AuthSphere, { useAuth } from "@authsphere/sdk";

export function Callback() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { refreshSession } = useAuth();
  const processed = useRef(false);

  useEffect(() => {
    if (processed.current) return;
    processed.current = true;

    if (params.get("error") === "email_not_verified") {
      const email = params.get("email") ?? "";
      const sdkRequest = params.get("sdk_request") ?? "";
      navigate(`/verify-otp?email=${email}&sdk_request=${sdkRequest}`, {
        replace: true,
      });
      return;
    }

    AuthSphere.handleAuthCallback()
      .then(async () => {
        await refreshSession();
        navigate("/dashboard", { replace: true });
      })
      .catch((err) => {
        console.error("Callback failed:", err);
        navigate("/login", { replace: true });
      });
  }, [navigate, params, refreshSession]);

  return <div>Authenticating...</div>;
}
```
