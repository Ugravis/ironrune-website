import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "@ironrune/shared";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { and, eq, ne } from "drizzle-orm";
import type { Database } from "../db/client.js";
import { accounts, sessions, users, verifications } from "../db/schema/index.js";
import { recordAudit } from "../services/admin/audit.js";

export interface AdminAuthOptions {
  secret: string;
  /** Public URL the browser talks to (the web app proxies `/api/auth/*` to the API). */
  baseURL: string;
  trustedOrigins: string[];
  secureCookies: boolean;
  /** Login rate limit (default on; tests turn it off). */
  rateLimit?: boolean;
}

export const AUTH_BASE_PATH = "/api/auth";
const DAY = 60 * 60 * 24;

export function createAdminAuth(db: Database, opts: AdminAuthOptions) {
  return betterAuth({
    appName: "IronRune admin",
    secret: opts.secret,
    baseURL: opts.baseURL,
    basePath: AUTH_BASE_PATH,
    trustedOrigins: opts.trustedOrigins,
    database: drizzleAdapter(db, {
      provider: "pg",
      schema: { user: users, session: sessions, account: accounts, verification: verifications },
    }),
    // Accounts come from the bootstrap env or an invite link only.
    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
      minPasswordLength: PASSWORD_MIN_LENGTH,
      maxPasswordLength: PASSWORD_MAX_LENGTH,
    },
    session: { expiresIn: 7 * DAY, updateAge: DAY },
    databaseHooks: {
      session: {
        create: {
          // A session is only created by a sign-in: log it.
          async after(session) {
            const [user] = await db
              .select({ id: users.id, name: users.name, email: users.email })
              .from(users)
              .where(eq(users.id, session.userId));
            if (!user) return;
            await recordAudit(db, { admin: user, action: "auth.sign_in", details: { ip: session.ipAddress ?? null } });
          },
        },
      },
    },
    rateLimit: {
      enabled: opts.rateLimit ?? true,
      storage: "memory",
      window: 60,
      max: 100,
      customRules: { "/sign-in/email": { window: 10 * 60, max: 10 } },
    },
    advanced: {
      useSecureCookies: opts.secureCookies,
      cookiePrefix: "ironrune",
      defaultCookieAttributes: { httpOnly: true, sameSite: "lax" },
      // The web proxy forwards the visitor IP (used by the login rate limit).
      ipAddress: { ipAddressHeaders: ["x-forwarded-for"] },
    },
    telemetry: { enabled: false },
  });
}

export type AdminAuth = ReturnType<typeof createAdminAuth>;

export interface NewAdmin {
  email: string;
  name: string;
  password: string;
}

/** Creates an account with a password, bypassing the disabled sign-up endpoint. */
export async function createAdminAccount(auth: AdminAuth, input: NewAdmin) {
  const ctx = await auth.$context;
  const hash = await ctx.password.hash(input.password);
  const user = await ctx.internalAdapter.createUser(
    { email: input.email.toLowerCase(), name: input.name, emailVerified: true },
    { method: "admin" },
  );
  await ctx.internalAdapter.linkAccount({
    userId: user.id,
    providerId: "credential",
    accountId: user.id,
    password: hash,
  });
  return user;
}

/**
 * Seeds the first admin from the env. Runs at every startup but only creates
 * the account when it is missing: a password changed later is kept.
 */
export async function ensureBootstrapAdmin(
  auth: AdminAuth,
  db: Database,
  admin: { email: string; password: string },
): Promise<boolean> {
  const email = admin.email.toLowerCase();
  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email));
  if (existing) return false;
  await createAdminAccount(auth, { email, name: email.split("@")[0] ?? email, password: admin.password });
  return true;
}

export type ChangePasswordResult = { ok: true } | { ok: false; error: "wrong_password" };

/**
 * Checks the current password, stores the new one and signs out every other
 * session of the admin (the current one stays valid).
 */
export async function changeAdminPassword(
  auth: AdminAuth,
  db: Database,
  input: { userId: string; sessionId: string; currentPassword: string; newPassword: string },
): Promise<ChangePasswordResult> {
  const ctx = await auth.$context;
  const accounts = await ctx.internalAdapter.findAccounts(input.userId);
  const hash = accounts.find((account) => account.providerId === "credential")?.password;
  if (!hash || !(await ctx.password.verify({ hash, password: input.currentPassword }))) {
    return { ok: false, error: "wrong_password" };
  }
  await ctx.internalAdapter.updatePassword(input.userId, await ctx.password.hash(input.newPassword));
  await db.delete(sessions).where(and(eq(sessions.userId, input.userId), ne(sessions.id, input.sessionId)));
  return { ok: true };
}
