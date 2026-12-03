import bcrypt from "bcryptjs";

const ROUNDS = 12;
// Hash palsu. Dipakai saat email tidak ditemukan, supaya waktu respons login tetap mirip.
const DUMMY_HASH = bcrypt.hashSync("groovelog-dummy-password", ROUNDS);

export const hashPassword = (plain: string) => bcrypt.hash(plain, ROUNDS);

export async function verifyPassword(plain: string, hash: string | null | undefined) {
  const ok = await bcrypt.compare(plain, hash ?? DUMMY_HASH);
  return ok && Boolean(hash);
}