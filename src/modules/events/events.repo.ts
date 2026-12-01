
import { pool } from "../../db";
 
export interface CreateEventData {
  title: string;
  description: string;
  category: string;
  date: string;
  location: string;
  total_seats: number;
  price: number;
}

export type UpdateEventData = Partial<CreateEventData>;
 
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

  const result = await pool.query(
    `
      INSERT INTO events (
        title,
        description,
        category,
        date,
        location,
        total_seats,
        available_seats,
        price,
        organizer_id
      )
      VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
      RETURNING *
    `,
    [
      title,
      description,
      category,
      date,
      location,
      total_seats,
      price,
      organizerId,
    ],
  );

  return result.rows[0];
};
 
const getAllEvents = async (search?: string) => {
  const result = await pool.query(
    `
      SELECT *
      FROM events
      WHERE
        $1::text IS NULL
        OR title ILIKE '%' || $1 || '%'
        OR description ILIKE '%' || $1 || '%'
      ORDER BY created_at DESC
    `,
    [search || null],
  );

  return result.rows;
};
 
const getEventById = async (id: number) => {
  const result = await pool.query(
    `
      SELECT
        e.*,
        json_build_object(
          'id', u.id,
          'name', u.name,
          'email', u.email
        ) AS organizer
      FROM events e
      JOIN users u ON e.organizer_id = u.id
      WHERE e.id = $1
    `,
    [id],
  );

  return result.rows[0];
};
 
const updateEvent = async (
  id: number,
  organizerId: number,
  eventData: UpdateEventData,
) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
 
    const eventResult = await client.query(
      `SELECT * FROM events WHERE id = $1 FOR UPDATE`,
      [id],
    );

    if (eventResult.rows.length === 0) {
      throw Object.assign(new Error("Event not found"), {
        statusCode: 404,
      });
    }

    const event = eventResult.rows[0];
 
    if (event.organizer_id !== organizerId) {
      throw Object.assign(
        new Error("You are not authorized to update this event"),
        { statusCode: 403 },
      );
    }

    let availableSeats = event.available_seats;
 
    if (eventData.total_seats !== undefined) {
      const soldResult = await client.query(
        `
          SELECT COALESCE(SUM(tickets_booked), 0)::int AS sold
          FROM bookings
          WHERE event_id = $1
          AND status = 'confirmed'
        `,
        [id],
      );

      const soldTickets = soldResult.rows[0].sold;

      if (eventData.total_seats < soldTickets) {
        throw Object.assign(
          new Error("Total seats cannot be less than tickets already sold"),
          { statusCode: 400 },
        );
      }

      availableSeats = eventData.total_seats - soldTickets;
    }
 
    const allowedFields: Record<string, string> = {
      title: "title",
      description: "description",
      category: "category",
      date: "date",
      location: "location",
      total_seats: "total_seats",
      price: "price",
    };

    const values: unknown[] = [];
    const setClauses: string[] = [];

    Object.entries(eventData).forEach(([key, value]) => {
      const column = allowedFields[key];

      if (column) {
        values.push(value);
        setClauses.push(`${column} = $${values.length}`);
      }
    });
 
    if (eventData.total_seats !== undefined) {
      values.push(availableSeats);
      setClauses.push(`available_seats = $${values.length}`);
    }

    values.push(new Date());
    setClauses.push(`updated_at = $${values.length}`);

    values.push(id);

    const updateResult = await client.query(
      `
        UPDATE events
        SET ${setClauses.join(", ")}
        WHERE id = $${values.length}
        RETURNING *
      `,
      values,
    );

    await client.query("COMMIT");

    return updateResult.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

// 5. Delete Event
const deleteEvent = async (id: number, organizerId: number) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const eventResult = await client.query(
      `SELECT * FROM events WHERE id = $1 FOR UPDATE`,
      [id],
    );

    if (eventResult.rows.length === 0) {
      throw Object.assign(new Error("Event not found"), {
        statusCode: 404,
      });
    }

    const event = eventResult.rows[0];

    if (event.organizer_id !== organizerId) {
      throw Object.assign(
        new Error("You are not authorized to delete this event"),
        { statusCode: 403 },
      );
    }

    // Check confirmed bookings
    const bookingResult = await client.query(
      `
        SELECT id
        FROM bookings
        WHERE event_id = $1
        AND status = 'confirmed'
        LIMIT 1
      `,
      [id],
    );

    if (bookingResult.rows.length > 0) {
      throw Object.assign(
        new Error("Cannot delete an event with confirmed bookings"),
        { statusCode: 400 },
      );
    }

    await client.query(
      `DELETE FROM events WHERE id = $1`,
      [id],
    );

    await client.query("COMMIT");

    return true;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const eventsRepository = {
  createEvent,
  getAllEvents,
  getEventById,
  updateEvent,
  deleteEvent,
};
