import assert from "node:assert/strict";
import test from "node:test";
import { applyOpportunityCoreRows, calculateSimulation, createInitialOpportunityCoreMatrix, createSeriesRows, defaultCommercialParameters, defaultSimulationForm, normalizeForm, opportunityCoreRowsFromForm, resolveEcommerce, sanitizeRows, simulationProductsBySeries, synchronizeInheritedComplementaries, synchronizeOpportunityCoreMatrix } from "../lib/simulator.ts";

test("não oferece mais a alçada de Gerente Nacional", () => {
  assert.equal(defaultCommercialParameters().approvalTiers.some(tier => String(tier.role).includes("Nacional")), false);
});
import { createLocalRepository, memoryStorage } from "../lib/local-repository.ts";
import { seedAccounts, seedOpportunities } from "../lib/data.ts";

const formWithCore = (years = 1) => {
  const form = defaultSimulationForm({ "Ensino Fundamental I": 100 }, { years });
  const row = form.seriesRows.find(item => item.grade === "1º ano")!;
  row.coreProductId = "educamos";
  row.students = 100;
  row.discounts = Array.from({ length: years }, (_, index) => index === 0 ? 10 : 0);
  form.seriesRows = [row];
  return form;
};

test("normaliza todos os valores anuais do contrato", () => {
  const form = formWithCore(4);
  form.sponsorshipByYear = [100];
  const normalized = normalizeForm(form);
  assert.equal(normalized.sponsorshipByYear.length, 4);
  assert.equal(normalized.seriesRows[0].discounts.length, 4);
  assert.equal(normalized.seriesRows[0].discounts[3], 0);
});

test("patrocínio reduz a base de frete", () => {
  const withoutSponsorship = calculateSimulation(formWithCore());
  const withSponsorship = formWithCore();
  withSponsorship.sponsorshipByYear = [100000];
  assert.ok(calculateSimulation(withSponsorship).freight < withoutSponsorship.freight);
});

test("bonificação aumenta o custo gráfico", () => {
  const base = calculateSimulation(formWithCore());
  const bonus = formWithCore();
  bonus.bonusBySeries[bonus.seriesRows[0].id] = { quantity: 10 };
  assert.ok(calculateSimulation(bonus).cost > base.cost);
});

test("B2B2C usa preço de venda e taxa por série", () => {
  const b2b = formWithCore();
  const b2b2c = formWithCore();
  b2b2c.saleModel = "B2B2C";
  b2b2c.ecommerceBySeries[b2b2c.seriesRows[0].id] = { sellingPrice: 1600, markup: 0, ecommerceRate: 10, lastEdited: "price" };
  const result = calculateSimulation(b2b2c);
  assert.notEqual(result.negotiatedRevenue, calculateSimulation(b2b).negotiatedRevenue);
  assert.equal(result.ecommerce, 16000);
});

test("política usa desconto ponderado, não desconto máximo", () => {
  const form = defaultSimulationForm({ "Ensino Fundamental I": 1001 }, { years: 1 });
  const [major, minor] = form.seriesRows.filter(row => row.segment === "Fundamental Anos Iniciais").slice(0, 2);
  major.students = 1000; major.coreProductId = "educamos"; major.discounts = [10];
  minor.students = 1; minor.coreProductId = "educamos"; minor.discounts = [70];
  form.seriesRows = [major, minor];
  const result = calculateSimulation(form, defaultCommercialParameters());
  assert.ok(result.policy.weightedDiscount < .25);
  assert.equal(result.policy.requiredRole, "Consultor");
});

test("suporta prazos de 1, 3, 4 e 10 anos sem usar anos inativos", () => {
  [1, 3, 4, 10].forEach(years => {
    const form = formWithCore(years);
    form.sponsorshipByYear = Array.from({ length: 10 }, (_, index) => index === 9 ? 999999 : 0);
    const result = calculateSimulation(form);
    assert.equal(result.years.length, years);
    assert.equal(result.sponsorship, years < 10 ? 0 : 999999);
  });
});

test("livros usa disciplinas tanto na receita quanto no custo", () => {
  const one = formWithCore(); one.seriesRows[0].coreProductId = "livros"; one.seriesRows[0].disciplines = 1;
  const three = formWithCore(); three.seriesRows[0].coreProductId = "livros"; three.seriesRows[0].disciplines = 3;
  const single = calculateSimulation(one); const multiple = calculateSimulation(three);
  assert.equal(multiple.grossRevenue, single.grossRevenue * 3);
  assert.equal(multiple.cost, single.cost * 3);
});

