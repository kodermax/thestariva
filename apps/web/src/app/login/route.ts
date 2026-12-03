import { connection } from "next/server";

export async function GET() {
  await connection();
  const studioOrigin = process.env.APP_URL || "http://localhost:3000";
  return Response.redirect(new URL("/auth/login", studioOrigin), 307);
}
