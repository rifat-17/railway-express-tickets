import { Router } from "express";
import { adminRouter } from "../modules/admin/admin.routes.ts";
import { bookingRouter } from "../modules/booking/booking.routes.ts";
import { publicTrainRouter, trainRouter } from "../modules/train/train.routes.ts";
import { availabilityRouter } from "../modules/availability/availability.route.ts";
import { paymentRouter } from "../modules/payment/payment.routes.ts";

const router = Router();

router.use("/admin", adminRouter);
router.use("/bookings", bookingRouter);
router.use("/operator/trains", trainRouter);
router.use("/trains", publicTrainRouter);
router.use('/payments' , paymentRouter);
router.use('/availability', availabilityRouter);


export default router;