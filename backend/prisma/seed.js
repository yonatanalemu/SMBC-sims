// Run with: npm run seed
// Creates the very first Admin account. Every other account (Registrar,
// Dept Head, Teacher via Admin; Student via Registrar) is created through
// the app itself from this point on.
import "dotenv/config";
import prisma from "../src/config/prisma.js";
import { hashPassword, generateTempPassword } from "../src/utils/auth.js";

async function main() {
  const existingAdmin = await prisma.user.findFirst({ where: { role: "admin" } });
  if (existingAdmin) {
    console.log(`Admin already exists: ${existingAdmin.username}`);
    return;
  }

  const username = "admin-01";
  const tempPassword = process.env.SEED_ADMIN_PASSWORD || generateTempPassword("ADM");
  const passwordHash = await hashPassword(tempPassword);

  await prisma.user.create({
    data: {
      username,
      email: process.env.SEED_ADMIN_EMAIL || null,
      passwordHash,
      role: "admin",
      mustChangePassword: true,
    },
  });

  console.log("First Admin account created:");
  console.log(`  username: ${username}`);
  console.log(`  temporary password: ${tempPassword}`);
  console.log("Log in and change this password immediately.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
