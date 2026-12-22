import { getConfig } from "../config/options.js";
import { AuthError } from "../utils/errors.js";
import { normalizeBaseUrl, parseJsonSafely } from "../utils/http.js";

/**
 * Management APIs for AuthSphere.
 * Note: These require a valid developer token (JWT).
 */

async function managementFetch(
  path: string,
  method: "GET" | "DELETE" | "PATCH",
  developerToken: string,
  fallbackMessage: string,
) {
  const options = getConfig();
  const baseUrl = normalizeBaseUrl(options.baseUrl);
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${developerToken}`,
      "Content-Type": "application/json",
    },
  });

  const data = await parseJsonSafely<{ message?: string }>(response);
  if (!response.ok) {
    throw new AuthError(
      data?.message || fallbackMessage,
      "MANAGEMENT_API_ERROR",
      response.status,
    );
  }

  return data;
}

/**
 * Fetch all end-users for a specific project.
 */
export async function getProjectUsers(
  projectId: string,
  developerToken: string,
) {
  return managementFetch(
    `/api/v1/projects/${encodeURIComponent(projectId)}/users`,
    "GET",
    developerToken,
    "Failed to fetch project users",
  );
}

/**
 * Delete a specific end-user from a project.
 */
export async function deleteProjectUser(
  projectId: string,
  userId: string,
  developerToken: string,
) {
  return managementFetch(
    `/api/v1/projects/${encodeURIComponent(projectId)}/users/${encodeURIComponent(userId)}`,
    "DELETE",
    developerToken,
    "Failed to delete user",
  );
}

/**
 * Toggle the verification status of an end-user.
 */
export async function toggleUserVerification(
  projectId: string,
  userId: string,
  developerToken: string,
) {
  return managementFetch(
    `/api/v1/projects/${encodeURIComponent(projectId)}/users/${encodeURIComponent(userId)}/verify`,
    "PATCH",
    developerToken,
    "Failed to toggle user verification",
  );
}
