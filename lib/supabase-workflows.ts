import type { OpportunityCoreRow, Stage } from "./data";
import type { CommercialParameters, GeneratedProposal, SimulationApproval, SimulationRecord } from "./simulator";
import { repositoryErrorDiagnostic } from "./repository-error";
import { getSupabaseBrowserClient } from "./supabase-client";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const roleCodes: Record<string, string> = {
  Consultor: "consultant",
  "Gerente Regional": "regional_manager",
  "Gerente Nacional": "national_manager",
  Diretoria: "director",
  Administrador: "admin",
};
const moverCodes: Record<string, string> = {
  Mapa: "map",
  "Obstáculo": "obstacle",
  "Validação": "validation",
  Evento: "event",
  "Reconfirmar Evento": "event_reconfirmation",
};

function isRemoteId(id: string) {
  return UUID_PATTERN.test(id);
}

function encodeMoverAnswers(answers: Record<string, string> = {}) {
  return Object.fromEntries(Object.entries(answers).map(([field, value]) => {
    const match = field.match(/^(.+)-(\d+)$/);
    if (!match) return [field, value];
    const category = moverCodes[match[1]];
    return [category ? category + "_" + String(Number(match[2]) + 1).padStart(2, "0") : field, value];
  }));
}

export function createSupabaseWorkflowGateway() {
  const client = getSupabaseBrowserClient();
  const db = client as any;
  const simulationIds = new Map<string, string>();
  const pendingSimulationSaves = new Map<string, Promise<{ simulationId: string; revisionId: string } | null>>();
  let parameterTimer: ReturnType<typeof setTimeout> | undefined;
  return {
    enabled: Boolean(client),

    async transition(opportunityId: string, stage: Stage, answers?: Record<string, string>) {
      if (!client || !isRemoteId(opportunityId)) return;
      const result = await db.rpc("transicionar_oportunidade", {
        p_opportunity_id: opportunityId,
        p_to_stage_code: stage,
        p_mover_answers: encodeMoverAnswers(answers),
      });
      if (result.error) throw result.error;
    },

    async saveCoreMatrix(opportunityId: string, rows: OpportunityCoreRow[]) {
      if (!client || !isRemoteId(opportunityId)) return;
      const result = await db.rpc("salvar_versao_matriz_core", {
        p_opportunity_id: opportunityId,
        p_rows: rows,
        p_source: "products",
      });
      if (result.error) throw result.error;
    },

    async convertToBase(sourceOpportunityId: string) {
      if (!client || !isRemoteId(sourceOpportunityId)) return null;
      const result = await db.rpc("converter_prospeccao_para_base", {
        p_source_opportunity_id: sourceOpportunityId,
      });
      if (result.error) throw result.error;
      return result.data?.id as string | undefined;
    },

    async saveSimulation(record: SimulationRecord) {
      if (!client || !isRemoteId(record.opportunityId)) return null;
      const save = (async () => {
        const result = await db.rpc("salvar_revisao_simulacao", {
          p_opportunity_id: record.opportunityId,
          p_simulation_id: isRemoteId(record.id) ? record.id : simulationIds.get(record.id) ?? null,
          p_name: record.name,
          p_input: record.form,
          p_result: record.totals ?? {},
          p_parameter_version_id: null,
        });
        if (result.error) throw result.error;
        const saved = {
          simulationId: result.data?.simulacao_id as string,
          revisionId: result.data?.id as string,
        };
        simulationIds.set(record.id, saved.simulationId);
        return saved;
      })();
      pendingSimulationSaves.set(record.id, save);
      try {
        return await save;
      } finally {
        pendingSimulationSaves.delete(record.id);
      }
    },

    async submitApproval(approval: SimulationApproval) {
      if (!client || !isRemoteId(approval.opportunityId)) return null;
      const pendingSave = pendingSimulationSaves.get(approval.simulationId);
      if (pendingSave) await pendingSave;
      const simulationId = simulationIds.get(approval.simulationId) ?? approval.simulationId;
      const revision = await db.from("revisoes_simulacoes")
        .select("id, simulacoes!inner(id, oportunidade_id)")
        .eq("simulacao_id", simulationId)
        .order("numero_revisao", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (revision.error) throw revision.error;
      if (!revision.data?.id) throw new Error("Salve a simulação antes de solicitar aprovação.");
      const result = await db.rpc("solicitar_aprovacao", {
        p_simulation_revision_id: revision.data.id,
        p_justification: approval.justification,
        p_requested_role_code: roleCodes[approval.requestedBy] ?? "consultant",
      });
      if (result.error) throw result.error;
      return result.data?.id as string | undefined;
    },

    async decideApproval(approvalId: string, status: "Aprovada" | "Recusada", comment: string) {
      if (!client || !isRemoteId(approvalId)) return;
      const result = await db.rpc("decidir_aprovacao", {
        p_approval_request_id: approvalId,
        p_decision: status === "Aprovada" ? "approved" : "rejected",
        p_comment: comment || null,
      });
      if (result.error) throw result.error;
    },

    async commentApproval(approvalId: string, comment: string, role: string) {
      if (!client || !isRemoteId(approvalId) || !comment.trim()) return;
      const result = await db.rpc("comentar_aprovacao", {
        p_approval_request_id: approvalId,
        p_comment: comment.trim(),
        p_author_role_code: roleCodes[role] ?? "consultant",
      });
      if (result.error) throw result.error;
    },

    publishParameters(parameters: CommercialParameters) {
      if (!client) return;
      if (parameterTimer) clearTimeout(parameterTimer);
      parameterTimer = setTimeout(() => {
        void db.rpc("publicar_parametros_comerciais", { p_parameters: parameters })
          .then((result: { error?: unknown }) => {
            if (result.error) console.warn("A política comercial não foi publicada.", repositoryErrorDiagnostic(result.error, "política comercial"));
          });
      }, 600);
    },

    async generateProposal(proposal: GeneratedProposal) {
      if (!client || !isRemoteId(proposal.opportunityId)) return null;
      if (isRemoteId(proposal.id)) {
        const status = ({
          Rascunho: "draft", Enviada: "sent", Aceita: "accepted",
          "Ajuste solicitado": "adjustment_requested", Recusada: "rejected",
        } as const)[proposal.status];
        const result = await db.rpc("atualizar_situacao_proposta", {
          p_proposal_id: proposal.id,
          p_status: status,
          p_reason: null,
        });
        if (result.error) throw result.error;
        return proposal.id;
      }
      const pendingSave = pendingSimulationSaves.get(proposal.simulationId);
      if (pendingSave) await pendingSave;
      const simulationId = simulationIds.get(proposal.simulationId) ?? proposal.simulationId;
      if (!isRemoteId(simulationId)) return null;
      const revision = await db.from("revisoes_simulacoes")
        .select("id")
        .eq("simulacao_id", simulationId)
        .order("numero_revisao", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (revision.error) throw revision.error;
      if (!revision.data?.id) throw new Error("A proposta exige uma revisão de simulação salva.");
      const result = await db.rpc("gerar_versao_proposta", {
        p_opportunity_id: proposal.opportunityId,
        p_simulation_revision_id: revision.data.id,
        p_title: "Proposta comercial",
        p_public_content: proposal.publicContent,
      });
      if (result.error) throw result.error;
      return result.data?.id as string | undefined;
    },
  };
}
