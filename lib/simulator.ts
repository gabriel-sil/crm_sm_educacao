import { seedProducts } from "./data.ts";
import type { Account, Opportunity, OpportunityCoreMatrix, OpportunityCoreRow, OpportunityProduct } from "./data.ts";

export type SimulationSaleModel = "B2B" | "B2B2C";
export type SimulationSegment = "Educação Infantil" | "Ensino Fundamental I" | "Ensino Fundamental II" | "Ensino Médio";
export type CoreSegment = "Educação Infantil" | "Fundamental Anos Iniciais" | "Fundamental Anos Finais" | "Ensino Médio";
export type SimulationRole = "Consultor" | "Gerente Regional" | "Gerente Nacional" | "Diretoria" | "Administrador";
export type DiscountOrigin = "inherited" | "manual";

export type SimulationSeriesRow = { id: string; segment: CoreSegment; grade: string; students: number; coreProductId: string; disciplines: number; discounts: number[]; complementaryProductIds: string[]; complementaryDiscounts: Record<string, number>; complementaryDiscountOrigins: Record<string, DiscountOrigin> };
export type EcommerceSeriesConfig = { sellingPrice?: number; markup?: number; ecommerceRate: number; lastEdited: "price" | "markup" };
export type SimulationForm = { saleModel: SimulationSaleModel; years: number; installments: number; competitor: string; dealType: "Nova escola" | "Renovação" | "Expansão de contrato" | "Recuperação de cliente" | "Migração de solução" | "Venda complementar" | "Campanha específica anual"; exitWindow: string; seriesRows: SimulationSeriesRow[]; sponsorshipByYear: number[]; sponsorshipPaymentDates: string[]; freightDiscountsByYear: number[]; bonusBySeries: Record<string, { quantity: number }>; ecommerceBySeries: Record<string, EcommerceSeriesConfig>; observations: string };
export type CommercialProductConfig = { id: string; name: string; category: "core" | "complementary"; price: number; unitCost: number; availableSegments: CoreSegment[]; usageCurve: number; active: boolean };
export type ApprovalTier = { role: SimulationRole; maxDiscount: number | null; enabled: boolean };
export type CommercialParameters = { version: number; campaignYear: number; products: Record<string, CommercialProductConfig>; freightBaseRate: number; defaultEcommerceRate: number; lossRate: number; gaRate: number; taxRate: number; minimumMargin: number; attentionMargin: number; approvalTiers: ApprovalTier[] };

export type SimulationYearTotals = { year: number; grossRevenue: number; discounts: number; negotiatedRevenue: number; sponsorship: number; bonus: number; freightBase: number; freightRate: number; freight: number; ecommerceRevenue: number; ecommerceCost: number; ecommerceBase: number; ecommerceMarkupGain: number; graphicCost: number; losses: number; ga: number; netRevenue: number; ebitda: number; taxes: number; contribution: number; margin: number };
export type SimulationPolicy = { weightedDiscount: number; requiredRole: SimulationRole; approvalRequired: boolean; policyIncomplete: boolean; health: "Saudável" | "Atenção" | "Fora da política"; reason: string };
export type SimulationTotals = { years: SimulationYearTotals[]; grossRevenue: number; discounts: number; negotiatedRevenue: number; sponsorship: number; bonus: number; freight: number; ecommerceRevenue: number; ecommerce: number; ecommerceBase: number; ecommerceMarkupGain: number; ecommerceAverageMarkup: number; cost: number; losses: number; ga: number; netRevenue: number; ebitda: number; taxes: number; contribution: number; margin: number; ticketPerStudent: number; approvalRequired: boolean; policy: SimulationPolicy; impacts: Array<{ label: string; value: number }> };
export type SimulationRecord = { id: string; opportunityId: string; accountId: string; name: string; status: "Rascunho" | "Cenário salvo" | "Aguardando aprovação" | "Aprovado" | "Proposta gerada" | "Recusado"; createdAt: string; updatedAt: string; form: SimulationForm; totals?: SimulationTotals; parametersVersion?: number; parametersSnapshot?: CommercialParameters; auditStatus?: "Completo" | "Parâmetros históricos indisponíveis" };
export type ApprovalEvent = { type: "Solicitada" | "Comentada" | "Aprovada" | "Recusada" | "Core sincronizada"; author: SimulationRole; text?: string; createdAt: string };
export type SimulationApproval = { id: string; simulationId: string; opportunityId: string; requestedBy: SimulationRole; requiredRole: SimulationRole; status: "Pendente" | "Aprovada" | "Recusada"; justification: string; comments: Array<{ author: SimulationRole; text: string; createdAt: string }>; events: ApprovalEvent[]; createdAt: string; decidedAt?: string };
export type ProposalPublicContent = { schoolName: string; products: Array<{ name: string; segment: string; quantity: number; value: number; discount: number }>; negotiatedValue: number; years: number; installments: number; observations: string; generatedAt: string };
export type GeneratedProposal = { id: string; simulationId: string; opportunityId: string; version: number; status: "Rascunho" | "Enviada" | "Aceita" | "Ajuste solicitado" | "Recusada"; createdAt: string; customerSummary: { schoolName: string; value: number; years: number; products: string[]; installments: number; observations: string }; publicContent: ProposalPublicContent };

