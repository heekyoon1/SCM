import type { CalculationInput } from "./domain/calculate-plan";

export const demoPlan: CalculationInput = {
  demand: [
    { itemCode: "DEV-A3", model: "A3-A", kind: "device", confirmedQty: 125, priorOlQty: 90, priorPriorOlQty: 85, needMonth: "2026-10" },
    { itemCode: "DEV-A4", model: "A4-B", kind: "device", confirmedQty: 85, priorOlQty: 82, priorPriorOlQty: 78, needMonth: "2026-10" },
  ],
  inventory: [
    { itemCode: "DEV-A3", availableQty: 20 },
    { itemCode: "DEV-A4", availableQty: 10 },
    { itemCode: "OPT-TRAY", availableQty: 30 },
    { itemCode: "OPT-TONER", availableQty: 150 },
    { itemCode: "PRT-KIT", availableQty: 12 },
  ],
  openPo: [
    { itemCode: "DEV-A3", qty: 40, etaMonth: "2026-10", confirmed: true },
    { itemCode: "DEV-A4", qty: 20, etaMonth: "2026-12", confirmed: true },
    { itemCode: "OPT-TRAY", qty: 40, etaMonth: "2026-10", confirmed: true },
  ],
  rules: [
    { itemCode: "DEV-A3", itemName: "A3 Printer Model A", category: "device", unitPrice: 1200000, moq: 10, orderUnit: 10, leadTimeMonths: 2 },
    { itemCode: "DEV-A4", itemName: "A4 Printer Model B", category: "device", unitPrice: 750000, moq: 20, orderUnit: 10, leadTimeMonths: 2 },
    { itemCode: "OPT-TRAY", itemName: "A3/A4 추가 트레이", category: "option", unitPrice: 85000, moq: 50, orderUnit: 10, leadTimeMonths: 2 },
    { itemCode: "OPT-TONER", itemName: "표준 토너", category: "consumable", unitPrice: 42000, moq: 100, orderUnit: 20, leadTimeMonths: 1 },
    { itemCode: "PRT-KIT", itemName: "PRT 설치 키트", category: "part", unitPrice: 18000, moq: 30, orderUnit: 10, leadTimeMonths: 2 },
  ],
  bom: [
    { model: "A3-A", optionCode: "OPT-TRAY", bomQty: 1, attachmentRate: 0.65 },
    { model: "A4-B", optionCode: "OPT-TRAY", bomQty: 1, attachmentRate: 0.45 },
    { model: "A3-A", optionCode: "OPT-TONER", bomQty: 1, attachmentRate: 0.8 },
    { model: "A4-B", optionCode: "OPT-TONER", bomQty: 1, attachmentRate: 0.7 },
    { model: "A3-A", optionCode: "PRT-KIT", bomQty: 1, attachmentRate: 1 },
  ],
  policy: { priorFlex: 0.2, priorPriorFlex: 0.3 },
};

export const sourceSummary = [
  { label: "OL", value: "210대", status: "검증완료", tone: "success" },
  { label: "SFDC Pipeline", value: "+25대", status: "검토완료", tone: "success" },
  { label: "Bulk-deal", value: "+15대", status: "사전재고 검토", tone: "warning" },
  { label: "수급회의", value: "+5대", status: "확정 반영", tone: "success" },
];
