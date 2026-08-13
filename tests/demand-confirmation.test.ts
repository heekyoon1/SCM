import { describe, expect, it } from "vitest";
import { confirmDemandSources, type DemandSourceRow } from "../lib/domain/demand-confirmation";

const rows: DemandSourceRow[] = [
  { id: "ol-1", sourceType: "OL", itemCode: "DEV-A3", model: "A3-A", kind: "device", needMonth: "2025-03", qty: 100, status: "확정", note: "영업 제출" },
  { id: "sfdc-1", sourceType: "SFDC", itemCode: "DEV-A3", model: "A3-A", kind: "device", needMonth: "2025-03", qty: 15, status: "확정", note: "Pipeline" },
  { id: "bulk-1", sourceType: "Bulk-deal", itemCode: "DEV-A3", model: "A3-A", kind: "device", needMonth: "2025-03", qty: 10, status: "조건부", note: "사전재고 확인" },
];

describe("confirmDemandSources", () => {
  it("sums only confirmed sources by item", () => {
    const result = confirmDemandSources(rows, new Set(["DEV-A3"]), new Set(["A3-A"]), "2025-01");
    expect(result.valid).toBe(true);
    expect(result.demand).toHaveLength(1);
    expect(result.demand[0].confirmedQty).toBe(115);
  });

  it("blocks confirmation when a source row has invalid master or month data", () => {
    const result = confirmDemandSources([{ ...rows[0], itemCode: "UNKNOWN", needMonth: "2024-12" }], new Set(["DEV-A3"]), new Set(["A3-A"]), "2025-01");
    expect(result.valid).toBe(false);
    expect(result.errors).toHaveLength(2);
  });
});
