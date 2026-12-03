// Buang parameter kosong (?page=&sort=) supaya tidak gagal validasi
export const cleanQuery = (q: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(q).filter(([, v]) => v !== ""));