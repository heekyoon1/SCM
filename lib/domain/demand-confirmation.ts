import type { DemandLine, ItemCategory } from "./types";

export type DemandSourceType = "OL" | "SFDC" | "Bulk-deal" | "수급회의" | "과거실적";
export type DemandSourceStatus = "확정" | "조건부" | "참고" | "제외";

export type DemandSourceRow = {
  id: string;
  sourceType: DemandSourceType;
  itemCode: string;
  model: string;
  kind: ItemCategory;
  needMonth: string;
  qty: number;
  status: DemandSourceStatus;
  note: string;
};

export type DemandConfirmationResult = {
  valid: boolean;
  errors: string[];
  demand: DemandLine[];
};

export function confirmDemandSources(rows: DemandSourceRow[], knownItems: Set<string>, knownModels: Set<string>, baseMonth: string): DemandConfirmationResult {
  const errors: string[] = [];
  const activeRows = rows.filter((row) => row.status === "확정");
  const totals = new Map<string, DemandLine>();

  rows.forEach((row, index) => {
    if (!knownItems.has(row.itemCode)) errors.push(`${index + 1}행: 등록되지 않은 품목코드 ${row.itemCode}`);
    if (!knownModels.has(row.model)) errors.push(`${index + 1}행: 등록되지 않은 기종 ${row.model}`);
    if (!/^\d{4}-\d{2}$/.test(row.needMonth)) errors.push(`${index + 1}행: 필요월도 형식은 YYYY-MM이어야 합니다.`);
    if (row.needMonth < baseMonth) errors.push(`${index + 1}행: 기준월도보다 빠른 필요월도입니다.`);
    if (!Number.isFinite(row.qty) || row.qty < 0) errors.push(`${index + 1}행: 수량은 0 이상 숫자여야 합니다.`);
  });

  activeRows.forEach((row) => {
    const existing = totals.get(row.itemCode);
    if (existing) {
      existing.confirmedQty += row.qty;
      return;
    }
    totals.set(row.itemCode, { itemCode: row.itemCode, model: row.model, kind: row.kind, confirmedQty: row.qty, priorOlQty: 0, priorPriorOlQty: 0, needMonth: row.needMonth });
  });

  return { valid: errors.length === 0, errors, demand: [...totals.values()] };
}
