import fs from "node:fs/promises";
import { SpreadsheetFile, Workbook } from "@oai/artifact-tool";

const outDir = "C:/Users/IT Business/OneDrive/문서/ChatGPT/SCM/outputs/20260813_dummy_2025";
await fs.mkdir(outDir, { recursive: true });
const wb = Workbook.create();
const colors = { navy: "#17365D", blue: "#D9EAF7", yellow: "#FFF2CC", green: "#E2F0D9", gray: "#F2F2F2", white: "#FFFFFF", border: "#B7C9D6" };
const header = { fill: colors.navy, font: { bold: true, color: colors.white }, horizontalAlignment: "center", verticalAlignment: "center", wrapText: true, borders: { preset: "all", style: "thin", color: colors.border } };
const input = { fill: colors.yellow, borders: { preset: "all", style: "thin", color: colors.border } };
const normal = { borders: { preset: "all", style: "thin", color: colors.border } };
const formula = { fill: colors.blue, borders: { preset: "all", style: "thin", color: colors.border } };
function title(sheet, text, subtitle, last) { sheet.mergeCells(`A1:${last}1`); sheet.getRange("A1").values = [[text]]; sheet.getRange(`A1:${last}1`).format = { fill: colors.navy, font: { bold: true, color: colors.white, size: 16 }, horizontalAlignment: "center" }; sheet.mergeCells(`A2:${last}2`); sheet.getRange("A2").values = [[subtitle]]; sheet.getRange(`A2:${last}2`).format = { fill: colors.blue, wrapText: true }; sheet.showGridLines = false; }
function widths(sheet, map) { for (const [col, width] of Object.entries(map)) sheet.getRange(`${col}:${col}`).format.columnWidth = width; }
function finish(sheet, range, widthMap) { sheet.getRange(range).format = normal; sheet.getRange(range).format.wrapText = true; widths(sheet, widthMap); sheet.freezePanes.freezeRows(4); }
const items = [
  ["DEV-A3", "A3 Printer Model A", "기기", "A3-A", "Y", "N", "Supplier-A", "상해", 2, 10, 10, 1200000],
  ["DEV-A4", "A4 Printer Model B", "기기", "A4-B", "Y", "N", "Supplier-B", "심천", 2, 20, 10, 750000],
  ["OPT-TRAY", "A3/A4 추가 트레이", "옵션", "Common", "N", "Y", "Supplier-A", "상해", 2, 50, 10, 85000],
  ["OPT-TONER", "표준 토너", "소모품", "Common", "N", "Y", "Supplier-C", "홍콩", 1, 100, 20, 42000],
  ["PRT-KIT", "PRT 설치 키트", "부품", "A3-A", "Y", "N", "Supplier-A", "상해", 2, 30, 10, 18000],
  ["OPT-FIN", "피니셔", "옵션", "A3-A", "N", "N", "Supplier-D", "도쿄", 3, 10, 5, 310000],
  ["OPT-CABLE", "공통 케이블", "부품", "Common", "N", "Y", "Supplier-E", "베트남", 2, 100, 20, 9000],
  ["OPT-LEGACY", "레거시 호환 옵션", "옵션", "A4-B", "N", "N", "Supplier-F", "네덜란드", 4, 5, 1, 50000]
];
const models = [["A3-A", "A3 Printer Model A"], ["A4-B", "A4 Printer Model B"]];
const months = Array.from({ length: 12 }, (_, i) => `2025-${String(i + 1).padStart(2, "0")}`);
const season = [0.78, 0.82, 0.94, 1.00, 1.06, 1.12, 1.18, 1.14, 1.04, 0.98, 0.90, 1.26];

