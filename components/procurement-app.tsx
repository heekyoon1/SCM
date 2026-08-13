"use client";

import { useMemo, useState } from "react";
import { calculatePlan } from "../lib/domain/calculate-plan";
import type { CalculationOutput } from "../lib/domain/types";
import { demoPlan, sourceSummary } from "../lib/demo-data";
import { confirmDemandSources, type DemandSourceRow, type DemandSourceType } from "../lib/domain/demand-confirmation";

type View = "dashboard" | "setup" | "demand" | "inventory" | "masters" | "calculation" | "exceptions" | "report";

const navItems: { id: View; label: string; icon: string; group?: string }[] = [
  { id: "dashboard", label: "홈 대시보드", icon: "▦", group: "WORKSPACE" },
  { id: "setup", label: "발주계획 생성", icon: "＋" },
  { id: "demand", label: "수요 입력·확정", icon: "◒" },
  { id: "inventory", label: "재고·Open PO", icon: "▤" },
  { id: "masters", label: "마스터 관리", icon: "◇", group: "DATA" },
  { id: "calculation", label: "발주량 계산", icon: "∑" },
  { id: "exceptions", label: "예외·승인", icon: "!" },
  { id: "report", label: "보고자료", icon: "▥" },
];

const money = (value: number) => new Intl.NumberFormat("ko-KR").format(value);
const categoryLabel: Record<string, string> = { device: "기기", option: "옵션", part: "부품", consumable: "소모품" };

function Status({ children, tone = "neutral" }: { children: React.ReactNode; tone?: "success" | "warning" | "danger" | "neutral" }) {
  return <span className={`status-pill ${tone}`}>{children}</span>;
}

function Card({ title, subtitle, children, action }: { title: string; subtitle?: string; children: React.ReactNode; action?: React.ReactNode }) {
  return <section className="card"><div className="card-head"><div><div className="card-title">{title}</div>{subtitle && <div className="card-subtitle">{subtitle}</div>}</div>{action}</div><div className="card-body">{children}</div></section>;
}

function Kpi({ label, value, note, icon, tone = "normal", onClick, actionLabel }: { label: string; value: string; note: string; icon: string; tone?: "normal" | "danger"; onClick?: () => void; actionLabel?: string }) {
  const interactive = Boolean(onClick);
  function activate() { onClick?.(); }
  return <div className={`kpi ${interactive ? "kpi-interactive" : ""}`} role={interactive ? "button" : undefined} tabIndex={interactive ? 0 : undefined} onClick={activate} onKeyDown={(event) => { if (interactive && (event.key === "Enter" || event.key === " ")) { event.preventDefault(); activate(); } }} title={actionLabel}><div className="kpi-top"><span>{label}</span><span className="kpi-icon">{icon}</span></div><div className={tone === "danger" ? "kpi-value text-danger" : "kpi-value"}>{value}</div><div className={note.startsWith("↑") ? "kpi-note up" : "kpi-note"}>{note}</div>{actionLabel && <div className="kpi-action">{actionLabel} →</div>}</div>;
}

function Flow({ status }: { status: string }) {
  const steps = [
    ["발주계획", "기본 정보 설정"],
    ["수요확정", "OL·SFDC·수급회의"],
    ["재고확인", "재고·Open PO 반영"],
    ["발주산출", "기기·옵션 계산"],
    ["예외검토", "Flex·MOQ 확인"],
    ["발주확정", "최종 발주량 확정"],
    ["보고자료", "금액·비교자료 출력"],
  ];
  const current = status === "작성중" ? 0 : status === "수요입력완료" ? 1 : status === "재고입력완료" ? 2 : status === "계산완료" ? 3 : status === "예외검토중" ? 4 : status === "확정" ? 5 : 6;
  return <div className="flow-card"><div className="flow">{steps.map(([step, description], index) => <div key={step} className={`flow-step ${index < current ? "done" : ""} ${index === current ? "current" : ""}`}><div className="flow-dot">{index < current ? "✓" : ""}</div><div className="flow-label">{step}</div><div className="flow-description">{description}</div></div>)}</div></div>;
}

