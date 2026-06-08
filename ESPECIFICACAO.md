# Gerador de Relatório Diário — Especificação e Plano

> Documento de alinhamento **antes** da implementação.  
> Template analisado: `doc.base.docx`

---

## 1. O que entendi

Você quer uma **aplicação web** que permita montar um ou mais **relatórios de turma** (cada um com uma tabela de duplas) e, ao final, **gerar um documento Word (.docx)** já formatado a partir de um **template fixo** — sem login; o arquivo é entregue via download.

### Decisões confirmadas (08/06/2026)

| # | Pergunta | Resposta |
|---|----------|----------|
| 1 | Página 4 (exemplo) | **Remover** do documento gerado |
| 2 | Campos da página 1 | **Editáveis no app** (termo, unidade, CNES, preceptor, período, horário, duração) |
| 3 | Autenticação Google | **Não** — download direto em Word (.docx); pode abrir no Google Docs manualmente |
| 4 | Nome do arquivo | **`Relatório Diário — DD/MM/AAAA.docx`** |

### 1.1 Estrutura do documento (template)

| Página | Conteúdo | Variáveis? |
|--------|----------|------------|
| **1** | Cabeçalho institucional, dados da unidade/preceptor/horário, tabela de objetivos gerais | Não — tudo fixo |
| **2** | Tabela de eixos e objetivos (Saúde Individual, Coletiva, etc.) | Não — tudo fixo |
| **3** | Continuação dos eixos/objetivos | Não — tudo fixo |
| **4** | **Exemplo preenchido** — referência visual de como a tabela deve ficar | Não — é modelo ilustrativo |
| **5+** | **Template da tabela** — placeholders que serão substituídos pelos dados digitados | Sim — origem do padrão de cada turma |

> No arquivo `.docx`, o conteúdo está em blocos contínuos; visualmente no Google Docs isso corresponde às ~5 páginas que você descreveu.

### 1.2 Tabela de duplas — colunas (6 colunas)

| Coluna | Escopo | Tipo |
|--------|--------|------|
| **R.A** | Por aluno (2 por dupla) | Texto livre |
| **Nome da Dupla** | Por aluno (2 por dupla) | Texto livre |
| **Data** | Compartilhado pela dupla | Texto livre |
| **Eixo** | Compartilhado pela dupla | Texto livre |
| **Atividade** | Compartilhado pela dupla | Texto livre |
| **Comentários / Avaliação** | Compartilhado pela dupla | Texto livre |

### 1.3 Regra da “dupla” (ponto central)

Cada **dupla** = **2 linhas** na tabela:

```
┌─────────────┬──────────────────┬──────────┬──────┬────────────┬─────────────────────┐
│ R.A         │ Nome da Dupla    │ Data     │ Eixo │ Atividade  │ Comentários / Aval. │
├─────────────┼──────────────────┼──────────┼──────┼────────────┼─────────────────────┤
│ RA aluno 1  │ Nome aluno 1     │ DATA     │ EIXO │ ATIVIDADE  │ COMENTÁRIO          │  ← linha “cheia”
│ RA aluno 2  │ Nome aluno 2     │ (vazio)  │      │            │                     │  ← só RA + nome
└─────────────┴──────────────────┴──────────┴──────┴────────────┴─────────────────────┘
         ↑ únicos por aluno              ↑ mesmos valores para os 2 alunos da dupla
```

No template (`doc.base.docx`), isso aparece assim:

- **Dupla 1:** linha com `[variavel.*]` preenchida + linha seguinte só com RA/nome
- **Dupla 2:** repete o mesmo padrão

Placeholders encontrados no template:

- `[varaivel.cpf]` → R.A (typo no template; trataremos como RA)
- `[variavel.nome]`
- `[variavel.data]` + `[texto.variavel]` (Data costuma vir junto com texto extra, ex.: “Semana Integradora”)
- `[eixo.variavel]`
- `[atividade.variavel]`
- `[comentarios.variavel]`
- `[recomendações variaeveis]` → **Comentários adicionais / recomendações ao grupo** (fora da tabela, texto livre)

Rodapé fixo de cada turma (não variável):

- Assinatura do Preceptor + data
- Assinatura do coordenador + data

### 1.4 Experiência desejada (UX)

