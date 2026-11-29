import { authRepository } from "./auth.repo";
import bcrypt from "bcrypt";

const registerUser = async (userData: {
  name: string;
  email: string;
  password: string;
  role?: string;
}) => {
  const { name, email, password } = userData;
  const role = userData.role || "attendee";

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

export const authService = {
  registerUser,
};
