import { Router } from "express";

const router = Router();

router.get("/login", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Auth route is working",
  });
});

export const authRoute = router;