export const simulationSegments: SimulationSegment[] = ["Educação Infantil", "Ensino Fundamental I", "Ensino Fundamental II", "Ensino Médio"];
export const coreGradeDefinitions: [CoreSegment, string][] = [["Educação Infantil", "2 anos"], ["Educação Infantil", "3 anos"], ["Educação Infantil", "4 anos"], ["Educação Infantil", "5 anos"], ["Fundamental Anos Iniciais", "1º ano"], ["Fundamental Anos Iniciais", "2º ano"], ["Fundamental Anos Iniciais", "3º ano"], ["Fundamental Anos Iniciais", "4º ano"], ["Fundamental Anos Iniciais", "5º ano"], ["Fundamental Anos Finais", "6º ano"], ["Fundamental Anos Finais", "7º ano"], ["Fundamental Anos Finais", "8º ano"], ["Fundamental Anos Finais", "9º ano"], ["Ensino Médio", "1ª série EM"], ["Ensino Médio", "2ª série EM"], ["Ensino Médio", "3ª série EM"]];

const coreIds = new Set(["educamos", "ecos", "ecos-campus", "livros"]);
const availability: Record<string, CoreSegment[]> = { educamos: ["Educação Infantil", "Fundamental Anos Iniciais", "Fundamental Anos Finais", "Ensino Médio"], ecos: ["Fundamental Anos Iniciais", "Fundamental Anos Finais"], "ecos-campus": ["Fundamental Anos Iniciais", "Fundamental Anos Finais", "Ensino Médio"], livros: ["Educação Infantil", "Fundamental Anos Iniciais", "Fundamental Anos Finais", "Ensino Médio"], udp: ["Fundamental Anos Iniciais", "Fundamental Anos Finais", "Ensino Médio"], "sentir-pensar": ["Educação Infantil", "Fundamental Anos Iniciais", "Fundamental Anos Finais", "Ensino Médio"], "valorizar-cuidar": ["Fundamental Anos Iniciais", "Fundamental Anos Finais", "Ensino Médio"], semear: ["Educação Infantil", "Fundamental Anos Iniciais"], caminhar: ["Fundamental Anos Iniciais"], construir: ["Fundamental Anos Finais"], "educamos-ingles": ["Educação Infantil", "Fundamental Anos Iniciais"], "educamos-filosofia": ["Fundamental Anos Finais", "Ensino Médio"], "ecos-espanhol": ["Fundamental Anos Finais"], "ecos-filosofia": ["Fundamental Anos Finais"], "ecos-ingles": ["Fundamental Anos Iniciais", "Fundamental Anos Finais"], literatura: ["Educação Infantil", "Fundamental Anos Iniciais", "Fundamental Anos Finais", "Ensino Médio"] };
const prices: Record<string, number> = { educamos: 1420, ecos: 1320, "ecos-campus": 1180, livros: 780, udp: 260, "sentir-pensar": 180, "valorizar-cuidar": 180, semear: 220, caminhar: 220, construir: 220, "educamos-ingles": 310, "educamos-filosofia": 220, "ecos-espanhol": 260, "ecos-filosofia": 220, "ecos-ingles": 310, literatura: 175 };

export const coreProductAvailability = Object.fromEntries(Object.entries(availability).filter(([id]) => coreIds.has(id))) as Record<string, CoreSegment[]>;
export const complementaryProductAvailability = Object.fromEntries(Object.entries(availability).filter(([id]) => !coreIds.has(id))) as Record<string, CoreSegment[]>;
export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, Number.isFinite(value) ? value : min));
export const asMoney = (value: number) => Math.round(value * 100) / 100;

