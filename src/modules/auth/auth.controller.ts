import { Request, Response } from "express";
import { authService } from "./auth.service";

const registerUser = async (req: Request, res: Response) => {
  try {
    const result = await authService.registerUser(req.body);
    res.status(201).json({
      success: true,
      message: "User registered successfully!",
      data: result,
    });
  } catch (error: any) {
    const statusCode = error.message === "User already exists!" ? 409 : 400;

    res.status(statusCode).json({
      success: false,
      message: error.message,
    });
  }
};

export const authController = {
  registerUser,
};
