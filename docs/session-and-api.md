# Session & Authenticated API Requests

This guide covers reading session state, refreshing expired tokens, logging out, calling protected backend APIs, and handling errors.

## Reading Session State

```ts
import {
  getUser,
  getToken,
  isAuthenticated,
  ensureAuthenticated,
} from "@authsphere/sdk";

// Synchronous checks
const loggedIn = isAuthenticated(); // false if missing or expired
const user = getUser();             // AuthUser | null
const token = getToken();           // string | null (may be expired)

// Async check: refreshes token automatically if expired
const valid = await ensureAuthenticated();
if (valid) {
  console.log("Active user:", getUser()?.email);
}
```

## Making Authenticated Requests with `fetchWithAuth()`

`fetchWithAuth(url, options)` automatically:
1. Refreshes the access token before sending if it has expired.
2. Attaches `Authorization: Bearer <accessToken>` to the request.
3. Retries the request once after refreshing tokens if the server responds with `401`.

```ts
import { fetchWithAuth, isAuthenticated, AuthError } from "@authsphere/sdk";

async function loadProfile() {
  try {
    const res = await fetchWithAuth("https://api.example.com/me", {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    return await res.json();
  } catch (err) {
    if (err instanceof AuthError) {
      // fetchWithAuth() throws AuthError for both expired sessions and network failures
      console.error("Request failed:", err.message);
      if (!isAuthenticated()) {
        window.location.href = "/login";
      }
    }
    throw err;
  }
}
```

## Logging Out

`logout()` clears stored tokens and user data locally, and sends a `POST /sdk/logout` request (ignoring network failures so local sign-out always succeeds).

```ts
import { logout } from "@authsphere/sdk";

await logout();
window.location.href = "/login";
```

## Error Handling with `AuthError`

SDK methods throw `AuthError` for authentication and API errors. Note that local-auth helpers (`register()`, `loginLocal()`, `verifyOTP()`, and `resendVerification()`) do not wrap `fetch()` or `response.json()` failures, so offline requests or invalid JSON can reject with `TypeError` or `SyntaxError`.

| Property      | Type                 | Description                                                |
| ------------- | -------------------- | ---------------------------------------------------------- |
| `message`     | `string`             | Human-readable error message.                              |
| `code`        | `string`             | Error code (defaults to `"AUTH_ERROR"`).                   |
| `statusCode`  | `number \| undefined`| HTTP status code, when applicable (e.g. `403`).            |
| `sdk_request` | `string \| undefined`| Present on `EMAIL_NOT_VERIFIED` errors from `loginLocal()`.|
| `email`       | `string \| undefined`| Present on `EMAIL_NOT_VERIFIED` errors from `loginLocal()`.|

```ts
import { AuthError } from "@authsphere/sdk";

try {
  // SDK call
} catch (err) {
  if (err instanceof AuthError) {
    console.error(`[${err.code}] (${err.statusCode ?? "n/a"}): ${err.message}`);
  } else {
    console.error("Unexpected error:", err);
    throw err;
  }
}
```
