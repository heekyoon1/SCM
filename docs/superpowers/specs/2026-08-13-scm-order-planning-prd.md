# SCM 수요·재고 기반 발주관리 시스템 PRD

## 1. 문서 개요

### 1.1 목적

OL, SFDC Pipeline, Bulk-deal, 과거 실적 Trend, 수급회의 결과, 전월말 재고 및 Open PO를 하나의 흐름으로 관리하고 기기·옵션 발주량을 계산하여 보고서로 출력하는 웹 시스템의 제품 요구사항을 정의한다.

초기 버전은 로컬 컴퓨터에서 실행·검증하고, 동일한 애플리케이션을 Vercel과 Supabase에 배포한다. 실제 샘플 데이터가 제공되기 전에는 입력 구조와 데모 데이터로 전체 프로세스를 검증한다.

### 1.2 대상 사용자

- 영업: OL, SFDC Pipeline, Bulk-deal 수요 입력
- SCM: 수요 검증·확정, 재고 반영, 발주량 산출
- 구매: Supplier 조건·MOQ·Lead Time 확인 및 발주 검토
- 승인권자: 발주안 승인·반려
- 관리자: 기준정보·권한·정책 관리

## 2. 제품 목표와 범위

### 2.1 목표

1. 수요 원천자료부터 발주 보고서까지의 월간 업무 흐름을 한 시스템에서 추적한다.
2. 기기와 옵션 발주량을 동일 기준으로 재현 가능하게 계산한다.
3. BOM, 장착율, 평균사용량, Common품, 옵션 필수품, MOQ, Lead Time, Flexibility Rule을 계산에 반영한다.
4. 계산 결과와 담당자 조정·승인 이력을 보존한다.
5. Excel 중심의 초기 업무를 웹 화면과 CSV/Excel 입출력으로 전환한다.

### 2.2 MVP 포함 범위

```text
OL/SFDC/Bulk-deal/실적/수급회의 입력
  → 수요 검증 및 버전 확정
  → 전월말 재고·BO 재고·Open PO 입력
  → 기기 발주량 산출
  → BOM·장착율·평균사용량 기반 옵션 산출
  → MOQ·Lead Time·Flexibility Rule 검증
  → 예외 검토·승인
  → 발주 보고서 Excel 출력
```

### 2.3 후속 범위

- FX-LIVE API 직접 연계
- Supplier 접수·선적·통관·한국 도착·창고 입고 추적
- 입고 검수·Invoice·PO Match·지급 처리
- SFDC·ERP·WMS 실시간 API 연계
- 사장 보고용 PDF 자동 생성 및 배포
- 고급 예측 모델과 자동 안전재고 최적화

## 3. 성공 기준

- 로컬에서 로그인 후 예시 데이터로 전체 월간 프로세스를 시연한다.
- 수요 버전 확정 시 확정 당시 원천자료와 조정값이 보존된다.
- 발주 산출 결과에서 수량별 계산 근거를 확인한다.
- Flex 초과, MOQ 반올림, Lead Time 위험, 재고 부족을 표시한다.
- 기기·옵션 발주금액과 당월 총 발주금액을 자동 집계한다.
- 발주 보고서를 Excel로 다운로드한다.
- Supabase 연결과 Vercel 배포가 가능하다.

## 4. 사용자 업무 흐름

| 단계 | 사용자 행동 | 시스템 처리 | 완료 조건 |
|---|---|---|---|
| 0 | 부서별 OL 제출 | 업로드·필수값·코드 검증 | 검증 대기 데이터 생성 |
| 1 | SFDC·Bulk-deal·실적 확인 | 원천별 수요 비교 | 차이와 검토대상 표시 |
| 1 | 수급회의 조정 | 조정수량·사유·회의일 저장 | 조정값 반영 |
| 1 | 당월 수요 확정 | 버전 생성·잠금 | 확정 버전 생성 |
| 2 | 재고·Open PO 입력 | 전월말 재고·BO·입고예정 저장 | 재고 기준일 확인 |
| 3 | 기기 발주량 산출 | 필요월도·Lead Time·재고·Flex·MOQ 적용 | 기기 산출 완료 |
| 4 | 옵션 발주량 산출 | BOM·장착율·평균사용량·Common·필수품 적용 | 옵션 산출 완료 |
| 5 | 보고 및 승인 | 총액·비교·예외·차이사유 제공 | 승인 또는 반려 |
| 6 | 결과 확정 | 승인 발주안 Excel 출력 | 제출 파일 생성 |

