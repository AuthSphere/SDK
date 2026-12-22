import type { AuthUser } from "../types.js";

const STORAGE_PREFIX = "authsphere_";

const SESSION_KEYS = {
  ACCESS_TOKEN: `${STORAGE_PREFIX}access_token`,
  REFRESH_TOKEN: `${STORAGE_PREFIX}refresh_token`,
  USER: `${STORAGE_PREFIX}user`,
  EXPIRES_AT: `${STORAGE_PREFIX}expires_at`,
} as const;

const FLOW_KEYS = {
  CODE_VERIFIER: `${STORAGE_PREFIX}code_verifier`,
  STATE: `${STORAGE_PREFIX}state`,
} as const;

function getSessionStorage(): Storage | null {
  return typeof window !== "undefined" && window.sessionStorage
    ? window.sessionStorage
    : null;
}

function getLegacyStorage(): Storage | null {
  return typeof window !== "undefined" && window.localStorage
    ? window.localStorage
    : null;
}

/** Storage helpers */
function setItem(target: Storage | null, key: string, value: string) {
  target?.setItem(key, value);
}

function getItem(target: Storage | null, key: string): string | null {
  return target?.getItem(key) ?? null;
}

function removeItem(target: Storage | null, key: string) {
  target?.removeItem(key);
}

/** Tokens */
export function setAccessToken(token: string) {
  setItem(getSessionStorage(), SESSION_KEYS.ACCESS_TOKEN, token);
}

export function getAccessToken(): string | null {
  return getItem(getSessionStorage(), SESSION_KEYS.ACCESS_TOKEN);
}

export function setRefreshToken(token: string) {
  setItem(getSessionStorage(), SESSION_KEYS.REFRESH_TOKEN, token);
}

export function getRefreshToken(): string | null {
  return getItem(getSessionStorage(), SESSION_KEYS.REFRESH_TOKEN);
}

/** User (stored alongside tokens in sessionStorage for tab consistency) */
export function setUser(user: AuthUser) {
  setItem(getSessionStorage(), SESSION_KEYS.USER, JSON.stringify(user));
}

export function getUser(): AuthUser | null {
  const raw = getItem(getSessionStorage(), SESSION_KEYS.USER);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    removeItem(getSessionStorage(), SESSION_KEYS.USER);
    return null;
  }
}

/** Expiry */
export function setExpiresAt(expiresAt: number) {
  setItem(getSessionStorage(), SESSION_KEYS.EXPIRES_AT, String(expiresAt));
}

export function getExpiresAt(): number | null {
  const raw = getItem(getSessionStorage(), SESSION_KEYS.EXPIRES_AT);
  if (raw === null) return null;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) ? parsed : null;
}

export function isTokenExpired(): boolean {
  const expiresAt = getExpiresAt();
  if (expiresAt === null) return true;
  return Date.now() >= expiresAt - 5000; // 5-sec buffer
}

/** PKCE */
export function setCodeVerifier(verifier: string) {
  setItem(getSessionStorage(), FLOW_KEYS.CODE_VERIFIER, verifier);
}

export function getCodeVerifier(): string | null {
  return getItem(getSessionStorage(), FLOW_KEYS.CODE_VERIFIER);
}

export function clearCodeVerifier() {
  removeItem(getSessionStorage(), FLOW_KEYS.CODE_VERIFIER);
}

/** CSRF state */
export function setState(state: string) {
  setItem(getSessionStorage(), FLOW_KEYS.STATE, state);
}

export function getState(): string | null {
  return getItem(getSessionStorage(), FLOW_KEYS.STATE);
}

export function clearState() {
  removeItem(getSessionStorage(), FLOW_KEYS.STATE);
}

/** Clear active session keys without wiping pending PKCE/OAuth flow state */
export function clearSession() {
  const ss = getSessionStorage();
  const ls = getLegacyStorage();
  Object.values(SESSION_KEYS).forEach((key) => {
    removeItem(ss, key);
    removeItem(ls, key);
  });
}

/** Clear session and any pending PKCE/OAuth flow state */
export function clearAll() {
  clearSession();
  const ss = getSessionStorage();
  const ls = getLegacyStorage();
  Object.values(FLOW_KEYS).forEach((key) => {
    removeItem(ss, key);
    removeItem(ls, key);
  });
}
