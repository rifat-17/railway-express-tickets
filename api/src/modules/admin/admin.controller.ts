import type { Request, Response } from "express";
import {
  getOverview as getOverviewService,
  isValidRole,
  listUsers as listUsersService,
  updateUserRole as updateUserRoleService,
  type UserRole,
} from "./admin.service.ts";

function parsePositiveInt(value: unknown, fallback: number, max: number): number {
  if (typeof value !== "string") {
    return fallback;
  }

  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed < 1) {
    return fallback;
  }

  return Math.min(parsed, max);
}

export async function listUsers(req: Request, res: Response): Promise<void> {
  try {
    const rawSearch =
      typeof req.query.search === "string" ? req.query.search : undefined;
    const rawRole = req.query.role;

    let roleFilter: UserRole | undefined;
    if (typeof rawRole === "string" && rawRole.length > 0) {
      if (!isValidRole(rawRole)) {
        res.status(400).json({
          success: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Role must be passenger, operator, or admin.",
          },
        });
        return;
      }
      roleFilter = rawRole;
    }

    const page = parsePositiveInt(req.query.page, 1, 1000);
    const limit = parsePositiveInt(req.query.limit, 20, 50);

    const result = await listUsersService({
      search: rawSearch,
      role: roleFilter,
      page,
      limit,
    });

    res.status(200).json({
      success: true,
      data: result.users,
      meta: result.meta,
    });
  } catch (error) {
    console.error("Failed to list users:", error);
    res.status(500).json({
      success: false,
      error: {
        code: "INTERNAL_ERROR",
        message: "Unable to load users right now.",
      },
    });
  }
}

export async function getOverview(
  _req: Request,
  res: Response
): Promise<void> {
  try {
    const overview = await getOverviewService();

    res.status(200).json({
      success: true,
      data: overview,
    });
  } catch (error) {
    console.error("Failed to load admin overview:", error);
    res.status(500).json({
      success: false,
      error: {
        code: "INTERNAL_ERROR",
        message: "Unable to load the dashboard overview right now.",
      },
    });
  }
}

export async function updateUserRole(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const userId = req.params.id;
    const { role } = (req.body ?? {}) as { role?: unknown };

    if (!userId || typeof userId !== "string" || userId.trim().length === 0) {
      res.status(400).json({
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "User ID is required.",
        },
      });
      return;
    }

    if (!isValidRole(role)) {
      res.status(400).json({
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Role must be one of: passenger, operator, admin.",
          details: [{ field: "role", message: "Invalid role value." }],
        },
      });
      return;
    }

    const updatedUser = await updateUserRoleService(userId.trim(), role);

    if (!updatedUser) {
      res.status(404).json({
        success: false,
        error: {
          code: "NOT_FOUND",
          message: "User not found.",
        },
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: updatedUser,
    });
  } catch (error) {
    console.error("Failed to update user role:", error);
    res.status(500).json({
      success: false,
      error: {
        code: "INTERNAL_ERROR",
        message: "Unable to update user role right now.",
      },
    });
  }
}