```mermaid
flowchart TD
    A[Abrir app] --> B[Criar nova tabela / turma]
    B --> C[Formulário com 1 dupla inicial]
    C --> D{Precisa mais duplas?}
    D -->|Sim| E[Clicar Adicionar nova dupla]
    E --> C
    D -->|Não| F{Precisa outra turma?}
    F -->|Sim| G[Adicionar nova tabela / turma]
    G --> B
    F -->|Não| H[Clicar Salvar / Gerar documento]
    H --> I[Documento Word (.docx) pronto]
    I --> J[Download automático]
```

**Comportamentos importantes:**

1. **Entrada:** tela “Criar nova tabela/turma”
2. **Estado inicial:** 1 dupla (2 campos RA, 2 nomes + campos compartilhados)
3. **Botão grudado na tabela:** “Adicionar nova dupla” → nova dupla com mesma estrutura
4. **Múltiplas turmas:** salvar turma atual → criar outra tabela/turma → repetir
5. **Saída:** documento com páginas 1–3 fixas (editáveis no app) + **uma seção por turma** (tabela + comentários + assinaturas). **Página 4 (exemplo) não entra no arquivo final.**
6. **Paginação:**
   - **Nova turma = nova página** (quebra de página antes)
   - **Mesma turma pode continuar** na página seguinte se a tabela for longa
   - **Nunca** misturar duas turmas na mesma página

---

## 2. Mockup de baixa fidelidade (telas)

### Tela 1 — Lista / início

```
┌────────────────────────────────────────────────────────────┐
│  Gerador de Relatório Diário                    [+ Nova turma] │
├────────────────────────────────────────────────────────────┤
│  Turmas neste documento:                                   │
│    • Turma 1 — 2 duplas                          [Editar]   │
│    • Turma 2 — 1 dupla                           [Editar]   │
│                                                            │
│              [ Gerar Google Doc ]                          │
└────────────────────────────────────────────────────────────┘
```

### Tela 2 — Editar turma (foco do fluxo)

```
┌────────────────────────────────────────────────────────────┐
│  Turma 1                                    [Voltar] [Salvar turma] │
├────────────────────────────────────────────────────────────┤
│  ┌─ Dupla 1 ─────────────────────────────────────────────┐ │
│  │ Aluno 1:  R.A [________]   Nome [________________]    │ │
│  │ Aluno 2:  R.A [________]   Nome [________________]    │ │
│  │ Data [________]  Eixo [________]  Atividade [_______] │ │
│  │ Comentários / Avaliação                               │ │
│  │ [________________________________________________]    │ │
│  └───────────────────────────────────────────────────────┘ │
│  ┌─ Dupla 2 ─────────────────────────────────────────────┐ │
│  │ ...                                                    │ │
│  └───────────────────────────────────────────────────────┘ │
│  ┌───────────────────────────────────────────────────────┐ │
│  │        [ + Adicionar nova dupla ]                     │ │
│  └───────────────────────────────────────────────────────┘ │
│                                                            │
│  Comentários adicionais / recomendações ao grupo:          │
│  [____________________________________________________]    │
└────────────────────────────────────────────────────────────┘
```

---

## 3. Modelo de dados (como a app vai guardar)

```typescript
// Conceitual — será usado no frontend e na geração do doc

interface Aluno {
  ra: string;
  nome: string;
}

interface Dupla {
  aluno1: Aluno;
  aluno2: Aluno;
  data: string;
  eixo: string;
  atividade: string;
  comentariosAvaliacao: string;
}

interface Turma {
  id: string;
  duplas: Dupla[];
  comentariosAdicionais: string;
}

interface DocumentoRelatorio {
  turmas: Turma[];
}
```

**Validação mínima sugerida:**

- Cada dupla exige RA e nome dos 2 alunos
- Campos compartilhados podem ficar vazios (texto livre), mas a linha “cheia” da dupla é sempre a do aluno 1

---

## 4. Como o documento será montado

```mermaid
flowchart LR
    subgraph fixo [Parte fixa — copiada 1x]
        P1[Págs 1–3<br/>Cabeçalho editável + objetivos]
    end

    subgraph dinamico [Parte dinâmica — por turma]
        T1[Turma 1<br/>Tabela + recomendações + assinaturas]
        T2[Turma 2<br/>Tabela + recomendações + assinaturas]
        TN[Turma N<br/>...]
    end

    fixo --> T1
    T1 -->|quebra de página| T2
    T2 -->|quebra de página| TN
```

### Regra de paginação (implementação)

