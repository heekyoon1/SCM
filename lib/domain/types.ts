export type ItemCategory = "device" | "option" | "part" | "consumable";

export type DemandLine = {
  itemCode: string;
  model: string;
  kind: ItemCategory;
  confirmedQty: number;
  priorOlQty: number;
  priorPriorOlQty: number;
  needMonth: string;
};

export type InventoryLine = { itemCode: string; availableQty: number };
export type OpenPoLine = { itemCode: string; qty: number; etaMonth: string; confirmed: boolean };
export type ItemRule = {
  itemCode: string;
  itemName: string;
  category: ItemCategory;
  unitPrice: number;
  moq: number;
  orderUnit: number;
  leadTimeMonths: number;
};
export type BomLine = { model: string; optionCode: string; bomQty: number; attachmentRate: number };
export type PlanningPolicy = { priorFlex: number; priorPriorFlex: number };

export type CalculationInput = {
  demand: DemandLine[];
  inventory: InventoryLine[];
  openPo: OpenPoLine[];
  rules: ItemRule[];
  bom: BomLine[];
  policy: PlanningPolicy;
};

export type CalculationRow = {
  itemCode: string;
  itemName: string;
  category: ItemCategory;
  demandQty: number;
  availableSupply: number;
  netRequirement: number;
  moq: number;
  orderUnit: number;
  finalQty: number;
  unitPrice: number;
  amount: number;
  flexRate: number | null;
  exceptions: string[];
};

export type CalculationException = { itemCode: string; type: "flex" | "moq" | "lead-time"; message: string };

export type CalculationOutput = {
  rows: CalculationRow[];
  exceptions: CalculationException[];
  totals: { totalQty: number; totalAmount: number; deviceAmount: number; accessoryAmount: number };
};
