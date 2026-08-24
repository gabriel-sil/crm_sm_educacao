import assert from "node:assert/strict";
import test from "node:test";
import { seedOpportunities } from "../lib/data.ts";
import { createBaseOpportunityCopy, normalizeOpportunityFunnel } from "../lib/opportunity-base.ts";
import type { Opportunity } from "../lib/data.ts";
import type { GeneratedProposal, SimulationApproval, SimulationRecord } from "../lib/simulator.ts";

const source = (): Opportunity => ({ ...JSON.parse(JSON.stringify(seedOpportunities[0])) as Opportunity, id: "lead-1", number: "OPP-EDU-2026-0001", funnel: "prospeccao", stage: "contrato_assinado" });

test("registros antigos sem funil são migrados para Prospecção", () => {
  const legacy = { ...source() } as Partial<Opportunity>;
  delete legacy.funnel;
  assert.equal(normalizeOpportunityFunnel(legacy as Omit<Opportunity, "funnel">).funnel, "prospeccao");
});

test("cria cópia BASE independente e preserva o contexto comercial", () => {
  const opportunity = source();
  const simulations = [{ id: "sim-1", opportunityId: opportunity.id, accountId: opportunity.accountId, name: "Cenário principal", status: "Aprovado", createdAt: "2026-08-01", updatedAt: "2026-08-02", form: {} }] as SimulationRecord[];
  const approvals = [{ id: "approval-1", opportunityId: opportunity.id, simulationId: "sim-1", requestedBy: "Consultor", requiredRole: "Diretoria", status: "Aprovada", justification: "Teste", comments: [], events: [], createdAt: "2026-08-02" }] as SimulationApproval[];
  const proposals = [{ id: "proposal-1", opportunityId: opportunity.id, simulationId: "sim-1", version: 1, status: "Aceita", createdAt: "2026-08-02", customerSummary: { schoolName: opportunity.schoolName, value: 100, years: 3, products: [], installments: 3, observations: "" }, publicContent: { schoolName: opportunity.schoolName, products: [], negotiatedValue: 100, years: 3, installments: 3, observations: "", generatedAt: "2026-08-02" } }] as GeneratedProposal[];
  const copy = createBaseOpportunityCopy({ source: opportunity, targetId: "base-1", targetNumber: "OPP-EDU-2026-0021", moverNotes: { "lead-1:Mapa-0": "Resposta", "outro:Mapa-0": "Não copiar" }, simulations, approvals, generatedProposals: proposals });

  assert.equal(copy.opportunity.id, "base-1");
  assert.equal(copy.opportunity.number, "OPP-EDU-2026-0021");
  assert.equal(copy.opportunity.funnel, "base");
  assert.equal(copy.opportunity.stage, "proposta");
  assert.equal(copy.opportunity.description, opportunity.description);
  assert.deepEqual(copy.moverNotes, { "base-1:Mapa-0": "Resposta" });
  assert.equal(copy.simulations[0]?.id, "base-1-sim-1");
  assert.equal(copy.simulations[0]?.opportunityId, "base-1");
  assert.equal(copy.approvals[0]?.simulationId, "base-1-sim-1");
  assert.equal(copy.approvals[0]?.opportunityId, "base-1");
  assert.equal(copy.generatedProposals[0]?.simulationId, "base-1-sim-1");
  assert.equal(copy.generatedProposals[0]?.opportunityId, "base-1");

  copy.opportunity.products[0]!.quantity = 99;
  assert.notEqual(opportunity.products[0]!.quantity, 99);
});
