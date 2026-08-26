import type {
  AccessRole, Account, AccountStatus, BusinessVertical, CommercialRegion, Consultant, Network, Opportunity,
  OpportunityCoreRow, OpportunityFunnel, Stage, Territory, UserProfileSummary,
} from "./data";
import { seedOpportunities } from "./data";
import type { AsyncRepository } from "./local-repository";
import { normalizeRepositoryError } from "./repository-error";
import { mapSchoolRecord } from "./master-school-record";
import { buildSchoolRegistrationPayload } from "./school-registration";
import type { SchoolImportResult, SchoolImportRow, SchoolImportValidation } from "./school-import";
import type { NetworkImportResult, NetworkImportRow, NetworkImportValidation } from "./network-import";
import type { OpportunityImportResult, OpportunityImportRow, OpportunityImportValidation } from "./opportunity-import";
import { normalizePipelinePageLimit, type PipelinePage, type PipelinePageRequest } from "./pipeline-pagination";
import { getSupabaseBrowserClient } from "./supabase-client";
import type { OpportunityFormInput, OpportunityHistoryEvent, OpportunityHistoryPage, OpportunityNote } from "./opportunity-history";
import { buildTerritoryPayload, mapTerritoryRecord, type TerritoryInput } from "./territory";
import { buildNetworkPayload, mapNetworkRecord, type NetworkInput } from "./network";
import {
  buildAccessRolePayload, buildBusinessVerticalPayload, buildCommercialRegionPayload, buildManagedUserRequest,
  managedUserToConsultant, mapAccessRole, mapBusinessVertical, mapCommercialRegion, mapManagedUser,
  type AccessRoleInput, type BusinessVerticalInput, type CommercialRegionInput, type ManagedUserInput,
} from "./user-management";

export type SupabaseMasterData = {
  accounts: Account[];
  networks: Network[];
  territories: Territory[];
  commercialRegions: CommercialRegion[];
  businessVerticals: BusinessVertical[];
  consultants: Consultant[];
  userProfiles: UserProfileSummary[];
  accessRoles: AccessRole[];
  canManageMasterData: boolean;
};

export type SupabaseAppStore = {
  opportunities: Opportunity[];
  master: SupabaseMasterData;
  moverNotes: Record<string, string>;
};

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const isUuid = (value: string | null | undefined): value is string => Boolean(value && UUID_PATTERN.test(value));
const object = (value: unknown): Record<string, any> => value && typeof value === "object" ? value as Record<string, any> : {};
const array = (value: unknown): any[] => Array.isArray(value) ? value : [];
const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]).join("").toUpperCase();
const statusToDb = (status: AccountStatus) => ({
  "Cliente Ativo": "active_customer", "Cliente Inativo": "inactive_customer",
  "Incluído": "included", "Aguardando Exclusão": "pending_deletion",
  "Aguardando Inativação": "pending_inactivation",
}[status]);
const typeFromDb = (type: string): Opportunity["type"] => ({
  renewal: "Renovação", expansion: "Expansão", cross_sell: "Cross Sell", new_sale: "Nova Venda",
}[type] as Opportunity["type"] | undefined) ?? "Nova Venda";
const typeToDb = (type: Opportunity["type"]) => ({
  "Renovação": "renewal", "Expansão": "expansion", "Cross Sell": "cross_sell", "Nova Venda": "new_sale",
}[type]);
const categoryLabels: Record<string, string> = {
  map: "Mapa", obstacle: "Obstáculo", validation: "Validação",
  event: "Evento", event_reconfirmation: "Reconfirmar Evento",
};
const coreSegmentLabels: Record<string, OpportunityCoreRow["segment"]> = {
  educacao_infantil: "Educação Infantil",
  fundamental_anos_iniciais: "Fundamental Anos Iniciais",
  fundamental_anos_finais: "Fundamental Anos Finais",
  ensino_medio: "Ensino Médio",
};

function mapOpportunity(row: Record<string, any>, accounts: Account[]): Opportunity {
  const fallback = seedOpportunities.find(item => item.number === row.numero) ?? seedOpportunities[0]!;
  const account = accounts.find(item => item.id === row.escola_id);
  const context = object(row.contexto);
  const coreProducts = array(row.produtos_core);
  const coreRows: OpportunityCoreRow[] = coreProducts.map(product => ({
    id: product.linha_core_id,
    segment: coreSegmentLabels[String(product.codigo_segmento)] ?? product.nome_segmento as OpportunityCoreRow["segment"],
    grade: product.serie,
    students: Number(product.quantidade_alunos ?? 0),
    coreProductId: product.codigo_produto ?? "",
    disciplines: Number(product.quantidade_disciplinas ?? 1),
    discounts: array(product.condicoes_anuais).map(year => Number(year.discount_rate ?? 0) * 100),
  }));
  const consultantName = row.nome_consultor ?? "Não atribuído";
  return {
    ...fallback,
    id: row.id,
    company: row.nome_escola,
    value: Number(row.valor ?? 0),
    owner: { name: consultantName, initials: initials(consultantName) },
    createdAt: row.criado_em,
    updatedAt: row.atualizado_em,
    nextMeeting: row.proxima_reuniao_em ?? row.previsao_fechamento_em ?? row.atualizado_em,
    expectedCloseAt: row.previsao_fechamento_em ?? "",
    closedAt: row.fechado_em ?? "Não fechado",
    stage: row.codigo_etapa as Stage,
    funnel: (row.codigo_funil === "base" ? "base" : "prospeccao") as OpportunityFunnel,
    description: row.titulo,
    accountId: row.escola_id,
    networkId: row.rede_ensino_id ?? "",
    territoryId: row.territorio_comercial_id ?? "",
    consultantId: row.consultor_id,
    number: row.numero,
    type: typeFromDb(row.tipo_oportunidade),
    schoolName: row.nome_escola,
    network: row.nome_rede ?? "Independente",
    territory: row.codigo_territorio ?? "",
    website: row.site ?? "",
    segment: account?.segment ?? "",
    congregation: account?.congregation ?? "",
    vertical: account?.commercialVertical ?? "",
    probability: Number(row.probabilidade ?? 0) * 100,
    accountScore: account?.commercialScore ?? 0,
    studentRange: account?.studentRange ?? "",
    totalStudents: account?.totalStudents ?? 0,
    accountStatus: account?.accountStatus ?? "Incluído",
    contact: {
      name: account?.contact.name ?? fallback.contact.name,
      role: account?.contact.relationshipRole || account?.contact.role || fallback.contact.role,
    },
    city: account?.city ?? "",
    state: account?.state ?? "",
    pains: context.dores ?? "",
    needs: context.necessidades ?? "",
    objective: context.objetivo ?? "",
    currentCompetitor: context.concorrente_atual ?? "",
    commercialDealType: context.tipo_negociacao_comercial ?? undefined,
    contractYears: context.anos_contrato ?? undefined,
    exitWindow: context.janela_saida ?? undefined,
    commercialStrategy: context.estrategia_comercial ?? "",
    executiveSummary: context.resumo_executivo ?? "",
    observations: context.observacoes ?? "",
    products: coreProducts.map(product => ({
      productId: product.codigo_produto ?? "",
      segment: product.serie ?? product.nome_segmento ?? "",
      quantity: Number(product.quantidade_alunos ?? 0),
      value: Number(row.valor ?? 0),
      discount: Number(array(product.condicoes_anuais)[0]?.discount_rate ?? 0) * 100,
    })),
    coreMatrix: coreRows.length ? {
      rows: coreRows,
      updatedAt: row.atualizado_em,
      source: (coreProducts[0]?.origem ?? "products") as "migration" | "products" | "simulator",
    } : undefined,
  };
}

