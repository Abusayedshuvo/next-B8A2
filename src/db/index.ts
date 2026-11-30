import { Pool } from "pg";
import config from "../config";

export const pool = new Pool({
  connectionString: config.connection_string,
});

export const initDB = async () => {
  try {
    await pool.query(
      ` 
    CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role VARCHAR(20) NOT NULL DEFAULT 'attendee',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
    `,
    );

    await pool.query(
      `ALTER TABLE users ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP`,
    );

    await pool.query(
      ` CREATE TABLE IF NOT EXISTS events (
    id SERIAL PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    description TEXT,
      category VARCHAR(100),
    date TIMESTAMP NOT NULL,
    location VARCHAR(255) NOT NULL,
    total_seats INTEGER NOT NULL,
    available_seats INTEGER NOT NULL,
      price NUMERIC(10, 2) NOT NULL,
    organizer_id INTEGER NOT NULL REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
    `,
    );

    await pool.query(
      `ALTER TABLE events ADD COLUMN IF NOT EXISTS category VARCHAR(100)`,
    );
    await pool.query(
      `ALTER TABLE events ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP`,
    );
    await pool.query(
      `DO $$
       BEGIN
         IF EXISTS (
           SELECT 1 FROM information_schema.columns
           WHERE table_name = 'events' AND column_name = 'ticket_price'
         ) THEN
           ALTER TABLE events RENAME COLUMN ticket_price TO price;
         END IF;
       END $$`,
    );
    await pool.query(
      `ALTER TABLE events ADD COLUMN IF NOT EXISTS price NUMERIC(10, 2)`,
    );
    await pool.query(
      `ALTER TABLE events ALTER COLUMN price SET NOT NULL`,
    );
    await pool.query(
      `ALTER TABLE events ADD CONSTRAINT IF NOT EXISTS events_total_seats_check
       CHECK (total_seats > 0)`,
    );
    await pool.query(
      `ALTER TABLE events ADD CONSTRAINT IF NOT EXISTS events_available_seats_check
       CHECK (available_seats >= 0 AND available_seats <= total_seats)`,
    );
    await pool.query(
      `ALTER TABLE events ADD CONSTRAINT IF NOT EXISTS events_price_check
       CHECK (price >= 0)`,
    );

    await pool.query(
      `
    CREATE TABLE IF NOT EXISTS bookings (
    id SERIAL PRIMARY KEY,
    attendee_id INTEGER NOT NULL REFERENCES users(id),
    event_id INTEGER NOT NULL REFERENCES events(id),
    tickets_booked INTEGER NOT NULL,
    total_price NUMERIC(10, 2) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'confirmed',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
        `,
    );

    await pool.query(
      `ALTER TABLE bookings ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP`,
    );
    await pool.query(
      `DO $$
       BEGIN
         IF EXISTS (
           SELECT 1 FROM information_schema.columns
           WHERE table_name = 'bookings' AND column_name = 'user_id'
         ) THEN
           ALTER TABLE bookings RENAME COLUMN user_id TO attendee_id;
         END IF;
         IF EXISTS (
           SELECT 1 FROM information_schema.columns
           WHERE table_name = 'bookings' AND column_name = 'quantity'
         ) THEN
           ALTER TABLE bookings RENAME COLUMN quantity TO tickets_booked;
         END IF;
       END $$`,
    );
    await pool.query(
      `ALTER TABLE bookings ADD COLUMN IF NOT EXISTS attendee_id INTEGER`,
    );
    await pool.query(
      `ALTER TABLE bookings ADD COLUMN IF NOT EXISTS tickets_booked INTEGER`,
    );
    await pool.query(
      `ALTER TABLE bookings ALTER COLUMN attendee_id SET NOT NULL`,
    );
    await pool.query(
      `ALTER TABLE bookings ALTER COLUMN tickets_booked SET NOT NULL`,
    );
    await pool.query(
      `ALTER TABLE bookings ADD CONSTRAINT IF NOT EXISTS bookings_tickets_check
       CHECK (tickets_booked > 0)`,
    );
    await pool.query(
      `ALTER TABLE bookings ADD CONSTRAINT IF NOT EXISTS bookings_status_check
       CHECK (status IN ('confirmed', 'cancelled'))`,
    );
  } catch (error) {
    console.log(error);
  }
};
