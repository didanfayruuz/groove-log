import "dotenv/config";
import { db, pool } from "../db";
import { users } from "../db/schema";
import { hashPassword } from "../lib/password";

async function main() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Seed dilarang di production");
  }

  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  const memberPassword = process.env.SEED_MEMBER_PASSWORD;
  if (!adminPassword || adminPassword.length < 8 || !memberPassword || memberPassword.length < 8) {
    throw new Error("Isi SEED_ADMIN_PASSWORD dan SEED_MEMBER_PASSWORD (minimal 8 karakter) di .env");
  }

  const [adminHash, memberHash] = await Promise.all([
    hashPassword(adminPassword),
    hashPassword(memberPassword),
  ]);

  await db
    .insert(users)
    .values([
      { username: "admin", email: "admin@groovelog.local", passwordHash: adminHash, displayName: "GrooveLog Admin", role: "admin" },
      { username: "moderator", email: "moderator@groovelog.local", passwordHash: memberHash, displayName: "GrooveLog Moderator", role: "moderator" },
      { username: "rina", email: "rina@groovelog.local", passwordHash: memberHash, displayName: "Rina" },
      { username: "budi", email: "budi@groovelog.local", passwordHash: memberHash, displayName: "Budi" },
    ])
    .onConflictDoNothing({ target: users.email });

  console.log("Seed users selesai");
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => pool.end());