export function defaultCommercialParameters(): CommercialParameters {
  const products = Object.fromEntries(seedProducts.map(product => { const category: CommercialProductConfig["category"] = coreIds.has(product.id) ? "core" : "complementary"; const price = prices[product.id] ?? 0; return [product.id, { id: product.id, name: product.name, category, price, unitCost: asMoney(price * (category === "core" ? .52 : .36)), availableSegments: availability[product.id] ?? [], usageCurve: 1, active: product.status === "Ativo" }]; })) as Record<string, CommercialProductConfig>;
  return { version: 1, campaignYear: 2026, products, freightBaseRate: .05, defaultEcommerceRate: .10, lossRate: 0, gaRate: .105, taxRate: 0, minimumMargin: .28, attentionMargin: .28, approvalTiers: [{ role: "Consultor", maxDiscount: .25, enabled: true }, { role: "Gerente Regional", maxDiscount: null, enabled: false }, { role: "Gerente Nacional", maxDiscount: null, enabled: false }, { role: "Diretoria", maxDiscount: null, enabled: true }] };
}

const gradesBySegment: Record<CoreSegment, [CoreSegment, string][]> = coreGradeDefinitions.reduce((groups, item) => ({ ...groups, [item[0]]: [...(groups[item[0]] ?? []), item] }), {} as Record<CoreSegment, [CoreSegment, string][]>);
const toCoreSegment = (segment: SimulationSegment): CoreSegment => segment === "Ensino Fundamental I" ? "Fundamental Anos Iniciais" : segment === "Ensino Fundamental II" ? "Fundamental Anos Finais" : segment;
const fromCoreSegment = (segment: CoreSegment): SimulationSegment => segment === "Fundamental Anos Iniciais" ? "Ensino Fundamental I" : segment === "Fundamental Anos Finais" ? "Ensino Fundamental II" : segment;

export function distributeStudents(students: number, count: number) { const safe = Math.max(0, Math.round(students)); const base = Math.floor(safe / count); let remainder = safe - base * count; return Array.from({ length: count }, () => base + (remainder-- > 0 ? 1 : 0)); }
export function createSeriesRows(students: Partial<Record<SimulationSegment, number>> = {}, years = 3): SimulationSeriesRow[] { const normalizedYears = clamp(Math.round(years), 1, 10); return (Object.keys(gradesBySegment) as CoreSegment[]).flatMap(segment => { const grades = gradesBySegment[segment]; const quantities = distributeStudents(students[fromCoreSegment(segment)] ?? 0, grades.length); return grades.map(([, grade], index) => ({ id: `series-${coreGradeDefinitions.findIndex(item => item[1] === grade)}`, segment, grade, students: quantities[index], coreProductId: "", disciplines: 1, discounts: Array.from({ length: normalizedYears }, () => 0), complementaryProductIds: [], complementaryDiscounts: {}, complementaryDiscountOrigins: {} })); }); }
export const schoolStudentTotals = (account?: Account): Partial<Record<SimulationSegment, number>> => ({ "Educação Infantil": account?.earlyChildhoodStudents ?? 0, "Ensino Fundamental I": account?.elementaryOneStudents ?? 0, "Ensino Fundamental II": account?.elementaryTwoStudents ?? 0, "Ensino Médio": account?.highSchoolStudents ?? 0 });
export function studentsBySegment(rows: SimulationSeriesRow[]): Record<SimulationSegment, number> { return simulationSegments.reduce((total, segment) => ({ ...total, [segment]: rows.filter(row => fromCoreSegment(row.segment) === segment).reduce((sum, row) => sum + row.students, 0) }), {} as Record<SimulationSegment, number>); }
export function defaultSimulationForm(students: Partial<Record<SimulationSegment, number>> = {}, commercial: Partial<Pick<SimulationForm, "competitor" | "dealType" | "years" | "exitWindow">> = {}): SimulationForm { const years = clamp(Math.round(commercial.years ?? 3), 1, 10); return { saleModel: "B2B", years, installments: 3, competitor: commercial.competitor ?? "", dealType: commercial.dealType ?? "Nova escola", exitWindow: commercial.exitWindow ?? "Após 2 anos", seriesRows: createSeriesRows(students, years), sponsorshipByYear: Array.from({ length: years }, () => 0), sponsorshipPaymentDates: Array.from({ length: years }, () => ""), freightDiscountsByYear: Array.from({ length: years }, () => 0), bonusBySeries: {}, ecommerceBySeries: {}, observations: "" }; }
export function normalizeForm(input: SimulationForm): SimulationForm { const years = clamp(Math.round(input.years), 1, 10); const annual = <T,>(values: T[], fallback: T) => Array.from({ length: years }, (_, index) => values[index] ?? fallback); const rows = input.seriesRows.map(row => ({ ...row, students: Math.max(0, Math.round(row.students)), disciplines: Math.max(1, Math.round(row.disciplines || 1)), discounts: annual(row.discounts, 0).map(value => clamp(value, 0, 70)), complementaryProductIds: [...new Set(row.complementaryProductIds)], complementaryDiscounts: Object.fromEntries(Object.entries(row.complementaryDiscounts).map(([id, value]) => [id, clamp(value, 0, 70)])), complementaryDiscountOrigins: { ...row.complementaryDiscountOrigins } })); return { ...input, years, seriesRows: rows, sponsorshipByYear: annual(input.sponsorshipByYear, 0).map(value => Math.max(0, value || 0)), sponsorshipPaymentDates: annual(input.sponsorshipPaymentDates, ""), freightDiscountsByYear: annual(input.freightDiscountsByYear, 0).map(value => clamp(value, 0, 100)), ecommerceBySeries: Object.fromEntries(Object.entries(input.ecommerceBySeries).map(([id, value]) => [id, { ...value, ecommerceRate: clamp(value.ecommerceRate, 0, 100) }])) }; }
export function synchronizeInheritedComplementaries(row: SimulationSeriesRow, previousCoreDiscount: number, nextCoreDiscount: number): SimulationSeriesRow { const complementaryDiscounts = { ...row.complementaryDiscounts }; row.complementaryProductIds.forEach(id => { if ((row.complementaryDiscountOrigins[id] ?? "inherited") === "inherited" && complementaryDiscounts[id] === previousCoreDiscount) complementaryDiscounts[id] = nextCoreDiscount; }); return { ...row, complementaryDiscounts }; }