export type SupabaseAppRepository = AsyncRepository<SupabaseAppStore> & {
  saveSchool: (account: Account, network?: Network, omitCommercialIntelligence?: boolean) => Promise<Account>;
  validateSchoolImport: (rows: SchoolImportRow[]) => Promise<SchoolImportValidation>;
  importSchools: (rows: SchoolImportRow[]) => Promise<{ result: SchoolImportResult; accounts: Account[] }>;
  validateOpportunityImport: (rows: OpportunityImportRow[]) => Promise<OpportunityImportValidation>;
  importOpportunities: (rows: OpportunityImportRow[], filename: string) => Promise<OpportunityImportResult>;
  loadPipelinePage: (request: PipelinePageRequest, accounts: Account[]) => Promise<PipelinePage<Opportunity>>;
  loadOpportunity: (id: string, accounts: Account[]) => Promise<Opportunity | null>;
  loadOpportunityHistory: (id: string, cursor?: { occurredAt: string; id: string }) => Promise<OpportunityHistoryPage>;
  loadOpportunityNotes: (id: string) => Promise<OpportunityNote[]>;
  addOpportunityNote: (id: string, content: string) => Promise<OpportunityNote>;
  createOpportunity: (input: OpportunityFormInput, accounts: Account[]) => Promise<Opportunity>;
  updateOpportunity: (id: string, input: OpportunityFormInput, accounts: Account[]) => Promise<Opportunity>;
  saveOpportunityContext: (opportunity: Opportunity) => Promise<void>;
  saveMoverAnswers: (id: string, answers: Record<string, string>) => Promise<void>;
  validateNetworkImport: (rows: NetworkImportRow[]) => Promise<NetworkImportValidation>;
  importNetworks: (rows: NetworkImportRow[]) => Promise<{ result: NetworkImportResult; networks: Network[] }>;
  inactivateSchool: (id: string) => Promise<Account>;
  saveTerritory: (input: TerritoryInput) => Promise<Territory>;
  saveNetwork: (input: NetworkInput) => Promise<Network>;
  saveManagedUser: (input: ManagedUserInput) => Promise<UserProfileSummary>;
  resetManagedUserPassword: (userId: string, password: string) => Promise<void>;
  saveAccessRole: (input: AccessRoleInput) => Promise<AccessRole>;
  saveBusinessVertical: (input: BusinessVerticalInput) => Promise<BusinessVertical>;
  saveCommercialRegion: (input: CommercialRegionInput) => Promise<CommercialRegion>;
};

