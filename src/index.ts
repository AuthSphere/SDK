// package/src/index.ts

import { handleAuthCallback } from "./client/callback.js";
import { redirectToLogin } from "./client/redirect.js";
import { initAuth } from "./config/options.js";
import {
  getToken,
  getUser,
  isAuthenticated,
  logout,
  ensureAuthenticated,
} from "./client/session.js";
import { fetchWithAuth } from "./client/api.js";
import { AuthError } from "./utils/errors.js";
import {
  register,
  loginLocal,
  verifyOTP,
  resendVerification,
} from "./client/local.js";
import {
  getProjectUsers,
  deleteProjectUser,
  toggleUserVerification,
} from "./client/management.js";

// =======================
// Config
// =======================
export { initAuth } from "./config/options.js";

// =======================
// Auth Flow
// =======================
export { redirectToLogin } from "./client/redirect.js";
export { handleAuthCallback } from "./client/callback.js";
export {
  register,
  loginLocal,
  verifyOTP,
  resendVerification,
} from "./client/local.js";
export {
  getProjectUsers,
  deleteProjectUser,
  toggleUserVerification,
} from "./client/management.js";

// =======================
// Session
// =======================
export {
  getUser,
  isAuthenticated,
  logout,
  getToken,
  ensureAuthenticated,
} from "./client/session.js";

// =======================
// API
// =======================
export { fetchWithAuth } from "./client/api.js";

// =======================
// Errors
// =======================
export { AuthError } from "./utils/errors.js";

// =======================
// Types
// =======================
export type { AuthConfig, AuthUser, AuthTokens, Provider } from "./types.js";

// =======================
// Default Export (DX Friendly)
// =======================
const AuthSphere = {
  initAuth,
  redirectToLogin,
  handleAuthCallback,
  getUser,
  isAuthenticated,
  logout,
  getToken,
  ensureAuthenticated,
  fetchWithAuth,
  AuthError,
  register,
  loginLocal,
  verifyOTP,
  resendVerification,
  getProjectUsers,
  deleteProjectUser,
  toggleUserVerification,
};

// =======================
// React
// =======================
export * from "./react/index.js";

export default AuthSphere;
