// package/src/index.ts

import { handleAuthCallback } from "./client/callback.js";
import { redirectToLogin } from "./client/redirect.js";
import { getConfig, initAuth, isInitialized } from "./config/options.js";
import {
  getToken,
  getUser,
  getValidToken,
  isAuthenticated,
  logout,
  ensureAuthenticated,
} from "./client/session.js";
import { refreshTokens } from "./client/refresh.js";
import { fetchWithAuth } from "./client/api.js";
import {
  AuthError,
  ConfigError,
  NetworkError,
  PKCEError,
  StateValidationError,
  TokenExpiredError,
} from "./utils/errors.js";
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

// Config
export { initAuth, getConfig, isInitialized } from "./config/options.js";

// Auth Flow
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

// Session
export {
  getUser,
  isAuthenticated,
  logout,
  getToken,
  getValidToken,
  ensureAuthenticated,
} from "./client/session.js";
export { refreshTokens } from "./client/refresh.js";

// API
export { fetchWithAuth } from "./client/api.js";

// Errors
export {
  AuthError,
  ConfigError,
  NetworkError,
  TokenExpiredError,
  PKCEError,
  StateValidationError,
} from "./utils/errors.js";

// Types
export type {
  AuthConfig,
  AuthResponse,
  AuthTokens,
  AuthUser,
  Provider,
  RefreshTokenRequest,
  TokenExchangeRequest,
} from "./types.js";

// Default Export
const AuthSphere = {
  initAuth,
  getConfig,
  isInitialized,
  redirectToLogin,
  handleAuthCallback,
  getUser,
  isAuthenticated,
  logout,
  getToken,
  getValidToken,
  ensureAuthenticated,
  refreshTokens,
  fetchWithAuth,
  AuthError,
  ConfigError,
  NetworkError,
  TokenExpiredError,
  PKCEError,
  StateValidationError,
  register,
  loginLocal,
  verifyOTP,
  resendVerification,
  getProjectUsers,
  deleteProjectUser,
  toggleUserVerification,
};

// React bindings
export * from "./react/index.js";

export default AuthSphere;
