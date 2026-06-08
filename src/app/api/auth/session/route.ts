import { NextResponse } from "next/server";
import { isAuthenticatedFromCookies } from "@/lib/auth-server";

export async function GET() {
  try {
    const authenticated = await isAuthenticatedFromCookies();
    return NextResponse.json({ authenticated });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ authenticated: false });
  }
}