const CORE_MATRIX_YEARS = 10;
const toOpportunityCoreRow = (row: Pick<SimulationSeriesRow, "id" | "segment" | "grade" | "students" | "coreProductId" | "disciplines" | "discounts">): OpportunityCoreRow => ({ id: row.id, segment: row.segment, grade: row.grade, students: row.students, coreProductId: row.coreProductId, disciplines: row.disciplines, discounts: [...row.discounts] });

export function normalizeOpportunityCoreRows(input: OpportunityCoreRow[], parameters = defaultCommercialParameters()): OpportunityCoreRow[] {
  const canonical = createSeriesRows({}, CORE_MATRIX_YEARS);
  return canonical.map(defaultRow => {
    const candidate = input.find(row => row.id === defaultRow.id) ?? input.find(row => row.grade === defaultRow.grade);
    if (!candidate) return toOpportunityCoreRow(defaultRow);
    const product = candidate.coreProductId ? parameters.products[candidate.coreProductId] : undefined;
    const coreProductId = product?.category === "core" && product.active && product.availableSegments.includes(defaultRow.segment) ? product.id : "";
    return {
      id: defaultRow.id,
      segment: defaultRow.segment,
      grade: defaultRow.grade,
      students: Math.max(0, Math.round(candidate.students || 0)),
      coreProductId,
      disciplines: Math.max(1, Math.round(candidate.disciplines || 1)),
      discounts: Array.from({ length: CORE_MATRIX_YEARS }, (_, year) => clamp(candidate.discounts?.[year] ?? 0, 0, 70)),
    };
  });
}

export function opportunityCoreRowsFromForm(form: SimulationForm, previous: OpportunityCoreRow[] = [], parameters = defaultCommercialParameters()): OpportunityCoreRow[] {
  const base = normalizeOpportunityCoreRows(previous, parameters);
  const rows = base.map(baseRow => {
    const source = form.seriesRows.find(row => row.id === baseRow.id) ?? form.seriesRows.find(row => row.grade === baseRow.grade);
    if (!source) return baseRow;
    return {
      ...baseRow,
      students: source.students,
      coreProductId: source.coreProductId,
      disciplines: source.disciplines,
      discounts: Array.from({ length: CORE_MATRIX_YEARS }, (_, year) => year < form.years ? source.discounts[year] ?? 0 : baseRow.discounts[year] ?? 0),
    };
  });
  return normalizeOpportunityCoreRows(rows, parameters);
}

export function applyOpportunityCoreRows(form: SimulationForm, sharedRows: OpportunityCoreRow[]): SimulationForm {
  const byId = new Map(sharedRows.map(row => [row.id, row]));
  const byGrade = new Map(sharedRows.map(row => [row.grade, row]));
  const seriesRows = form.seriesRows.map(row => {
    const shared = byId.get(row.id) ?? byGrade.get(row.grade);
    if (!shared) return row;
    const previousCoreDiscount = row.discounts[0] ?? 0;
    const discounts = Array.from({ length: form.years }, (_, year) => clamp(shared.discounts[year] ?? 0, 0, 70));
    const next = { ...row, students: shared.students, coreProductId: shared.coreProductId, disciplines: shared.disciplines, discounts };
    return synchronizeInheritedComplementaries(next, previousCoreDiscount, discounts[0] ?? 0);
  });
  return normalizeForm({ ...form, seriesRows });
}