const guide = wb.worksheets.add("사용안내"); title(guide, "SCM 2025년 더미 데이터", "수요확정부터 재고·발주 산출까지 화면 검증에 사용할 수 있는 2025년 월별 예시 데이터입니다.", "F"); guide.getRange("A4:F4").values = [["순서", "시트", "용도", "기간", "행 수", "비고"]]; guide.getRange("A4:F4").format = header; guide.getRange("A5:F13").values = [[1,"품목마스터","품목·Supplier·MOQ·단가","기준정보","8","입력 기준"],[2,"수요원천_2025","OL/SFDC/Bulk-deal/수급회의","2025-01~12","약 150","수요확정 원천"],[3,"월별수요_2025","확정 전 집계","2025-01~12","96","월별 필요수량"],[4,"재고_PO_2025","전월말 재고 및 Open PO","2025-01~12","96","입고예정 포함"],[5,"BOM_장착율","기종별 구성·장착율","기준정보","8","옵션 수요 산출"],[6,"평균사용량","3/6/12개월 평균사용량","기준정보","8","소모품 기준"],[7,"과거실적_2025","실제 출고 실적 더미","2025-01~12","96","Trend 비교"],[8,"Supplier조건","공급처·Flex Rule","기준정보","8","발주 계산 기준"],[9,"검증메모","더미 데이터 생성 규칙","-","-","실제 데이터로 교체"]]; finish(guide,"A5:F13",{A:10,B:20,C:28,D:18,E:12,F:24});

const master = wb.worksheets.add("품목마스터"); title(master, "품목 마스터", "품목, 기종, Supplier, Lead Time, MOQ, 발주단위와 단가를 관리합니다.", "L"); master.getRange("A4:L4").values = [["품목코드","품목명","구분","기종","PRT","Common품","Supplier","공급지","Lead Time(월)","MOQ","발주단위","단가(KRW)"]]; master.getRange("A4:L4").format = header; master.getRange("A5:L12").values = items; master.getRange("A5:L12").format = input; master.getRange("I5:L12").format.numberFormat = "#,##0"; finish(master,"A5:L12",{A:14,B:24,C:12,D:14,E:8,F:12,G:16,H:12,I:14,J:10,K:12,L:14});

