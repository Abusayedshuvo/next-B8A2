import express, { type Request, type Response } from "express";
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

const loginUser = async (req: Request, res: Response) => {
  try {
    const result = await authService.loginUser(req.body);

    res.status(200).json({
      success: true,
      message: "Login successful!",
      data: result,
    });
  } catch (error: any) {
    const statusCode =
      error.message === "Invalid email or password" ? 401 : 400;
    res.status(statusCode).json({
      success: false,
      message: error.message,
    });
  }
};

export const authController = {
  registerUser,
  loginUser,
};
