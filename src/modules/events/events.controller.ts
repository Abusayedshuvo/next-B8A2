
import type { Request, Response } from "express";
import type { AuthRequest } from "../../middlewares/auth.middleware";

import { eventsService } from "./events.service";
import type {
  CreateEventData,
  UpdateEventData,
} from "./events.repo";
 
const handleError = (res: Response, error: unknown) => {
  const err = error as {
    message?: string;
    statusCode?: number;
  };

  const statusCode = err.statusCode || 500;

  res.status(statusCode).json({
    success: false,
    message:
      statusCode === 500
        ? "Internal server error"
        : err.message || "Something went wrong",
  });
};
 
const getUserId = (req: Request) => {
  const user = (req as AuthRequest).user;

  if (!user) {
    throw Object.assign(new Error("Authentication required"), {
      statusCode: 401,
    });
  }

  return user.id;
};
 
const getEventId = (req: Request) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    throw Object.assign(new Error("Invalid event ID"), {
      statusCode: 400,
    });
  }

  return id;
};
 
const createEvent = async (req: Request, res: Response) => {
  try {
    const organizerId = getUserId(req);

    const eventData = req.body as CreateEventData;

    const result = await eventsService.createEvent(
      eventData,
      organizerId,
    );

    res.status(201).json({
      success: true,
      message: "Event created successfully",
      data: result,
    });
  } catch (error) {
    handleError(res, error);
  }
};
 
const getAllEvents = async (req: Request, res: Response) => {
  try {
    const search =
      typeof req.query.search === "string"
        ? req.query.search
        : undefined;

    const result = await eventsService.getAllEvents(search);

    res.status(200).json({
      success: true,
      message: "Events retrieved successfully",
      data: result,
    });
  } catch (error) {
    handleError(res, error);
  }
};
 
const getEventById = async (req: Request, res: Response) => {
  try {
    const id = getEventId(req);

    const result = await eventsService.getEventById(id);

    res.status(200).json({
      success: true,
      message: "Event retrieved successfully",
      data: result,
    });
  } catch (error) {
    handleError(res, error);
  }
};
 
const updateEvent = async (req: Request, res: Response) => {
  try {
    const id = getEventId(req);
    const organizerId = getUserId(req);

    const eventData = req.body as UpdateEventData;

    const result = await eventsService.updateEvent(
      id,
      organizerId,
      eventData,
    );

    res.status(200).json({
      success: true,
      message: "Event updated successfully",
      data: result,
    });
  } catch (error) {
    handleError(res, error);
  }
};
 
const deleteEvent = async (req: Request, res: Response) => {
  try {
    const id = getEventId(req);
    const organizerId = getUserId(req);

    await eventsService.deleteEvent(id, organizerId);

    res.status(200).json({
      success: true,
      message: "Event deleted successfully",
      data: null,
    });
  } catch (error) {
    handleError(res, error);
  }
};

export const eventsController = {
  createEvent,
  getAllEvents,
  getEventById,
  updateEvent,
  deleteEvent,
};