상태는 `작성중 → 검증중 → 수요확정 → 발주산출 → 승인대기 → 승인완료/반려 → 제출파일생성`으로 관리한다. 상태 변경마다 사용자, 시각, 이전·이후 상태, 사유를 기록한다.

## 5. 기능 요구사항

### FR-01. 인증·권한

- Supabase Auth 이메일 로그인을 제공한다.
- 역할은 `영업`, `SCM`, `구매`, `승인권자`, `관리자`로 관리한다.
- 관리자는 기준정보·정책·역할을 변경할 수 있다.
- Supabase Row Level Security로 역할과 조직 범위를 벗어난 데이터 접근을 제한한다.

### FR-02. 원천데이터 입력

OL, SFDC Pipeline, Bulk-deal, 과거 실적, 수급회의 조정값을 화면 입력과 CSV 업로드로 등록한다.

검증 규칙:

- 기준월도, 필요월도, 품목코드, 수량은 필수다.
- 수량은 음수가 될 수 없다.
- 품목코드는 기준정보에 존재해야 한다.
- 동일 파일의 중복 행을 탐지한다.
- 필요월도는 기준월도보다 빠를 수 없다.
- 오류 행은 저장하되 확정 대상에서 제외하고 오류 사유를 표시한다.

### FR-03. 수요 검증·확정

- 원천별 수량, 전월·전년 동월 실적, 통합 수량을 비교한다.
- Bulk-deal에는 고객/프로젝트명, 필요월도, 수량, 사전재고 여부를 기록한다.
- 수급회의 조정값에는 회의일, 담당자, 조정 사유를 기록한다.
- 확정 시 버전 번호를 부여하고 원천자료와 조정값을 잠근다.
- 확정 후 수정은 기존 버전을 변경하지 않고 새 버전을 생성한다.

### FR-04. 재고·Open PO

전월말 재고, 예약/보류 재고, BO 옵션 재고, Open PO 수량, 예정 입고월도, 창고·상태·기준일을 관리한다.

초기 정책:

- 가용재고는 전월말 재고에서 예약·보류 재고를 제외한다.
- Open PO는 필요월도 내 입고 가능한 경우에만 가용 공급에 포함한다.
- 필요월도 이후 입고 예정이면 공급 부족·지연 위험으로 표시한다.
- 인정 조건은 정책 데이터로 변경 가능하게 만든다.

### FR-05. 기기 발주량

```text
총수요 = 확정 OL + SFDC 반영분 + Bulk-deal 반영분 + 수급회의 조정분
가용공급 = 전월말 가용재고 + 필요월도 내 입고 가능한 Open PO
순수요 = MAX(0, 총수요 + 안전재고 - 가용공급)
기본발주량 = 순수요를 발주단위로 올림
최종발주량 = Flex 검증 후 MOQ 이상으로 올림
```

PRT 여부는 품목 마스터로 관리한다. Lead Time으로 필요월도 내 조달 가능 여부를 표시한다. 안전재고 기본값은 0으로 두고 정책값으로 변경 가능하게 한다.

### FR-06. 옵션·부품·소모품 발주량

```text
기기 연동 옵션수요 = 기기 확정수요 × 장착율 × BOM수량
사용량 기반 수요 = 대상 기기/설치대수 × 선택 평균사용량(3M/6M/12M)
옵션 총수요 = 연동 옵션수요 + 사용량 기반 수요 + 독립 입력수요
옵션 순수요 = 총수요 + 필수품 보정 + 안전재고
              - 전월말 옵션 가용재고 - BO 재고 - 유효 Open PO
최종발주량 = MAX(0, 옵션 순수요)를 MOQ/발주단위로 올림
```

- 복수 기종 Common품은 품목코드 기준으로 합산 후 재고를 한 번만 차감한다.
- 옵션 필수품이 BOM에 없으면 경고 상태로 만든다.
- 장착율과 평균사용량 적용 여부는 기준정보에서 지정한다.

