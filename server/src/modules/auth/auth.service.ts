import { Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";
import { prisma } from "../../config/prisma";
import { ApiError } from "../../utils/ApiError";
import { RegisterInput } from "./auth.schema";

const BCRYPT_ROUNDS = 12;

// passwordHash kabhi bahar nahi jayega
export const publicUserSelect = {
  id: true,
  name: true,
  email: true,
  phone: true,
  role: true,
  status: true,
  createdAt: true,
} satisfies Prisma.UserSelect;

export async function registerUser(input: RegisterInput) {
  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);

  try {
    return await prisma.user.create({
      data: {
        name: input.name,
        email: input.email,
        phone: input.phone,
        passwordHash,
      },
      select: publicUserSelect,
    });
  } catch (error) {
    // P2002 = unique constraint fail (email ya phone pehle se hai)
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      const target = (error.meta?.target as string[] | undefined) ?? [];
      const field = target.includes("phone") ? "Phone number" : "Email";
      throw new ApiError(409, `${field} is already registered`);
    }
    throw error;
  }
}