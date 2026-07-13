import { createHash, randomBytes } from "node:crypto";
import { prisma } from "@leadpilot/database";
import { loginSchema, registerSchema } from "@leadpilot/shared";
import argon2 from "argon2";
import type { FastifyInstance, FastifyReply } from "fastify";
import { env } from "../../lib/env.js";
import { fail, ok } from "../../lib/http.js";
import { requireAuth } from "../../lib/policies.js";
import { sessionCookieName } from "../../plugins/auth.js";

const sessionDurationMs = 30 * 24 * 60 * 60 * 1000;

async function createSession(reply: FastifyReply, userId: string): Promise<{ csrfToken: string }> {
  const rawToken = randomBytes(32).toString("base64url");
  const csrfToken = randomBytes(24).toString("base64url");
  await prisma.session.create({ data: {
    userId,
    tokenHash: createHash("sha256").update(rawToken).digest("hex"),
    csrfToken,
    expiresAt: new Date(Date.now() + sessionDurationMs)
  } });
  reply.setCookie(sessionCookieName, rawToken, {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: sessionDurationMs / 1000
  });
  return { csrfToken };
}

export async function authRoutes(app: FastifyInstance): Promise<void> {
  app.get("/status", async (request) => ok(request, { registrationOpen: await prisma.user.count() === 0 }));

  app.post("/register", { config: { rateLimit: { max: 5, timeWindow: "15 minutes" } } }, async (request, reply) => {
    if (await prisma.user.count() > 0) return fail(reply, request, 409, "REGISTRATION_CLOSED", "The local administrator has already been registered.");
    const parsed = registerSchema.safeParse(request.body);
    if (!parsed.success) return fail(reply, request, 400, "VALIDATION_ERROR", "Check the registration details.", parsed.error.flatten());
    const recoveryKey = randomBytes(24).toString("base64url");
    const user = await prisma.user.create({ data: {
      name: parsed.data.name,
      email: parsed.data.email,
      passwordHash: await argon2.hash(parsed.data.password, { type: argon2.argon2id }),
      recoveryKeyHash: await argon2.hash(recoveryKey, { type: argon2.argon2id })
    } });
    const session = await createSession(reply, user.id);
    await prisma.activityLog.create({ data: { userId: user.id, action: "REGISTER", entity: "User", entityId: user.id } });
    return reply.status(201).send(ok(request, { user: { id: user.id, name: user.name, email: user.email }, recoveryKey, ...session }));
  });

  app.post("/login", { config: { rateLimit: { max: 8, timeWindow: "15 minutes" } } }, async (request, reply) => {
    const parsed = loginSchema.safeParse(request.body);
    if (!parsed.success) return fail(reply, request, 400, "VALIDATION_ERROR", "Enter a valid email and password.");
    const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
    if (!user || !(await argon2.verify(user.passwordHash, parsed.data.password))) {
      return fail(reply, request, 401, "INVALID_CREDENTIALS", "The email or password is incorrect.");
    }
    const session = await createSession(reply, user.id);
    await prisma.activityLog.create({ data: { userId: user.id, action: "LOGIN", entity: "User", entityId: user.id, ip: request.ip } });
    return ok(request, { user: { id: user.id, name: user.name, email: user.email }, ...session });
  });

  app.get("/me", { preHandler: requireAuth }, async (request, reply) => {
    const user = request.userId ? await prisma.user.findUnique({ where: { id: request.userId }, select: { id: true, name: true, email: true, onboardingComplete: true } }) : null;
    if (!user) return fail(reply, request, 401, "AUTHENTICATION_REQUIRED", "Log in to continue.");
    const session = request.sessionId ? await prisma.session.findUnique({ where: { id: request.sessionId } }) : null; const rawToken = request.cookies[sessionCookieName];
    if (session && rawToken && session.expiresAt.getTime() - session.createdAt.getTime() < sessionDurationMs) { const expiresAt = new Date(session.createdAt.getTime() + sessionDurationMs); await prisma.session.update({ where: { id: session.id }, data: { expiresAt } }); reply.setCookie(sessionCookieName, rawToken, { httpOnly: true, secure: env.NODE_ENV === "production", sameSite: "strict", path: "/", maxAge: Math.max(0, Math.floor((expiresAt.getTime() - Date.now()) / 1000)) }); }
    return ok(request, { user: { id: user.id, name: user.name, email: user.email }, csrfToken: request.csrfToken, onboardingComplete: user.onboardingComplete });
  });

  app.post("/logout", { preHandler: requireAuth }, async (request, reply) => {
    if (request.sessionId) await prisma.session.delete({ where: { id: request.sessionId } });
    reply.clearCookie(sessionCookieName, { path: "/" });
    return ok(request, { loggedOut: true });
  });
}
