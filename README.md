# Gerador de Relatório Diário

Aplicação web para preencher turmas/duplas e baixar o relatório em Word (.docx).

## Como rodar

```bash
npm install
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000).

## Gerar documento de teste (CLI)

```bash
npm run test:docx
```

Gera `output-teste.docx` na raiz do projeto.

## Template

O arquivo base fica em `templates/doc.base.docx`. A geração:

- mantém páginas 1–3 (objetivos/eixos) com cabeçalho editável;
- **remove** a página de exemplo;
- adiciona uma seção por turma (tabela + recomendações + assinaturas);
- insere quebra de página entre turmas.

## Especificação

Ver [ESPECIFICACAO.md](./ESPECIFICACAO.md).