### FR-07. Flexibility Rule

기본값은 전월 제출 OL 대비 `-20% ~ +20%`, 전전월 제출 OL 대비 `-30% ~ +30%`다.

- 기준 OL, 비교 월도, 하한, 상한은 정책 마스터에서 설정한다.
- 초과 결과는 삭제하지 않고 `승인 필요` 상태로 표시한다.
- 초과 사유는 수급회의, SFDC, Bulk-deal, 재고부족, Lead Time 등으로 기록한다.
- 승인 전에는 제출 파일을 만들 수 없다.

### FR-08. 조정·승인

- 계산 결과 수동 조정 시 전후 수량, 조정자, 시각, 사유를 기록한다.
- Flex 초과, MOQ 변경, 필수품 부족, Lead Time 위험 건은 승인 검토 목록에 등록한다.
- 승인권자는 승인·반려·재검토 요청을 선택한다.
- 반려 사유는 필수다.

### FR-09. 보고서

Excel 보고서에는 당월 총액, 기기/옵션 금액, Supplier·공급지·품목별 수량과 금액, 전월·작년 동월 비교, OL 대비 차이, MOQ 전후 차이, 위험 목록, 기준월도·수요 버전·생성자·생성일시를 포함한다.

## 6. 화면 요구사항

### 6.1 대시보드

- 당월 총 발주금액
- 기기 발주금액
- 옵션·부품·소모품 발주금액
- 승인 필요 품목 수
- 수요 확정 상태
- 재고 부족·Lead Time 위험·Flex 초과 건수
- 최근 월도별 발주금액 추이

### 6.2 수요 입력·검증

- 원천 구분, 기준월도, 필요월도, 품목코드, 기종, 수량 입력
- CSV 업로드와 업로드 결과 요약
- 오류 행 다운로드
- OL/SFDC/Bulk-deal/실적/수급회의 필터
- 원천별·품목별·필요월도별 비교
- 수급회의 조정값과 사유 입력
- 수요 버전 생성·확정·잠금

### 6.3 재고·Open PO

- 기준월도와 창고 선택
- 전월말 재고, 예약/보류, BO 옵션 재고 입력
- Open PO 번호, 수량, 예정 입고월도, Supplier 입력
- 필요월도 내 입고 가능 여부 자동 판정
- 가용 공급과 위험 사유 표시

### 6.4 기준정보

- 품목·기종·PRT·Common·필수품
- BOM 수량과 옵션 관계
- 장착율과 3M/6M/12M 평균사용량
- Supplier·공급지·도착지·Lead Time
- MOQ·발주단위·단가·통화·환율
- Flex Rule·안전재고·Open PO 인정 조건

### 6.5 발주 산출·예외 검토

- 산출 대상 수요 버전과 재고 기준 선택
- 기기와 옵션 결과를 품목 행으로 표시
- 수요·재고·Open PO·MOQ·단가·금액·필요월도 표시
- 산식 상세 보기
- Flex 초과, MOQ 증가, 필수품 누락, Lead Time 위험 필터
- 수동 조정 및 조정 사유 입력
- 산출 결과 저장과 재실행

### 6.6 승인·보고

- 승인 필요 건만 별도 조회
- 승인·반려·재검토 요청
- 반려 사유 입력
- 당월 총액과 전월·작년 동월 비교
- Excel 보고서 다운로드
- 보고서 생성 기준과 버전 표시

## 7. 데이터 모델

