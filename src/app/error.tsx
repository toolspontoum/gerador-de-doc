"use client";

import { useEffect } from "react";
import { AppFooter } from "@/components/AppFooter";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#eef3f8] px-4">
      <div className="w-full max-w-md rounded-2xl border border-[#d4e0eb] bg-white p-8 text-center shadow-lg">
        <h1 className="text-lg font-bold text-slate-900">Algo deu errado</h1>
        <p className="mt-2 text-sm text-slate-600">
          Recarregue a página. Se persistir, pare o servidor e rode{" "}
          <code className="rounded bg-slate-100 px-1">npm run dev:clean</code>.
        </p>
        <button
          type="button"
          onClick={() => reset()}
          className="mt-6 rounded-xl bg-[#1e5a8a] px-4 py-2.5 text-sm font-semibold text-white"
        >
          Tentar de novo
        </button>
      </div>
      <AppFooter />
    </div>
  );
}
