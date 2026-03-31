import * as z from "zod";

// Enum for roles matching the Prisma schema.
export const RoleEnum = z.enum(["PARTICIPANT", "ADMIN", "APPROVER"]);

// Core Reusable Validation: Ensure emails follow a specific format and originate from valid domain(s).
const emailValidation = z
  .string()
  .email("Invalid email format.")
  .refine(
    (email) => email.endsWith("@bgh.gov.ph") || email.endsWith(".gov.ph"),
    {
      message:
        "Must be a valid BGH or Government email address ending in '@bgh.gov.ph' or '.gov.ph'.",
    },
  );

// POST Request Schema: Ensure 'hospital-grade' strict validation during account creation.
export const createParticipantSchema = z.object({
  email: emailValidation,
  password: z.string().min(8, "Password must be at least 8 characters long."),
  role: RoleEnum.optional(), // Only included if they are created by an admin, else Prisma provides default
  profile: z
    .object({
      designation: z.string().optional(),
      department: z.string().optional(),
      office: z.string().optional(),
    })
    .optional(),
});

// PATCH Request Schema: Ensure partial updates still retain structural integrity
export const updateProfileSchema = z.object({
  designation: z.string().optional(),
  department: z.string().optional(),
  office: z.string().optional(),
});
