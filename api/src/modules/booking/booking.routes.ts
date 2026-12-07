import { Router } from "express";
import { requireAuth, requireRole } from "../identity/auth.middleware.ts";
import { createBooking } from "./booking.controller.ts";

export const bookingRouter = Router();

bookingRouter.use(requireAuth, requireRole("passenger"));

bookingRouter.post("/", createBooking);
