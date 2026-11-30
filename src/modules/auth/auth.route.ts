import { Router, type Request, type Response } from "express";
import { authController } from "./auth.controller";
import { authMiddleware } from "../../middlewares/auth.middleware";

const router = Router();

router.post("/login", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Auth route is working",
  });
});

router.post("/register", authController.registerUser);
router.post("/login", authController.loginUser);

router.get("/profile", authMiddleware, (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "Profile accessed successfully!",
    user: req.user,
  });
});

export const authRoute = router;
