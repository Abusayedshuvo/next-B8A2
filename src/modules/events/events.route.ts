import { Router } from "express";

const router = Router();

router.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Events route is working!",
  });
});

export const eventsRoute = router;
