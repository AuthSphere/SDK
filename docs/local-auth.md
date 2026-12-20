# Local Auth & OTP Verification

In addition to social providers, `@authsphere/sdk` supports email/password registration, local login with PKCE, OTP verification, and resending verification codes.

## Register a User

```ts
import AuthSphere, { AuthError } from "@authsphere/sdk";

async function handleRegister(
  email: string,
  password: string,
  username: string,
) {
  try {
    const res = await AuthSphere.register({
      email,
      password,
      username,
    });

    console.log("Registration succeeded:", res);
    // Prompt the user to verify their email via OTP
  } catch (err) {
    if (err instanceof AuthError) {
      console.error("Registration failed:", err.message);
    } else {
      console.error("Unexpected registration error:", err);
      throw err;
    }
  }
}
```

If registration is part of an existing OAuth authorization request, pass the optional `sdk_request` string as well.

## Login with Email & Password

`loginLocal()` initiates a PKCE authorization request with `provider: "local"` before submitting credentials. If the account has not verified its email yet, the SDK throws an `AuthError` with `code === "EMAIL_NOT_VERIFIED"`, `statusCode === 403`, `sdk_request`, and `email`.

```ts
import AuthSphere, { AuthError } from "@authsphere/sdk";

async function handleLogin(email: string, password: string) {
  try {
    const res = await AuthSphere.loginLocal({ email, password });

    if (res?.redirect) {
      window.location.href = res.redirect;
    }
  } catch (err) {
    if (err instanceof AuthError && err.code === "EMAIL_NOT_VERIFIED") {
      // Redirect to your OTP verification page with sdk_request context
      const params = new URLSearchParams({
        email: err.email ?? email,
        sdk_request: err.sdk_request ?? "",
      });
      window.location.href = `/verify-otp?${params.toString()}`;
      return;
    }

    if (err instanceof AuthError) {
      console.error("Login failed:", err.message);
    } else {
      console.error("Unexpected login error:", err);
      throw err;
    }
  }
}
```

## Verify OTP

Submit the user's OTP along with their `email` and optional `sdk_request`. If the backend responds with a redirect, navigate the browser there to complete the callback handshake.

```ts
import AuthSphere, { AuthError } from "@authsphere/sdk";

async function handleVerifyOtp(
  email: string,
  otp: string,
  sdkRequest?: string,
) {
  try {
    const res = await AuthSphere.verifyOTP({
      email,
      otp,
      sdk_request: sdkRequest,
    });

    // When the backend responds with an HTTP redirect, verifyOTP() navigates
    // immediately and returns undefined — do not overwrite it with /login.
    if (!res) return;

    if (res.redirect) {
      window.location.href = res.redirect;
      return;
    }

    // Verification succeeded without an active sdk_request redirect
    window.location.href = "/login";
  } catch (err) {
    if (err instanceof AuthError) {
      console.error("OTP verification failed:", err.message);
    } else {
      console.error("Unexpected OTP verification error:", err);
      throw err;
    }
  }
}
```

## Resend Verification OTP

```ts
import AuthSphere, { AuthError } from "@authsphere/sdk";

async function handleResend(email: string) {
  try {
    await AuthSphere.resendVerification(email);
    console.log("Verification OTP resent to", email);
  } catch (err) {
    if (err instanceof AuthError) {
      console.error("Failed to resend OTP:", err.message);
    } else {
      console.error("Unexpected resend error:", err);
      throw err;
    }
  }
}
```