test("desconto complementar herdado acompanha o core e manual é preservado", () => {
  const form = formWithCore(); const row = form.seriesRows[0];
  row.complementaryProductIds = ["udp", "literatura"];
  row.complementaryDiscounts = { udp: 10, literatura: 22 };
  row.complementaryDiscountOrigins = { udp: "inherited", literatura: "manual" };
  const next = synchronizeInheritedComplementaries(row, 10, 17);
  assert.equal(next.complementaryDiscounts.udp, 17);
  assert.equal(next.complementaryDiscounts.literatura, 22);
});

test("receita líquida negativa não é mascarada", () => {
  const form = formWithCore();
  form.sponsorshipByYear = [10_000_000];
  assert.ok(calculateSimulation(form).netRevenue < 0);
});

test("margem abaixo da mínima vai para diretoria", () => {
  const parameters = defaultCommercialParameters(); parameters.minimumMargin = .99;
  assert.equal(calculateSimulation(formWithCore(), parameters).policy.requiredRole, "Diretoria");
});

test("curva de uso parametrizada altera apenas o custo gráfico", () => {
  const baseline = calculateSimulation(formWithCore()); const parameters = defaultCommercialParameters();
  parameters.products.educamos.usageCurve = 1.5;
  const changed = calculateSimulation(formWithCore(), parameters);
  assert.equal(changed.grossRevenue, baseline.grossRevenue);
  assert.equal(changed.cost, baseline.cost * 1.5);
});

test("itens enviados à oportunidade preservam série, quantidade, desconto e valor", () => {
  const form = formWithCore(); form.seriesRows[0].complementaryProductIds = ["udp"];
  form.seriesRows[0].complementaryDiscounts = { udp: 5 }; form.seriesRows[0].complementaryDiscountOrigins = { udp: "manual" };
  const items = simulationProductsBySeries(form);
  assert.equal(items.length, 2);
  assert.ok(items.every(item => item.segment === "1º ano" && item.quantity === 100 && item.value > 0));
  assert.equal(items.find(item => item.productId === "udp")?.discount, 5);
});

test("taxa padrão de e-commerce vem do parâmetro comercial", () => {
  const form = formWithCore(); form.saleModel = "B2B2C";
  const parameters = defaultCommercialParameters(); parameters.defaultEcommerceRate = .17;
  const result = calculateSimulation(form, parameters);
  assert.equal(result.ecommerce, result.ecommerceRevenue * .17);
  assert.equal(resolveEcommerce(undefined, 100, 17).ecommerceRate, 17);
});

test("e-commerce consolida base, ganho de markup e markup médio", () => {
  const form = formWithCore(); form.saleModel = "B2B2C";
  form.ecommerceBySeries[form.seriesRows[0].id] = { sellingPrice: 2000, markup: 0, ecommerceRate: 10, lastEdited: "price" };
  const result = calculateSimulation(form);
  assert.ok(result.ecommerceBase > 0);
  assert.ok(result.ecommerceMarkupGain > 0);
  assert.ok(result.ecommerceAverageMarkup > 0);
});

test("repositório migra e preserva backup local", async () => {
  const storage = memoryStorage(); storage.setItem("sim:v1", JSON.stringify({ version: 1 }));
  const repository = createLocalRepository<{ version: number }>("sim", 2, legacy => ({ value: { version: Number((legacy as { version?: number }).version ?? 0) + 1 }, backup: legacy }), storage);
  assert.deepEqual(await repository.load(), { version: 2 });
  assert.ok(storage.getItem("sim:migration-backup"));
});

test("matriz Core cria 16 séries e distribui sobras nas primeiras séries", () => {
  const rows = createSeriesRows({ "Ensino Fundamental I": 11 }, 3);
  assert.equal(rows.length, 16);
  assert.deepEqual(rows.filter(row => row.segment === "Fundamental Anos Iniciais").map(row => row.students), [3, 2, 2, 2, 2]);
  assert.ok(rows.every(row => row.discounts.length === 3));
});

test("catálogo Core preserva preços, custo padrão e disponibilidade", () => {
  const products = defaultCommercialParameters().products;
  assert.equal(products.educamos.price, 1420);
  assert.equal(products.ecos.price, 1320);
  assert.equal(products["ecos-campus"].price, 1180);
  assert.equal(products.livros.price, 780);
  assert.equal(products.educamos.unitCost, 1420 * .52);
  assert.ok(products.ecos.availableSegments.includes("Fundamental Anos Iniciais"));
  assert.ok(!products.ecos.availableSegments.includes("Educação Infantil"));
});

test("normalização comercial remove Core inativo ou incompatível", () => {
  const parameters = defaultCommercialParameters();
  const rows = createSeriesRows({ "Educação Infantil": 10 }, 1);
  rows[0].coreProductId = "ecos";
  rows[1].coreProductId = "educamos";
  parameters.products.educamos.active = false;
  const sanitized = sanitizeRows(rows, parameters);
  assert.equal(sanitized[0].coreProductId, "");
  assert.equal(sanitized[1].coreProductId, "");
});

