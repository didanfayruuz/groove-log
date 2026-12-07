import "dotenv/config";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { z } from "zod";
import { buildPoolConfig } from "../config/deploy.helpers";
import { users } from "../db/schema";
import { hashPassword } from "../lib/password";

const bootstrapSchema = z.object({
  dbUrl: z.string().url("DATABASE_URL_DIRECT atau DATABASE_URL wajib valid"),
  email: z.string().trim().toLowerCase().email("BOOTSTRAP_ADMIN_EMAIL tidak valid"),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(3)
    .max(30)
    .regex(/^[a-z0-9_]+$/, "BOOTSTRAP_ADMIN_USERNAME hanya boleh huruf kecil, angka, dan underscore")
    .default("admin"),
  password: z
    .string()
    .min(12, "BOOTSTRAP_ADMIN_PASSWORD wajib minimal 12 karakter demi keamanan produksi")
    .max(72, "BOOTSTRAP_ADMIN_PASSWORD maksimal 72 karakter"),
  displayName: z.string().trim().min(1).max(60).default("GrooveLog Admin"),
});

async function main() {
  const parsed = bootstrapSchema.parse({
    dbUrl: process.env.DATABASE_URL_DIRECT || process.env.DATABASE_URL,
    email: process.env.BOOTSTRAP_ADMIN_EMAIL,
    username: process.env.BOOTSTRAP_ADMIN_USERNAME || "admin",
    password: process.env.BOOTSTRAP_ADMIN_PASSWORD,
    displayName: process.env.BOOTSTRAP_ADMIN_DISPLAY_NAME || "GrooveLog Admin",
  });

  const pool = new Pool(buildPoolConfig(parsed.dbUrl));
  const db = drizzle(pool);

  try {
    const passwordHash = await hashPassword(parsed.password);
    const now = new Date();

    const [existingByEmail] = await db
      .select({ id: users.id, username: users.username })
      .from(users)
      .where(eq(users.email, parsed.email))
      .limit(1);

    if (existingByEmail) {
      await db
        .update(users)
        .set({
          passwordHash,
          role: "admin",
          status: "active",
          displayName: parsed.displayName,
          updatedAt: now,
        })
        .where(eq(users.id, existingByEmail.id));

      console.log(
        `[bootstrap:admin] Akun admin '${existingByEmail.username}' (${parsed.email}) berhasil diperbarui & diaktifkan.`
      );
      return;
    }

    const [created] = await db
      .insert(users)
      .values({
        username: parsed.username,
        email: parsed.email,
        passwordHash,
        displayName: parsed.displayName,
        role: "admin",
        status: "active",
      })
      .returning({ id: users.id, username: users.username, email: users.email });

    console.log(
      `[bootstrap:admin] Akun admin awal berhasil dibuat: username='${created.username}', email='${created.email}', id='${created.id}'.`
    );
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error("[bootstrap:admin] Gagal:", err instanceof Error ? err.message : err);
  process.exitCode = 1;
});