export default function ProcurementApp() {
  const [view, setView] = useState<View>("dashboard");
  const [status, setStatus] = useState("작성중");
  const [demandConfirmed, setDemandConfirmed] = useState(false);
  const [demandSources, setDemandSources] = useState<DemandSourceRow[]>([
    { id: "ol-a3", sourceType: "OL", itemCode: "DEV-A3", model: "A3-A", kind: "device", needMonth: "2026-10", qty: 100, status: "확정", note: "영업 1팀 제출" },
    { id: "sfdc-a3", sourceType: "SFDC", itemCode: "DEV-A3", model: "A3-A", kind: "device", needMonth: "2026-10", qty: 15, status: "확정", note: "중요 Pipeline" },
    { id: "bulk-a3", sourceType: "Bulk-deal", itemCode: "DEV-A3", model: "A3-A", kind: "device", needMonth: "2026-10", qty: 10, status: "조건부", note: "사전재고 확보 여부" },
    { id: "meeting-a3", sourceType: "수급회의", itemCode: "DEV-A3", model: "A3-A", kind: "device", needMonth: "2026-10", qty: 5, status: "확정", note: "회의 조정분" },
    { id: "ol-a4", sourceType: "OL", itemCode: "DEV-A4", model: "A4-B", kind: "device", needMonth: "2026-10", qty: 85, status: "확정", note: "영업 1팀 제출" },
  ]);
  const [demandSourceTab, setDemandSourceTab] = useState<DemandSourceType>("OL");
  const [demandErrors, setDemandErrors] = useState<string[]>([]);
  const [plan, setPlan] = useState(demoPlan);
  const [inventoryConfirmed, setInventoryConfirmed] = useState(false);
  const [calculation, setCalculation] = useState<CalculationOutput | null>(null);
  const [approved, setApproved] = useState(false);
  const [adjustment, setAdjustment] = useState<Record<string, number>>({});

  const result = useMemo(() => calculation ?? calculatePlan(plan), [calculation, plan]);
  const finalRows = result.rows.map((row) => ({ ...row, finalQty: adjustment[row.itemCode] ?? row.finalQty, amount: (adjustment[row.itemCode] ?? row.finalQty) * row.unitPrice }));
  const finalTotal = finalRows.reduce((sum, row) => sum + row.amount, 0);
  const finalDevice = finalRows.filter((row) => row.category === "device").reduce((sum, row) => sum + row.amount, 0);

  function go(next: View) { setView(next); }
  function updateDemandSource(id: string, patch: Partial<DemandSourceRow>) {
    if (demandConfirmed) return;
    setDemandSources((current) => current.map((row) => row.id === id ? { ...row, ...patch } : row));
    setDemandErrors([]);
  }
  function confirmDemand() {
    const confirmation = confirmDemandSources(demandSources, new Set(plan.rules.map((rule) => rule.itemCode)), new Set(plan.demand.map((line) => line.model)), "2026-08");
    setDemandErrors(confirmation.errors);
    if (!confirmation.valid) return;
    setPlan((current) => ({ ...current, demand: confirmation.demand.map((line) => ({ ...line, priorOlQty: current.demand.find((old) => old.itemCode === line.itemCode)?.priorOlQty ?? 0, priorPriorOlQty: current.demand.find((old) => old.itemCode === line.itemCode)?.priorPriorOlQty ?? 0 })) }));
    setCalculation(null);
    setDemandConfirmed(true);
    setStatus("수요입력완료");
  }
  function confirmInventory() { setInventoryConfirmed(true); setStatus("재고입력완료"); }
  function runCalculation() { setCalculation(calculatePlan(plan)); setStatus("계산완료"); setView("calculation"); }
  function approvePlan() { setApproved(true); setStatus("확정"); }
  function downloadReport() {
    const lines = [["품목코드", "품목명", "구분", "최종발주량", "단가", "발주금액"], ...finalRows.map((row) => [row.itemCode, row.itemName, categoryLabel[row.category], String(row.finalQty), String(row.unitPrice), String(row.amount)])];
    const blob = new Blob(["\ufeff" + lines.map((line) => line.join(",")).join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob); const anchor = document.createElement("a"); anchor.href = url; anchor.download = "procurement-plan-report.csv"; anchor.click(); URL.revokeObjectURL(url); setStatus("보고자료생성");
  }

  const currentLabel = navItems.find((item) => item.id === view)?.label ?? "홈 대시보드";
  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark">SC</div><div><div className="brand-title">Procurement<br />Planning</div><div className="brand-subtitle">Monthly SCM workspace</div></div></div>
      <nav>{navItems.map((item) => <div key={item.id}>{item.group && <div className="nav-label">{item.group}</div>}<button className={`nav-item ${view === item.id ? "active" : ""}`} onClick={() => go(item.id)}><span>{item.icon}</span>{item.label}</button></div>)}</nav>
      <div className="sidebar-foot"><strong>DEMO WORKSPACE</strong><br />2026년 8월 발주계획<br /><span>로컬 프로토타입 · v0.1</span></div>
    </aside>
    <main className="main">
      <header className="topbar"><div className="crumb">SCM Workspace <span> / </span> {currentLabel}</div><div className="topbar-right"><span>마지막 저장 2026-08-13 11:52</span><div className="avatar">SC</div></div></header>
      <div className="content"><PageHead view={view} onPrimary={() => view === "dashboard" ? go("setup") : view === "calculation" ? runCalculation() : go("calculation")} />{renderView(view, { status, result, finalRows, finalTotal, finalDevice, demandConfirmed, inventoryConfirmed, approved, go, confirmDemand, confirmInventory, runCalculation, approvePlan, downloadReport, adjustment, setAdjustment, demandSources, demandSourceTab, setDemandSourceTab, updateDemandSource, demandErrors })}</div>
    </main>
  </div>;
}

function PageHead({ view, onPrimary }: { view: View; onPrimary: () => void }) {
  const meta: Record<View, { eyebrow: string; title: string; desc: string; action?: string }> = {
    dashboard: { eyebrow: "MONTHLY CONTROL TOWER", title: "발주계획 현황", desc: "수요확정부터 보고자료 생성까지, 이번 월도 업무 흐름을 한눈에 확인합니다.", action: "새 발주계획" },
    setup: { eyebrow: "PLAN SETUP", title: "발주계획 생성", desc: "계산 대상 월도와 기준정보를 설정하고 업무를 시작합니다." },
    demand: { eyebrow: "DEMAND CONFIRMATION", title: "수요 입력·확정", desc: "OL, SFDC Pipeline, Bulk-deal 및 수급회의 조정분을 확인합니다.", action: "수요 확정" },
    inventory: { eyebrow: "SUPPLY POSITION", title: "재고·Open PO", desc: "전월말 가용재고와 필요월도 내 입고 가능한 발주를 확인합니다.", action: "입력 완료" },
    masters: { eyebrow: "MASTER DATA", title: "마스터 관리", desc: "품목, BOM, 장착율, Supplier 조건과 정책을 관리합니다." },
    calculation: { eyebrow: "PURCHASE CALCULATION", title: "발주량 계산", desc: "확정수요·재고·Open PO를 기준으로 기기와 옵션 발주량을 계산합니다.", action: "계산 실행" },
    exceptions: { eyebrow: "REVIEW & APPROVAL", title: "예외 검토·승인", desc: "Flex 초과, MOQ 증가, 납기 위험을 확인하고 발주안을 확정합니다." },
    report: { eyebrow: "EXECUTIVE REPORT", title: "보고자료", desc: "사장 보고용 당월 발주금액과 비교자료를 확인합니다.", action: "CSV 다운로드" },
  };
  const data = meta[view];
  return <div className="page-head"><div><div className="eyebrow">{data.eyebrow}</div><h1>{data.title}</h1><p className="page-desc">{data.desc}</p></div>{data.action && <div className="head-actions"><button className={view === "report" ? "btn primary" : "btn primary"} onClick={onPrimary}>{data.action}</button></div>}</div>;
}

type ViewProps = { status: string; result: CalculationOutput; finalRows: CalculationOutput["rows"]; finalTotal: number; finalDevice: number; demandConfirmed: boolean; inventoryConfirmed: boolean; approved: boolean; go: (view: View) => void; confirmDemand: () => void; confirmInventory: () => void; runCalculation: () => void; approvePlan: () => void; downloadReport: () => void; adjustment: Record<string, number>; setAdjustment: React.Dispatch<React.SetStateAction<Record<string, number>>>; demandSources: DemandSourceRow[]; demandSourceTab: DemandSourceType; setDemandSourceTab: React.Dispatch<React.SetStateAction<DemandSourceType>>; updateDemandSource: (id: string, patch: Partial<DemandSourceRow>) => void; demandErrors: string[] };

function renderView(view: View, props: ViewProps) {
  switch (view) {
    case "setup": return <SetupView {...props} />;
    case "demand": return <DemandViewInteractive {...props} />;
    case "inventory": return <InventoryView {...props} />;
    case "masters": return <MastersView {...props} />;
    case "calculation": return <CalculationView {...props} />;
    case "exceptions": return <ExceptionsView {...props} />;
    case "report": return <ReportView {...props} />;
    default: return <DashboardView {...props} />;
  }
}

function DashboardView({ result, finalTotal, status, go }: ViewProps) {
  const exceptionCount = result.exceptions.length;
  return <><Flow status={status} /><div className="kpi-grid"><Kpi label="당월 총 발주금액" value={`₩${money(finalTotal)}`} note="↑ 전월 대비 산출 예정" icon="₩" onClick={() => go("report")} actionLabel="보고자료 확인" /><Kpi label="기기 발주금액" value={`₩${money(result.totals.deviceAmount)}`} note="A3/A4 Printer 포함" icon="▣" onClick={() => go("calculation")} actionLabel="기기 산출 확인" /><Kpi label="옵션·부품·소모품" value={`₩${money(result.totals.accessoryAmount)}`} note="BOM·장착율 반영" icon="◇" onClick={() => go("calculation")} actionLabel="옵션 산출 확인" /><Kpi label="검토 필요 품목" value={`${exceptionCount}건`} note="Flex / MOQ 예외" icon="!" tone="danger" onClick={() => go("exceptions")} actionLabel="예외 검토" /></div><div className="grid-2"><Card title="이번 월도 진행상태" subtitle="2026-08 기준 · 2026-10 필요월도"><div className="checklist"><div className="check-row"><div className="check-mark">✓</div><div><strong>발주계획 생성</strong><div className="muted">2026-08-001 · 계산 버전 v0.1</div></div><Status tone="success">완료</Status></div><div className="check-row"><div className="check-mark">✓</div><div><strong>수요 입력 및 수급회의 확정</strong><div className="muted">OL / SFDC / Bulk-deal / 회의조정 반영</div></div><Status tone="success">확정</Status></div><div className="check-row"><div className="check-mark pending">3</div><div><strong>재고·Open PO 입력</strong><div className="muted">전월말 재고 5개 품목 · Open PO 3건</div></div><Status tone="warning">진행중</Status></div><div className="check-row"><div className="check-mark pending">4</div><div><strong>발주량 계산 및 예외 검토</strong><div className="muted">Flex 초과 1건 · MOQ 증가 4건</div></div><Status tone="warning">대기</Status></div></div><div className="head-actions" style={{ marginTop: 18 }}><button className="btn primary" onClick={() => go("demand")}>프로세스 이어서 진행 →</button></div></Card><Card title="수요 원천별 현황" subtitle="수급회의 결과가 반영된 데모 데이터"><div className="source-list">{sourceSummary.map((source) => <div className="source-row" key={source.label}><span className="source-name">{source.label}</span><div className="source-right"><span className="source-value">{source.value}</span><Status tone={source.tone as "success" | "warning"}>{source.status}</Status></div></div>)}</div></Card></div><div className="section-band"><div><h2>발주 산출 미리보기</h2><p>확정수요와 기준정보를 기반으로 계산된 주요 품목입니다.</p></div><button className="btn" onClick={() => go("calculation")}>전체 결과 보기</button></div><Card title="Calculation snapshot"><div className="table-wrap"><table><thead><tr><th>품목코드</th><th>품목명</th><th>구분</th><th className="num">확정수요</th><th className="num">최종 발주량</th><th className="num">발주금액</th><th>상태</th></tr></thead><tbody>{result.rows.slice(0, 5).map((row) => <tr key={row.itemCode}><td><strong>{row.itemCode}</strong></td><td>{row.itemName}</td><td><span className="tag neutral">{categoryLabel[row.category]}</span></td><td className="num">{money(row.demandQty)}</td><td className="num"><strong>{money(row.finalQty)}</strong></td><td className="num">₩{money(row.amount)}</td><td>{row.exceptions.length ? <Status tone="warning">검토필요</Status> : <Status tone="success">정상</Status>}</td></tr>)}</tbody></table></div></Card></>;
}

function SetupView({ go }: ViewProps) { return <><Card title="기본 계획정보" subtitle="발주계획 ID는 저장 시 자동 생성됩니다."><div className="form-grid"><div className="field"><label>발주계획명</label><input className="editable" defaultValue="2026년 8월 기기·옵션 발주계획" /></div><div className="field"><label>기준월도</label><input className="editable" type="month" defaultValue="2026-08" /></div><div className="field"><label>발주 대상 필요월도</label><input className="editable" type="month" defaultValue="2026-10" /></div><div className="field"><label>통화</label><select className="editable" defaultValue="KRW"><option>KRW · 원화</option><option>USD · 달러</option></select></div><div className="field"><label>전월 OL 기준월도</label><input className="editable" type="month" defaultValue="2026-07" /></div><div className="field"><label>전전월 OL 기준월도</label><input className="editable" type="month" defaultValue="2026-06" /></div><div className="field"><label>계산 버전</label><input value="v0.1 · Demo" readOnly /></div><div className="field"><label>현재 상태</label><div style={{ paddingTop: 9 }}><Status tone="warning">작성중</Status></div></div></div><div className="head-actions" style={{ marginTop: 22 }}><button className="btn primary" onClick={() => go("demand")}>계획 생성하고 수요 입력 →</button></div></Card><div className="section-band"><div><h2>업무 플로우</h2><p>이번 1차 프로토타입에서 전체 흐름을 순서대로 확인할 수 있습니다.</p></div></div><Card title="월간 발주계획 처리 순서"><Flow status="작성중" /></Card></>; }

function DemandViewInteractive({ demandConfirmed, confirmDemand, go, demandSources, demandSourceTab, setDemandSourceTab, updateDemandSource, demandErrors }: ViewProps) {
  const sourceTabs: DemandSourceType[] = ["OL", "SFDC", "Bulk-deal", "과거실적", "수급회의"];
  const visibleRows = demandSources.filter((row) => row.sourceType === demandSourceTab);
  const confirmedSummary = demandSources.filter((row) => row.status === "확정").reduce((sum, row) => sum + row.qty, 0);
  return <>
    <Card title="수요 원천 입력" subtitle={demandConfirmed ? "수요가 확정되어 입력이 잠겼습니다." : "원천별 수요를 수정한 뒤 수요를 확정합니다."}>
      <div className="tabs">{sourceTabs.map((tab) => <button key={tab} className={`tab ${demandSourceTab === tab ? "active" : ""}`} onClick={() => setDemandSourceTab(tab)}>{tab}</button>)}</div>
      {demandErrors.length > 0 && <div className="alert" style={{ margin: "16px 18px" }}><span>!</span><div><strong>수요 확정을 진행할 수 없습니다.</strong>{demandErrors.map((error) => <div key={error}>{error}</div>)}</div></div>}
      <div className="metric-strip" style={{ margin: 16 }}><div className="metric"><div className="metric-label">확정 원천 행</div><div className="metric-value">{demandSources.filter((row) => row.status === "확정").length}건</div></div><div className="metric"><div className="metric-label">확정수요 합계</div><div className="metric-value">{confirmedSummary.toLocaleString("ko-KR")}대</div></div><div className="metric"><div className="metric-label">확정 상태</div><div className="metric-value" style={{ color: demandConfirmed ? "var(--green)" : "var(--orange)" }}>{demandConfirmed ? "확정완료" : "검토중"}</div></div></div>
      <div className="table-wrap"><table><thead><tr><th>원천</th><th>품목코드</th><th>기종</th><th>필요월도</th><th className="num">수량</th><th>상태</th><th>비고</th></tr></thead><tbody>{visibleRows.map((row) => <tr key={row.id}><td>{row.sourceType}</td><td><strong>{row.itemCode}</strong></td><td>{row.model}</td><td><input className="editable compact-input" type="month" value={row.needMonth} disabled={demandConfirmed} onChange={(event) => updateDemandSource(row.id, { needMonth: event.target.value })} /></td><td className="num"><input className="editable compact-number" type="number" min="0" value={row.qty} disabled={demandConfirmed} onChange={(event) => updateDemandSource(row.id, { qty: Number(event.target.value) })} /></td><td><select className="editable compact-select" value={row.status} disabled={demandConfirmed} onChange={(event) => updateDemandSource(row.id, { status: event.target.value as DemandSourceRow["status"] })}><option>확정</option><option>조건부</option><option>참고</option><option>제외</option></select></td><td>{row.note}</td></tr>)}</tbody></table></div>
      {visibleRows.length === 0 && <div className="empty-state">이 원천에는 현재 입력된 데이터가 없습니다.</div>}
    </Card>
    <div className="grid-2" style={{ marginTop: 18 }}><Card title="수요 검증 체크" subtitle="확정 전 오류를 확인합니다."><div className="checklist"><div className="check-row"><div className="check-mark">✓</div><div><strong>품목·기종 마스터 검증</strong><div className="muted">등록된 품목과 기종만 확정 대상입니다.</div></div></div><div className="check-row"><div className="check-mark">✓</div><div><strong>필요월도·수량 검증</strong><div className="muted">기준월도 이후의 월도와 0 이상 수량을 확인합니다.</div></div></div><div className="check-row"><div className={demandConfirmed ? "check-mark" : "check-mark pending"}>{demandConfirmed ? "✓" : "!"}</div><div><strong>수요 버전 잠금</strong><div className="muted">{demandConfirmed ? "v0.1 확정본이 잠겼습니다." : "확정 버튼 실행 후 잠깁니다."}</div></div></div></div></Card><Card title="수급회의 확정" subtitle="확정수요에 반영할 회의 조정분을 확인합니다."><div className="form-grid" style={{ gridTemplateColumns: "1fr 1fr" }}><div className="field"><label>회의일</label><input className="editable" type="date" defaultValue="2026-08-12" disabled={demandConfirmed} /></div><div className="field"><label>확정자</label><input className="editable" defaultValue="SCM 담당자" disabled={demandConfirmed} /></div><div className="field" style={{ gridColumn: "1 / -1" }}><label>조정사유</label><input className="editable" defaultValue="SFDC 중요 Pipeline 및 Bulk-deal 반영" disabled={demandConfirmed} /></div></div><div className="head-actions" style={{ marginTop: 18 }}><button className="btn primary" onClick={confirmDemand} disabled={demandConfirmed}>{demandConfirmed ? "수요 확정 완료 ✓" : "수요 검증 후 확정"}</button></div></Card></div>
    <div className="head-actions" style={{ marginTop: 18, justifyContent: "flex-end" }}><button className="btn" onClick={() => go("inventory")}>재고·Open PO 입력으로 →</button></div>
  </>;
}

function DemandView({ demandConfirmed, confirmDemand, go }: ViewProps) { return <><Card title="수요 원천 입력" subtitle="데모 데이터가 입력되어 있습니다. 실제 CSV 업로드는 다음 단계에서 연결합니다."><div className="tabs"><button className="tab active">OL</button><button className="tab">SFDC Pipeline</button><button className="tab">Bulk-deal</button><button className="tab">과거 실적</button><button className="tab">수급회의</button></div><div className="table-wrap"><table><thead><tr><th>원천</th><th>품목코드</th><th>기종</th><th>필요월도</th><th className="num">수량</th><th>상태</th><th>비고</th></tr></thead><tbody><tr><td>OL</td><td><strong>DEV-A3</strong></td><td>A3-A</td><td>2026-10</td><td className="num">100</td><td><Status tone="success">확정</Status></td><td className="muted">영업 1팀 제출</td></tr><tr><td>SFDC</td><td><strong>DEV-A3</strong></td><td>A3-A</td><td>2026-10</td><td className="num">15</td><td><Status tone="success">반영</Status></td><td className="muted">중요 Pipeline</td></tr><tr><td>Bulk-deal</td><td><strong>DEV-A3</strong></td><td>A3-A</td><td>2026-10</td><td className="num">10</td><td><Status tone="warning">검토</Status></td><td className="muted">사전 재고 확보 여부</td></tr><tr><td>수급회의</td><td><strong>DEV-A3</strong></td><td>A3-A</td><td>2026-10</td><td className="num">5</td><td><Status tone="success">확정</Status></td><td className="muted">회의 조정분</td></tr><tr><td>OL</td><td><strong>DEV-A4</strong></td><td>A4-B</td><td>2026-10</td><td className="num">85</td><td><Status tone="success">확정</Status></td><td className="muted">영업 1팀 제출</td></tr></tbody></table></div></Card><div className="grid-2" style={{ marginTop: 18 }}><Card title="수요 검증 체크"><div className="checklist"><div className="check-row"><div className="check-mark">✓</div><div><strong>필수 컬럼 및 코드 검증</strong><div className="muted">오류 0건 · 중복 0건</div></div></div><div className="check-row"><div className="check-mark">✓</div><div><strong>과거 Trend 비교</strong><div className="muted">A3 기기 전월 OL 대비 +38.9%</div></div></div><div className="check-row"><div className="check-mark pending">!</div><div><strong>Bulk-deal 사전재고 확보</strong><div className="muted">수급회의에서 확인 필요</div></div></div></div></Card><Card title="수급회의 확정" subtitle="수요 확정 전 조정사유를 남깁니다."><div className="form-grid" style={{ gridTemplateColumns: "1fr 1fr" }}><div className="field"><label>회의일</label><input className="editable" type="date" defaultValue="2026-08-12" /></div><div className="field"><label>확정자</label><input className="editable" defaultValue="SCM 담당자" /></div><div className="field" style={{ gridColumn: "1 / -1" }}><label>조정사유</label><input className="editable" defaultValue="SFDC 중요 Pipeline 및 Bulk-deal 반영" /></div></div><div className="head-actions" style={{ marginTop: 18 }}><button className="btn primary" onClick={confirmDemand}>{demandConfirmed ? "수요 확정 완료 ✓" : "당월 수요 확정"}</button></div></Card></div><div className="head-actions" style={{ marginTop: 18, justifyContent: "flex-end" }}><button className="btn" onClick={() => go("inventory")}>재고·Open PO 입력으로 →</button></div></>; }

function InventoryView({ inventoryConfirmed, confirmInventory, go }: ViewProps) { return <><Card title="전월말 재고" subtitle="2026-07 말 기준 · 정상 가용재고만 계산에 반영됩니다."><div className="table-wrap"><table><thead><tr><th>품목코드</th><th>품목명</th><th>재고상태</th><th>창고</th><th className="num">전월말 수량</th><th className="num">예약/보류</th><th className="num">가용재고</th></tr></thead><tbody>{[["DEV-A3","A3 Printer Model A","정상 가용","본사창고",20,0,20],["DEV-A4","A4 Printer Model B","정상 가용","본사창고",10,0,10],["OPT-TRAY","A3/A4 추가 트레이","정상 가용","옵션창고",30,0,30],["OPT-TONER","표준 토너","출고 대기","옵션창고",150,20,130],["PRT-KIT","PRT 설치 키트","정상 가용","부품창고",12,0,12]].map((row) => <tr key={row[0] as string}><td><strong>{row[0]}</strong></td><td>{row[1]}</td><td><Status tone={row[2] === "정상 가용" ? "success" : "warning"}>{row[2]}</Status></td><td>{row[3]}</td><td className="num">{row[4]}</td><td className="num">{row[5]}</td><td className="num"><strong>{row[6]}</strong></td></tr>)}</tbody></table></div></Card><Card title="Open PO" subtitle="필요월도 이전 입고 가능 PO만 가용공급에 포함됩니다." action={<button className="btn">＋ Open PO 추가</button>}><div className="table-wrap"><table><thead><tr><th>PO 번호</th><th>품목코드</th><th>Supplier</th><th className="num">미입고잔량</th><th>예상 입고월도</th><th>납기 확정</th><th>반영 여부</th></tr></thead><tbody><tr><td>PO-2607-001</td><td><strong>DEV-A3</strong></td><td>Supplier-A · 상해</td><td className="num">40</td><td>2026-10</td><td><Status tone="success">확정</Status></td><td><Status tone="success">반영</Status></td></tr><tr><td>PO-2607-002</td><td><strong>DEV-A4</strong></td><td>Supplier-B · 심천</td><td className="num">20</td><td>2026-12</td><td><Status tone="success">확정</Status></td><td><Status tone="danger">지연위험</Status></td></tr><tr><td>PO-2607-003</td><td><strong>OPT-TRAY</strong></td><td>Supplier-A · 상해</td><td className="num">40</td><td>2026-10</td><td><Status tone="warning">미확정</Status></td><td><Status tone="warning">검토</Status></td></tr></tbody></table></div></Card><div className="head-actions" style={{ marginTop: 18, justifyContent: "flex-end" }}><button className="btn primary" onClick={() => { confirmInventory(); go("calculation"); }}>{inventoryConfirmed ? "입력 완료 ✓" : "재고·Open PO 입력 완료하고 계산으로 →"}</button></div></>; }

function MastersView({ go }: ViewProps) { return <><div className="grid-2"><Card title="품목·기종 마스터" subtitle="5개 품목 · 2개 기종"><div className="metric-strip"><div className="metric"><div className="metric-label">기기</div><div className="metric-value">2종</div></div><div className="metric"><div className="metric-label">옵션/부품</div><div className="metric-value">3종</div></div><div className="metric"><div className="metric-label">검증 상태</div><div className="metric-value text-green">정상</div></div></div><div className="footer-note">품목코드, PRT 여부, Common품, 필수품 여부는 기준정보에서 관리합니다.</div></Card><Card title="BOM·장착율·평균사용량" subtitle="옵션 수요 전개 기준"><div className="table-wrap"><table><thead><tr><th>기종</th><th>옵션코드</th><th className="num">BOM수량</th><th className="num">장착율</th><th>적용</th></tr></thead><tbody><tr><td>A3-A</td><td>OPT-TRAY</td><td className="num">1</td><td className="num">65.0%</td><td><Status tone="success">정상</Status></td></tr><tr><td>A4-B</td><td>OPT-TRAY</td><td className="num">1</td><td className="num">45.0%</td><td><Status tone="success">Common</Status></td></tr><tr><td>A3-A</td><td>PRT-KIT</td><td className="num">1</td><td className="num">100.0%</td><td><Status tone="warning">필수품</Status></td></tr></tbody></table></div></Card></div><Card title="Supplier 조건·정책" subtitle="현재 계산에 적용 중인 데모값" action={<button className="btn" onClick={() => go("calculation")}>계산 결과 확인 →</button>}><div className="table-wrap"><table><thead><tr><th>Supplier</th><th>공급지</th><th>대표 품목</th><th>Lead Time</th><th>MOQ</th><th>Flex Rule</th></tr></thead><tbody><tr><td>Supplier-A</td><td>상해</td><td>DEV-A3 / OPT-TRAY</td><td>2개월</td><td>10~50</td><td>전월 ±20%</td></tr><tr><td>Supplier-B</td><td>심천</td><td>DEV-A4</td><td>2개월</td><td>20</td><td>전전월 ±30%</td></tr></tbody></table></div></Card></>; }

function CalculationView({ result, finalRows, finalTotal, runCalculation, go }: ViewProps) { return <><div className="kpi-grid"><Kpi label="기기 발주수량" value={`${money(finalRows.filter((r) => r.category === "device").reduce((s, r) => s + r.finalQty, 0))}대`} note="2개 기종" icon="▣" /><Kpi label="옵션·부품 발주수량" value={`${money(finalRows.filter((r) => r.category !== "device").reduce((s, r) => s + r.finalQty, 0))}개`} note="BOM·장착율 반영" icon="◇" /><Kpi label="총 발주금액" value={`₩${money(finalTotal)}`} note="MOQ 적용 후" icon="₩" /><Kpi label="예외 건수" value={`${result.exceptions.length}건`} note="검토 필요" icon="!" tone="danger" /></div><Card title="산출 기준" subtitle="2026-08 기준 · 2026-10 필요월도 · 수요 버전 v0.1"><div className="formula">확정수요 + 목표 기말재고 - 전월말 가용재고 - 필요월도 이전 Open PO<br />→ 순소요량 MAX(0) → MOQ 단위 CEILING → Flex Rule 예외 검토</div></Card><div className="section-band"><div><h2>발주 산출 결과</h2><p>파란색 영역은 자동 계산값입니다. 수량과 금액은 데모 기준입니다.</p></div><button className="btn primary" onClick={runCalculation}>계산 다시 실행</button></div><Card title="Calculation result" subtitle="행을 선택하면 다음 단계에서 상세 조정할 수 있습니다."><div className="table-wrap"><table><thead><tr><th>품목코드</th><th>품목명</th><th>구분</th><th className="num">확정수요</th><th className="num">가용공급</th><th className="num">순소요량</th><th className="num">MOQ</th><th className="num">최종발주량</th><th className="num">발주금액</th><th>예외</th></tr></thead><tbody>{finalRows.map((row) => <tr key={row.itemCode}><td><strong>{row.itemCode}</strong></td><td>{row.itemName}</td><td><span className="tag neutral">{categoryLabel[row.category]}</span></td><td className="num">{money(row.demandQty)}</td><td className="num">{money(row.availableSupply)}</td><td className="num">{money(row.netRequirement)}</td><td className="num">{money(row.moq)}</td><td className="num"><strong>{money(row.finalQty)}</strong></td><td className="num">₩{money(row.amount)}</td><td>{row.exceptions.map((e) => <span key={e} className={e === "Flex 초과" ? "tag danger" : "tag warning"} style={{ marginRight: 4 }}>{e}</span>)}</td></tr>)}</tbody></table></div></Card><div className="head-actions" style={{ marginTop: 18, justifyContent: "flex-end" }}><button className="btn primary" onClick={() => go("exceptions")}>예외 검토로 이동 →</button></div></>; }

function ExceptionsView({ result, finalRows, approved, approvePlan, go, adjustment, setAdjustment }: ViewProps) { const exceptions = result.rows.filter((row) => row.exceptions.length > 0); return <><div className="alert">⚠️ <div><strong>{exceptions.length}개 품목에서 검토가 필요합니다.</strong><br />Flex 초과나 MOQ 반영으로 발주량이 변동된 건의 사유를 확인한 뒤 발주안을 확정하세요.</div></div><div className="section-band"><div><h2>예외 목록</h2><p>수동 조정 시 조정 수량과 사유를 남기는 흐름을 확인할 수 있습니다.</p></div><Status tone={approved ? "success" : "warning"}>{approved ? "발주안 확정" : "승인 대기"}</Status></div><Card title="Review queue"><div className="table-wrap"><table><thead><tr><th>품목</th><th>예외</th><th>계산 발주량</th><th>조정 발주량</th><th>사유</th><th>조치</th></tr></thead><tbody>{exceptions.map((row) => <tr key={row.itemCode}><td><strong>{row.itemCode}</strong><br /><span className="muted">{row.itemName}</span></td><td>{row.exceptions.map((e) => <span key={e} className={e === "Flex 초과" ? "tag danger" : "tag warning"} style={{ marginRight: 4 }}>{e}</span>)}</td><td className="num">{money(row.finalQty)}</td><td><input className="editable" type="number" style={{ width: 95, padding: "6px 8px", border: "1px solid #e4c98e", borderRadius: 5 }} value={adjustment[row.itemCode] ?? row.finalQty} onChange={(event) => setAdjustment((current) => ({ ...current, [row.itemCode]: Number(event.target.value) }))} /></td><td><input className="editable" defaultValue={row.exceptions.includes("Flex 초과") ? "Bulk-deal 및 Pipeline 반영" : "MOQ 정책 반영"} style={{ width: 180, padding: "6px 8px", border: "1px solid #e4c98e", borderRadius: 5 }} /></td><td><Status tone={approved ? "success" : "warning"}>{approved ? "확정" : "검토"}</Status></td></tr>)}</tbody></table></div></Card><div className="head-actions" style={{ marginTop: 18, justifyContent: "flex-end" }}><button className="btn" onClick={() => go("calculation")}>계산 결과로 돌아가기</button><button className="btn success" onClick={approvePlan}>{approved ? "발주안 확정 완료 ✓" : "검토 완료 · 발주안 확정"}</button></div></>; }

function ReportView({ finalRows, finalTotal, finalDevice, approved, downloadReport }: ViewProps) { return <><div className="kpi-grid"><Kpi label="당월 총 발주금액" value={`₩${money(finalTotal)}`} note="최종 발주량 기준" icon="₩" /><Kpi label="기기 발주금액" value={`₩${money(finalDevice)}`} note="A3/A4 Printer" icon="▣" /><Kpi label="옵션·부품·소모품" value={`₩${money(finalTotal - finalDevice)}`} note="BOM·MOQ 반영" icon="◇" /><Kpi label="승인 상태" value={approved ? "확정" : "대기"} note={approved ? "보고서 생성 가능" : "승인 후 생성"} icon="✓" tone={approved ? "normal" : "danger"} /></div><div className="grid-2"><Card title="사장 보고용 요약" subtitle="2026년 8월 발주계획 · 필요월도 2026년 10월"><div className="metric-strip"><div className="metric"><div className="metric-label">전월 발주금액</div><div className="metric-value">₩0</div></div><div className="metric"><div className="metric-label">작년 동월</div><div className="metric-value">₩0</div></div><div className="metric"><div className="metric-label">OL 대비</div><div className="metric-value text-danger">검토</div></div></div><div className="section-band"><div><h2>보고 체크리스트</h2></div></div><div className="checklist"><div className="check-row"><div className="check-mark">✓</div><div>수요 확정본과 산출 기준월도 일치</div></div><div className="check-row"><div className="check-mark">✓</div><div>전월말 재고·Open PO 반영</div></div><div className="check-row"><div className={approved ? "check-mark" : "check-mark pending"}>{approved ? "✓" : "!"}</div><div>예외 검토 및 발주안 승인</div></div></div></Card><Card title="보고서 메타데이터"><div className="checklist"><div className="check-row"><span className="muted">발주계획 ID</span><strong>2026-08-001</strong></div><div className="check-row"><span className="muted">계산 버전</span><strong>v0.1 · Demo</strong></div><div className="check-row"><span className="muted">재고 기준일</span><strong>2026-07-31</strong></div><div className="check-row"><span className="muted">최종 발주량 기준</span><strong>{approved ? "승인 조정량" : "계산 발주량"}</strong></div></div></Card></div><div className="section-band"><div><h2>품목별 보고 내역</h2><p>Excel/PDF 보고서에 포함될 행입니다.</p></div><button className="btn primary" onClick={downloadReport}>Excel 보고서 다운로드</button></div><Card title="Report preview"><div className="table-wrap"><table><thead><tr><th>품목코드</th><th>품목명</th><th>구분</th><th className="num">최종 발주량</th><th className="num">단가</th><th className="num">발주금액</th></tr></thead><tbody>{finalRows.map((row) => <tr key={row.itemCode}><td><strong>{row.itemCode}</strong></td><td>{row.itemName}</td><td>{categoryLabel[row.category]}</td><td className="num">{money(row.finalQty)}</td><td className="num">₩{money(row.unitPrice)}</td><td className="num"><strong>₩{money(row.amount)}</strong></td></tr>)}</tbody><tfoot><tr><th colSpan={5} className="num">당월 총 발주금액</th><th className="num">₩{money(finalTotal)}</th></tr></tfoot></table></div></Card><div className="footer-note">* 현재 다운로드는 1차 프로토타입용 CSV입니다. 다음 단계에서 SQLite 저장 및 실제 Excel/PDF 생성으로 확장합니다.</div></>; }
