import { SignJWT, jwtVerify } from "jose";

// Using the same AUTH_SECRET from your .env
const secretKey = process.env.AUTH_SECRET;
const key = new TextEncoder().encode(secretKey);

export async function signToken(payload: any) {
  return await new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("1d") // Token expires in 1 day
    .sign(key);
}

export async function verifyToken(token: string) {
  try {
    const { payload } = await jwtVerify(token, key);
    return payload; // Returns the decoded { id, email, role } if valid
  } catch (error) {
    return null; // Returns null if the token is expired or altered
  }
}
