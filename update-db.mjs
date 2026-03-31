import { PrismaClient } from "@prisma/client";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";

async function main() {
  const adapter = new PrismaMariaDb(process.env.DATABASE_URL);
  const prisma = new PrismaClient({ adapter });

  try {
    console.log("Updating all PARTICIPANT users to ADMIN...");

    // Update all users who are currently PARTICIPANT
    const result = await prisma.user.updateMany({
      where: { role: "PARTICIPANT" },
      data: { role: "ADMIN" },
    });

    console.log(`Successfully updated ${result.count} users to ADMIN!`);
  } catch (err) {
    console.error("Error connecting to database:", err.message);
  } finally {
    await prisma.$disconnect();
  }
}

main();
