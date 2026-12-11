import { z } from "zod";
import { dateTimeSchema } from "../game/common.ts";

// Admin accounts (`/v1/admin/*`, session cookie) and invite links (`/v1/invitations/*`, public).

export const PASSWORD_MIN_LENGTH = 12;
export const PASSWORD_MAX_LENGTH = 128;

export const adminSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.email(),
  createdAt: dateTimeSchema,
});
export type Admin = z.infer<typeof adminSchema>;

export const adminsResponseSchema = z.object({ items: z.array(adminSchema) });
export type AdminsResponse = z.infer<typeof adminsResponseSchema>;

export const adminIdParamsSchema = z.object({ id: z.string().min(1) });

export const invitationCreateSchema = z.object({ email: z.email().max(254) });
export type InvitationCreate = z.infer<typeof invitationCreateSchema>;

export const invitationSchema = z.object({
  id: z.uuid(),
  email: z.email(),
  invitedBy: z.string().nullable(),
  expiresAt: dateTimeSchema,
  createdAt: dateTimeSchema,
});
export type Invitation = z.infer<typeof invitationSchema>;

/** Returned once, at creation: the token is never stored nor shown again. */
export const invitationCreatedSchema = invitationSchema.extend({ token: z.string() });
export type InvitationCreated = z.infer<typeof invitationCreatedSchema>;

export const invitationsResponseSchema = z.object({ items: z.array(invitationSchema) });
export type InvitationsResponse = z.infer<typeof invitationsResponseSchema>;

export const invitationTokenParamsSchema = z.object({ token: z.string().min(16).max(128) });

/** `GET /v1/invitations/:token`: what the invite page shows before accepting. */
export const invitationPreviewSchema = z.object({ email: z.email(), expiresAt: dateTimeSchema });
export type InvitationPreview = z.infer<typeof invitationPreviewSchema>;

export const passwordSchema = z.string().min(PASSWORD_MIN_LENGTH).max(PASSWORD_MAX_LENGTH);

export const invitationAcceptSchema = z.object({
  name: z.string().trim().min(1).max(64),
  password: passwordSchema,
});
export type InvitationAccept = z.infer<typeof invitationAcceptSchema>;

/** `POST /v1/admin/me/password`: the signed-in admin changes their password. */
export const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1).max(PASSWORD_MAX_LENGTH),
  newPassword: passwordSchema,
});
export type PasswordChange = z.infer<typeof passwordChangeSchema>;
