import { NextResponse } from "next/server";
import bcryptjs from "bcryptjs";
import { createParticipantSchema } from "@/lib/validations/participant";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth/jwt";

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

// Helper to extract and verify the JWT token from the Authorization header
async function authenticate(req: Request) {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) return null;
  const token = authHeader.split(" ")[1];
  return await verifyToken(token);
}

// GET /api/participants
// Purpose: Fetch all participants with optional search filters (email, designation, department, office)
export async function GET(req: Request) {
  try {
    const userPayload = await authenticate(req);

    if (!userPayload) {
      return NextResponse.json(
        { message: "Unauthorized. Missing or invalid Bearer token." },
        { status: 401 },
      );
    }

    if (userPayload.role !== "ADMIN") {
      return NextResponse.json(
        { message: "Forbidden. Admin access required." },
        { status: 403 },
      );
    }

    const { searchParams } = new URL(req.url);
    const email = searchParams.get("email");
    const designation = searchParams.get("designation");
    const department = searchParams.get("department");
    const office = searchParams.get("office");

    const users = await prisma.user.findMany({
      where: {
        ...(email && { email: { contains: email } }), // partial match
        ...(designation || department || office
          ? {
              profile: {
                ...(designation && { designation: { contains: designation } }),
                ...(department && { department: { contains: department } }),
                ...(office && { office: { contains: office } }),
              },
            }
          : {}),
      },
      include: {
        profile: true,
      },
    });

    const safeUsers = users.map((u) => {
      const { hashedPassword: _, ...safeUser } = u;
      return safeUser;
    });

    return NextResponse.json({ users: safeUsers }, { status: 200 });
  } catch (error) {
    console.error("[PARTICIPANTS_GET_ALL_ERROR]", error);
    return NextResponse.json(
      { message: "Internal server error." },
      { status: 500 },
    );
  }
}
