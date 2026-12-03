import { connection } from "next/server";
import { env } from "~/env";

export async function GET() {
  await connection();
  const studioOrigin = env.APP_URL;
  return Response.redirect(new URL("/auth/login", studioOrigin), 307);
}
