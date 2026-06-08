export async function checkSession(): Promise<boolean> {
  const response = await fetch("/api/auth/session", { credentials: "include" });
  if (!response.ok) return false;
  const data = (await response.json()) as { authenticated?: boolean };
  return data.authenticated === true;
}

export async function login(password: string): Promise<{ ok: boolean; error?: string }> {
  const response = await fetch("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ password }),
  });

  if (response.ok) return { ok: true };

  const data = (await response.json().catch(() => ({}))) as { error?: string };
  return { ok: false, error: data.error ?? "Senha incorreta." };
}

export async function logout(): Promise<void> {
  await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
}