export function createInitialOpportunityCoreMatrix(opportunity: Opportunity, account: Account | undefined, simulations: SimulationRecord[], parameters = defaultCommercialParameters(), createdAt = new Date().toISOString()): OpportunityCoreMatrix {
  if (opportunity.coreMatrix) return { ...opportunity.coreMatrix, rows: normalizeOpportunityCoreRows(opportunity.coreMatrix.rows, parameters) };
  const latest = [...simulations].sort((left, right) => new Date(right.updatedAt).getTime() - new Date(left.updatedAt).getTime())[0];
  if (latest) return { rows: opportunityCoreRowsFromForm(latest.form, [], parameters), updatedAt: latest.updatedAt, source: "migration" };
  const rows = createSeriesRows(schoolStudentTotals(account), CORE_MATRIX_YEARS).map(toOpportunityCoreRow);
  opportunity.products.forEach(item => {
    const product = parameters.products[item.productId];
    const row = rows.find(candidate => candidate.grade === item.segment);
    if (!row || product?.category !== "core" || !product.active || !product.availableSegments.includes(row.segment)) return;
    row.coreProductId = product.id;
    row.discounts[0] = clamp(item.discount, 0, 70);
  });
  return { rows: normalizeOpportunityCoreRows(rows, parameters), updatedAt: createdAt, source: "migration" };
}
export function sanitizeRows(rows: SimulationSeriesRow[], parameters: CommercialParameters): SimulationSeriesRow[] { return rows.map(row => { const available = (id: string) => Boolean(parameters.products[id]?.active && parameters.products[id]?.availableSegments.includes(row.segment)); const coreProductId = row.coreProductId && available(row.coreProductId) ? row.coreProductId : ""; const complementaryProductIds = row.complementaryProductIds.filter(available); return { ...row, coreProductId, complementaryProductIds, complementaryDiscounts: Object.fromEntries(Object.entries(row.complementaryDiscounts).filter(([id]) => complementaryProductIds.includes(id))), complementaryDiscountOrigins: Object.fromEntries(Object.entries(row.complementaryDiscountOrigins).filter(([id]) => complementaryProductIds.includes(id))) }; }); }

type ItemTotals = { gross: number; discount: number; net: number; graphicCost: number };
const itemTotals = (product: CommercialProductConfig, row: SimulationSeriesRow, discountPercent: number, bonusQuantity: number): ItemTotals => { const multiplier = product.id === "livros" ? Math.max(1, row.disciplines) : 1; const gross = product.price * row.students * multiplier; const discount = gross * clamp(discountPercent, 0, 70) / 100; return { gross, discount, net: gross - discount, graphicCost: product.unitCost * (row.students + bonusQuantity) * multiplier * product.usageCurve }; };
export function resolveEcommerce(config: EcommerceSeriesConfig | undefined, basePerStudent: number, defaultRate = 10) { const safeBase = Math.max(0, basePerStudent); const lastEdited = config?.lastEdited ?? "markup"; const rate = clamp(config?.ecommerceRate ?? defaultRate, 0, 100); if (!safeBase) return { sellingPrice: 0, markup: 0, ecommerceRate: rate, lastEdited }; if (lastEdited === "price" && config?.sellingPrice !== undefined) { const sellingPrice = Math.max(0, config.sellingPrice); return { sellingPrice, markup: ((sellingPrice / safeBase) - 1) * 100, ecommerceRate: rate, lastEdited }; } const markup = config?.markup ?? 0; return { sellingPrice: safeBase * (1 + markup / 100), markup, ecommerceRate: rate, lastEdited }; }
export function sanitizeCommercialParameters(input: CommercialParameters): CommercialParameters { const base = defaultCommercialParameters(); const approvalTiers = base.approvalTiers.map(defaultTier => { const tier = input.approvalTiers.find(item => item.role === defaultTier.role) ?? defaultTier; return { ...tier, maxDiscount: tier.maxDiscount === null ? null : clamp(tier.maxDiscount, 0, .70) }; }); return { ...input, defaultEcommerceRate: clamp(input.defaultEcommerceRate ?? base.defaultEcommerceRate, 0, 1), freightBaseRate: clamp(input.freightBaseRate, 0, 1), lossRate: clamp(input.lossRate, 0, 1), gaRate: clamp(input.gaRate, 0, 1), taxRate: clamp(input.taxRate, 0, 1), minimumMargin: clamp(input.minimumMargin, -1, 1), attentionMargin: clamp(input.attentionMargin, -1, 1), approvalTiers }; }
export function evaluatePolicy(weightedDiscount: number, margin: number, parameters: CommercialParameters): SimulationPolicy { if (margin < parameters.minimumMargin) return { weightedDiscount, requiredRole: "Diretoria", approvalRequired: true, policyIncomplete: false, health: "Fora da política", reason: "Margem abaixo do mínimo configurado." }; const matching = parameters.approvalTiers.find(tier => tier.enabled && tier.maxDiscount !== null && weightedDiscount <= tier.maxDiscount); if (!matching) return { weightedDiscount, requiredRole: "Diretoria", approvalRequired: true, policyIncomplete: true, health: "Fora da política", reason: "A política local não possui alçada configurada para este desconto." }; const approvalRequired = matching.role !== "Consultor"; return { weightedDiscount, requiredRole: matching.role, approvalRequired, policyIncomplete: false, health: approvalRequired || margin < parameters.attentionMargin ? "Atenção" : "Saudável", reason: approvalRequired ? `Aprovação de ${matching.role} necessária.` : "Cenário dentro da política comercial." }; }