test("Livros calcula o exemplo comercial por disciplina", () => {
  const form = defaultSimulationForm({}, { years: 1 });
  const row = form.seriesRows.find(item => item.grade === "1º ano")!;
  row.students = 100;
  row.coreProductId = "livros";
  row.disciplines = 3;
  row.discounts = [10];
  form.seriesRows = [row];
  const result = calculateSimulation(form);
  assert.equal(result.grossRevenue, 234000);
  assert.equal(result.discounts, 23400);
  assert.equal(result.negotiatedRevenue, 210600);
});

test("descontos anuais da Core não são acumulativos", () => {
  const form = formWithCore(3);
  form.seriesRows[0].discounts = [10, 15, 20];
  const result = calculateSimulation(form);
  assert.deepEqual(result.years.map(year => year.grossRevenue), [142000, 142000, 142000]);
  assert.deepEqual(result.years.map(year => year.discounts), [14200, 21300, 28400]);
});

test("matriz compartilhada preserva anos ocultos ao salvar um cenário mais curto", () => {
  const parameters = defaultCommercialParameters();
  const previous = createSeriesRows({}, 10).map(row => ({ ...row, discounts: Array.from({ length: 10 }, (_, year) => year + 1) }));
  const form = defaultSimulationForm({}, { years: 3 });
  const row = form.seriesRows.find(item => item.grade === "1º ano")!;
  row.discounts = [11, 12, 13];
  const shared = opportunityCoreRowsFromForm(form, previous, parameters);
  const saved = shared.find(item => item.grade === "1º ano")!;
  assert.deepEqual(saved.discounts, [11, 12, 13, 4, 5, 6, 7, 8, 9, 10]);
});

test("aplicação da matriz respeita o prazo e mantém a herança dos complementares", () => {
  const form = defaultSimulationForm({ "Ensino Fundamental I": 100 }, { years: 3 });
  const row = form.seriesRows.find(item => item.grade === "1º ano")!;
  row.coreProductId = "educamos";
  row.discounts = [10, 10, 10];
  row.complementaryProductIds = ["udp"];
  row.complementaryDiscounts = { udp: 10 };
  row.complementaryDiscountOrigins = { udp: "inherited" };
  const shared = createSeriesRows({}, 10).map(item => ({ ...item, coreProductId: item.grade === "1º ano" ? "livros" : "", students: item.grade === "1º ano" ? 80 : item.students, disciplines: item.grade === "1º ano" ? 3 : 1, discounts: Array.from({ length: 10 }, (_, year) => year + 20) }));
  const applied = applyOpportunityCoreRows(form, shared);
  const appliedRow = applied.seriesRows.find(item => item.grade === "1º ano")!;
  assert.equal(appliedRow.discounts.length, 3);
  assert.deepEqual(appliedRow.discounts, [20, 21, 22]);
  assert.equal(appliedRow.complementaryDiscounts.udp, 20);
  assert.equal(appliedRow.coreProductId, "livros");
  assert.equal(appliedRow.disciplines, 3);
});

