import { createHash } from "node:crypto";
import { prisma } from "@leadpilot/database";
import fp from "fastify-plugin";

const SESSION_COOKIE = "leadpilot_session";

export const authPlugin = fp(async (app) => {
  app.decorateRequest("userId", null);
  app.decorateRequest("sessionId", null);
  app.decorateRequest("csrfToken", null);

  app.addHook("onRequest", async (request) => {
    const token = request.cookies[SESSION_COOKIE];
    if (!token) return;
    const session = await prisma.session.findUnique({ where: { tokenHash: createHash("sha256").update(token).digest("hex") } });
    if (!session || session.expiresAt <= new Date()) {
      if (session) await prisma.session.delete({ where: { id: session.id } });
      return;
    }
    request.userId = session.userId;
    request.sessionId = session.id;
    request.csrfToken = session.csrfToken;
  });
});

export const sessionCookieName = SESSION_COOKIE;