export function calculateSimulation(rawForm: SimulationForm, rawParameters = defaultCommercialParameters()): SimulationTotals {
  const parameters = sanitizeCommercialParameters(rawParameters); const form = normalizeForm({ ...rawForm, seriesRows: sanitizeRows(rawForm.seriesRows, parameters) });
  const years: SimulationYearTotals[] = Array.from({ length: form.years }, (_, index) => {
    let grossRevenue = 0; let discounts = 0; let graphicCost = 0; let ecommerceRevenue = 0; let ecommerceCost = 0; let ecommerceBase = 0; let ecommerceMarkupGain = 0; let bonus = 0;
    form.seriesRows.filter(row => row.students > 0).forEach(row => { const bonusQuantity = Math.max(0, form.bonusBySeries[row.id]?.quantity ?? 0); let rowNet = 0; const add = (id: string, discount: number) => { const product = parameters.products[id]; if (!product) return; const value = itemTotals(product, row, discount, bonusQuantity); grossRevenue += value.gross; discounts += value.discount; graphicCost += value.graphicCost; rowNet += value.net; }; if (row.coreProductId) add(row.coreProductId, row.discounts[index] ?? 0); row.complementaryProductIds.forEach(id => add(id, row.complementaryDiscounts[id] ?? row.discounts[0] ?? 0)); const basePerStudent = rowNet / row.students; bonus += bonusQuantity * basePerStudent; if (form.saleModel === "B2B2C" && rowNet > 0) { const ecommerce = resolveEcommerce(form.ecommerceBySeries[row.id], basePerStudent, parameters.defaultEcommerceRate * 100); const revenue = ecommerce.sellingPrice * row.students; ecommerceBase += rowNet; ecommerceMarkupGain += Math.max(0, revenue - rowNet); ecommerceRevenue += revenue; ecommerceCost += revenue * ecommerce.ecommerceRate / 100; } });
    const sponsorship = form.sponsorshipByYear[index] ?? 0; const freightBase = Math.max(0, grossRevenue - discounts - sponsorship - bonus); const freightRate = parameters.freightBaseRate * (1 - (form.freightDiscountsByYear[index] ?? 0) / 100); const freight = freightBase * Math.max(0, freightRate); const negotiatedRevenue = form.saleModel === "B2B2C" ? ecommerceRevenue : grossRevenue - discounts; const netRevenue = negotiatedRevenue - sponsorship - bonus - freight - ecommerceCost; const losses = netRevenue * parameters.lossRate; const ga = netRevenue * parameters.gaRate; const ebitda = netRevenue - graphicCost - losses - ga; const taxes = ebitda * parameters.taxRate; const contribution = ebitda - taxes;
    return { year: index + 1, grossRevenue: asMoney(grossRevenue), discounts: asMoney(discounts), negotiatedRevenue: asMoney(negotiatedRevenue), sponsorship: asMoney(sponsorship), bonus: asMoney(bonus), freightBase: asMoney(freightBase), freightRate, freight: asMoney(freight), ecommerceRevenue: asMoney(ecommerceRevenue), ecommerceCost: asMoney(ecommerceCost), ecommerceBase: asMoney(ecommerceBase), ecommerceMarkupGain: asMoney(ecommerceMarkupGain), graphicCost: asMoney(graphicCost), losses: asMoney(losses), ga: asMoney(ga), netRevenue: asMoney(netRevenue), ebitda: asMoney(ebitda), taxes: asMoney(taxes), contribution: asMoney(contribution), margin: netRevenue > 0 ? contribution / netRevenue : 0 };
  });
  const sum = <K extends keyof SimulationYearTotals>(key: K) => years.reduce((total, year) => total + (typeof year[key] === "number" ? year[key] as number : 0), 0); const grossRevenue = sum("grossRevenue"); const discounts = sum("discounts"); const netRevenue = sum("netRevenue"); const contribution = sum("contribution"); const totalStudents = form.seriesRows.reduce((total, row) => total + row.students, 0) * form.years; const margin = netRevenue > 0 ? contribution / netRevenue : 0; const policy = evaluatePolicy(grossRevenue > 0 ? discounts / grossRevenue : 0, margin, parameters); const impacts = [{ label: "Descontos", value: discounts }, { label: "Patrocínio", value: sum("sponsorship") }, { label: "Bonificação", value: sum("bonus") }, { label: "Frete", value: sum("freight") }, { label: "Taxa e-commerce", value: sum("ecommerceCost") }, { label: "G&A", value: sum("ga") }, { label: "Perdas", value: sum("losses") }].sort((a, b) => b.value - a.value);
  const ecommerceBase = sum("ecommerceBase"); const ecommerceMarkupGain = sum("ecommerceMarkupGain"); return { years, grossRevenue, discounts, negotiatedRevenue: sum("negotiatedRevenue"), sponsorship: sum("sponsorship"), bonus: sum("bonus"), freight: sum("freight"), ecommerceRevenue: sum("ecommerceRevenue"), ecommerce: sum("ecommerceCost"), ecommerceBase, ecommerceMarkupGain, ecommerceAverageMarkup: ecommerceBase > 0 ? (sum("ecommerceRevenue") / ecommerceBase - 1) : 0, cost: sum("graphicCost"), losses: sum("losses"), ga: sum("ga"), netRevenue, ebitda: sum("ebitda"), taxes: sum("taxes"), contribution, margin, ticketPerStudent: totalStudents ? sum("negotiatedRevenue") / totalStudents : 0, approvalRequired: policy.approvalRequired, policy, impacts };
}

