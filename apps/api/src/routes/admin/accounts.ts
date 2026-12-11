import {
  adminIdParamsSchema,
  adminSchema,
  adminsResponseSchema,
  errorResponseSchema,
  idParamsSchema,
  invitationCreatedSchema,
  invitationCreateSchema,
  invitationsResponseSchema,
  passwordChangeSchema,
} from "@ironrune/shared";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { z } from "zod";
import { changeAdminPassword } from "../../auth/admin-auth.js";
import { listAdmins, removeAdmin } from "../../services/admin/accounts.js";
import { createInvitation, listInvitations, revokeInvitation } from "../../services/admin/invitations.js";

const ERRORS = {
  not_found: { statusCode: 404, error: "Not Found", message: "Unknown admin" },
  self: { statusCode: 409, error: "Conflict", message: "You cannot remove your own account" },
  last_admin: { statusCode: 409, error: "Conflict", message: "The last admin cannot be removed" },
  wrong_password: { statusCode: 403, error: "Forbidden", message: "Current password is incorrect" },
  already_admin: { statusCode: 409, error: "Conflict", message: "This email already has an account" },
} as const;

/** Signed-in admin, other admins and invite links. */
export const accountRoutes: FastifyPluginAsyncZod = async (app) => {
  const db = () => app.database.db;

  app.get(
    "/me",
    { schema: { summary: "Signed-in admin", response: { 200: adminSchema.omit({ createdAt: true }) } } },
    async (req) => req.admin!,
  );

  app.post(
    "/me/password",
    {
      config: { audit: "auth.password_change", auditBody: false },
      schema: {
        summary: "Change the signed-in admin's password (signs out their other sessions)",
        body: passwordChangeSchema,
        response: { 204: z.null(), 403: errorResponseSchema },
      },
    },
    async (req, reply) => {
      const result = await changeAdminPassword(app.adminAuth, db(), {
        userId: req.admin!.id,
        sessionId: req.adminSessionId!,
        ...req.body,
      });
      if (!result.ok) return reply.code(403).send(ERRORS.wrong_password);
      return reply.code(204).send(null);
    },
  );

  app.get(
    "/admins",
    { schema: { summary: "List admins", response: { 200: adminsResponseSchema } } },
    async () => listAdmins(db()),
  );

  app.delete(
    "/admins/:id",
    {
      config: { audit: "admin.remove" },
      schema: {
        summary: "Remove an admin",
        params: adminIdParamsSchema,
        response: { 204: z.null(), 404: errorResponseSchema, 409: errorResponseSchema },
      },
    },
    async (req, reply) => {
      const result = await removeAdmin(db(), req.params.id, req.admin!.id);
      if (!result.ok) return reply.code(ERRORS[result.error].statusCode).send(ERRORS[result.error]);
      req.auditTarget = result.email;
      return reply.code(204).send(null);
    },
  );

  app.get(
    "/invitations",
    { schema: { summary: "Pending invite links", response: { 200: invitationsResponseSchema } } },
    async () => listInvitations(db()),
  );

  app.post(
    "/invitations",
    {
      config: { audit: "admin.invite" },
      schema: {
        summary: "Create an invite link (the token is returned once)",
        body: invitationCreateSchema,
        response: { 201: invitationCreatedSchema, 409: errorResponseSchema },
      },
    },
    async (req, reply) => {
      const result = await createInvitation(db(), req.body.email, req.admin!.id);
      if (!result.ok) return reply.code(409).send(ERRORS[result.error]);
      return reply.code(201).send(result.invitation);
    },
  );

  app.delete(
    "/invitations/:id",
    {
      config: { audit: "invitation.revoke" },
      schema: {
        summary: "Revoke a pending invite link",
        params: idParamsSchema,
        response: { 204: z.null(), 404: errorResponseSchema },
      },
    },
    async (req, reply) => {
      if (!(await revokeInvitation(db(), req.params.id))) {
        return reply.code(404).send({ statusCode: 404, error: "Not Found", message: "Unknown invitation" });
      }
      return reply.code(204).send(null);
    },
  );
};
