
import { Router } from "express";

import {
  authMiddleware,
  authorizeRole,
} from "../../middlewares/auth.middleware";

import { eventsController } from "./events.controller";

const router = Router();
 
router.get("/", eventsController.getAllEvents);

router.get("/:id", eventsController.getEventById);
 
router.post(
  "/",
  authMiddleware,
  authorizeRole("organizer"),
  eventsController.createEvent,
);

router.patch(
  "/:id",
  authMiddleware,
  authorizeRole("organizer"),
  eventsController.updateEvent,
);

router.delete(
  "/:id",
  authMiddleware,
  authorizeRole("organizer"),
  eventsController.deleteEvent,
);

export const eventsRoute = router;
