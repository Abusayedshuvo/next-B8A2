import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";

type UserRole = "attendee" | "organizer";

type AuthUser = {
  id: number;
  email?: string;
  role: UserRole;
};

export interface AuthRequest extends Request {
  user?: AuthUser;
}

const isAuthUser = (payload: unknown): payload is AuthUser => {
  if (typeof payload !== "object" || payload === null) {
    return false;
  }

  return (
    "id" in payload &&
    typeof payload.id === "number" &&
    "role" in payload &&
    (payload.role === "attendee" || payload.role === "organizer") &&
    (!("email" in payload) || typeof payload.email === "string")
  );
};

export const authMiddleware = (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      return res.status(401).json({
        success: false,
        message: "Authentication required!",
      });
    }

    const token = authHeader.startsWith("Bearer ")
      ? authHeader.slice(7).trim()
      : authHeader.trim();
    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired token!",
      });
    }

    const jwtSecret = process.env.JWT_SECRET;

    if (!jwtSecret) {
      throw new Error("JWT_SECRET is not configured");
    }

    const decoded = jwt.verify(token, jwtSecret);
    if (!isAuthUser(decoded)) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired token!",
      });
    }

    req.user = {
      id: decoded.id,
      role: decoded.role,
    };
    if (decoded.email) {
      req.user.email = decoded.email;
    }

    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token!",
    });
  }
};

export const authorizeRole = (...allowedRoles: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required!",
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "You don't have permission!",
      });
    }

    next();
  };
};
