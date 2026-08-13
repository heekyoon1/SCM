import { describe, expect, it } from "vitest";
import { calculatePlan, type CalculationInput } from "../lib/domain/calculate-plan";

const input: CalculationInput = {
  demand: [
    { itemCode: "DEV-A3", model: "A3-A", kind: "device", confirmedQty: 100, priorOlQty: 90, priorPriorOlQty: 85, needMonth: "2026-10" },
    { itemCode: "DEV-A4", model: "A4-B", kind: "device", confirmedQty: 80, priorOlQty: 82, priorPriorOlQty: 78, needMonth: "2026-10" },
  ],
  inventory: [
    { itemCode: "DEV-A3", availableQty: 20 },
    { itemCode: "DEV-A4", availableQty: 10 },
  ],
  openPo: [
    { itemCode: "DEV-A3", qty: 40, etaMonth: "2026-10", confirmed: true },
    { itemCode: "DEV-A4", qty: 20, etaMonth: "2026-12", confirmed: true },
  ],
  rules: [
    { itemCode: "DEV-A3", itemName: "A3 Printer", category: "device", unitPrice: 1200000, moq: 10, orderUnit: 10, leadTimeMonths: 2 },
    { itemCode: "DEV-A4", itemName: "A4 Printer", category: "device", unitPrice: 750000, moq: 20, orderUnit: 10, leadTimeMonths: 2 },
    { itemCode: "OPT-TRAY", itemName: "공통 트레이", category: "option", unitPrice: 85000, moq: 50, orderUnit: 10, leadTimeMonths: 2 },
  ],
  bom: [{ model: "A3-A", optionCode: "OPT-TRAY", bomQty: 1, attachmentRate: 0.65 }],
  policy: { priorFlex: 0.2, priorPriorFlex: 0.3 },
};

describe("calculatePlan", () => {
  it("subtracts available supply and rounds device demand to MOQ/order unit", () => {
    const result = calculatePlan(input);
    const a3 = result.rows.find((row) => row.itemCode === "DEV-A3");
    const a4 = result.rows.find((row) => row.itemCode === "DEV-A4");

    expect(a3?.netRequirement).toBe(40);
    expect(a3?.finalQty).toBe(40);
    expect(a4?.netRequirement).toBe(70);
    expect(a4?.finalQty).toBe(80);
    expect(result.totals.totalAmount).toBe(116500000);
  });

  it("calculates attachment demand and flags a Flex exception", () => {
    const result = calculatePlan(input);
    const option = result.rows.find((row) => row.itemCode === "OPT-TRAY");

    expect(option?.demandQty).toBe(65);
    expect(option?.finalQty).toBe(100);
    expect(option?.exceptions).toContain("MOQ 증가");
    expect(result.exceptions.some((exception) => exception.type === "flex")).toBe(true);
  });
});
