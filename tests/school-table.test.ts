import assert from "node:assert/strict";
import test from "node:test";
import { seedAccounts } from "../lib/data.ts";
import {
  DEFAULT_SCHOOL_COLUMNS, SCHOOL_COLUMNS, cloneSchoolFilters, countActiveSchoolFilters,
  createEmptySchoolFilters, matchesSchoolFilters, matchesSchoolQuery, uniqueSchoolValues,
} from "../lib/school-table.ts";

const school = { ...seedAccounts[0]!, createdAt: "2026-01-10T12:00:00.000Z", updatedAt: "2026-08-20T12:00:00.000Z" };
const metrics = { opportunityCount: 3, pipelineValue: 150000 };

test("catálogo mantém as colunas principais e complementares", () => {
  assert.equal(DEFAULT_SCHOOL_COLUMNS.length, 23);
  assert.equal(SCHOOL_COLUMNS.length, 36);
  assert.equal(DEFAULT_SCHOOL_COLUMNS[0], "school");
  assert.ok(SCHOOL_COLUMNS.some(column => column.key === "healthScore" && !column.defaultVisible));
  assert.ok(SCHOOL_COLUMNS.some(column => column.key === "pipeline" && column.defaultVisible));
  assert.ok(SCHOOL_COLUMNS.some(column => column.key === "strategy" && column.defaultVisible));
  assert.ok(SCHOOL_COLUMNS.some(column => column.key === "pendingValidation" && column.defaultVisible));
});

test("catálogo reserva largura para exibir cabeçalhos em uma linha", () => {
  assert.ok(SCHOOL_COLUMNS.every(column => column.width >= column.label.length * 6 + 16));
});

test("combina valores da mesma categoria com OU e categorias diferentes com E", () => {
  const filters = createEmptySchoolFilters();
  filters.states = [school.state, "RJ"];
  filters.classifications = [school.classification];
  assert.equal(matchesSchoolFilters(school, filters, metrics), true);

  filters.classifications = [school.classification === "Premium" ? "Popular" : "Premium"];
  assert.equal(matchesSchoolFilters(school, filters, metrics), false);

  filters.classifications = [school.classification];
  filters.strategies = ["Conquistar"];
  assert.equal(matchesSchoolFilters({ ...school, strategy: "Conquistar" }, filters, metrics), true);
  assert.equal(matchesSchoolFilters({ ...school, strategy: "Renovar de Imediato" }, filters, metrics), false);

  filters.strategies = [];
  filters.validationStates = ["Pendente de validação"];
  assert.equal(matchesSchoolFilters({ ...school, pendingValidation: true }, filters, metrics), true);
  assert.equal(matchesSchoolFilters({ ...school, pendingValidation: false }, filters, metrics), false);
});

test("aplica intervalos inclusivos, oportunidades, arquivamento e datas", () => {
  const filters = createEmptySchoolFilters();
  filters.totalStudents = { min: String(school.totalStudents), max: String(school.totalStudents) };
  filters.opportunityPresence = ["Com oportunidades"];
  filters.opportunityCount = { min: "3", max: "3" };
  filters.pipelineValue = { min: "150000", max: "150000" };
  filters.archiveStates = ["Ativa"];
  filters.createdAt = { from: "2026-01-10", to: "2026-01-10" };
  filters.updatedAt = { from: "2026-08-01", to: "2026-08-31" };
  assert.equal(matchesSchoolFilters(school, filters, metrics), true);

  filters.pipelineValue.max = "149999";
  assert.equal(matchesSchoolFilters(school, filters, metrics), false);
  filters.pipelineValue.max = "150000";
  assert.equal(matchesSchoolFilters({ ...school, archivedAt: "2026-08-21T00:00:00.000Z" }, filters, metrics), false);
});

test("busca cobre identificação, códigos, rede, cidade e consultor", () => {
  assert.equal(matchesSchoolQuery(school, school.schoolId), true);
  assert.equal(matchesSchoolQuery(school, school.mecCode), true);
  assert.equal(matchesSchoolQuery(school, school.network), true);
  assert.equal(matchesSchoolQuery(school, school.city), true);
  assert.equal(matchesSchoolQuery(school, school.consultant.name), true);
  assert.equal(matchesSchoolQuery({ ...school, strategy: "Expandir e Fidelizar" }, "fidelizar"), true);
  assert.equal(matchesSchoolQuery({ ...school, pendingValidation: true }, "pendente de validação"), true);
  assert.equal(matchesSchoolQuery(school, "cadastro inexistente"), false);
});

test("conta critérios ativos e clona o rascunho sem compartilhar referências", () => {
  const filters = createEmptySchoolFilters();
  filters.states = [school.state];
  filters.totalStudents.min = "100";
  filters.updatedAt.from = "2026-08-01";
  assert.equal(countActiveSchoolFilters(filters), 3);

  const copy = cloneSchoolFilters(filters);
  copy.states.push("RJ");
  copy.totalStudents.min = "200";
  assert.deepEqual(filters.states, [school.state]);
  assert.equal(filters.totalStudents.min, "100");
});

test("gera opções únicas, ordenadas e sem valores vazios", () => {
  const values = uniqueSchoolValues([
    { ...school, city: "São Paulo" },
    { ...school, id: "school-2", city: "" },
    { ...school, id: "school-3", city: "Belo Horizonte" },
    { ...school, id: "school-4", city: "São Paulo" },
  ], account => account.city);
  assert.deepEqual(values, ["Belo Horizonte", "São Paulo"]);
});