const demandRows = []; const monthlyRows = []; const inventoryRows = []; const actualRows = [];
for (let m = 0; m < 12; m++) {
  const month = months[m];
  const a3 = Math.round(92 * season[m]); const a4 = Math.round(70 * season[m]);
  const sources = [["OL", "DEV-A3", "A3-A", a3, "확정", "영업계획"], ["SFDC", "DEV-A3", "A3-A", Math.round(a3 * 0.12), "확정", "중요 Pipeline"], ["Bulk-deal", "DEV-A3", "A3-A", Math.round(a3 * 0.08), m % 4 === 0 ? "조건부" : "참고", "대형 거래 검토"], ["수급회의", "DEV-A3", "A3-A", m % 3 === 0 ? 5 : 0, "확정", "회의 조정분"], ["OL", "DEV-A4", "A4-B", a4, "확정", "영업계획"], ["SFDC", "DEV-A4", "A4-B", Math.round(a4 * 0.08), "확정", "Pipeline"]];
  for (const [source, code, model, qty, status, note] of sources) demandRows.push([month, month, source, code, model, qty, status, note]);
  for (const [code, model, factor] of [["DEV-A3", "A3-A", 1], ["DEV-A4", "A4-B", 0.78], ["OPT-TRAY", "Common", 0.52], ["OPT-TONER", "Common", 1.42], ["PRT-KIT", "A3-A", 1]]) { const qty = code === "DEV-A3" ? a3 : code === "DEV-A4" ? a4 : Math.round((a3 + a4) * factor); monthlyRows.push([month, code, model, qty, qty, 0, "더미"]); }
  for (const [code] of items.map((row) => [row[0]])) { const base = code === "DEV-A3" ? 65 : code === "DEV-A4" ? 50 : 80; inventoryRows.push([month, code, Math.max(5, Math.round(base + (m % 3) * 7 - m * 2)), Math.max(0, Math.round(base * 0.65 + (m % 4) * 3)), m % 3 === 0 ? "정상" : "확인필요"]); }
  actualRows.push([month, "A3-A", a3 - (m % 2 ? 4 : 0), "출고실적 더미"]); actualRows.push([month, "A4-B", a4 - (m % 3 ? 2 : 0), "출고실적 더미"]);
}
const demand = wb.worksheets.add("수요원천_2025"); title(demand, "2025년 수요 원천", "OL, SFDC, Bulk-deal, 수급회의 조정분을 원천별로 관리합니다. 상태가 확정인 행만 수요확정 대상입니다.", "H"); demand.getRange("A4:H4").values = [["기준월도","필요월도","원천","품목코드","기종","수량","상태","비고"]]; demand.getRange("A4:H4").format = header; demand.getRange(`A5:H${demandRows.length+4}`).values = demandRows; demand.getRange(`A5:H${demandRows.length+4}`).format = input; finish(demand,`A5:H${demandRows.length+4}`,{A:12,B:12,C:14,D:14,E:14,F:12,G:12,H:22});
const monthly = wb.worksheets.add("월별수요_2025"); title(monthly, "2025년 월별 수요 집계", "수요 원천 입력을 확정한 뒤 기종·품목별로 집계되는 형태의 더미 데이터입니다.", "G"); monthly.getRange("A4:G4").values = [["필요월도","품목코드","기종","OL수량","확정수요","Bulk-deal 제외수량","생성구분"]]; monthly.getRange("A4:G4").format = header; monthly.getRange(`A5:G${monthlyRows.length+4}`).values = monthlyRows; monthly.getRange(`A5:G${monthlyRows.length+4}`).format = formula; finish(monthly,`A5:G${monthlyRows.length+4}`,{A:12,B:14,C:14,D:12,E:12,F:18,G:16});
const stock = wb.worksheets.add("재고_PO_2025"); title(stock, "2025년 재고 및 Open PO", "전월말 재고와 미입고 발주(Open PO)를 발주 산출 입력으로 사용합니다.", "E"); stock.getRange("A4:E4").values = [["기준월도","품목코드","전월말 재고","Open PO","재고상태"]]; stock.getRange("A4:E4").format = header; stock.getRange(`A5:E${inventoryRows.length+4}`).values = inventoryRows; stock.getRange(`A5:E${inventoryRows.length+4}`).format = input; stock.getRange(`C5:D${inventoryRows.length+4}`).format.numberFormat = "#,##0"; finish(stock,`A5:E${inventoryRows.length+4}`,{A:12,B:14,C:14,D:12,E:16});

