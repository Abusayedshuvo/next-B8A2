import { Router } from "express";
import { authController } from "./auth.controller";

const router = Router();

router.post("/login", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Auth route is working",
  });
});

router.post("/register", authController.registerUser);

export const authRoute = router;
