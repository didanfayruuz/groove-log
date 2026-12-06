import "dotenv/config";
import { sql } from "drizzle-orm";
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
      {
        username: "admin",
        email: "admin@groovelog.local",
        passwordHash: adminHash,
        displayName: "GrooveLog Admin",
        bio: "Tim pengelola katalog dan komunitas GrooveLog.",
        location: "Jakarta, Indonesia",
        role: "admin",
      },
      {
        username: "moderator",
        email: "moderator@groovelog.local",
        passwordHash: memberHash,
        displayName: "GrooveLog Moderator",
        bio: "Menjaga diskusi musik tetap sehat dan relevan.",
        location: "Yogyakarta, Indonesia",
        role: "moderator",
      },
      {
        username: "rina",
        email: "rina@groovelog.local",
        passwordHash: memberHash,
        displayName: "Rina",
        bio: "Analog warmth enthusiast, weekend crate digger in Bandung.",
        location: "Bandung, Indonesia",
      },
      {
        username: "budi",
        email: "budi@groovelog.local",
        passwordHash: memberHash,
        displayName: "Budi",
        bio: "Penggemar grunge 90-an, jazz Jepang, dan rilisan CD lawas.",
        location: "Surabaya, Indonesia",
      },
    ])
    .onConflictDoUpdate({
      target: users.email,
      // Idempoten: hanya isi bio/location jika di DB masih kosong, tidak menimpa editan user.
      set: {
        bio: sql`coalesce(${users.bio}, excluded.bio)`,
        location: sql`coalesce(${users.location}, excluded.location)`,
      },
    });

  console.log("Seed users selesai");
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => pool.end());