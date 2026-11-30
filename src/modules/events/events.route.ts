import { Router } from "express";
import {
  authMiddleware,
  authorizeRole,
} from "../../middlewares/auth.middleware";

const router = Router();

router.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Events route is working!",
  });
});

router.post("/", authMiddleware, authorizeRole("organizer"), (req, res) => {
  res.json({
    message: "Event created successfully!",
  });
});

export const eventsRoute = router;
