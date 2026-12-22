import { describe, it, expect } from "vitest";
import AuthSphere, {
  AuthError,
  initAuth,
} from "../src/index.js";
import {
  ConfigError,
  NetworkError,
  TokenExpiredError,
  PKCEError,
  StateValidationError,
} from "../src/utils/errors.js";
import {
  generateCodeVerifier,
  generateCodeChallenge,
  generateState,
} from "../src/utils/pkce.js";

describe("AuthSphere SDK", () => {
  describe("Error classes", () => {
    it("instantiates AuthError and freezes it", () => {
      const err = new AuthError("boom", "CUSTOM_CODE", 418, {
        sdk_request: "req-1",
        email: "user@example.com",
      });
      expect(err).toBeInstanceOf(Error);
      expect(err).toBeInstanceOf(AuthError);
      expect(err.name).toBe("AuthError");
      expect(err.code).toBe("CUSTOM_CODE");
      expect(err.statusCode).toBe(418);
      expect(err.sdk_request).toBe("req-1");
      expect(err.email).toBe("user@example.com");
      expect(Object.isFrozen(err)).toBe(true);
    });

    it("instantiates every AuthError subclass without crashing in strict ESM", () => {
      const netErr = new NetworkError("offline", 503);
      expect(netErr).toBeInstanceOf(AuthError);
      expect(netErr).toBeInstanceOf(NetworkError);
      expect(netErr.name).toBe("NetworkError");
      expect(netErr.code).toBe("NETWORK_ERROR");
      expect(netErr.statusCode).toBe(503);
      expect(Object.isFrozen(netErr)).toBe(true);

      const expErr = new TokenExpiredError();
      expect(expErr).toBeInstanceOf(AuthError);
      expect(expErr).toBeInstanceOf(TokenExpiredError);
      expect(expErr.name).toBe("TokenExpiredError");
      expect(expErr.code).toBe("TOKEN_EXPIRED");
      expect(expErr.statusCode).toBe(401);
      expect(Object.isFrozen(expErr)).toBe(true);

      const pkceErr = new PKCEError("bad verifier");
      expect(pkceErr).toBeInstanceOf(AuthError);
      expect(pkceErr).toBeInstanceOf(PKCEError);
      expect(pkceErr.name).toBe("PKCEError");
      expect(pkceErr.code).toBe("PKCE_ERROR");
      expect(pkceErr.statusCode).toBe(400);
      expect(Object.isFrozen(pkceErr)).toBe(true);

      const stateErr = new StateValidationError("mismatch");
      expect(stateErr).toBeInstanceOf(AuthError);
      expect(stateErr).toBeInstanceOf(StateValidationError);
      expect(stateErr.name).toBe("StateValidationError");
      expect(stateErr.code).toBe("STATE_VALIDATION_ERROR");
      expect(stateErr.statusCode).toBe(400);
      expect(Object.isFrozen(stateErr)).toBe(true);

      const cfgErr = new ConfigError("missing key");
      expect(cfgErr).toBeInstanceOf(Error);
      expect(cfgErr).toBeInstanceOf(ConfigError);
      expect(cfgErr.name).toBe("ConfigError");
      expect(Object.isFrozen(cfgErr)).toBe(true);
    });
  });

  describe("initAuth & exports", () => {
    it("exports core helpers on default and named exports", () => {
      expect(typeof AuthSphere.initAuth).toBe("function");
      expect(typeof AuthSphere.handleAuthCallback).toBe("function");
      expect(typeof initAuth).toBe("function");
    });

    it("accepts valid config without throwing", () => {
      expect(() =>
        initAuth({
          publicKey: "test-key",
          projectId: "test-id",
          redirectUri: "http://localhost:5173/callback",
          baseUrl: "http://localhost:8000",
        }),
      ).not.toThrow();
    });
  });

  describe("PKCE utilities", () => {
    it("generates verifier, S256 challenge, and state", async () => {
      const verifier = generateCodeVerifier();
      const challenge = await generateCodeChallenge(verifier);
      const state = generateState();

      expect(verifier.length).toBeGreaterThanOrEqual(43);
      expect(challenge.length).toBeGreaterThan(20);
      expect(challenge).not.toMatch(/[+/=]/);
      expect(state.length).toBeGreaterThanOrEqual(16);
    });
  });
});