```
[Páginas fixas 1–3 — cabeçalho editável]
─── conteúdo da turma 1 (sem quebra antes da 1ª) ───
[Turma 1 — tabela]
  └─ se overflow → continua na próxima página (mesma tabela)
─── quebra de página ───
[Turma 2 — tabela]
  ...
```

---

## 5. Implementação adotada

### Geração local de `.docx` (sem login)

| Etapa | O que faz |
|-------|-----------|
| 1 | Template `templates/doc.base.docx` no servidor |
| 2 | App web Next.js com formulário (cabeçalho editável + turmas/duplas) |
| 3 | Ao gerar: manipula o XML do Word via JSZip |
| 4 | Mantém págs 1–3 fixas (com cabeçalho substituído) |
| 5 | **Remove** a seção de exemplo (pág. 4) |
| 6 | Para **cada turma:** clona tabela-modelo, insere linhas de duplas, comentários e assinaturas |
| 7 | Insere **quebra de página** antes de cada turma após a primeira |
| 8 | Retorna **download** do `.docx` (`Relatório Diário — DD/MM/AAAA.docx`) |

### Stack

| Camada | Tecnologia |
|--------|------------|
| Frontend | Next.js + React + Tailwind |
| Backend | API Route `/api/gerar` |
| Geração | JSZip + manipulação OOXML |
| Auth | Nenhuma |

---

## 6. Fluxo de geração (detalhado)

```mermaid
sequenceDiagram
    participant U as Usuário
    participant App as App Web
    participant API as Backend
    participant G as Google APIs

    U->>App: Preenche turmas e duplas
    U->>App: Clica Gerar documento
    App->>API: POST /gerar { turmas: [...] }
    API->>G: files.copy(templateId)
    G-->>API: newDocumentId
    loop Para cada turma
        API->>G: batchUpdate — quebra de página
        API->>G: batchUpdate — inserir/clonar tabela
        API->>G: batchUpdate — preencher células
        API->>G: batchUpdate — comentários + assinaturas
    end
    API->>G: Remover seção template vazia (opcional)
    API-->>App: { url: docs.google.com/... }
    App-->>U: Abrir documento gerado
```

---

## 7. Mapeamento template → formulário

| Placeholder no template | Campo no formulário |
|-------------------------|---------------------|
| `[varaivel.cpf]` | Dupla → Aluno 1 ou 2 → R.A |
| `[variavel.nome]` | Dupla → Aluno 1 ou 2 → Nome |
| `[variavel.data]` + `[texto.variavel]` | Dupla → Data (campo único texto livre) |
| `[eixo.variavel]` | Dupla → Eixo |
| `[atividade.variavel]` | Dupla → Atividade |
| `[comentarios.variavel]` | Dupla → Comentários / Avaliação |
| `[recomendações variaeveis]` | Turma → Comentários adicionais |

---

## 8. Escopo da v1 (proposta)

**Incluído:**

- Formulário multi-turma com duplas dinâmicas
- Geração de Google Doc com páginas fixas + N turmas
- Quebra de página entre turmas
- Link para abrir o documento
- Texto livre em todos os campos variáveis

**Fora da v1 (podemos adicionar depois):**

- Editar dados fixos da pág. 1 (unidade, preceptor, etc.)
- Histórico / salvar rascunhos no banco
- Exportar PDF
- Importar lista de alunos via CSV

---

## 9. Próximos passos (quando você aprovar)

1. Confirmar se o entendimento da **dupla** e da **paginação** está correto
2. Confirmar se a **pág. 4 (exemplo)** deve permanecer no documento final ou ser removida na geração
3. Subir template para Google Drive e validar fidelidade visual
4. Implementar MVP com 1 turma → depois multi-turma
5. Testar com caso real (2 duplas, texto longo em atividade/comentários)

---

## 10. Perguntas para você confirmar

1. **Página 4 (exemplo preenchido):** mantém no documento gerado ou removemos e ficam só as turmas reais?
2. **Campos fixos da pág. 1** (unidade, preceptor, horário): sempre os do template ou você quer editá-los no app no futuro?
3. **Login Google:** ok exigir conta Google do usuário para gerar o doc na conta dele?
4. **Nome do documento gerado:** qual padrão? Ex.: `Relatório Diário — Turma — 08/06/2026`

---

*Arquivo gerado para alinhamento. Após sua confirmação, iniciamos a implementação.*
