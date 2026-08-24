import type { Opportunity, OpportunityFunnel } from "./data";
import type { GeneratedProposal, SimulationApproval, SimulationRecord } from "./simulator";

const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

export function normalizeOpportunityFunnel(opportunity: Opportunity | (Omit<Opportunity, "funnel"> & { funnel?: OpportunityFunnel })): Opportunity {
  return { ...opportunity, funnel: opportunity.funnel === "base" ? "base" : "prospeccao" };
}

type BaseOpportunityCopyInput = {
  source: Opportunity;
  targetId: string;
  targetNumber: string;
  moverNotes: Record<string, string>;
  simulations: SimulationRecord[];
  approvals: SimulationApproval[];
  generatedProposals: GeneratedProposal[];
};

export type BaseOpportunityCopy = {
  opportunity: Opportunity;
  moverNotes: Record<string, string>;
  simulations: SimulationRecord[];
  approvals: SimulationApproval[];
  generatedProposals: GeneratedProposal[];
};

export function createBaseOpportunityCopy(input: BaseOpportunityCopyInput): BaseOpportunityCopy {
  const opportunity = { ...clone(input.source), id: input.targetId, number: input.targetNumber, funnel: "base" as const, stage: "proposta" as const };
  const idBySimulation = new Map(input.simulations.map((simulation, index) => [simulation.id, `${input.targetId}-sim-${index + 1}`]));
  const simulations = input.simulations.map((simulation, index) => ({ ...clone(simulation), id: idBySimulation.get(simulation.id) ?? `${input.targetId}-sim-${index + 1}`, opportunityId: input.targetId }));
  const approvals = input.approvals
    .filter(approval => idBySimulation.has(approval.simulationId))
    .map((approval, index) => ({ ...clone(approval), id: `${input.targetId}-approval-${index + 1}`, opportunityId: input.targetId, simulationId: idBySimulation.get(approval.simulationId)! }));
  const generatedProposals = input.generatedProposals
    .filter(proposal => idBySimulation.has(proposal.simulationId))
    .map((proposal, index) => ({ ...clone(proposal), id: `${input.targetId}-proposal-${index + 1}`, opportunityId: input.targetId, simulationId: idBySimulation.get(proposal.simulationId)! }));
  const sourcePrefix = `${input.source.id}:`;
  const moverNotes = Object.fromEntries(Object.entries(input.moverNotes).filter(([key]) => key.startsWith(sourcePrefix)).map(([key, value]) => [`${input.targetId}:${key.slice(sourcePrefix.length)}`, value]));
  return { opportunity, moverNotes, simulations, approvals, generatedProposals };
}
