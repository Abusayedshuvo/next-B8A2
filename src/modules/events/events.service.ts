
import {
  eventsRepository,
  type CreateEventData,
  type UpdateEventData,
} from "./events.repo";

const throwError = (message: string, statusCode: number): never => {
  throw Object.assign(new Error(message), { statusCode });
};
 
const createEvent = async (
  eventData: CreateEventData,
  organizerId: number,
) => {
  const {
    title,
    description,
    category,
    date,
    location,
    total_seats,
    price,
  } = eventData;

  if (
    !title?.trim() ||
    !description?.trim() ||
    !category?.trim() ||
    !date ||
    !location?.trim() ||
    total_seats === undefined ||
    price === undefined
  ) {
    return throwError("All event fields are required", 400);
  }

  if (!Number.isInteger(total_seats) || total_seats <= 0) {
    return throwError("Total seats must be greater than 0", 400);
  }

  if (!Number.isFinite(price) || price < 0) {
    return throwError("Price must be 0 or greater", 400);
  }

  if (Number.isNaN(Date.parse(date))) {
    return throwError("Invalid event date", 400);
  }

  return await eventsRepository.createEvent(eventData, organizerId);
};
 
const getAllEvents = async (search?: string) => {
  return await eventsRepository.getAllEvents(search?.trim());
};
 
const getEventById = async (id: number) => {
  const event = await eventsRepository.getEventById(id);

  if (!event) {
    return throwError("Event not found", 404);
  }

  return event;
};
 
const updateEvent = async (
  id: number,
  organizerId: number,
  eventData: UpdateEventData,
) => {
  const allowedFields = [
    "title",
    "description",
    "category",
    "date",
    "location",
    "total_seats",
    "price",
  ];

  const providedFields = Object.keys(eventData);

  if (providedFields.length === 0) {
    return throwError("At least one field is required to update", 400);
  }

  const invalidFields = providedFields.filter(
    (field) => !allowedFields.includes(field),
  );

  if (invalidFields.length > 0) {
    return throwError("Invalid event fields provided", 400);
  }

  const {
    title,
    description,
    category,
    date,
    location,
    total_seats,
    price,
  } = eventData;

  if (title !== undefined && !title.trim()) {
    return throwError("Title cannot be empty", 400);
  }

  if (description !== undefined && !description.trim()) {
    return throwError("Description cannot be empty", 400);
  }

  if (category !== undefined && !category.trim()) {
    return throwError("Category cannot be empty", 400);
  }

  if (location !== undefined && !location.trim()) {
    return throwError("Location cannot be empty", 400);
  }

  if (date !== undefined && Number.isNaN(Date.parse(date))) {
    return throwError("Invalid event date", 400);
  }

  if (
    total_seats !== undefined &&
    (!Number.isInteger(total_seats) || total_seats <= 0)
  ) {
    return throwError("Total seats must be greater than 0", 400);
  }

  if (price !== undefined && (!Number.isFinite(price) || price < 0)) {
    return throwError("Price must be 0 or greater", 400);
  }

  return await eventsRepository.updateEvent(
    id,
    organizerId,
    eventData,
  );
};
 
const deleteEvent = async (id: number, organizerId: number) => {
  return await eventsRepository.deleteEvent(id, organizerId);
};

export const eventsService = {
  createEvent,
  getAllEvents,
  getEventById,
  updateEvent,
  deleteEvent,
};
