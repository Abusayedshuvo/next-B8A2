import { authRepository } from "./auth.repo";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

const registerUser = async (userData: {
  name: string;
  email: string;
  password: string;
  role?: string;
}) => {
  const { name, email, password } = userData;

  if (password.length < 8) {
    throw new Error("Password must 8 characters");
  }

  const role = userData.role || "attendee";

  if (!["attendee", "organizer"].includes(role)) {
    throw new Error("Invalid user role");
  }

  const existingUser = await authRepository.findUserByEmail(email);

  if (existingUser.rows.length > 0) {
    throw new Error("user already exits!");
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const result = await authRepository.createUser({
    name,
    email,
    password: hashedPassword,
    role,
  });

  return result.rows[0];
};

const loginUser = async (userData: { email: string; password: string }) => {
  const { email, password } = userData;
  const userResult = await authRepository.findUserByEmail(email);

  if (userResult.rows.length === 0) {
    throw new Error("Invalid email or password");
  }
  const user = userResult.rows[0];

  const isPasswordMatched = await bcrypt.compare(password, user.password);
  if (!isPasswordMatched) {
    throw new Error("Invalid email or password");
  }

  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    throw new Error("JWT_SECRET is not configured");
  }

  const accessToken = jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role,
    },
    jwtSecret,
    {
      expiresIn: "1d",
    },
  );
  return {
    accessToken,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
};

export const authService = {
  registerUser,
  loginUser,
};
