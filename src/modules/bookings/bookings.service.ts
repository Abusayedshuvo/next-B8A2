import { bookingRepository } from "./booking.repo";

export class BookingError extends Error {
  constructor(
    public statusCode: number,
    message: string,
  ) {
    super(message);
  }
}

const validateBookingInput = (body: Record<string, unknown>) => {
  const eventId = body.event_id;
  const ticketsBooked = body.tickets_booked;

  if (
    typeof eventId !== "number" ||
    !Number.isInteger(eventId) ||
    eventId <= 0
  ) {
    throw new BookingError(400, "Invalid event_id");
  }
  if (
    typeof ticketsBooked !== "number" ||
    !Number.isInteger(ticketsBooked) ||
    ticketsBooked <= 0
  ) {
    throw new BookingError(400, "tickets_booked must be at least 1");
  }

  return { eventId, ticketsBooked };
};

const formatPrice = (value: string | number) =>
  Number(value).toFixed(2);

const formatDate = (value: string | Date) =>
  new Date(value).toISOString();

const createBooking = async (
  attendeeId: number,
  body: Record<string, unknown>,
) => {
  const { eventId, ticketsBooked } = validateBookingInput(body);

  const result = await bookingRepository.createBooking(
    attendeeId,
    eventId,
    ticketsBooked,
  );

  if (!result.event) {
    throw new BookingError(404, "Event not found");
  }
  if (result.ownEvent) {
    throw new BookingError(
      403,
      "Organizers cannot book tickets for their own events",
    );
  }
  if (result.eventPassed) {
    throw new BookingError(400, "Event has already passed");
  }
  if (result.insufficientSeats) {
    throw new BookingError(
      400,
      "Insufficient available seats for this event",
    );
  }

  if (!result.booking) {
    throw new BookingError(400, "Unable to create booking");
  }

  return {
    ...result.booking,
    total_price: formatPrice(result.booking.total_price),
    created_at: formatDate(result.booking.created_at),
    updated_at: formatDate(result.booking.updated_at),
  };
};

const getBookings = async (attendeeId: number) => {
  const bookings = await bookingRepository.getBookingsByAttendee(attendeeId);

  return bookings.map((booking) => ({
    id: booking.id,
    event: {
      id: booking.event_id,
      title: booking.title,
      date: formatDate(booking.date),
      location: booking.location,
    },
    tickets_booked: booking.tickets_booked,
    total_price: formatPrice(booking.total_price),
    status: booking.status,
    created_at: formatDate(booking.created_at),
  }));
};

const cancelBooking = async (
  bookingIdValue: unknown,
  attendeeId: number,
) => {
  if (
    typeof bookingIdValue !== "string" ||
    !/^\d+$/.test(bookingIdValue)
  ) {
    throw new BookingError(400, "Invalid booking id");
  }

  const bookingId = Number(bookingIdValue);
  if (!Number.isSafeInteger(bookingId) || bookingId <= 0) {
    throw new BookingError(400, "Invalid booking id");
  }

  const existing = await bookingRepository.findBookingById(bookingId);
  if (!existing) {
    throw new BookingError(404, "Booking not found");
  }
  if (existing.attendee_id !== attendeeId) {
    throw new BookingError(403, "Booking belongs to another user");
  }
  if (existing.status === "cancelled") {
    throw new BookingError(409, "Booking is already cancelled");
  }
  if (new Date(existing.event_date).getTime() <= Date.now()) {
    throw new BookingError(400, "Event has already passed");
  }

  const result = await bookingRepository.cancelBooking(bookingId);
  if (!result.booking) {
    throw new BookingError(404, "Booking not found");
  }
  if (result.alreadyCancelled) {
    throw new BookingError(409, "Booking is already cancelled");
  }
  if (result.eventPassed) {
    throw new BookingError(400, "Event has already passed");
  }

  return {
    ...result.booking,
    total_price: formatPrice(result.booking.total_price),
    created_at: formatDate(result.booking.created_at),
    updated_at: formatDate(result.booking.updated_at),
  };
};

export const bookingsService = {
  createBooking,
  getBookings,
  cancelBooking,
};