| 테이블 | 핵심 컬럼 | 목적 |
|---|---|---|
| `profiles` | id, name, role, department | 사용자·권한 |
| `planning_cycles` | id, planning_month, stock_month, status | 월간 작업 단위 |
| `demand_sources` | cycle_id, source_type, item_code, need_month, qty, source_ref | 원천 수요 |
| `demand_adjustments` | cycle_id, item_code, qty, reason, meeting_date | 수급회의 조정 |
| `demand_versions` | cycle_id, version_no, status, confirmed_by | 수요 확정 버전 |
| `demand_version_lines` | version_id, item_code, need_month, final_qty | 확정 수요 |
| `inventory_snapshots` | cycle_id, item_code, warehouse, ending_qty, reserved_qty, held_qty, bo_qty | 전월말 재고 |
| `open_purchase_orders` | cycle_id, item_code, po_no, qty, eta_month, supplier_id | Open PO |
| `items` | code, name, item_type, model, is_prt, is_common, is_mandatory | 품목 마스터 |
| `bom_lines` | model, item_code, bom_qty, attachment_rate, mandatory, common_item | BOM·장착율 |
| `usage_rates` | item_code, period_3m, period_6m, period_12m, active_period | 평균사용량 |
| `suppliers` | id, name, origin, destination, interface_type | Supplier |
| `supplier_item_rules` | supplier_id, item_code, lead_time_months, moq, order_unit, unit_price, currency | 공급 조건 |
| `planning_policies` | policy_key, policy_value, effective_from | 정책 버전 |
| `purchase_calculations` | cycle_id, version_id, item_code, need_month, calculated_qty, final_qty, amount, status | 발주 산출 |
| `purchase_adjustments` | calculation_id, before_qty, after_qty, reason, adjusted_by | 수동 조정 |
| `approvals` | calculation_batch_id, status, approver_id, comment | 승인 |
| `audit_logs` | actor_id, entity_type, entity_id, action, before_json, after_json | 변경 이력 |

금액은 원통화와 원화 환산 금액을 모두 보존한다. 삭제 대신 비활성 상태로 관리한다.

## 8. 기술 아키텍처

```text
Next.js App Router + TypeScript
        ↓
Server Actions / Route Handlers
        ↓
Domain Services
  ├─ demand service
  ├─ inventory service
  ├─ purchase calculation service
  ├─ approval service
  └─ report service
        ↓
Supabase PostgreSQL + Auth + Storage
        ↓
Vercel
```

권장 프로젝트 구조:

```text
app/(auth)/login
app/dashboard
app/demand
app/inventory
app/masters
app/calculations
app/approvals
app/reports
components/data-table
components/forms
components/kpi-cards
lib/supabase
lib/domain/demand
lib/domain/inventory
lib/domain/purchasing
lib/domain/approval
lib/validations
supabase/migrations
supabase/seed.sql
tests/unit
tests/integration
```

계산 서비스는 UI와 분리한다. 계산 함수는 확정 수요, 재고, Open PO, BOM, 공급조건, 정책을 입력으로 받아 계산 행·경고·요약을 반환하며, 같은 입력에 항상 같은 결과를 반환해야 한다.

## 9. 로컬 실행 및 배포

### 9.1 로컬

```bash
npm install
npm run db:migrate
npm run db:seed
npm run dev
```

로컬 확인 주소는 `http://localhost:3000`으로 한다. `.env.local`에는 Supabase URL과 anon key를 설정한다.

실제 샘플 데이터 전에는 데모 데이터로 기기 2종, 옵션·부품 4종, BOM, 장착율, 평균사용량, OL/SFDC/Bulk-deal, 재고, Open PO, MOQ, Lead Time, Flex 초과 1건을 제공한다.

### 9.2 환경

- `local`: 개발자 로컬·데모 데이터
- `staging`: 사용자 검증·테스트 데이터
- `production`: 실제 운영·승인 데이터

Vercel 환경변수는 환경별 Supabase URL과 key를 분리한다. Preview 배포는 staging을 사용하고 Production은 승인된 브랜치에서 배포한다. Supabase 스키마는 migration 파일로 관리하며 모든 업무 테이블에 RLS를 적용한다.

## 10. 예외·오류 처리

| 상황 | 시스템 처리 |
|---|---|
| 품목코드 미등록 | 오류 행 표시, 발주 산출 제외 |
| BOM 미등록 | 옵션 자동 산출 경고 |
| 기준일 불일치 | 계산 실행 차단 |
| Open PO 지연 | 가용 공급 제외 또는 지연 위험 표시 |
| Flex 초과 | 승인 필요 상태, 차이사유 필수 |
| MOQ 반올림 | 증가 수량·금액 표시 |
| 필수품 부족 | 경고 상태, 승인 검토 등록 |
| 중복 업로드 | 중복 행 표시, 중복 확정 방지 |
| 확정 수요 수정 | 새 버전 생성 |
| 승인 반려 | 사유 필수, 제출 파일 생성 차단 |

