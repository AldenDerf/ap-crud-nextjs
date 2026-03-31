import { NextResponse } from "next/server";
import { updateProfileSchema } from "@/lib/validations/participant";
import { verifyToken } from "@/lib/auth/jwt";
import { prisma } from "@/lib/prisma";

// Helper to extract and verify the JWT token from the Authorization header
async function authenticate(req: Request) {
  const authHeader = req.headers.get("Authorization");

  // Checking for "Bearer YOUR_TOKEN_HERE" format
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null;
  }

  const token = authHeader.split(" ")[1];
  const payload = await verifyToken(token);

  return payload; // Returns the parsed user object or null if invalid
}

// Reusable RBAC rule based on parsed token payload
const isAuthorized = (userPayload: any, requestedId: string) => {
  if (!userPayload) return false;
  return userPayload.id === requestedId || userPayload.role === "ADMIN";
};

// GET /api/participants/[id]
export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const userPayload = await authenticate(req);

    if (!userPayload) {
      return NextResponse.json(
        { message: "Unauthorized. Missing or invalid Bearer token." },
        { status: 401 },
      );
    }

    if (!isAuthorized(userPayload, id)) {
      return NextResponse.json(
        { message: "Forbidden. Access denied." },
        { status: 403 },
      );
    }

    const user = await prisma.user.findUnique({
      where: { id },
      include: { profile: true },
    });

    if (!user) {
      return NextResponse.json({ message: "User not found." }, { status: 404 });
    }

    const { hashedPassword: _, ...userWithoutPassword } = user;
    return NextResponse.json({ user: userWithoutPassword }, { status: 200 });
  } catch (error) {
    console.error("[PARTICIPANTS_GET_ERROR]", error);
    return NextResponse.json(
      { message: "Internal server error." },
      { status: 500 },
    );
  }
}

// PATCH /api/participants/[id]
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const userPayload = await authenticate(req);

    if (!userPayload) {
      return NextResponse.json(
        { message: "Unauthorized. Missing or invalid Bearer token." },
        { status: 401 },
      );
    }

    if (!isAuthorized(userPayload, id)) {
      return NextResponse.json(
        { message: "Forbidden. Access denied." },
        { status: 403 },
      );
    }

    const body = await req.json();
    const result = updateProfileSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { message: "Validation failed.", errors: result.error.issues },
        { status: 400 },
      );
    }

    const updatedProfile = await prisma.profile.upsert({
      where: { userId: id },
      create: {
        userId: id,
        ...result.data,
      },
      update: {
        ...result.data,
      },
    });

    return NextResponse.json(
      { message: "Profile updated successfully.", profile: updatedProfile },
      { status: 200 },
    );
  } catch (error) {
    console.error("[PARTICIPANTS_PATCH_ERROR]", error);
    return NextResponse.json(
      { message: "Internal server error." },
      { status: 500 },
    );
  }
}

// DELETE /api/participants/[id]
export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const userPayload = await authenticate(req);

    if (!userPayload) {
      return NextResponse.json(
        { message: "Unauthorized. Missing or invalid Bearer token." },
        { status: 401 },
      );
    }

    if (userPayload.role !== "ADMIN") {
      return NextResponse.json(
        { message: "Forbidden. Admin access required to delete participants." },
        { status: 403 },
      );
    }

    await prisma.user.delete({
      where: { id },
    });

    return NextResponse.json(
      {
        message: "Participant and corresponding profile deleted successfully.",
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("[PARTICIPANTS_DELETE_ERROR]", error);
    return NextResponse.json(
      { message: "Internal server error." },
      { status: 500 },
    );
  }
}
