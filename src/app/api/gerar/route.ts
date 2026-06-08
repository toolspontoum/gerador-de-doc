import { NextRequest, NextResponse } from "next/server";
import { isAuthenticatedRequest } from "@/lib/auth-server";
import { gerarDocumentoDocx } from "@/lib/docx-generator";
import { formatarNomeArquivo, type RelatorioPayload } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: NextRequest) {
  try {
    if (!isAuthenticatedRequest(request)) {
      return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
    }

    let payload: RelatorioPayload;
    try {
      payload = (await request.json()) as RelatorioPayload;
    } catch {
      return NextResponse.json(
        { error: "Dados inválidos ou arquivo muito grande. Reduza o número de imagens e tente de novo." },
        { status: 413 },
      );
    }

    if (!payload.turmas?.length) {
      return NextResponse.json({ error: "Adicione ao menos uma turma." }, { status: 400 });
    }

    const buffer = await gerarDocumentoDocx(payload);
    const filename = formatarNomeArquivo();

    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`,
      },
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erro ao gerar documento." },
      { status: 500 },
    );
  }
}
