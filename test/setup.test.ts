import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import AuthSphere, {
  AuthError,
  ConfigError,
  NetworkError,
  TokenExpiredError,
  PKCEError,
  StateValidationError,
  initAuth,
  getConfig,
  isInitialized,
  verifyOTP,
  refreshTokens,
  fetchWithAuth,
} from "../src/index.js";
import {
  generateCodeVerifier,
  generateCodeChallenge,
  generateState,
} from "../src/utils/pkce.js";
import {
  setAccessToken,
  setRefreshToken,
  setExpiresAt,
  setUser,
  getUser,
  getExpiresAt,
  isTokenExpired,
  setState,
  getState,
  setCodeVerifier,
  getCodeVerifier,
  clearSession,
  clearAll,
} from "../src/utils/storage.js";
import { isSafeHttpUrl, normalizeBaseUrl } from "../src/utils/http.js";

function installMockStorage() {
  const createStore = () => {
    const map = new Map<string, string>();
    return {
      getItem: (k: string) => map.get(k) ?? null,
      setItem: (k: string, v: string) => {
        map.set(k, v);
      },
      removeItem: (k: string) => {
        map.delete(k);
      },
      clear: () => map.clear(),
    } as Storage;
  };
  const ss = createStore();
  const ls = createStore();
  vi.stubGlobal("window", {
    location: { search: "", pathname: "/callback", href: "http://localhost:5173/callback" },
    history: { replaceState: vi.fn() },
    sessionStorage: ss,
    localStorage: ls,
  });
  vi.stubGlobal("document", { title: "Test" });
  vi.stubGlobal("sessionStorage", ss);
  vi.stubGlobal("localStorage", ls);
}

