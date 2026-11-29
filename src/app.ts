import express, { type Request, type Response } from "express";
import { authRoute } from "./modules/auth/auth.route";
import { eventsRoute } from "./modules/events/events.route";
import { bookingsRoute } from "./modules/bookings/bookings.route";

const app = express();

app.use(express.json());

app.use("/api/v1/auth", authRoute);
app.use("/api/v1/events", eventsRoute);
app.use("/api/v1/bookings", bookingsRoute);

app.get("/", (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "This is root route",
    author: "Abusayed Shuvo",
  });
});

export default app;
