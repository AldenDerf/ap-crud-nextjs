import { NextResponse } from "next/server";
import bcryptjs from "bcryptjs";
import { createParticipantSchema } from "@/lib/validations/participant";
import { prisma } from "@/lib/prisma";

// POST /api/participants
// Purpose: Handles the Registration (Create) logic for an account.
export async function POST(req: Request) {
  try {
    const body = await req.json();

    // 1. Validation phase (using our secure Zod scheme)
    const result = createParticipantSchema.safeParse(body);

    // Returns a 400 Bad Request if validation fails (e.g. weak password, non-gov email)
    if (!result.success) {
      return NextResponse.json(
        { message: "Validation failed", errors: result.error.issues },
        { status: 400 },
      );
    }

    const { email, password, role, profile } = result.data;

    // 2. Uniqueness check
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return NextResponse.json(
        { message: "A user with this email address already exists." },
        { status: 400 },
      );
    }

    // 3. Obfuscation Phase
    const hashedPassword = await bcryptjs.hash(password, 10);

    // 4. Persistence Phase
    // Use an interconnected transaction to ensure the profile is created along with the user securely.
    const newUser = await prisma.user.create({
      data: {
        email,
        hashedPassword,
        role: role || "PARTICIPANT", // Adopting default if omitted
        profile: {
          create: profile || {}, // Link associated empty Profile or actual profile details
        },
      },
      include: {
        profile: true, // Include profile data in resulting object
      },
    });

    // 5. Cleanup phase
    // ALWAYS remove the `hashedPassword` from object restructuring before sending it back locally
    const { hashedPassword: _, ...userWithoutPassword } = newUser;

    // Returns a 201 Created on success
    return NextResponse.json(
      {
        message: "Participant created successfully",
        user: userWithoutPassword,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("[PARTICIPANTS_POST_ERROR]", error);
    // Return standard error code on system failure to prevent data leak
    return NextResponse.json(
      { message: "Internal server error." },
      { status: 500 },
    );
  }
}
