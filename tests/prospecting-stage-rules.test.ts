import assert from "node:assert/strict";
import test from "node:test";
import { getProspectingStageRule, migrateMoverNoteCategories, resolveProspectingStageMove } from "../lib/prospecting-stage-rules.ts";
import { seedOpportunities } from "../lib/data.ts";
import type { Opportunity } from "../lib/data.ts";

const opportunity = (stage: Opportunity["stage"], hasCore = false): Opportunity => ({
  ...JSON.parse(JSON.stringify(seedOpportunities[0])) as Opportunity,
  stage,
  coreMatrix: { rows: hasCore ? [{ id: "row-1", segment: "Educação Infantil", grade: "2 anos", students: 10, coreProductId: "educamos", disciplines: 1, discounts: [] }] : [], updatedAt: "2026-08-20T00:00:00.000Z", source: "products" },
});

test("avançar de Não iniciada exige Mapa, Obstáculo e Matriz de Core", () => {
  assert.deepEqual(resolveProspectingStageMove(opportunity("proposta"), "negociacao"), { type: "blocked", blockers: ["core_matrix"] });
  assert.deepEqual(resolveProspectingStageMove(opportunity("proposta", true), "negociacao"), { type: "mover", moverCategories: ["Mapa", "Obstáculo"] });
});

test("avançar de Diagnóstico exige Validação e um simulador salvo", () => {
  assert.deepEqual(resolveProspectingStageMove(opportunity("negociacao"), "contrato"), { type: "blocked", blockers: ["simulator"] });
  const simulation = { id: "sim-1", opportunityId: "opp-1" } as never;
  assert.deepEqual(resolveProspectingStageMove(opportunity("negociacao"), "contrato", [simulation]), { type: "mover", moverCategories: ["Validação"] });
});

test("as etapas seguintes exigem Evento e Reconfirmar Evento, e registram a aprovação futura", () => {
  assert.deepEqual(resolveProspectingStageMove(opportunity("contrato"), "ganho"), { type: "mover", moverCategories: ["Evento"] });
  assert.equal(getProspectingStageRule("contrato", "ganho")?.deferredRequirement, "simulation_fully_approved");
  assert.deepEqual(resolveProspectingStageMove(opportunity("ganho"), "perdido"), { type: "mover", moverCategories: ["Reconfirmar Evento"] });
});

test("resolve salto, retorno, transição comum e ausência de mudança sem ambiguidades", () => {
  assert.deepEqual(resolveProspectingStageMove(opportunity("proposta"), "contrato"), { type: "blocked", blockers: ["next_stage_only"] });
  assert.deepEqual(resolveProspectingStageMove(opportunity("contrato"), "negociacao"), { type: "confirmation" });
  assert.deepEqual(resolveProspectingStageMove(opportunity("perdido"), "aguardando_assinatura"), { type: "confirmation" });
  assert.deepEqual(resolveProspectingStageMove(opportunity("proposta"), "proposta"), { type: "noop" });
});

test("migra respostas de Virada e Rito sem sobrescrever as novas chaves", () => {
  const migrated = migrateMoverNoteCategories({ "opp-1:Virada-0": "Resposta antiga", "opp-1:Rito-0": "Rito antigo", "opp-1:Validação-0": "Resposta nova" });
  assert.equal(migrated["opp-1:Validação-0"], "Resposta nova");
  assert.equal(migrated["opp-1:Reconfirmar Evento-0"], "Rito antigo");
});
