import { NextResponse } from "next/server";
import bcryptjs from "bcryptjs";
import { signToken } from "@/lib/auth/jwt";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1), // Just making sure it's not empty
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const result = loginSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json({ message: "Invalid input." }, { status: 400 });
    }

    const { email, password } = result.data;

    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user || !user.hashedPassword) {
      return NextResponse.json(
        { message: "Invalid credentials." },
        { status: 401 },
      );
    }

    const isPasswordValid = await bcryptjs.compare(
      password,
      user.hashedPassword,
    );

    if (!isPasswordValid) {
      return NextResponse.json(
        { message: "Invalid credentials." },
        { status: 401 },
      );
    }

    // Generate our brand new JWT token!
    const token = await signToken({
      id: user.id,
      email: user.email,
      role: user.role,
    });

    const { hashedPassword: _, ...userWithoutPassword } = user;

    return NextResponse.json(
      {
        message: "Login successful.",
        token, // The Mobile/Frontend app will save this token
        user: userWithoutPassword,
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("[LOGIN_ERROR]", error);
    return NextResponse.json(
      { message: "Internal server error." },
      { status: 500 },
    );
  }
}
