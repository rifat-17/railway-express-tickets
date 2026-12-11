import { Router } from "express";
import { requireAuth, requireRole } from "../identity/auth.middleware.ts";
import {
  getOverview,
  listUsers,
  updateUserRole,
} from "./admin.controller.ts";

export const adminRouter = Router();

adminRouter.use(requireAuth, requireRole("admin"));

adminRouter.get("/overview", getOverview);
adminRouter.get("/users", listUsers);
adminRouter.patch("/users/:id/role", updateUserRole);
