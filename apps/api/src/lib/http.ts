import type { FastifyReply, FastifyRequest } from "fastify";

export function ok<T>(request: FastifyRequest, data: T): { data: T; meta: { requestId: string } } {
  return { data, meta: { requestId: request.id } };
}

export function fail(reply: FastifyReply, request: FastifyRequest, status: number, code: string, message: string, details: unknown = null): FastifyReply {
  return reply.status(status).send({ error: { code, message, details }, meta: { requestId: request.id } });
}