export function createSupabaseAppRepository(): SupabaseAppRepository {
  const client = getSupabaseBrowserClient();
  const db = client as any;
  const accountSnapshots = new Map<string, string>();
  const opportunitySnapshots = new Map<string, string>();
  const networkSnapshots = new Map<string, string>();
  const moverSnapshots = new Map<string, string>();
  const snapshot = (value: unknown) => JSON.stringify(value);
  const mapSchoolImportValidation = (value: unknown): SchoolImportValidation => {
    const source = object(value);
    return {
      valido: Boolean(source.valido),
      total: Number(source.total ?? 0),
      novas: Number(source.novas ?? 0),
      ignoradas: Number(source.ignoradas ?? 0),
      invalidas: Number(source.invalidas ?? 0),
      pendentes: Number(source.pendentes ?? 0),
      avisos_total: Number(source.avisos_total ?? 0),
      linhas: array(source.linhas).map(item => {
        const line = object(item);
        return {
          linha: Number(line.linha ?? 0),
          status: (line.status === "Nova" || line.status === "Ignorada" ? line.status : "Inválida") as "Nova" | "Ignorada" | "Inválida",
          nome_escola: String(line.nome_escola ?? ""),
          escola_existente_id: line.escola_existente_id ? String(line.escola_existente_id) : null,
          pendente: Boolean(line.pendente),
          erros: array(line.erros).map(error => {
            const issue = object(error);
            return { linha: Number(issue.linha ?? line.linha ?? 0), campo: String(issue.campo ?? "linha"), mensagem: String(issue.mensagem ?? "Dado inválido.") };
          }),
          avisos: array(line.avisos).map(warning => {
            const issue = object(warning);
            return { linha: Number(issue.linha ?? line.linha ?? 0), campo: String(issue.campo ?? "linha"), mensagem: String(issue.mensagem ?? "Dado ajustado para importação.") };
          }),
        };
      }),
    };
  };
  const mapNetworkImportValidation = (value: unknown): NetworkImportValidation => {
    const source = object(value);
    return {
      valido: Boolean(source.valido), total: Number(source.total ?? 0), novas: Number(source.novas ?? 0),
      ignoradas: Number(source.ignoradas ?? 0), invalidas: Number(source.invalidas ?? 0),
      linhas: array(source.linhas).map(item => {
        const line = object(item);
        return {
          linha: Number(line.linha ?? 0),
          status: (line.status === "Nova" || line.status === "Ignorada" ? line.status : "Inválida") as "Nova" | "Ignorada" | "Inválida",
          nome_rede: String(line.nome_rede ?? ""),
          rede_existente_id: line.rede_existente_id ? String(line.rede_existente_id) : null,
          erros: array(line.erros).map(error => {
            const issue = object(error);
            return { linha: Number(issue.linha ?? line.linha ?? 0), campo: String(issue.campo ?? "linha"), mensagem: String(issue.mensagem ?? "Dado inválido.") };
          }),
        };
      }),
    };
  };
  const mapOpportunityImportValidation = (value: unknown): OpportunityImportValidation => {
    const source = object(value);
    return {
      valido: Boolean(source.valido), total: Number(source.total ?? 0), novas: Number(source.novas ?? 0),
      ignoradas: Number(source.ignoradas ?? 0), invalidas: Number(source.invalidas ?? 0), avisos_total: Number(source.avisos_total ?? 0),
      linhas: array(source.linhas).map(item => {
        const line = object(item);
        const mapIssues = (items: unknown) => array(items).map(issue => {
          const value = object(issue);
          return { linha: Number(value.linha ?? line.linha ?? 0), campo: String(value.campo ?? "linha"), mensagem: String(value.mensagem ?? "Dado inválido.") };
        });
        return {
          linha: Number(line.linha ?? 0),
          status: (line.status === "Nova" || line.status === "Ignorada" ? line.status : "Inválida") as "Nova" | "Ignorada" | "Inválida",
          nome_escola: String(line.nome_escola ?? ""), erros: mapIssues(line.erros), avisos: mapIssues(line.avisos),
        };
      }),
    };
  };
  const fetchPaged = async (table: string, source: string) => {
    const rows: any[] = [];
    const pageSize = 1000;
    for (let from = 0; ; from += pageSize) {
      const result = await db.from(table).select("*").order("id").range(from, from + pageSize - 1);
      if (result.error) throw normalizeRepositoryError(result.error, source);
      const page = array(result.data);
      rows.push(...page);
      if (page.length < pageSize) return rows;
    }
  };
  const fetchMasterSchools = async () => {
    const rows: Record<string, any>[] = [];
    const pageSize = 1000;
    for (let offset = 0; ; offset += pageSize) {
      const result = await db.rpc("listar_escolas_cadastro_mestre", {
        p_busca: null,
        p_limite: pageSize,
        p_deslocamento: offset,
      });
      if (result.error) throw normalizeRepositoryError(result.error, "escolas");
      const page = array(result.data).map(item => object(item.escola));
      rows.push(...page);
      if (page.length < pageSize) return rows;
    }
  };
  const fetchMasterNetworks = async () => {
    const rows: Record<string, any>[] = [];
    const pageSize = 1000;
    for (let offset = 0; ; offset += pageSize) {
      const result = await db.rpc("listar_redes_cadastro_mestre", {
        p_busca: null,
        p_limite: pageSize,
        p_deslocamento: offset,
      });
      if (result.error) throw normalizeRepositoryError(result.error, "redes de ensino");
      const page = array(result.data).map(item => object(item.rede));
      rows.push(...page);
      if (page.length < pageSize) return rows;
    }
  };
  const fetchMasterTerritories = async () => {
    const rows: Record<string, any>[] = [];
    const pageSize = 1000;
    for (let offset = 0; ; offset += pageSize) {
      const result = await db.rpc("listar_territorios_cadastro_mestre", {
        p_busca: null,
        p_limite: pageSize,
        p_deslocamento: offset,
      });
      if (result.error) throw normalizeRepositoryError(result.error, "territórios comerciais");
      const page = array(result.data).map(item => object(item.territorio));
      rows.push(...page);
      if (page.length < pageSize) return rows;
    }
  };
  const fetchManagedUsers = async () => {
    const rows: Record<string, any>[] = [];
    const pageSize = 1000;
    for (let offset = 0; ; offset += pageSize) {
      const result = await db.rpc("listar_usuarios_gestao", { p_busca: null, p_limite: pageSize, p_deslocamento: offset });
      if (result.error) throw normalizeRepositoryError(result.error, "gestão de usuários");
      const page = array(result.data).map(item => object(item.usuario));
      rows.push(...page);
      if (page.length < pageSize) return rows;
    }
  };
  const readRows = async (source: string, query: PromiseLike<any>) => {
    const result = await query;
    if (result.error) throw normalizeRepositoryError(result.error, source);
    return array(result.data);
  };
  return {
    async load() {
      if (!client) return null;
      const session = await client.auth.getSession();
      if (session.error) throw normalizeRepositoryError(session.error, "sessão do usuário");
      if (!session.data.session) return null;
      const [schoolRows, opportunityRows, networkRows, territoryRows, regionRows, verticalRows, profileRows, roleRows, permissionResult] = await Promise.all([
        fetchMasterSchools(),
        Promise.resolve([] as Record<string, unknown>[]),
        fetchMasterNetworks(),
        fetchMasterTerritories(),
        readRows("regiões comerciais", db.from("regioes_comerciais").select("id,nome,criado_em,atualizado_em").order("nome")),
        readRows("verticais de negócio", db.from("verticais_negocio").select("id,vertical,criado_em,atualizado_em").order("vertical")),
        fetchManagedUsers(),
        readRows("papéis de acesso", db.from("papeis_acesso").select("codigo,nome,nivel_hierarquia,descricao,criado_em").order("nivel_hierarquia")),
        db.rpc("pode_gerenciar_dados_mestres"),
      ]);
        if (permissionResult.error) throw normalizeRepositoryError(permissionResult.error, "permissões de cadastro mestre");
        const networks = networkRows.map(mapNetworkRecord);
        const territories = territoryRows.map(mapTerritoryRecord);
        const commercialRegions = regionRows.map(mapCommercialRegion);
        const businessVerticals = verticalRows.map(mapBusinessVertical);
        const userProfiles = profileRows.map(mapManagedUser);
        const accessRoles = roleRows.map(mapAccessRole);
        const consultants = userProfiles.map(managedUserToConsultant).filter((item): item is Consultant => Boolean(item));
        const accounts = schoolRows.map(mapSchoolRecord).map(account => {
          const territory = territories.find(item => item.id === account.territoryId);
          const consultant = consultants.find(item => item.profileId === account.consultantId || item.id === account.consultantId);
          return {
            ...account,
            commercialVertical: territory?.vertical ?? "",
            manager: consultant?.manager ?? "",
          };
        });
        const opportunities = opportunityRows.map(row => mapOpportunity(row, accounts));
        const moverNotes: Record<string, string> = {};
        opportunityRows.forEach(row => {
          const counters: Record<string, number> = {};
          array(row.respostas_mover).forEach(answer => {
            const label = categoryLabels[answer.category];
            if (!label) return;
            const index = counters[answer.category] ?? 0;
            moverNotes[row.id + ":" + label + "-" + index] = answer.answer ?? "";
            counters[answer.category] = index + 1;
          });
        });
        accounts.forEach(account => accountSnapshots.set(account.id, snapshot(account)));
        opportunities.forEach(opportunity => opportunitySnapshots.set(opportunity.id, snapshot(opportunity)));
        networks.forEach(network => networkSnapshots.set(network.id, snapshot(network)));
        Object.entries(moverNotes).forEach(([key, answer]) => moverSnapshots.set(key, snapshot(answer)));
      return { opportunities, master: { accounts, networks, territories, commercialRegions, businessVerticals, consultants, userProfiles, accessRoles, canManageMasterData: Boolean(permissionResult.data) }, moverNotes };
    },

    async loadPipelinePage(request, accounts) {
      if (!client) return { items: [], total: 0, hasMore: false };
      const session = await client.auth.getSession();
      if (session.error) throw normalizeRepositoryError(session.error, "sessão do usuário");
      if (!session.data.session) throw normalizeRepositoryError(new Error("Sessão encerrada."), "oportunidades");
      const limit = normalizePipelinePageLimit(request.limit, 10);
      try {
        const result = await db.rpc("listar_oportunidades_pipeline", {
          p_funil: request.funnel === "base" ? "base" : "prospecting",
          p_etapa: request.stage ?? null,
          p_busca: request.query?.trim() || null,
          p_consultor_id: isUuid(request.consultantId) ? request.consultantId : null,
          p_territorio_id: isUuid(request.territoryId) ? request.territoryId : null,
          p_limite: limit + 1,
          p_cursor_criado_em: request.cursor?.createdAt ?? null,
          p_cursor_id: isUuid(request.cursor?.id) ? request.cursor?.id : null,
        });
        if (result.error) throw result.error;
        const source = array(result.data).map(item => object(item));
        const visible = source.slice(0, limit);
        const last = visible.at(-1);
        return {
          items: visible.map(item => mapOpportunity(object(item.oportunidade), accounts)),
          total: Number(source[0]?.total_registros ?? 0),
          hasMore: source.length > limit,
          nextCursor: last ? { createdAt: String(object(last.oportunidade).criado_em), id: String(object(last.oportunidade).id) } : undefined,
        };
      } catch (error) {
        throw normalizeRepositoryError(error, "oportunidades", "Não foi possível carregar a próxima página de oportunidades.");
      }
    },

    async loadOpportunity(id, accounts) {
      if (!client || !isUuid(id)) return null;
      const session = await client.auth.getSession();
      if (session.error) throw normalizeRepositoryError(session.error, "sessão do usuário");
      if (!session.data.session) throw normalizeRepositoryError(new Error("Sessão encerrada."), "oportunidade");
      try {
        const result = await db.from("v_detalhes_oportunidades").select("*").eq("id", id).maybeSingle();
        if (result.error) throw result.error;
        if (!result.data) return null;
        const opportunity = mapOpportunity(object(result.data), accounts);
        opportunitySnapshots.set(opportunity.id, snapshot(opportunity));
        return opportunity;
      } catch (error) {
        throw normalizeRepositoryError(error, "oportunidade", "Não foi possível carregar os detalhes desta oportunidade.");
      }
    },

    async loadOpportunityHistory(id, cursor) {
      if (!client || !isUuid(id)) return { items: [], total: 0, hasMore: false };
      const result = await db.rpc("listar_historico_oportunidade", {
        p_oportunidade_id: id, p_limite: 26,
        p_cursor_ocorrido_em: cursor?.occurredAt ?? null,
        p_cursor_id: cursor?.id ?? null,
      });
      if (result.error) throw normalizeRepositoryError(result.error, "histórico da oportunidade");
      const rows = array(result.data).map(object);
      const visible = rows.slice(0, 25);
      const items: OpportunityHistoryEvent[] = visible.map(row => {
        const event = object(row.evento);
        return {
          id: String(event.id), opportunityId: String(event.oportunidade_id), category: String(event.categoria),
          actionType: String(event.tipo_acao), authorId: event.autor_id ? String(event.autor_id) : null,
          authorName: String(event.autor_nome), occurredAt: String(event.ocorrido_em), actionName: String(event.nome_acao),
          description: String(event.descricao), changes: array(event.alteracoes),
        };
      });
      const last = items.at(-1);
      return { items, total: Number(rows[0]?.total_registros ?? 0), hasMore: rows.length > 25, nextCursor: last ? { occurredAt: last.occurredAt, id: last.id } : undefined };
    },

    async loadOpportunityNotes(id) {
      if (!client || !isUuid(id)) return [];
      const result = await db.rpc("listar_notas_oportunidade", { p_oportunidade_id: id });
      if (result.error) throw normalizeRepositoryError(result.error, "notas da oportunidade");
      return array(result.data).map(item => {
        const note = object(item);
        return { id: String(note.id), content: String(note.conteudo), createdAt: String(note.criado_em), authorId: note.autor_id ? String(note.autor_id) : null, authorName: String(note.autor_nome) };
      });
    },

    async addOpportunityNote(id, content) {
      const result = await db.rpc("adicionar_nota_oportunidade", { p_oportunidade_id: id, p_conteudo: content, p_chave_idempotencia: crypto.randomUUID() });
      if (result.error) throw normalizeRepositoryError(result.error, "nota da oportunidade");
      const note = object(result.data);
      return { id: String(note.id), content: String(note.conteudo), createdAt: String(note.criado_em), authorId: note.autor_id ? String(note.autor_id) : null, authorName: String(note.autor_nome) };
    },

    async createOpportunity(input, accounts) {
      const result = await db.rpc("criar_oportunidade", { p_cadastro: {
        funil: input.funnel === "base" ? "base" : "prospecting", escola_id: input.accountId,
        territorio_comercial_id: input.territoryId, consultor_responsavel_id: input.consultantId,
        tipo_oportunidade: typeToDb(input.type), titulo: input.title, descricao: input.description || null,
        valor: input.value, proxima_reuniao_em: input.nextMeetingAt || null, previsao_fechamento_em: input.expectedCloseAt || null,
      }, p_chave_idempotencia: crypto.randomUUID() });
      if (result.error) throw normalizeRepositoryError(result.error, "criação da oportunidade");
      const saved = await this.loadOpportunity(String(result.data), accounts);
      if (!saved) throw new Error("A oportunidade foi criada, mas não pôde ser recarregada.");
      return saved;
    },

    async updateOpportunity(id, input, accounts) {
      const result = await db.rpc("atualizar_oportunidade", { p_oportunidade_id: id, p_alteracoes: {
        escola_id: input.accountId, territorio_comercial_id: input.territoryId, consultor_responsavel_id: input.consultantId,
        tipo_oportunidade: typeToDb(input.type), titulo: input.title, descricao: input.description || null,
        valor: input.value, proxima_reuniao_em: input.nextMeetingAt || null, previsao_fechamento_em: input.expectedCloseAt || null,
      }, p_chave_idempotencia: crypto.randomUUID() });
      if (result.error) throw normalizeRepositoryError(result.error, "edição da oportunidade");
      const saved = await this.loadOpportunity(id, accounts);
      if (!saved) throw new Error("A oportunidade foi atualizada, mas não pôde ser recarregada.");
      return saved;
    },

    async saveOpportunityContext(opportunity) {
      const result = await db.rpc("salvar_contexto_oportunidade", { p_oportunidade_id: opportunity.id, p_contexto: {
        dores: opportunity.pains || null, necessidades: opportunity.needs || null, objetivo: opportunity.objective || null,
        concorrente_atual: opportunity.currentCompetitor || null, tipo_negociacao_comercial: opportunity.commercialDealType || null,
        anos_contrato: opportunity.contractYears || null, janela_saida: opportunity.exitWindow || null,
        estrategia_comercial: opportunity.commercialStrategy || null, resumo_executivo: opportunity.executiveSummary || null,
        observacoes: opportunity.observations || null,
      }, p_chave_idempotencia: crypto.randomUUID() });
      if (result.error) throw normalizeRepositoryError(result.error, "contexto da oportunidade");
    },

    async saveMoverAnswers(id, answers) {
      const encoded = Object.fromEntries(Object.entries(answers).map(([field, value]) => {
        const match = field.match(/^(.+)-(\d+)$/); const category = match ? ({ Mapa: "map", "Obstáculo": "obstacle", "Validação": "validation", Evento: "event", "Reconfirmar Evento": "event_reconfirmation" } as Record<string, string>)[match[1]!] : undefined;
        return [category && match ? `${category}_${String(Number(match[2]) + 1).padStart(2, "0")}` : field, value];
      }));
      const result = await db.rpc("salvar_respostas_mover", { p_oportunidade_id: id, p_respostas: encoded, p_chave_idempotencia: crypto.randomUUID() });
      if (result.error) throw normalizeRepositoryError(result.error, "respostas MOVER");
    },

    async saveSchool(account, network, omitCommercialIntelligence = false) {
      if (!client) return account;
      const session = await client.auth.getSession();
      if (session.error) throw normalizeRepositoryError(session.error, "sessão do usuário");
      if (!session.data.session) throw normalizeRepositoryError(new Error("Sessão encerrada."), "cadastro da escola");
      try {
        const result = await db.rpc("salvar_cadastro_escola_cadastro_mestre", {
          p_cadastro: buildSchoolRegistrationPayload(account, network, omitCommercialIntelligence),
        });
        if (result.error) throw result.error;
        const persisted = mapSchoolRecord(object(result.data));
        const saved = {
          ...account,
          ...persisted,
          opportunityCount: persisted.opportunityCount ?? account.opportunityCount,
          pipelineValue: persisted.pipelineValue ?? account.pipelineValue,
          commercialVertical: account.commercialVertical,
          manager: account.manager,
        };
        accountSnapshots.set(saved.id, snapshot(saved));
        if (network) networkSnapshots.set(network.id, snapshot(network));
        return saved;
      } catch (error) {
        throw normalizeRepositoryError(error, "cadastro da escola", "Não foi possível salvar todos os dados da escola.");
      }
    },

    async validateSchoolImport(rows) {
      if (!client) throw normalizeRepositoryError(new Error("Cliente Supabase indisponível."), "validação da importação de escolas");
      const session = await client.auth.getSession();
      if (session.error) throw normalizeRepositoryError(session.error, "sessão do usuário");
      if (!session.data.session) throw normalizeRepositoryError(new Error("Sessão encerrada."), "validação da importação de escolas");
      try {
        const result = await db.rpc("validar_importacao_escolas_cadastro_mestre", { p_linhas: rows });
        if (result.error) throw result.error;
        return mapSchoolImportValidation(result.data);
      } catch (error) {
        throw normalizeRepositoryError(error, "validação da importação de escolas", "Não foi possível validar o arquivo no banco.");
      }
    },

    async importSchools(rows) {
      if (!client) throw normalizeRepositoryError(new Error("Cliente Supabase indisponível."), "importação de escolas");
      const session = await client.auth.getSession();
      if (session.error) throw normalizeRepositoryError(session.error, "sessão do usuário");
      if (!session.data.session) throw normalizeRepositoryError(new Error("Sessão encerrada."), "importação de escolas");
      try {
        const response = await db.rpc("importar_escolas_cadastro_mestre", { p_linhas: rows });
        if (response.error) throw response.error;
        const validation = mapSchoolImportValidation(response.data);
        const result: SchoolImportResult = {
          ...validation,
          sucesso: Boolean(object(response.data).sucesso),
          importadas: Number(object(response.data).importadas ?? 0),
        };
        if (!result.sucesso) return { result, accounts: [] };
        const accounts = array(object(response.data).escolas_importadas).map(item => mapSchoolRecord(object(item)));
        accounts.forEach(account => accountSnapshots.set(account.id, snapshot(account)));
        return { result, accounts };
      } catch (error) {
        throw normalizeRepositoryError(error, "importação de escolas", "Nenhuma escola foi gravada.");
      }
    },

    async validateOpportunityImport(rows) {
      if (!client) throw normalizeRepositoryError(new Error("Cliente Supabase indisponível."), "validação da importação de oportunidades");
      const session = await client.auth.getSession();
      if (session.error) throw normalizeRepositoryError(session.error, "sessão do usuário");
      if (!session.data.session) throw normalizeRepositoryError(new Error("Sessão encerrada."), "validação da importação de oportunidades");
      try {
        const result = await db.rpc("validar_importacao_oportunidades", { p_linhas: rows });
        if (result.error) throw result.error;
        return mapOpportunityImportValidation(result.data);
      } catch (error) {
        throw normalizeRepositoryError(error, "validação da importação de oportunidades", "Não foi possível validar o arquivo no banco.");
      }
    },

    async importOpportunities(rows, filename) {
      if (!client) throw normalizeRepositoryError(new Error("Cliente Supabase indisponível."), "importação de oportunidades");
      const session = await client.auth.getSession();
      if (session.error) throw normalizeRepositoryError(session.error, "sessão do usuário");
      if (!session.data.session) throw normalizeRepositoryError(new Error("Sessão encerrada."), "importação de oportunidades");
      try {
        const response = await db.rpc("importar_oportunidades", { p_linhas: rows, p_nome_arquivo: filename });
        if (response.error) throw response.error;
        const validation = mapOpportunityImportValidation(response.data);
        return { ...validation, sucesso: Boolean(object(response.data).sucesso), importadas: Number(object(response.data).importadas ?? 0) };
      } catch (error) {
        throw normalizeRepositoryError(error, "importação de oportunidades", "Nenhuma oportunidade foi gravada.");
      }
    },

    async validateNetworkImport(rows) {
      if (!client) throw normalizeRepositoryError(new Error("Cliente Supabase indisponível."), "validação da importação de redes");
      const session = await client.auth.getSession();
      if (session.error) throw normalizeRepositoryError(session.error, "sessão do usuário");
      if (!session.data.session) throw normalizeRepositoryError(new Error("Sessão encerrada."), "validação da importação de redes");
      try {
        const result = await db.rpc("validar_importacao_redes_cadastro_mestre", { p_linhas: rows });
        if (result.error) throw result.error;
        return mapNetworkImportValidation(result.data);
      } catch (error) {
        throw normalizeRepositoryError(error, "validação da importação de redes", "Não foi possível validar o arquivo no banco.");
      }
    },

    async importNetworks(rows) {
      if (!client) throw normalizeRepositoryError(new Error("Cliente Supabase indisponível."), "importação de redes");
      const session = await client.auth.getSession();
      if (session.error) throw normalizeRepositoryError(session.error, "sessão do usuário");
      if (!session.data.session) throw normalizeRepositoryError(new Error("Sessão encerrada."), "importação de redes");
      try {
        const response = await db.rpc("importar_redes_cadastro_mestre", { p_linhas: rows });
        if (response.error) throw response.error;
        const validation = mapNetworkImportValidation(response.data);
        const result: NetworkImportResult = { ...validation, sucesso: Boolean(object(response.data).sucesso), importadas: Number(object(response.data).importadas ?? 0) };
        if (!result.sucesso) return { result, networks: [] };
        const networks = (await fetchMasterNetworks()).map(mapNetworkRecord);
        networks.forEach(network => networkSnapshots.set(network.id, snapshot(network)));
        return { result, networks };
      } catch (error) {
        throw normalizeRepositoryError(error, "importação de redes", "Nenhuma rede foi gravada.");
      }
    },

    async inactivateSchool(id) {
      if (!client) throw normalizeRepositoryError(new Error("Cliente Supabase indisponível."), "inativação da escola");
      const session = await client.auth.getSession();
      if (session.error) throw normalizeRepositoryError(session.error, "sessão do usuário");
      if (!session.data.session) throw normalizeRepositoryError(new Error("Sessão encerrada."), "inativação da escola");
      try {
        const result = await db.rpc("inativar_escola_cadastro_mestre", { p_escola_id: id });
        if (result.error) throw result.error;
        const persisted = mapSchoolRecord(object(result.data));
        const prior = accountSnapshots.has(id) ? JSON.parse(accountSnapshots.get(id)!) as Account : undefined;
        const saved = {
          ...prior,
          ...persisted,
          opportunityCount: persisted.opportunityCount ?? prior?.opportunityCount,
          pipelineValue: persisted.pipelineValue ?? prior?.pipelineValue,
          commercialVertical: persisted.commercialVertical || prior?.commercialVertical || "",
          manager: persisted.manager || prior?.manager || "",
        };
        accountSnapshots.set(saved.id, snapshot(saved));
        return saved;
      } catch (error) {
        throw normalizeRepositoryError(error, "inativação da escola", "Não foi possível inativar a escola.");
      }
    },

    async saveTerritory(input) {
      if (!client) throw normalizeRepositoryError(new Error("Cliente Supabase indisponível."), "cadastro do território");
      const session = await client.auth.getSession();
      if (session.error) throw normalizeRepositoryError(session.error, "sessão do usuário");
      if (!session.data.session) throw normalizeRepositoryError(new Error("Sessão encerrada."), "cadastro do território");
      try {
        const result = await db.rpc("salvar_cadastro_territorio_cadastro_mestre", {
          p_territorio: buildTerritoryPayload(input),
        });
        if (result.error) throw result.error;
        return mapTerritoryRecord(object(result.data));
      } catch (error) {
        throw normalizeRepositoryError(error, "cadastro do território", "Não foi possível salvar o território comercial.");
      }
    },

    async saveNetwork(input) {
      if (!client) throw normalizeRepositoryError(new Error("Cliente Supabase indisponível."), "cadastro da rede");
      const session = await client.auth.getSession();
      if (session.error) throw normalizeRepositoryError(session.error, "sessão do usuário");
      if (!session.data.session) throw normalizeRepositoryError(new Error("Sessão encerrada."), "cadastro da rede");
      try {
        const result = await db.rpc("salvar_cadastro_rede_cadastro_mestre", {
          p_rede: buildNetworkPayload(input),
        });
        if (result.error) throw result.error;
        const saved = mapNetworkRecord(object(result.data));
        networkSnapshots.set(saved.id, snapshot(saved));
        return saved;
      } catch (error) {
        throw normalizeRepositoryError(error, "cadastro da rede", "Não foi possível salvar a rede de ensino.");
      }
    },

    async saveManagedUser(input) {
      if (!client) throw normalizeRepositoryError(new Error("Cliente Supabase indisponível."), "gestão de usuários");
      try {
        const result = await client.functions.invoke("gerenciar-usuarios", { body: buildManagedUserRequest(input) });
        if (result.error) {
          let detail = result.error.message;
          try {
            const response = (result.error as any).context as Response | undefined;
            const payload = response ? await response.clone().json() : null;
            detail = payload?.erro ?? detail;
          } catch { /* mantém a mensagem de transporte */ }
          throw new Error(detail);
        }
        const payload = object(result.data);
        if (!payload.usuario) throw new Error(String(payload.erro ?? "O servidor não devolveu o usuário salvo."));
        return mapManagedUser(payload.usuario);
      } catch (error) {
        throw normalizeRepositoryError(error, "gestão de usuários", "Não foi possível salvar o usuário.");
      }
    },

    async resetManagedUserPassword(userId, password) {
      if (!client) throw normalizeRepositoryError(new Error("Cliente Supabase indisponível."), "redefinição de senha");
      try {
        const result = await client.functions.invoke("gerenciar-usuarios", { body: { acao: "redefinir_senha", usuario_id: userId, senha: password } });
        if (result.error) throw result.error;
      } catch (error) {
        throw normalizeRepositoryError(error, "redefinição de senha", "Não foi possível definir a nova senha.");
      }
    },

    async saveAccessRole(input) {
      try {
        const result = await db.rpc("salvar_papel_acesso_gestao", { p_papel: buildAccessRolePayload(input) });
        if (result.error) throw result.error;
        return mapAccessRole(result.data);
      } catch (error) {
        throw normalizeRepositoryError(error, "papéis de acesso", "Não foi possível salvar o papel de acesso.");
      }
    },

    async saveBusinessVertical(input) {
      try {
        const result = await db.rpc("salvar_vertical_negocio_gestao", { p_vertical: buildBusinessVerticalPayload(input) });
        if (result.error) throw result.error;
        return mapBusinessVertical(result.data);
      } catch (error) {
        throw normalizeRepositoryError(error, "verticais de negócio", "Não foi possível salvar a vertical.");
      }
    },

    async saveCommercialRegion(input) {
      try {
        const result = await db.rpc("salvar_regiao_comercial_gestao", { p_regiao: buildCommercialRegionPayload(input) });
        if (result.error) throw result.error;
        return mapCommercialRegion(result.data);
      } catch (error) {
        throw normalizeRepositoryError(error, "regiões comerciais", "Não foi possível salvar a região.");
      }
    },

    async save(store) {
      if (!client) return;
      const session = await client.auth.getSession();
      if (session.error) throw normalizeRepositoryError(session.error, "sessão do usuário");
      if (!session.data.session) return;
      const currentUserId = session.data.session.user.id;
      try {
        const changedAccounts = store.master.accounts.filter(item => accountSnapshots.get(item.id) !== snapshot(item));
        const existingSchools = changedAccounts.filter(item => isUuid(item.id)).map(item => ({
          id: item.id, codigo_escola: item.schoolId, nome_escola: item.schoolName,
          razao_social: item.razaoSocial, nome_fantasia: item.nomeFantasia,
          cnpj: item.cnpj.replace(/\D/g, "") || null, codigo_sic: item.sic || null,
          codigo_mec: item.mecCode || null, segmento: item.segment, porte: item.size,
          site: item.website || null, situacao_cadastro: statusToDb(item.accountStatus),
          rede_ensino_id: item.networkId, quantidade_alunos: item.totalStudents,
          atualizado_por: currentUserId,
          ...(!accountSnapshots.has(item.id) ? { criado_por: currentUserId } : {}),
        }));
        const newSchools = changedAccounts.filter(item => !isUuid(item.id)).map(item => ({
          codigo_escola: item.schoolId || item.id, nome_escola: item.schoolName,
          razao_social: item.razaoSocial, nome_fantasia: item.nomeFantasia,
          cnpj: item.cnpj.replace(/\D/g, "") || null, codigo_sic: item.sic || null,
          codigo_mec: item.mecCode || null, segmento: item.segment, porte: item.size,
          site: item.website || null, situacao_cadastro: statusToDb(item.accountStatus),
          rede_ensino_id: item.networkId, quantidade_alunos: item.totalStudents,
          criado_por: currentUserId,
          atualizado_por: currentUserId,
        }));
        if (existingSchools.length) {
          const result = await db.from("escolas").upsert(existingSchools, { onConflict: "id" });
          if (result.error) throw result.error;
        }
        if (newSchools.length) {
          const result = await db.from("escolas").upsert(newSchools, { onConflict: "codigo_escola" });
          if (result.error) throw result.error;
        }
        const profiles = changedAccounts.filter(item => isUuid(item.id)).map(item => ({
          escola_id: item.id,
          classificacao: item.classification === "Não informado" ? null : ({ Premium: "premium", "Intermediário": "intermediate", Popular: "popular" } as const)[item.classification],
          faixa_alunos: item.studentRange, pontuacao_comercial: item.commercialScore,
          pontuacao_total: item.totalScore, potencial: item.potential,
          pontuacao_saude: item.healthScore ?? null,
          conta_estrategica: item.isKeyAccount == null ? null : item.isKeyAccount === "Sim",
          tipo_carteira: item.portfolioType === "Base" ? "base" : "prospecting",
          receita_liquida_atual: item.currentNetRevenue ?? null,
          ativacao_sm_direto: item.smDirectActivation ?? null,
          nec: item.nec === "Não informado" ? null : item.nec === "Sim",
          validacao_pendente: Boolean(item.pendingValidation),
        }));
        if (profiles.length) {
          const result = await db.from("perfis_comerciais_escolas").upsert(profiles, { onConflict: "escola_id" });
          if (result.error) throw result.error;
        }
        const contacts = changedAccounts.filter(item => isUuid(item.id)).map(item => {
          if (!isUuid(item.contact.id ?? "")) {
            throw new Error(`O contato principal da escola ${item.schoolId} não possui um identificador válido.`);
          }
          const previousSnapshot = accountSnapshots.get(item.id);
          const previous = previousSnapshot ? JSON.parse(previousSnapshot) as Account : null;
          return {
            id: item.contact.id,
            escola_id: item.id,
            nome_completo: item.contact.name,
            cargo: item.contact.role || null,
            papel_relacionamento: item.contact.relationshipRole || null,
            telefone: item.contact.phone || null,
            email: item.contact.email || null,
            principal: item.contact.isPrimary ?? true,
            inicio_vigencia: item.contact.validFrom ?? item.createdAt,
            fim_vigencia: item.contact.validTo ?? null,
            atualizado_por: currentUserId,
            ...(!previous || previous.contact.id !== item.contact.id
              ? { criado_por: currentUserId }
              : {}),
          };
        });
        if (contacts.length) {
          const result = await db.from("contatos").upsert(contacts, { onConflict: "id" });
          if (result.error) throw result.error;
        }
        for (const account of changedAccounts.filter(item => isUuid(item.id))) {
          const previousSnapshot = accountSnapshots.get(account.id);
          const previous = previousSnapshot ? JSON.parse(previousSnapshot) as Account : null;
          const assignmentChanged = !previous
            || previous.territoryId !== account.territoryId
            || previous.consultantId !== account.consultantId;
          if (!assignmentChanged) continue;
          const result = await db.rpc("definir_vinculo_comercial_escola", {
            p_escola_id: account.id,
            p_territorio_comercial_id: account.territoryId,
            p_consultor_id: account.consultantId,
            p_motivo: previous ? "Alteração no cadastro da escola" : "Cadastro inicial da escola",
          });
          if (result.error) throw result.error;
        }
        changedAccounts.forEach(account => accountSnapshots.set(account.id, snapshot(account)));
        // Oportunidades, contexto e MOVER usam exclusivamente RPCs transacionais.
        // O salvamento genérico não pode contornar validações nem criar histórico duplicado.
        const changedOpportunities: Opportunity[] = [];
        if (changedOpportunities.length) {
          const referenceResults = await Promise.all([
            db.from("funis_comerciais").select("id, codigo"),
            db.from("etapas_funis").select("id, funil_comercial_id, codigo"),
          ]);
          if (referenceResults[0].error || referenceResults[1].error) throw referenceResults[0].error ?? referenceResults[1].error;
          const pipelineByCode = new Map(array(referenceResults[0].data).map(row => [row.codigo, row.id]));
          const stageByKey = new Map(array(referenceResults[1].data).map(row => [row.funil_comercial_id + ":" + row.codigo, row.id]));
          for (const opportunity of changedOpportunities) {
          const pipelineId = pipelineByCode.get(opportunity.funnel === "base" ? "base" : "prospecting");
          const payload: Record<string, unknown> = {
            numero: opportunity.number, escola_id: opportunity.accountId,
            funil_comercial_id: pipelineId, consultor_responsavel_id: opportunity.consultantId,
            territorio_comercial_id: opportunity.territoryId,
            tipo_oportunidade: typeToDb(opportunity.type), titulo: opportunity.description,
            descricao: opportunity.executiveSummary || null, valor: opportunity.value,
            probabilidade: opportunity.probability / 100, proxima_reuniao_em: opportunity.nextMeeting || null,
            previsao_fechamento_em: opportunity.expectedCloseAt || null,
          };
          let saved;
          if (isUuid(opportunity.id)) {
            saved = await db.from("oportunidades").update(payload).eq("id", opportunity.id).select("id").single();
          } else {
            payload.etapa_funil_id = stageByKey.get(pipelineId + ":" + opportunity.stage);
            saved = await db.from("oportunidades").upsert(payload, { onConflict: "numero" }).select("id").single();
          }
          if (saved.error) throw saved.error;
          const context = await db.from("contextos_oportunidades").upsert({
            oportunidade_id: saved.data.id, dores: opportunity.pains || null,
            necessidades: opportunity.needs || null, objetivo: opportunity.objective || null,
            concorrente_atual: opportunity.currentCompetitor || null,
            tipo_negociacao_comercial: opportunity.commercialDealType || null,
            anos_contrato: opportunity.contractYears || null, janela_saida: opportunity.exitWindow || null,
            estrategia_comercial: opportunity.commercialStrategy || null,
            resumo_executivo: opportunity.executiveSummary || null, observacoes: opportunity.observations || null,
          }, { onConflict: "oportunidade_id" });
          if (context.error) throw context.error;
            opportunitySnapshots.set(opportunity.id, snapshot(opportunity));
          }
        }
        const changedAnswers: [string, string][] = [];
        if (changedAnswers.length) {
          const questions = await db.from("perguntas_mover").select("id, codigo, categoria");
          if (questions.error) throw questions.error;
          const questionByField = new Map<string, string>();
          array(questions.data).forEach(question => {
            const label = categoryLabels[question.categoria];
            const match = String(question.codigo).match(/_(\d+)$/);
            if (label && match) questionByField.set(label + "-" + (Number(match[1]) - 1), question.id);
          });
          const answers = changedAnswers.flatMap(([key, answer]) => {
          const separator = key.indexOf(":");
          const opportunityId = key.slice(0, separator);
          const questionId = questionByField.get(key.slice(separator + 1));
          return isUuid(opportunityId) && questionId
            ? [{ oportunidade_id: opportunityId, pergunta_id: questionId, texto_resposta: answer.trim() }]
            : [];
          });
          if (answers.length) {
            const result = await db.from("respostas_mover").upsert(answers, { onConflict: "oportunidade_id,pergunta_id" });
            if (result.error) throw result.error;
          }
          changedAnswers.forEach(([key, answer]) => moverSnapshots.set(key, snapshot(answer)));
        }
      } catch (error) {
        throw normalizeRepositoryError(error, "salvamento do CRM");
      }
    },

    async clear() {
      // Registros comerciais são arquivados; a aplicação nunca faz exclusão física.
    },
  };
}
