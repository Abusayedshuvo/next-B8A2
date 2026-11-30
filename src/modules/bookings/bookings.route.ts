import { Router } from "express";
import { authMiddleware } from "../../middlewares/auth.middleware";
import { bookingsController } from "./bookings.controller";

const router = Router();

router.post("/", authMiddleware, bookingsController.createBooking);
router.get("/", authMiddleware, bookingsController.getBookings);
router.patch("/:id/cancel", authMiddleware, bookingsController.cancelBooking);

export const bookingsRoute = router;
