import type { AsyncRepository } from "./local-repository";
import type {
  CommercialParameters, GeneratedProposal, SimulationApproval,
  SimulationRecord, SimulationRole,
} from "./simulator";
import type { SimulatorRepositories } from "./simulator-repositories";
import { RepositoryError, normalizeRepositoryError } from "./repository-error";
import { getSupabaseBrowserClient } from "./supabase-client";

const roleLabels: Record<string, SimulationRole> = {
  consultant: "Consultor",
  regional_manager: "Gerente Regional",
  national_manager: "Gerente Nacional",
  director: "Diretoria",
  admin: "Administrador",
};
const noSave = async () => undefined;
const noClear = async () => undefined;
const repository = <T,>(load: () => Promise<T | null>): AsyncRepository<T> => ({ load, save: noSave, clear: noClear });
const array = (value: unknown): any[] => Array.isArray(value) ? value : [];
const segmentLabel = (name: string) => name === "Fundamental - Anos Iniciais" ? "Fundamental Anos Iniciais"
  : name === "Fundamental - Anos Finais" ? "Fundamental Anos Finais" : name;

function mapParameterSnapshot(snapshot: any): CommercialParameters | undefined {
  const version = snapshot?.version;
  if (!(version?.versao ?? version?.version)) return undefined;
  const products = Object.fromEntries(array(snapshot.products).map(product => [product.code, {
    id: product.code,
    name: product.name,
    category: product.category,
    price: Number(product.price),
    unitCost: Number(product.unit_cost),
    usageCurve: Number(product.usage_curve),
    active: product.is_active !== false,
    availableSegments: array(product.available_segments).map(name => segmentLabel(String(name))),
  }]));
  return {
    version: Number(version.versao ?? version.version),
    campaignYear: Number(version.ano_campanha ?? version.campaign_year),
    products,
    freightBaseRate: Number(version.taxa_frete_base ?? version.freight_base_rate),
    defaultEcommerceRate: Number(version.taxa_ecommerce_padrao ?? version.default_ecommerce_rate),
    lossRate: Number(version.taxa_perdas ?? version.loss_rate),
    gaRate: Number(version.taxa_despesas_gerais_administrativas ?? version.ga_rate),
    taxRate: Number(version.taxa_impostos ?? version.tax_rate),
    minimumMargin: Number(version.margem_minima ?? version.minimum_margin),
    attentionMargin: Number(version.margem_atencao ?? version.attention_margin),
    approvalTiers: array(snapshot.approval_tiers).map(tier => ({
      role: roleLabels[tier.codigo_papel_acesso ?? tier.role_code] ?? "Consultor",
      maxDiscount: (tier.desconto_maximo ?? tier.max_discount) == null ? null : Number(tier.desconto_maximo ?? tier.max_discount),
      enabled: tier.habilitado ?? tier.is_enabled,
    })),
  } as CommercialParameters;
}

