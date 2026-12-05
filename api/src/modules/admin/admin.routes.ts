import { Router } from "express";
import { listUsers, updateUserRole } from "./admin.controller.ts";

export const adminRouter = Router();

// TODO: Protect all /admin routes with requireAuth + requireRole("admin") before production.
adminRouter.get("/users", listUsers);
adminRouter.patch("/users/:id/role", updateUserRole);
