import bcrypt  from "bcrypt"

export const hashPassword = async (password: string) => {
  const saltRounds = 10; // Recommended salt rounds (higher = more secure, but slower)
  const hashedPassword = await bcrypt.hash(password, saltRounds);
  return hashedPassword;
};