export function simulationProductIds(form: SimulationForm) { return [...new Set(form.seriesRows.flatMap(row => [row.coreProductId, ...row.complementaryProductIds]).filter(Boolean))]; }

export type SimulationProductBySeries = { productId: string; segment: string; quantity: number; value: number; discount: number };
export function simulationProductsBySeries(rawForm: SimulationForm, parameters = defaultCommercialParameters()): SimulationProductBySeries[] {
  const form = normalizeForm({ ...rawForm, seriesRows: sanitizeRows(rawForm.seriesRows, parameters) });
  return form.seriesRows.flatMap(row => [row.coreProductId, ...row.complementaryProductIds].filter(Boolean).flatMap(productId => {
    const product = parameters.products[productId]; if (!product || !row.students) return [];
    const multiplier = productId === "livros" ? Math.max(1, row.disciplines) : 1;
    const discount = productId === row.coreProductId ? row.discounts[0] ?? 0 : row.complementaryDiscounts[productId] ?? row.discounts[0] ?? 0;
    return [{ productId, segment: row.grade, quantity: row.students, value: asMoney(product.price * row.students * multiplier * (1 - clamp(discount, 0, 70) / 100)), discount }];
  }));
}
export function canGenerateProposal(totals: SimulationTotals, approval?: SimulationApproval) { return !totals.approvalRequired || approval?.status === "Aprovada"; }
export function buildProposalPublicContent(form: SimulationForm, totals: SimulationTotals, parameters: CommercialParameters, schoolName: string): ProposalPublicContent { const products = simulationProductsBySeries(form, parameters).map(item => ({ ...item, name: parameters.products[item.productId]?.name ?? item.productId })); return { schoolName, products, negotiatedValue: totals.negotiatedRevenue, years: form.years, installments: form.installments, observations: form.observations, generatedAt: new Date().toISOString() }; }

type CoreMatrixSynchronizationInput = {
  opportunity: Opportunity;
  account?: Account;
  matrix: OpportunityCoreMatrix;
  simulations: SimulationRecord[];
  approvals: SimulationApproval[];
  proposals: GeneratedProposal[];
  parameters: CommercialParameters;
  actor: SimulationRole;
  sourceSimulationId?: string;
};

