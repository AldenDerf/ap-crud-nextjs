import { PrismaClient } from "@prisma/client";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";

async function main() {
  const adapter = new PrismaMariaDb(process.env.DATABASE_URL);
  const prisma = new PrismaClient({ adapter });

  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        role: true,
      },
    });

    console.log("\n====== DATABASE USERS (crud-api) ======");
    if (users.length === 0) {
      console.log("No users found in the database. Have you registered yet?");
    } else {
      users.forEach((u) => {
        console.log(`Email: ${u.email} | Role: ${u.role}`);
      });
    }
    console.log("=======================================\n");
  } catch (err) {
    console.error("Error connecting to database:", err.message);
  } finally {
    await prisma.$disconnect();
  }
}

main();
