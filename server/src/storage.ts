import { User } from "./types";
import { db } from "./db";
import { users } from "./db/schema";
import { eq } from "drizzle-orm";
import { nanoid } from "zod";

export function getUserByEmail(email: string): any {
  const user = db.select().from(users).where(eq(users.email, email))
  return user
}

export function addUser(user: User): void {
}
