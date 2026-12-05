import type { ArticleTable } from "@/features/content/types";

export function moveArticleTableRowToPosition(table: ArticleTable, sourceIndex: number, requestedPosition: number): ArticleTable {
  if (!Number.isInteger(sourceIndex) || sourceIndex < 0 || sourceIndex >= table.rows.length) return table;
  if (!Number.isInteger(requestedPosition) || requestedPosition < 1 || requestedPosition > table.rows.length) return table;

  const targetIndex = requestedPosition - 1;
  if (targetIndex === sourceIndex) return table;

  const rows = [...table.rows];
  const [row] = rows.splice(sourceIndex, 1);
  rows.splice(targetIndex, 0, row);
  return { ...table, rows };
}
