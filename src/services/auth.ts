import { prisma } from "../db";
import { hashPassword } from "../utils";
import bcrypt  from "bcrypt"

export const signInUser = async ({ email, password,}: {
  email: string;
  password: string;
}, isExists?: boolean ) => {
  try {
    let user = await prisma.user.findFirst({
      where: { OR: [{ email }, { username: email }] },
    });
    if(isExists && !user) {
      return { data: "Invalid credentials provided", status: 401};
    }
    if (!user) {
      const hashPwd = await hashPassword(password);
      user = await prisma.user.create({
        data: { email, username: email.split("@")[0], password: hashPwd },
      });
      return { data: { username: user.username, id: user.id, email: user.email}, status: 200}
    }
    const isMatched = bcrypt.compareSync(password, user.password);
    if (!isMatched) return { data: "Invalid credentials provided", status: 401};
    return { data: { username: user.username, id: user.id, email: user.email}, status: 200}
  } catch (error) {
    return {
      data: "Error occurred, trying to authenticate user",
      status: 500,
    };
  }
};
