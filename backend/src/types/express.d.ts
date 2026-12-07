import type { users } from "../db/schema";

export type AuthUser = Pick<
  typeof users.$inferSelect,
  "id" | "username" | "email" | "role" | "status"
>;

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}