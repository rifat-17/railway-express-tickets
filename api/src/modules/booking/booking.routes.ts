import { Router } from "express";
import { requireAuth, requireRole } from "../identity/auth.middleware.ts";
import {
  createBooking,
  getBookingById,
  getMyBookings,
  getTrainBookings,
} from "./booking.controller.ts";

export const bookingRouter = Router();

// Booking ownership always comes from the session. Any authenticated user may
// create a booking while the final role policy for booking is being decided.
bookingRouter.use(requireAuth);

bookingRouter.get("/", getMyBookings);
bookingRouter.get("/train/:trainId", requireRole("operator"), getTrainBookings);
bookingRouter.post("/", createBooking);
bookingRouter.get("/:id", getBookingById);
