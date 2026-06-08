import { NextRequest, NextResponse } from "next/server";
import {
  AUTH_COOKIE,
  createSessionToken,
  sessionCookieOptions,
  validatePassword,
} from "@/lib/auth-server";

export async function POST(request: NextRequest) {
  try {
    const { password } = (await request.json()) as { password?: string };

    if (!password?.trim()) {
      return NextResponse.json({ error: "Informe a senha." }, { status: 400 });
    }

    if (!validatePassword(password)) {
      return NextResponse.json({ error: "Senha incorreta." }, { status: 401 });
    }

    const response = NextResponse.json({ ok: true });
    response.cookies.set(AUTH_COOKIE, createSessionToken(), sessionCookieOptions());
    return response;
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Autenticação indisponível." }, { status: 500 });
  }
}
