import type { PoolClient } from "pg";
import { pool } from "../../db";

type EventRow = {
  id: number;
  organizer_id: number;
  date: string | Date;
  price: string | number;
  available_seats: number;
};

type BookingRow = {
  id: number;
  event_id: number;
  attendee_id: number;
  tickets_booked: number;
  total_price: string | number;
  status: "confirmed" | "cancelled";
  created_at: string | Date;
  updated_at: string | Date;
};

type BookingWithEventRow = BookingRow & {
  title: string;
  date: string | Date;
  location: string;
};

const findEventById = async (client: PoolClient, eventId: number) => {
  const result = await client.query<EventRow>(
    `SELECT id, organizer_id, date, price, available_seats
     FROM events WHERE id = $1 FOR UPDATE`,
    [eventId],
  );
  return result.rows[0];
};

const createBooking = async (
  attendeeId: number,
  eventId: number,
  ticketsBooked: number,
) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const event = await findEventById(client, eventId);
    if (!event) {
      await client.query("ROLLBACK");
      return { event: null, booking: null };
    }

    if (event.organizer_id === attendeeId) {
      await client.query("ROLLBACK");
      return { event, booking: null, ownEvent: true };
    }

    if (new Date(event.date).getTime() <= Date.now()) {
      await client.query("ROLLBACK");
      return { event, booking: null, eventPassed: true };
    }

    if (event.available_seats < ticketsBooked) {
      await client.query("ROLLBACK");
      return { event, booking: null, insufficientSeats: true };
    }

    const totalPrice = (Number(event.price) * ticketsBooked).toFixed(2);
    const bookingResult = await client.query<BookingRow>(
      `INSERT INTO bookings
       (event_id, attendee_id, tickets_booked, total_price, status)
       VALUES ($1, $2, $3, $4, 'confirmed')
       RETURNING id, event_id, attendee_id, tickets_booked, total_price,
                 status, created_at, updated_at`,
      [eventId, attendeeId, ticketsBooked, totalPrice],
    );

    await client.query(
      `UPDATE events
       SET available_seats = available_seats - $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2`,
      [ticketsBooked, eventId],
    );
    await client.query("COMMIT");

    return { event, booking: bookingResult.rows[0] ?? null };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

const getBookingsByAttendee = async (attendeeId: number) => {
  const result = await pool.query<BookingWithEventRow>(
    `SELECT b.id, b.event_id, b.attendee_id, b.tickets_booked,
            b.total_price, b.status, b.created_at, b.updated_at,
            e.title, e.date, e.location
     FROM bookings b
     JOIN events e ON e.id = b.event_id
     WHERE b.attendee_id = $1
     ORDER BY b.created_at DESC, b.id DESC`,
    [attendeeId],
  );
  return result.rows;
};

const findBookingById = async (bookingId: number) => {
  const result = await pool.query<
    BookingRow & { event_date: string | Date }
  >(
    `SELECT b.id, b.event_id, b.attendee_id, b.tickets_booked,
            b.total_price, b.status, b.created_at, b.updated_at,
            e.date AS event_date
     FROM bookings b
     JOIN events e ON e.id = b.event_id
     WHERE b.id = $1`,
    [bookingId],
  );
  return result.rows[0];
};

const cancelBooking = async (bookingId: number) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await client.query<
      BookingRow & { event_date: string | Date }
    >(
      `SELECT b.id, b.event_id, b.attendee_id, b.tickets_booked,
              b.total_price, b.status, b.created_at, b.updated_at,
              e.date AS event_date
       FROM bookings b
       JOIN events e ON e.id = b.event_id
       WHERE b.id = $1
       FOR UPDATE OF b`,
      [bookingId],
    );
    const booking = result.rows[0];
    if (!booking) {
      await client.query("ROLLBACK");
      return { booking: null };
    }

    if (new Date(booking.event_date).getTime() <= Date.now()) {
      await client.query("ROLLBACK");
      return { booking, eventPassed: true };
    }

    if (booking.status === "cancelled") {
      await client.query("ROLLBACK");
      return { booking, alreadyCancelled: true };
    }

    const cancelled = await client.query<BookingRow>(
      `UPDATE bookings
       SET status = 'cancelled', updated_at = CURRENT_TIMESTAMP
       WHERE id = $1
       RETURNING id, event_id, attendee_id, tickets_booked, total_price,
                 status, created_at, updated_at`,
      [bookingId],
    );
    await client.query(
      `UPDATE events
       SET available_seats = available_seats + $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2`,
      [booking.tickets_booked, booking.event_id],
    );
    await client.query("COMMIT");
    return { booking: cancelled.rows[0] ?? null };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const bookingRepository = {
  createBooking,
  getBookingsByAttendee,
  findBookingById,
  cancelBooking,
};