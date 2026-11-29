import { pool } from "../../db";

const createUser = async (userData: {
  name: string;
  email: string;
  password: string;
  role: string;
}) => {
  const { name, email, password, role } = userData;
  const result = await pool.query(
    `
      INSERT INTO users (name, email, password, role)
      VALUES ($1, $2, $3, $4)
      RETURNING id, name, email, role
    `,
    [name, email, password, role],
  );
  return result;
};

const findUserByEmail = async (email: string) => {
  const result = await pool.query(`SELECT * FROM users WHERE email = $1`, [
    email,
  ]);
  return result;
};

export const authRepository = {
  createUser,
  findUserByEmail,
};
