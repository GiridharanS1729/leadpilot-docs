import type { FastifyReply, FastifyRequest } from "fastify";
import { fail } from "./http.js";

export async function requireAuth(request: FastifyRequest, reply: FastifyReply): Promise<void> {
  if (!request.userId) {
    fail(reply, request, 401, "AUTHENTICATION_REQUIRED", "Log in to continue.");
    return;
  }
  if (!["GET", "HEAD", "OPTIONS"].includes(request.method)) {
    const csrf = request.headers["x-csrf-token"];
    if (typeof csrf !== "string" || csrf !== request.csrfToken) {
      fail(reply, request, 403, "INVALID_CSRF_TOKEN", "Refresh the page and try again.");
    }
  }
}
