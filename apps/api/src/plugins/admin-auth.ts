import { fromNodeHeaders } from "better-auth/node";
import type { FastifyReply, FastifyRequest } from "fastify";
import fp from "fastify-plugin";
import { AUTH_BASE_PATH, type AdminAuth } from "../auth/admin-auth.js";

export interface AuthenticatedAdmin {
  id: string;
  name: string;
  email: string;
}

declare module "fastify" {
  interface FastifyInstance {
    adminAuth: AdminAuth;
  }
  interface FastifyRequest {
    /** Set by `requireAdmin` on `/v1/admin/*` routes. */
    admin: AuthenticatedAdmin | null;
    /** Id of the admin's current session, set with `admin`. */
    adminSessionId: string | null;
  }
}

/** Decorates `app.adminAuth` and serves Better Auth under `/api/auth/*`. */
export const adminAuthPlugin = fp<{ auth: AdminAuth }>(
  async (app, { auth }) => {
    app.decorate("adminAuth", auth);
    app.decorateRequest("admin", null);
    app.decorateRequest("adminSessionId", null);

    app.route({
      method: ["GET", "POST"],
      url: `${AUTH_BASE_PATH}/*`,
      schema: { hide: true },
      async handler(request, reply) {
        const url = new URL(request.url, `http://${request.headers.host ?? "localhost"}`);
        const response = await auth.handler(
          new Request(url, {
            method: request.method,
            headers: fromNodeHeaders(request.headers),
            body: request.body === undefined ? undefined : JSON.stringify(request.body),
          }),
        );
        reply.status(response.status);
        response.headers.forEach((value, key) => {
          if (key !== "set-cookie") reply.header(key, value);
        });
        const cookies = response.headers.getSetCookie();
        if (cookies.length > 0) reply.header("set-cookie", cookies);
        return reply.send(response.body ? await response.text() : null);
      },
    });
  },
  { name: "admin-auth" },
);

function deny(reply: FastifyReply, statusCode: 401 | 403, message: string) {
  const error = statusCode === 401 ? "Unauthorized" : "Forbidden";
  return reply.code(statusCode).send({ statusCode, error, message });
}

/**
 * `onRequest` hook for `/v1/admin/*`: needs a valid session cookie. State-changing
 * requests sent by a browser must come from a trusted origin (CSRF); the web app
 * calls from its server, without an `Origin` header.
 */
export function requireAdmin(trustedOrigins: string[]) {
  return async function (request: FastifyRequest, reply: FastifyReply) {
    const origin = request.headers.origin;
    if (request.method !== "GET" && request.method !== "HEAD" && origin && !trustedOrigins.includes(origin)) {
      return deny(reply, 403, "Untrusted origin");
    }
    const session = await request.server.adminAuth.api.getSession({ headers: fromNodeHeaders(request.headers) });
    if (!session) return deny(reply, 401, "Not signed in");
    request.admin = { id: session.user.id, name: session.user.name, email: session.user.email };
    request.adminSessionId = session.session.id;
  };
}