const bom = wb.worksheets.add("BOM_장착율"); title(bom, "BOM 및 옵션 장착율", "기기 판매량에 장착율과 구성수량을 적용해 옵션·부품·소모품 수요를 산출합니다.", "G"); bom.getRange("A4:G4").values = [["기종","기종명","구성품코드","구성품명","BOM수량","장착율","필수여부"]]; bom.getRange("A4:G4").format = header; bom.getRange("A5:G12").values = [["A3-A","A3 Printer Model A","OPT-TRAY","추가 트레이",1,0.65,"Y"],["A4-B","A4 Printer Model B","OPT-TRAY","추가 트레이",1,0.45,"Y"],["A3-A","A3 Printer Model A","PRT-KIT","PRT 설치 키트",1,1,"Y"],["A3-A","A3 Printer Model A","OPT-TONER","표준 토너",1,0.8,"Y"],["A4-B","A4 Printer Model B","OPT-TONER","표준 토너",1,0.7,"Y"],["Common","공통","OPT-CABLE","공통 케이블",1,1,"Y"],["A3-A","A3 Printer Model A","OPT-FIN","피니셔",1,0.18,"N"],["A4-B","A4 Printer Model B","OPT-LEGACY","레거시 호환 옵션",1,0.08,"N"]]; bom.getRange("A5:G12").format = input; bom.getRange("F5:F12").format.numberFormat = "0.0%"; finish(bom,"A5:G12",{A:14,B:24,C:16,D:20,E:12,F:12,G:12});
const usage = wb.worksheets.add("평균사용량"); title(usage, "평균 사용량", "소모품·부품의 3개월, 6개월, 12개월 평균 사용량 더미 기준입니다.", "F"); usage.getRange("A4:F4").values = [["품목코드","품목명","3개월 평균","6개월 평균","12개월 평균","단위"]]; usage.getRange("A4:F4").format = header; usage.getRange("A5:F12").values = items.map((row, i) => [row[0], row[1], 0.8 + i * 0.12, 0.76 + i * 0.1, 0.72 + i * 0.08, "EA"]); usage.getRange("A5:F12").format = input; usage.getRange("C5:E12").format.numberFormat = "0.00"; finish(usage,"A5:F12",{A:16,B:24,C:14,D:14,E:14,F:10});
const actual = wb.worksheets.add("과거실적_2025"); title(actual, "2025년 과거 실적 Trend", "월별 기종 출고 실적 더미입니다. OL과 비교해 수요 검증에 사용합니다.", "D"); actual.getRange("A4:D4").values = [["실적월도","기종","출고수량","구분"]]; actual.getRange("A4:D4").format = header; actual.getRange(`A5:D${actualRows.length+4}`).values = actualRows; actual.getRange(`A5:D${actualRows.length+4}`).format = normal; finish(actual,`A5:D${actualRows.length+4}`,{A:14,B:16,C:14,D:20});
const supplier = wb.worksheets.add("Supplier조건"); title(supplier, "Supplier 조건 및 Flex Rule", "공급처별 리드타임과 발주 정책 더미입니다.", "F"); supplier.getRange("A4:F4").values = [["Supplier","공급지","Lead Time(월)","MOQ","Flex 전월","Flex 전전월"]]; supplier.getRange("A4:F4").format = header; supplier.getRange("A5:F12").values = items.map((row) => [row[6], row[7], row[8], row[9], "±20%", "±30%"]); supplier.getRange("A5:F12").format = input; finish(supplier,"A5:F12",{A:16,B:14,C:16,D:10,E:14,F:16});
const notes = wb.worksheets.add("검증메모"); title(notes, "더미 데이터 생성 규칙", "실제 업무 데이터가 제공되면 아래 기준을 실제 값으로 교체합니다.", "D"); notes.getRange("A4:D4").values = [["구분","적용 규칙","예시","실데이터 교체 대상"]]; notes.getRange("A4:D4").format = header; notes.getRange("A5:D11").values = [["기간","2025-01~2025-12 월별 생성","12개월 × 품목/기종","실제 OL·실적 월도"],["수요","계절지수와 원천별 비율 적용","SFDC 8~12%, Bulk-deal 조건부","실제 파이프라인"],["재고","기초재고와 월별 변동으로 생성","Open PO 일부 존재","WMS/ERP 재고"],["BOM","기종별 옵션 장착율 적용","Common품 포함","실제 BOM"],["MOQ","품목별 최소 발주단위 적용","기기 10~20대","구매정책"],["금액","마스터 단가 × 수량","KRW","실제 구매단가"],["주의","본 파일은 화면·로직 검증용","운영 의사결정 금지","전체 값"]]; finish(notes,"A5:D11",{A:14,B:36,C:28,D:28});
const xlsx = await SpreadsheetFile.exportXlsx(wb); await xlsx.save(`${outDir}/SCM_2025_더미데이터.xlsx`);
console.log(JSON.stringify({ output: `${outDir}/SCM_2025_더미데이터.xlsx`, demandRows: demandRows.length, monthlyRows: monthlyRows.length, inventoryRows: inventoryRows.length, actualRows: actualRows.length }));
