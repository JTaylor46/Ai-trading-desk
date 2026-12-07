import { auth } from "@/lib/auth/server";
import { NextResponse } from "next/server";

export async function requireSession() {
  const { data } = await auth.getSession();
  if (!data?.user) return { user: null, response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  return { user: data.user, response: null };
}
