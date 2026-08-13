import type { CalculationException, CalculationInput, CalculationOutput, CalculationRow, DemandLine, ItemRule } from "./types";

export type { CalculationInput } from "./types";

function roundToMoq(quantity: number, moq: number) {
  if (quantity <= 0) return 0;
  return Math.ceil(quantity / Math.max(1, moq)) * Math.max(1, moq);
}

function flexException(finalQty: number, demand: DemandLine, priorFlex: number, priorPriorFlex: number) {
  const rates = [
    { base: demand.priorOlQty, limit: priorFlex },
    { base: demand.priorPriorOlQty, limit: priorPriorFlex },
  ].filter((candidate) => candidate.base > 0);
  return rates.some(({ base, limit }) => Math.abs((finalQty - base) / base) > limit);
}

function rowFor(rule: ItemRule, demandQty: number, availableSupply: number, demand?: DemandLine, input?: CalculationInput): CalculationRow {
  const netRequirement = Math.max(0, demandQty - availableSupply);
  const rounded = roundToMoq(netRequirement, rule.moq);
  const finalQty = rounded;
  const exceptions: string[] = [];
  if (finalQty > netRequirement) exceptions.push("MOQ 증가");
  if (demand && input && flexException(finalQty, demand, input.policy.priorFlex, input.policy.priorPriorFlex)) exceptions.push("Flex 초과");
  return {
    itemCode: rule.itemCode,
    itemName: rule.itemName,
    category: rule.category,
    demandQty,
    availableSupply,
    netRequirement,
    moq: rule.moq,
    orderUnit: rule.orderUnit,
    finalQty,
    unitPrice: rule.unitPrice,
    amount: finalQty * rule.unitPrice,
    flexRate: demand && demand.priorOlQty > 0 ? (finalQty - demand.priorOlQty) / demand.priorOlQty : null,
    exceptions,
  };
}

export function calculatePlan(input: CalculationInput): CalculationOutput {
  const demandByItem = new Map(input.demand.map((line) => [line.itemCode, line]));
  const inventoryByItem = new Map(input.inventory.map((line) => [line.itemCode, line.availableQty]));
  const openPoByItem = new Map<string, number>();
  for (const po of input.openPo) {
    if (po.confirmed && po.etaMonth <= (demandByItem.get(po.itemCode)?.needMonth ?? "9999-99")) {
      openPoByItem.set(po.itemCode, (openPoByItem.get(po.itemCode) ?? 0) + po.qty);
    }
  }

  const optionDemand = new Map<string, number>();
  for (const bom of input.bom) {
    const device = input.demand.find((line) => line.model === bom.model);
    if (device) optionDemand.set(bom.optionCode, (optionDemand.get(bom.optionCode) ?? 0) + device.confirmedQty * bom.attachmentRate * bom.bomQty);
  }

  const rows = input.rules.map((rule) => {
    const demand = demandByItem.get(rule.itemCode);
    const demandQty = demand?.confirmedQty ?? optionDemand.get(rule.itemCode) ?? 0;
    const availableSupply = (inventoryByItem.get(rule.itemCode) ?? 0) + (openPoByItem.get(rule.itemCode) ?? 0);
    return rowFor(rule, demandQty, availableSupply, demand, input);
  });

  const exceptions: CalculationException[] = [];
  for (const row of rows) {
    if (row.exceptions.includes("Flex 초과")) exceptions.push({ itemCode: row.itemCode, type: "flex", message: "기준 OL 대비 허용범위를 초과했습니다." });
    if (row.exceptions.includes("MOQ 증가")) exceptions.push({ itemCode: row.itemCode, type: "moq", message: "MOQ 적용으로 발주량이 증가했습니다." });
  }
  const totalAmount = rows.reduce((sum, row) => sum + row.amount, 0);
  const deviceAmount = rows.filter((row) => row.category === "device").reduce((sum, row) => sum + row.amount, 0);
  return {
    rows,
    exceptions,
    totals: { totalQty: rows.reduce((sum, row) => sum + row.finalQty, 0), totalAmount, deviceAmount, accessoryAmount: totalAmount - deviceAmount },
  };
}
