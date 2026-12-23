import { Request, Response, NextFunction } from "express";
import { createLocalJWKSet, jwtVerify } from "jose";
import { fromNodeHeaders } from "better-auth/node";
import { getAuth } from "../config/auth.js";
import { collections, getDb } from "../config/db.js";
import { env } from "../config/env.js";
import { AppError } from "../utils/errors.js";
import { toObjectId } from "../utils/helpers.js";
import type { AuthUser, UserRole } from "../types/index.js";

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

async function resolveUserFromDb(userId?: string, email?: string) {
  const users = collections.users();
  let doc: any = null;

  if (userId) {
    const oid = toObjectId(userId);
    if (oid) {
      doc = await users.findOne({ _id: oid });
    }
    if (!doc) {
      doc = await users.findOne({ id: userId } as any);
    }
  }

  if (!doc && email) {
    doc = await users.findOne({ email: email.toLowerCase() });
  }

  return doc;
}

async function tryVerifyJwt(
  token: string
): Promise<{ id?: string; email?: string; error?: "expired" | "invalid" } | null> {
  try {
    const jwksCollection = getDb().collection("jwks");
    const keys = await jwksCollection.find({}).toArray();
    if (keys.length === 0) return { error: "invalid" };

    const jwks = {
      keys: keys.map((k: any) => {
        const parsed = typeof k.publicKey === "string" ? JSON.parse(k.publicKey) : k.publicKey;
        return {
          ...parsed,
          kid: k.id || k._id?.toString(),
          use: "sig",
        };
      }),
    };

    const localJWKS = createLocalJWKSet(jwks);
    const { payload } = await jwtVerify(token, localJWKS, {
      issuer: env.betterAuthUrl,
      audience: env.betterAuthUrl,
    });

    return {
      id: (payload.id as string) || payload.sub,
      email: payload.email as string | undefined,
    };
  } catch (err: any) {
    if (err?.code === "ERR_JWT_EXPIRED") {
      return { error: "expired" };
    }
    // Also retry without strict issuer/audience check in case preview URL differs from BETTER_AUTH_URL
    try {
      const jwksCollection = getDb().collection("jwks");
      const keys = await jwksCollection.find({}).toArray();
      if (keys.length === 0) return { error: "invalid" };
      const jwks = {
        keys: keys.map((k: any) => {
          const parsed = typeof k.publicKey === "string" ? JSON.parse(k.publicKey) : k.publicKey;
          return { ...parsed, kid: k.id || k._id?.toString(), use: "sig" };
        }),
      };
      const localJWKS = createLocalJWKSet(jwks);
      const { payload } = await jwtVerify(token, localJWKS);
      return {
        id: (payload.id as string) || payload.sub,
        email: payload.email as string | undefined,
      };
    } catch (innerErr: any) {
      return { error: innerErr?.code === "ERR_JWT_EXPIRED" ? "expired" : "invalid" };
    }
  }
}

async function extractAuthenticatedUser(
  req: Request
): Promise<{ user: AuthUser | null; tokenError?: "missing" | "expired" | "invalid" }> {
  const authHeader = req.headers.authorization;
  let candidateId: string | undefined;
  let candidateEmail: string | undefined;
  let sawBearerToken = false;
  let jwtFailure: "expired" | "invalid" | undefined;

  // 1. Try JWT verification if Authorization: Bearer <token> is provided
  if (authHeader && authHeader.startsWith("Bearer ")) {
    sawBearerToken = true;
    const token = authHeader.slice(7).trim();
    if (token && token.split(".").length === 3) {
      const jwtPayload = await tryVerifyJwt(token);
      if (jwtPayload?.id || jwtPayload?.email) {
        candidateId = jwtPayload.id;
        candidateEmail = jwtPayload.email;
      } else if (jwtPayload?.error) {
        jwtFailure = jwtPayload.error;
      }
    }
  }

  // 2. Fallback to Better Auth session verification (supports session cookie OR opaque bearer session token)
  if (!candidateId && !candidateEmail) {
    try {
      const auth = getAuth();
      const session = await auth.api.getSession({
        headers: fromNodeHeaders(req.headers),
      });
      if (session?.user) {
        candidateId = session.user.id;
        candidateEmail = session.user.email;
      }
    } catch {
      // Session invalid or expired
    }
  }

  if (!candidateId && !candidateEmail) {
    return {
      user: null,
      tokenError: jwtFailure || (sawBearerToken ? "invalid" : "missing"),
    };
  }

  // 3. Always hydrate identity, role, and account status from MongoDB (never trust client claims)
  const dbUser = await resolveUserFromDb(candidateId, candidateEmail);
  if (!dbUser) return { user: null, tokenError: "invalid" };

  return {
    user: {
      id: dbUser.id || dbUser._id.toString(),
      email: dbUser.email,
      name: dbUser.name,
      image: dbUser.photoURL || dbUser.image || "",
      role: (dbUser.role as UserRole) || "buyer",
      status: dbUser.status === "blocked" ? "blocked" : "active",
      sellerVerified: Boolean(
        dbUser.sellerVerified || dbUser.sellerVerification?.status === "verified"
      ),
    },
  };
}

export async function verifyToken(req: Request, _res: Response, next: NextFunction) {
  try {
    const { user, tokenError } = await extractAuthenticatedUser(req);
    if (!user) {
      if (tokenError === "expired") {
        return next(
          new AppError("Your session token has expired. Please log in again.", 401, "TOKEN_EXPIRED")
        );
      }
      if (tokenError === "invalid") {
        return next(
          new AppError("Invalid authentication token. Please sign in again.", 401, "INVALID_TOKEN")
        );
      }
      return next(
        new AppError("Authentication required. Please log in with a valid session.", 401, "UNAUTHORIZED")
      );
    }
    if (user.status === "blocked") {
      return next(
        new AppError(
          "Your account has been suspended by an administrator. Contact support for assistance.",
          403,
          "ACCOUNT_BLOCKED"
        )
      );
    }
    req.user = user;
    next();
  } catch (err) {
    next(new AppError("Invalid or expired authentication token.", 401, "INVALID_TOKEN"));
  }
}

export async function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  try {
    const { user } = await extractAuthenticatedUser(req);
    if (user && user.status !== "blocked") {
      req.user = user;
    }
  } catch {
    // Public route continues unauthenticated
  }
  next();
}

export function verifyRole(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new AppError("Authentication required.", 401, "UNAUTHORIZED"));
    }
    if (req.user.status === "blocked") {
      return next(new AppError("Your account is blocked.", 403, "ACCOUNT_BLOCKED"));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(
          `Access denied. Requires role: ${allowedRoles.join(" or ")}.`,
          403,
          "FORBIDDEN"
        )
      );
    }
    next();
  };
}

export const verifyAdmin = verifyRole("admin");
export const verifySeller = verifyRole("seller", "admin");
export const verifySellerOnly = verifyRole("seller");
export const verifyBuyer = verifyRole("buyer", "seller", "admin");