describe("AuthSphere SDK", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    clearAll();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe("Error classes", () => {
    it("instantiates AuthError and all subclasses without crashing in strict ESM", () => {
      const err = new AuthError("boom", "CUSTOM_CODE", 418, {
        sdk_request: "req-1",
        email: "user@example.com",
      });
      expect(err).toBeInstanceOf(Error);
      expect(err).toBeInstanceOf(AuthError);
      expect(err.name).toBe("AuthError");
      expect(err.code).toBe("CUSTOM_CODE");
      expect(err.statusCode).toBe(418);
      expect(Object.isFrozen(err)).toBe(true);

      const cases: Array<[Error, string]> = [
        [new NetworkError("offline", 503), "NetworkError"],
        [new TokenExpiredError(), "TokenExpiredError"],
        [new PKCEError("bad verifier"), "PKCEError"],
        [new StateValidationError("mismatch"), "StateValidationError"],
        [new ConfigError("missing key"), "ConfigError"],
      ];
      for (const [instance, name] of cases) {
        expect(instance.name).toBe(name);
        expect(Object.isFrozen(instance)).toBe(true);
      }
    });
  });

  describe("initAuth & URL helpers", () => {
    it("normalizes baseUrl without mutating caller options", () => {
      const opts = {
        publicKey: "pk",
        projectId: "proj",
        redirectUri: "http://localhost:5173/callback",
        baseUrl: "http://localhost:8000///",
      };
      initAuth(opts);
      expect(isInitialized()).toBe(true);
      expect(opts.baseUrl).toBe("http://localhost:8000///");
      expect(getConfig().baseUrl).toBe("http://localhost:8000");
      expect(typeof AuthSphere.refreshTokens).toBe("function");
    });

    it("rejects non-http(s) URLs with ConfigError", () => {
      expect(() =>
        initAuth({
          publicKey: "pk",
          projectId: "proj",
          redirectUri: "javascript:alert(1)",
        }),
      ).toThrow(ConfigError);
      expect(isSafeHttpUrl("javascript:alert(1)")).toBe(false);
      expect(isSafeHttpUrl("https://authsphere.dev")).toBe(true);
      expect(normalizeBaseUrl("https://api.example.com//")).toBe(
        "https://api.example.com",
      );
    });
  });

  describe("Storage safety", () => {
    it("handles corrupted JSON / NaN expiry and preserves PKCE state on clearSession", () => {
      installMockStorage();
      sessionStorage.setItem("authsphere_user", "{broken-json");
      expect(getUser()).toBeNull();

      sessionStorage.setItem("authsphere_expires_at", "not-a-number");
      expect(getExpiresAt()).toBeNull();
      expect(isTokenExpired()).toBe(true);

      setState("state-123");
      setCodeVerifier("verifier-123");
      setAccessToken("access");
      setRefreshToken("refresh");
      setExpiresAt(Date.now() + 60_000);
      setUser({
        id: "1",
        email: "a@b.com",
        username: "alice",
        provider: "google",
      });

      clearSession();
      expect(getUser()).toBeNull();
      expect(getState()).toBe("state-123");
      expect(getCodeVerifier()).toBe("verifier-123");
    });
  });

  describe("verifyOTP", () => {
    it("throws AuthError when response is not ok even if body contains redirect", async () => {
      installMockStorage();
      initAuth({
        publicKey: "pk",
        projectId: "proj",
        redirectUri: "http://localhost:5173/callback",
        baseUrl: "http://localhost:8000",
      });

      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue({
          ok: false,
          status: 400,
          redirected: false,
          json: async () => ({
            message: "Invalid OTP",
            redirect: "https://evil.example.com",
          }),
        }),
      );

      await expect(verifyOTP({ email: "a@b.com", otp: "000000" })).rejects.toThrow(
        AuthError,
      );
    });

    it("blocks unsafe redirect schemes", async () => {
      installMockStorage();
      initAuth({
        publicKey: "pk",
        projectId: "proj",
        redirectUri: "http://localhost:5173/callback",
        baseUrl: "http://localhost:8000",
      });

      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue({
          ok: true,
          status: 200,
          redirected: false,
          json: async () => ({ redirect: "javascript:alert(1)" }),
        }),
      );

      await expect(verifyOTP({ email: "a@b.com", otp: "123456" })).rejects.toMatchObject({
        code: "UNSAFE_REDIRECT",
      });
    });
  });

  describe("refreshTokens & fetchWithAuth", () => {
    it("keeps refreshed session even if onTokenRefresh throws", async () => {
      installMockStorage();
      // Need to reload module-level sessionStorage reference — verify via direct call
      vi.resetModules();
      const mod = await import("../src/index.js");
      const store = await import("../src/utils/storage.js");

      mod.initAuth({
        publicKey: "pk",
        projectId: "proj",
        redirectUri: "http://localhost:5173/callback",
        baseUrl: "http://localhost:8000",
        onTokenRefresh: () => {
          throw new Error("consumer bug");
        },
      });
      store.setRefreshToken("old-refresh");

      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue({
          ok: true,
          status: 200,
          json: async () => ({
            accessToken: "new-access",
            refreshToken: "new-refresh",
            expiresAt: Date.now() + 60_000,
          }),
        }),
      );

      await expect(mod.refreshTokens()).resolves.toBeUndefined();
      expect(store.getAccessToken()).toBe("new-access");
      expect(store.getRefreshToken()).toBe("new-refresh");
    });

    it("preserves tuple headers in fetchWithAuth", async () => {
      vi.resetModules();
      installMockStorage();
      const mod = await import("../src/index.js");
      const store = await import("../src/utils/storage.js");
      store.setAccessToken("tok-123");
      store.setExpiresAt(Date.now() + 60_000);

      const mockFetch = vi.fn().mockResolvedValue({ ok: true, status: 200 });
      vi.stubGlobal("fetch", mockFetch);

      await mod.fetchWithAuth("https://api.example.com/me", {
        headers: [["X-Custom", "abc"]],
      });
      const sentHeaders = mockFetch.mock.calls[0]?.[1]?.headers as Headers;
      expect(sentHeaders.get("X-Custom")).toBe("abc");
      expect(sentHeaders.get("Authorization")).toBe("Bearer tok-123");
    });

    it("throws NOT_AUTHENTICATED when expired with no refresh token", async () => {
      await expect(fetchWithAuth("https://api.example.com/me")).rejects.toMatchObject({
        code: "NOT_AUTHENTICATED",
      });
      expect(typeof refreshTokens).toBe("function");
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
