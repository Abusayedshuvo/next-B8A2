import type { Response } from "express";
import type { AuthRequest } from "../../middlewares/auth.middleware";
import { bookingsService, BookingError } from "./bookings.service";

const sendError = (res: Response, error: unknown) => {
  if (!(error instanceof BookingError)) {
    return res.status(400).json({
      success: false,
      message: "Unable to process request",
    });
  }

  return res.status(error.statusCode).json({
    success: false,
    message: error.message,
  });
};

const createBooking = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required!",
      });
    }
    const data = await bookingsService.createBooking(
      req.user.id,
      req.body ?? {},
    );
    return res.status(201).json({
      success: true,
      message: "Tickets booked successfully",
      data,
    });
  } catch (error) {
    return sendError(res, error);
  }
};

const getBookings = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required!",
      });
    }
    const data = await bookingsService.getBookings(req.user.id);
    return res.status(200).json({
      success: true,
      message: "Bookings retrieved successfully",
      data,
    });
  } catch (error) {
    return sendError(res, error);
  }
};

const cancelBooking = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required!",
      });
    }
    const data = await bookingsService.cancelBooking(
      req.params.id,
      req.user.id,
    );
    return res.status(200).json({
      success: true,
      message: "Booking cancelled successfully",
      data,
    });
  } catch (error) {
    return sendError(res, error);
  }
};

export const bookingsController = {
  createBooking,
  getBookings,
  cancelBooking,
};