export function createSupabaseSimulatorRepositories(): SimulatorRepositories | null {
  const client = getSupabaseBrowserClient();
  if (!client) return null;
  const db = client as any;

  const simulations = repository<Record<string, SimulationRecord[]>>(async () => {
    const result = await db.from("simulacoes")
      .select("*, revisoes_simulacoes(*)")
      .is("arquivado_em", null);
    if (result.error) throw normalizeRepositoryError(result.error, "simulações");
    const grouped: Record<string, SimulationRecord[]> = {};
    array(result.data).forEach(simulation => {
      const revisions = array(simulation.revisoes_simulacoes)
        .sort((left, right) => Number(right.numero_revisao) - Number(left.numero_revisao));
      const revision = revisions[0];
      if (!revision) return;
      const historicalParameters = mapParameterSnapshot(revision.parametros_aplicados);
      const record: SimulationRecord = {
        id: simulation.id,
        opportunityId: simulation.oportunidade_id,
        accountId: revision.escola_id,
        name: simulation.nome,
        status: ({
          draft: "Rascunho", saved: "Cenário salvo",
          awaiting_approval: "Aguardando aprovação", approved: "Aprovado",
          proposal_generated: "Proposta gerada", rejected: "Recusado",
        } as Record<string, SimulationRecord["status"]>)[String(simulation.situacao)] ?? "Rascunho",
        createdAt: simulation.criado_em,
        updatedAt: simulation.atualizado_em,
        form: revision.dados_entrada,
        totals: revision.dados_resultado,
        parametersVersion: historicalParameters?.version ?? Number(revision.parametros_aplicados?.version?.versao ?? revision.parametros_aplicados?.version?.version),
        parametersSnapshot: historicalParameters,
        auditStatus: revision.situacao_auditoria === "complete" ? "Completo" : "Parâmetros históricos indisponíveis",
      };
      grouped[simulation.oportunidade_id] = [...(grouped[simulation.oportunidade_id] ?? []), record];
    });
    return grouped;
  });

  const parameters = repository<CommercialParameters>(async () => {
    const result = await db.from("versoes_parametros_comerciais")
      .select("*, condicoes_comerciais_produtos(*, produtos(*, segmentos_elegiveis_produtos(segmentos_ensino(nome)))), alcadas_aprovacao(*)")
      .is("encerrado_em", null)
      .order("versao", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (result.error) throw normalizeRepositoryError(result.error, "parâmetros comerciais");
    const row = result.data;
    if (!row) return null;
    const products = Object.fromEntries(array(row.condicoes_comerciais_produtos).map(value => {
      const product = value.produtos;
      return [product.codigo, {
        id: product.codigo,
        name: product.nome,
        category: product.categoria,
        price: Number(value.preco),
        unitCost: Number(value.custo_unitario),
        usageCurve: Number(value.curva_utilizacao),
        active: value.ativo && product.situacao === "active",
        availableSegments: array(product.segmentos_elegiveis_produtos).map(item => {
          const name = item.segmentos_ensino?.nome;
          return name ? segmentLabel(name) : name;
        }).filter(Boolean),
      }];
    }));
    return {
      version: Number(row.versao),
      campaignYear: Number(row.ano_campanha),
      products,
      freightBaseRate: Number(row.taxa_frete_base),
      defaultEcommerceRate: Number(row.taxa_ecommerce_padrao),
      lossRate: Number(row.taxa_perdas),
      gaRate: Number(row.taxa_despesas_gerais_administrativas),
      taxRate: Number(row.taxa_impostos),
      minimumMargin: Number(row.margem_minima),
      attentionMargin: Number(row.margem_atencao),
      approvalTiers: array(row.alcadas_aprovacao).map(tier => ({
        role: roleLabels[tier.codigo_papel_acesso] ?? "Consultor",
        maxDiscount: tier.desconto_maximo == null ? null : Number(tier.desconto_maximo),
        enabled: tier.habilitado,
      })),
    } as CommercialParameters;
  });

  const approvals = repository<SimulationApproval[]>(async () => {
    const [queue, events] = await Promise.all([
      db.from("v_fila_aprovacoes").select("*"),
      db.from("historico_aprovacoes").select("*").order("criado_em"),
    ]);
    if (queue.error) throw normalizeRepositoryError(queue.error, "fila de aprovações");
    if (events.error) throw normalizeRepositoryError(events.error, "histórico de aprovações");
    return array(queue.data).map(item => {
      const related = array(events.data).filter(event => event.solicitacao_aprovacao_id === item.id);
      return {
        id: item.id,
        simulationId: item.simulacao_id,
        opportunityId: item.oportunidade_id,
        requestedBy: roleLabels[item.codigo_papel_solicitante] ?? "Consultor",
        requiredRole: roleLabels[item.codigo_papel_necessario] ?? "Diretoria",
        status: item.situacao === "approved" ? "Aprovada" : item.situacao === "rejected" ? "Recusada" : "Pendente",
        justification: item.justificativa,
        comments: related.filter(event => event.tipo_evento === "commented").map(event => ({
          author: roleLabels[event.codigo_papel_autor] ?? "Consultor",
          text: event.texto_evento ?? "",
          createdAt: event.criado_em,
        })),
        events: related.map(event => ({
          type: ({
            requested: "Solicitada", commented: "Comentada", approved: "Aprovada",
            rejected: "Recusada", core_synchronized: "Core sincronizada",
          } as Record<string, SimulationApproval["events"][number]["type"]>)[String(event.tipo_evento)] ?? "Comentada",
          author: roleLabels[event.codigo_papel_autor] ?? "Consultor",
          text: event.texto_evento ?? undefined,
          createdAt: event.criado_em,
        })),
        createdAt: item.criado_em,
        decidedAt: item.decidido_em ?? undefined,
      };
    });
  });

  const proposals = repository<GeneratedProposal[]>(async () => {
    const result = await db.from("propostas").select("*, revisoes_simulacoes(simulacao_id)");
    if (result.error) throw normalizeRepositoryError(result.error, "propostas");
    return array(result.data).map(proposal => ({
      id: proposal.id,
      simulationId: proposal.revisoes_simulacoes?.simulacao_id ?? "",
      opportunityId: proposal.oportunidade_id,
      version: Number(proposal.versao),
      status: ({
        draft: "Rascunho", sent: "Enviada", accepted: "Aceita",
        adjustment_requested: "Ajuste solicitado", rejected: "Recusada",
      } as Record<string, GeneratedProposal["status"]>)[String(proposal.situacao)] ?? "Rascunho",
      createdAt: proposal.criado_em,
      customerSummary: {
        schoolName: proposal.dados_cliente_geracao?.school_name ?? "",
        value: Number(proposal.valor_total),
        years: Number(proposal.conteudo_publico?.years ?? 1),
        products: array(proposal.conteudo_publico?.products).map(product => product.name),
        installments: Number(proposal.conteudo_publico?.installments ?? 1),
        observations: proposal.observacoes ?? "",
      },
      publicContent: proposal.conteudo_publico,
    }));
  });

  const profile = repository<SimulationRole>(async () => {
    const user = await client.auth.getUser();
    if (!user.data.user) return null;
    const result = await db.from("perfis_usuarios")
      .select("ativo,codigo_papel_acesso,papeis_acesso(nivel_hierarquia)")
      .eq("id", user.data.user.id)
      .maybeSingle();
    if (result.error) throw normalizeRepositoryError(result.error, "perfil e papel de acesso");
    if (!result.data?.ativo) {
      throw new RepositoryError({
        source: "perfil e papel de acesso",
        code: "CRM_ACCESS_INACTIVE",
        message: "Este perfil está inativo e não pode acessar o CRM.",
        originalError: result.data,
      });
    }
    const role = roleLabels[result.data.codigo_papel_acesso];
    if (!role) {
      throw new RepositoryError({
        source: "perfil e papel de acesso",
        code: "CRM_ACCESS_UNASSIGNED",
        message: "Este perfil ainda não recebeu um papel de acesso. Solicite a configuração a um administrador.",
        originalError: result.data,
      });
    }
    return role;
  });

  return { simulations, parameters, approvals, proposals, profile };
}
