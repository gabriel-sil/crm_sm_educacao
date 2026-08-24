import type { Opportunity, Stage } from "./data.ts";
import type { SimulationRecord } from "./simulator.ts";

export const MOVER_CATEGORIES = ["Mapa", "Obstáculo", "Validação", "Evento", "Reconfirmar Evento"] as const;
export type MoverCategory = typeof MOVER_CATEGORIES[number];

export type ProspectingBlocker = "next_stage_only" | "core_matrix" | "simulator";

export type ProspectingStageRule = {
  moverCategories: MoverCategory[];
  requiresCoreMatrix?: boolean;
  requiresSimulation?: boolean;
  /** Business rule reserved for the approval workflow planned for a future delivery. */
  deferredRequirement?: "simulation_fully_approved";
};

export const PROSPECTING_STAGE_RULES: Record<string, ProspectingStageRule> = {
  "proposta:negociacao": { moverCategories: ["Mapa", "Obstáculo"], requiresCoreMatrix: true },
  "negociacao:contrato": { moverCategories: ["Validação"], requiresSimulation: true },
  "contrato:ganho": { moverCategories: ["Evento"], deferredRequirement: "simulation_fully_approved" },
  "ganho:perdido": { moverCategories: ["Reconfirmar Evento"] },
};

const PIPELINE_ORDER: Stage[] = ["proposta", "negociacao", "contrato", "ganho", "perdido", "aguardando_assinatura", "contrato_assinado", "declinado_perdido"];

export type ProspectingStageMoveResolution =
  | { type: "noop" }
  | { type: "blocked"; blockers: ProspectingBlocker[] }
  | { type: "mover"; moverCategories: MoverCategory[] }
  | { type: "confirmation" };

export function getProspectingStageRule(from: Stage, destination: Stage) {
  return PROSPECTING_STAGE_RULES[`${from}:${destination}`];
}

export function resolveProspectingStageMove(opportunity: Opportunity, destination: Stage, simulations: SimulationRecord[] = []): ProspectingStageMoveResolution {
  if (destination === opportunity.stage) return { type: "noop" };
  const fromIndex = PIPELINE_ORDER.indexOf(opportunity.stage);
  const destinationIndex = PIPELINE_ORDER.indexOf(destination);
  if (destinationIndex > fromIndex + 1) return { type: "blocked", blockers: ["next_stage_only"] };

  const rule = getProspectingStageRule(opportunity.stage, destination);
  if (!rule) return { type: "confirmation" };

  const blockers: ProspectingBlocker[] = [];
  if (rule.requiresCoreMatrix && !opportunity.coreMatrix?.rows.some(row => Boolean(row.coreProductId))) blockers.push("core_matrix");
  if (rule.requiresSimulation && simulations.length === 0) blockers.push("simulator");
  if (blockers.length) return { type: "blocked", blockers };
  return { type: "mover", moverCategories: rule.moverCategories };
}

export function migrateMoverNoteCategories(notes: Record<string, string>): Record<string, string> {
  const aliases: Record<string, MoverCategory> = { Virada: "Validação", Rito: "Reconfirmar Evento" };
  const migrated = { ...notes };
  Object.entries(notes).forEach(([key, value]) => {
    Object.entries(aliases).forEach(([legacy, canonical]) => {
      const match = key.match(new RegExp(`^(.*):${legacy}-(\\d+)$`));
      if (!match) return;
      const canonicalKey = `${match[1]}:${canonical}-${match[2]}`;
      if (migrated[canonicalKey] == null) migrated[canonicalKey] = value;
    });
  });
  return migrated;
}