test("migração escolhe a simulação atualizada mais recentemente", () => {
  const opportunity = JSON.parse(JSON.stringify(seedOpportunities[0]));
  const account = seedAccounts.find(item => item.id === opportunity.accountId);
  const oldForm = defaultSimulationForm({}, { years: 2 });
  const newForm = defaultSimulationForm({}, { years: 4 });
  oldForm.seriesRows[0].coreProductId = "educamos";
  newForm.seriesRows[0].coreProductId = "livros";
  const records = [
    { id: "old", opportunityId: opportunity.id, accountId: opportunity.accountId, name: "Antiga", status: "Rascunho" as const, createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z", form: oldForm },
    { id: "new", opportunityId: opportunity.id, accountId: opportunity.accountId, name: "Nova", status: "Rascunho" as const, createdAt: "2026-02-01T00:00:00.000Z", updatedAt: "2026-02-01T00:00:00.000Z", form: newForm },
  ];
  const matrix = createInitialOpportunityCoreMatrix(opportunity, account, records);
  assert.equal(matrix.rows[0].coreProductId, "livros");
  assert.equal(matrix.rows[0].discounts.length, 10);
});

test("sincronização atualiza todos os cenários e artefatos preservando status", () => {
  const parameters = defaultCommercialParameters();
  const opportunity = { ...JSON.parse(JSON.stringify(seedOpportunities[0])), products: [{ productId: "udp", segment: "1º ano", quantity: 1, value: 10, discount: 0 }] };
  const account = seedAccounts.find(item => item.id === opportunity.accountId);
  const shortForm = defaultSimulationForm({}, { years: 2 });
  const longForm = defaultSimulationForm({}, { years: 4 });
  const simulations = [
    { id: "approved", opportunityId: opportunity.id, accountId: opportunity.accountId, name: "Aprovada", status: "Aprovado" as const, createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z", form: shortForm, totals: calculateSimulation(shortForm), parametersSnapshot: parameters },
    { id: "proposal", opportunityId: opportunity.id, accountId: opportunity.accountId, name: "Proposta", status: "Proposta gerada" as const, createdAt: "2026-01-02T00:00:00.000Z", updatedAt: "2026-01-02T00:00:00.000Z", form: longForm, totals: calculateSimulation(longForm), parametersSnapshot: parameters },
  ];
  const shared = createSeriesRows({}, 10).map(row => ({ ...row, coreProductId: row.grade === "1º ano" ? "educamos" : "", students: row.grade === "1º ano" ? 100 : 0, discounts: Array.from({ length: 10 }, (_, year) => year + 5) }));
  const approvals = [{ id: "approval", simulationId: "approved", opportunityId: opportunity.id, requestedBy: "Consultor" as const, requiredRole: "Consultor" as const, status: "Aprovada" as const, justification: "Anterior", comments: [], events: [], createdAt: "2026-01-01T00:00:00.000Z", decidedAt: "2026-01-01T01:00:00.000Z" }];
  const proposals = [{ id: "generated", simulationId: "proposal", opportunityId: opportunity.id, version: 1, status: "Enviada" as const, createdAt: "2026-01-02T00:00:00.000Z", customerSummary: { schoolName: opportunity.schoolName, value: 0, years: 4, products: [], installments: 3, observations: "" }, publicContent: { schoolName: opportunity.schoolName, products: [], negotiatedValue: 0, years: 4, installments: 3, observations: "", generatedAt: "2026-01-02T00:00:00.000Z" } }];
  const result = synchronizeOpportunityCoreMatrix({ opportunity, account, matrix: { rows: shared, updatedAt: "2026-03-01T00:00:00.000Z", source: "products" }, simulations, approvals, proposals, parameters, actor: "Consultor" });
  assert.deepEqual(result.simulations.map(record => record.form.seriesRows[0].discounts.length), [2, 4]);
  assert.deepEqual(result.simulations.map(record => record.status), ["Aprovado", "Proposta gerada"]);
  assert.equal(result.approvals[0].status, "Aprovada");
  assert.equal(result.approvals[0].events.at(-1)?.type, "Core sincronizada");
  assert.equal(result.proposals[0].status, "Enviada");
  assert.ok(result.proposals[0].customerSummary.value > 0);
  assert.ok(result.opportunity.products.some(product => product.productId === "udp"));
  assert.ok(result.opportunity.products.some(product => product.productId === "educamos" && product.quantity === 100));
});

test("exclusão da Matriz de Core preserva alunos, complementares e extras", () => {
  const parameters = defaultCommercialParameters();
  const opportunity = { ...JSON.parse(JSON.stringify(seedOpportunities[0])), products: [
    { productId: "educamos", segment: "1º ano", quantity: 100, value: 1000, discount: 10 },
    { productId: "udp", segment: "1º ano", quantity: 100, value: 500, discount: 10 },
  ] };
  const account = seedAccounts.find(item => item.id === opportunity.accountId);
  const form = defaultSimulationForm({ "Ensino Fundamental I": 100 }, { years: 3 });
  const formRow = form.seriesRows.find(row => row.grade === "1º ano")!;
  formRow.coreProductId = "educamos";
  formRow.discounts = [10, 10, 10];
  formRow.complementaryProductIds = ["udp"];
  formRow.complementaryDiscounts = { udp: 10 };
  formRow.complementaryDiscountOrigins = { udp: "inherited" };
  const simulations = [{ id: "draft", opportunityId: opportunity.id, accountId: opportunity.accountId, name: "Rascunho", status: "Rascunho" as const, createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z", form }];
  const clearedRows = createSeriesRows({ "Ensino Fundamental I": 100 }, 10).map(row => ({ ...row, coreProductId: "", disciplines: 1, discounts: Array.from({ length: 10 }, () => 0) }));
  const result = synchronizeOpportunityCoreMatrix({ opportunity, account, matrix: { rows: clearedRows, updatedAt: "2026-03-02T00:00:00.000Z", source: "products" }, simulations, approvals: [], proposals: [], parameters, actor: "Consultor" });
  const synchronizedRow = result.simulations[0].form.seriesRows.find(row => row.grade === "1º ano")!;
  assert.equal(synchronizedRow.coreProductId, "");
  assert.equal(synchronizedRow.students, formRow.students);
  assert.deepEqual(synchronizedRow.discounts, [0, 0, 0]);
  assert.ok(synchronizedRow.complementaryProductIds.includes("udp"));
  assert.ok(result.opportunity.products.some(product => product.productId === "udp"));
  assert.ok(!result.opportunity.products.some(product => product.productId === "educamos"));
});