export type CoreMatrixSynchronizationResult = {
  opportunity: Opportunity;
  simulations: SimulationRecord[];
  approvals: SimulationApproval[];
  proposals: GeneratedProposal[];
};

const coreOpportunityProducts = (rows: OpportunityCoreRow[], parameters: CommercialParameters): OpportunityProduct[] => rows.flatMap(row => {
  const product = parameters.products[row.coreProductId];
  if (!product || !row.students) return [];
  const multiplier = product.id === "livros" ? Math.max(1, row.disciplines) : 1;
  const discount = row.discounts[0] ?? 0;
  return [{ productId: product.id, segment: row.grade, quantity: row.students, value: asMoney(product.price * row.students * multiplier * (1 - clamp(discount, 0, 70) / 100)), discount }];
});

const mergeProduct = (products: OpportunityProduct[], product: OpportunityProduct) => {
  const index = products.findIndex(item => item.productId === product.productId && item.segment === product.segment);
  if (index >= 0) products[index] = product;
  else products.push(product);
};

export function synchronizeOpportunityCoreMatrix(input: CoreMatrixSynchronizationInput): CoreMatrixSynchronizationResult {
  const syncedAt = input.matrix.updatedAt;
  const rows = normalizeOpportunityCoreRows(input.matrix.rows, input.parameters);
  const matrix = { ...input.matrix, rows };
  const simulations = input.simulations.map(record => {
    const form = applyOpportunityCoreRows(record.form, rows);
    const recordParameters = record.parametersSnapshot ?? input.parameters;
    return { ...record, form, totals: calculateSimulation(form, recordParameters), updatedAt: syncedAt };
  });
  const simulationsById = new Map(simulations.map(record => [record.id, record]));
  const approvals = input.approvals.map(approval => {
    const simulation = simulationsById.get(approval.simulationId);
    if (!simulation?.totals) return approval;
    return {
      ...approval,
      requiredRole: simulation.totals.policy.requiredRole,
      justification: simulation.totals.policy.reason,
      events: [...(approval.events ?? []), { type: "Core sincronizada" as const, author: input.actor, text: `Matriz de Core sincronizada a partir de ${matrix.source === "products" ? "Produtos" : matrix.source === "simulator" ? "Simulador" : "migração"}.`, createdAt: syncedAt }],
    };
  });
  const proposals = input.proposals.map(proposal => {
    const simulation = simulationsById.get(proposal.simulationId);
    if (!simulation?.totals) return proposal;
    const recordParameters = simulation.parametersSnapshot ?? input.parameters;
    const publicContent = { ...buildProposalPublicContent(simulation.form, simulation.totals, recordParameters, input.account?.schoolName ?? input.opportunity.schoolName), generatedAt: syncedAt };
    return { ...proposal, customerSummary: { schoolName: publicContent.schoolName, value: publicContent.negotiatedValue, years: publicContent.years, products: publicContent.products.map(item => item.name), installments: publicContent.installments, observations: publicContent.observations }, publicContent };
  });
  const coreIds = new Set(Object.values(input.parameters.products).filter(product => product.category === "core").map(product => product.id));
  const products = input.opportunity.products.filter(product => !coreIds.has(product.productId));
  const source = input.sourceSimulationId ? simulationsById.get(input.sourceSimulationId) : undefined;
  if (source?.status === "Proposta gerada") simulationProductsBySeries(source.form, input.parameters).filter(product => !coreIds.has(product.productId)).forEach(product => mergeProduct(products, product));
  coreOpportunityProducts(rows, input.parameters).forEach(product => mergeProduct(products, product));
  return {
    opportunity: { ...input.opportunity, coreMatrix: matrix, products, updatedAt: syncedAt },
    simulations,
    approvals,
    proposals,
  };
}
export function compareSimulations(records: SimulationRecord[]) { return records.filter(record => record.totals).map(record => ({ id: record.id, name: record.name, status: record.status, parametersVersion: record.parametersVersion, auditStatus: record.auditStatus ?? "Parâmetros históricos indisponíveis", negotiatedRevenue: record.totals!.negotiatedRevenue, ticketPerStudent: record.totals!.ticketPerStudent, weightedDiscount: record.totals!.policy.weightedDiscount, netRevenue: record.totals!.netRevenue, contribution: record.totals!.contribution, margin: record.totals!.margin, health: record.totals!.policy.health, requiredRole: record.totals!.policy.requiredRole })); }
