import type { NextFunction, Request, Response } from "express";
import { fromNodeHeaders } from "better-auth/node";
import { auth } from "./auth.ts";
import { isValidRole, type UserRole } from "../admin/admin.service.ts";

export type AuthContext = {
  userId: string;
  role: UserRole;
  emailVerified: boolean;
};

/**
 * Resolves the active Better Auth session from request cookies and attaches
 * the normalized auth context to `res.locals.auth`.
 */
export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (!session?.user) {
      res.status(401).json({
        success: false,
        error: {
          code: "UNAUTHORIZED",
          message: "Authentication required.",
        },
      });
      return;
    }

    const rawRole = (session.user as { role?: unknown }).role;
    const role: UserRole = isValidRole(rawRole) ? rawRole : "passenger";

    res.locals.auth = {
      userId: session.user.id,
      role,
      emailVerified: Boolean(session.user.emailVerified),
    } satisfies AuthContext;

    next();
  } catch (error) {
    console.error("Failed to verify session:", error);
    res.status(401).json({
      success: false,
      error: {
        code: "UNAUTHORIZED",
        message: "Invalid or expired session.",
      },
    });
  }
}

/**
 * Enforces that the authenticated actor holds one of the allowed roles.
 * Must be mounted after `requireAuth`.
 */
export function requireRole(...allowedRoles: UserRole[]) {
  return (_req: Request, res: Response, next: NextFunction): void => {
    const authContext = res.locals.auth as AuthContext | undefined;

    if (!authContext) {
      res.status(401).json({
        success: false,
        error: {
          code: "UNAUTHORIZED",
          message: "Authentication required.",
        },
      });
      return;
    }

    if (!allowedRoles.includes(authContext.role)) {
      res.status(403).json({
        success: false,
        error: {
          code: "FORBIDDEN",
          message: "You do not have permission to access this resource.",
        },
      });
      return;
    }

    next();
  };
}