## 11. 비기능 요구사항

- 데스크톱 우선, 최소 1280px 폭에서 주요 표를 사용할 수 있어야 한다.
- 목록은 검색·필터·정렬·페이지네이션을 제공한다.
- 계산 실행 중 진행 상태를 표시하고 중복 실행을 막는다.
- 동일 수요 버전·재고 기준·정책 버전으로 계산 결과를 재현할 수 있어야 한다.
- 서버 입력은 스키마 검증을 통과해야 한다.
- 파일 업로드는 확장자·크기·컬럼 구조를 검증하고 원본 메타데이터를 보존한다.
- 오류 메시지는 행·필드·원인을 포함한다.
- 변경·승인·반려·조정 이력을 저장한다.

## 12. 테스트 요구사항

### 12.1 계산 테스트

- 재고가 수요보다 많으면 발주량이 0인지 확인한다.
- Open PO가 필요월도 내 입고일 때만 가용 공급에 포함되는지 확인한다.
- BOM 수량과 장착율이 옵션 수요에 반영되는지 확인한다.
- Common품이 복수 기종에서 합산되고 재고가 중복 차감되지 않는지 확인한다.
- 필수 옵션 누락이 경고인지 확인한다.
- MOQ와 발주단위 반올림이 적용되는지 확인한다.
- Flex 초과가 승인 필요 상태가 되는지 확인한다.
- 단가·환율·수량 합계가 보고서와 일치하는지 확인한다.

### 12.2 화면 테스트

- 역할별 메뉴와 데이터 접근 제한
- CSV 업로드 오류 표시
- 수요 확정 후 수정 차단·새 버전 생성
- 발주 산출 및 예외 필터
- 승인·반려·사유 입력
- Excel 보고서 다운로드

## 13. 개발 단계 및 인수 기준

### Phase 1: 로컬 골격

Next.js 프로젝트, Supabase 연결, 로그인·역할, 공통 레이아웃, 데모 seed를 만든다.

### Phase 2: 수요·재고

원천 입력·CSV 업로드, 검증, 수급회의 조정, 수요 확정, 재고·Open PO 입력을 만든다.

### Phase 3: 발주 계산

기기 계산, 옵션 BOM 전개, MOQ·Lead Time·Flex Rule, 산출 결과와 예외 화면을 만든다.

### Phase 4: 승인·보고

수동 조정, 승인·반려, Excel 보고서, 변경 이력을 만든다.

### Phase 5: 배포 준비

통합 테스트, staging 배포, 사용자 검증, production 배포를 진행한다.

MVP 인수 기준:

1. 사용자가 로컬에서 로그인하고 데모 월도 작업을 생성한다.
2. 원천 수요를 입력·업로드하고 오류 행을 식별한다.
3. SCM 담당자가 수요 버전을 확정한다.
4. 전월말 재고와 Open PO를 입력한다.
5. 기기·옵션 발주량이 수요·재고·BOM·장착율·MOQ·Lead Time 기준으로 계산된다.
6. Flex 초과·재고 부족·필수품 누락·Lead Time 위험이 표시된다.
7. 승인권자가 발주안을 승인 또는 반려한다.
8. 승인된 결과의 당월 총 발주금액과 비교표를 확인한다.
9. Excel 보고서를 다운로드한다.
10. 계산 결과·승인·수정 이력이 저장되고 보고서 합계와 일치한다.

## 14. 초기 확정 정책

- MVP는 수요 확정부터 발주 보고서 출력까지다.
- 실제 SFDC·ERP·WMS·FX-LIVE API 연계는 후속 범위다.
- 원천 입력은 화면 입력과 CSV 업로드로 시작한다.
- 수요 확정과 승인 데이터는 버전·이력 기반으로 보존한다.
- 전월 Flex는 ±20%, 전전월 Flex는 ±30%를 기본값으로 한다.
- Open PO는 필요월도 내 입고 가능한 경우에만 가용 공급으로 계산한다.
- 안전재고 기본값은 0이며 정책 데이터로 변경 가능하다.
- 승인 전 Flex 초과 발주안은 제출 파일을 만들 수 없다.
- 초기 보고서 형식은 Excel이며 PDF는 후속 범위다.
