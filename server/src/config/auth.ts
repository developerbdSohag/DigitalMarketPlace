import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { bearer, jwt } from "better-auth/plugins";
import { Db, MongoClient } from "mongodb";
import { env } from "./env.js";

let authInstance: ReturnType<typeof createAuthInstance> | null = null;

function createAuthInstance(db: Db, client?: MongoClient) {
  const socialProviders: Record<string, any> = {};
  if (env.googleClientId && env.googleClientSecret) {
    socialProviders.google = {
      clientId: env.googleClientId,
      clientSecret: env.googleClientSecret,
      prompt: "select_account",
    };
  }

  const trustedOrigins = Array.from(new Set([...env.allowedOrigins, env.betterAuthUrl]));

  return betterAuth({
    database: mongodbAdapter(db, client ? { client } : undefined),
    secret: env.betterAuthSecret,
    baseURL: env.betterAuthUrl,
    basePath: "/api/auth",
    trustedOrigins,
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: false,
      minPasswordLength: 6,
      maxPasswordLength: 128,
    },
    socialProviders,
    user: {
      additionalFields: {
        role: {
          type: "string",
          required: false,
          defaultValue: "buyer",
          input: false,
        },
        status: {
          type: "string",
          required: false,
          defaultValue: "active",
          input: false,
        },
        photoURL: {
          type: "string",
          required: false,
          defaultValue: "",
          input: true,
        },
        phone: {
          type: "string",
          required: false,
          defaultValue: "",
          input: true,
        },
        bio: {
          type: "string",
          required: false,
          defaultValue: "",
          input: true,
        },
        sellerVerified: {
          type: "boolean",
          required: false,
          defaultValue: false,
          input: false,
        },
      },
    },
    session: {
      expiresIn: 60 * 60 * 24 * 7, // 7 days
      updateAge: 60 * 60 * 24, // refresh daily
      cookieCache: {
        enabled: true,
        maxAge: 60 * 5,
      },
    },
    advanced: {
      useSecureCookies: env.isProd,
      defaultCookieAttributes: {
        sameSite: env.isProd ? "none" : "lax",
        secure: env.isProd,
        httpOnly: true,
      },
    },
    plugins: [
      bearer(),
      jwt({
        jwks: {
          keyPairConfig: {
            alg: "EdDSA",
            crv: "Ed25519",
          },
        },
        jwt: {
          expirationTime: "7d",
          definePayload: ({ user }) => ({
            id: user.id,
            email: user.email,
            name: user.name,
            role: (user as any).role || "buyer",
            status: (user as any).status || "active",
          }),
        },
      }),
    ],
  });
}

export function initAuth(db: Db, client?: MongoClient) {
  if (!authInstance) {
    authInstance = createAuthInstance(db, client);
  }
  return authInstance;
}

export function getAuth() {
  if (!authInstance) {
    throw new Error("Better Auth not initialized. Call initAuth(db) first.");
  }
  return authInstance;
}
