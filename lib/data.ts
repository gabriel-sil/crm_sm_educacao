export type Stage = "proposta" | "negociacao" | "contrato" | "ganho" | "perdido" | "aguardando_assinatura" | "contrato_assinado" | "declinado_perdido";

export type Opportunity = {
  id: string; company: string; value: number; owner: { name: string; initials: string };
  contact: { name: string; role: string }; createdAt: string; nextMeeting: string; stage: Stage;
  segment: string; website: string; description: string;
  accountId: string;
  networkId: string; maintainerId: string; territoryId: string; consultantId: string;
  number: string; type: "Renovação" | "Expansão" | "Cross Sell" | "Nova Venda";
  schoolName: string; network: string; congregation: string; maintainer: string; territory: string; vertical: string;
  probability: number; accountScore: number; studentRange: string; totalStudents: number; accountStatus: AccountStatus;
  city: string; state: string; updatedAt: string; expectedCloseAt: string; closedAt: string;
  pains: string; needs: string; objective: string; currentCompetitor: string;
  commercialStrategy: string; executiveSummary: string; observations: string; products: OpportunityProduct[];
};

export type Account = {
  id: string; razaoSocial: string; nomeFantasia: string; cnpj: string; segment: string;
  size: string; website: string; address: string; owner: { name: string; initials: string };
  contact: { name: string; role: string; email: string }; createdAt: string; updatedAt: string;
  schoolId: string; schoolName: string; sic: string; mecCode: string; accountStatus: AccountStatus;
  network: string; congregation: string; maintainer: string; networkType: string; networkId: string;
  maintainerId: string; territoryId: string; consultantId: string;
  state: string; city: string; zipCode: string; street: string; streetNumber: string;
  complement: string; neighborhood: string; municipalityCode: string; microregion: string; mesoregion: string;
  totalStudents: number; earlyChildhoodStudents: number; elementaryOneStudents: number;
  elementaryTwoStudents: number; highSchoolStudents: number; classification: "Premium" | "Intermediário" | "Popular";
  studentRange: string; commercialScore: number; totalScore: number; salesTerritory: string; commercialVertical: string;
  commercialMo: string; consultant: { name: string; initials: string }; manager: string; previousTerritory: string; potential: string;
  confession?: string; isNetwork?: "Sim" | "Não"; nec?: "Sim" | "Não"; matrix?: "A" | "B" | "C" | "D" | "E";
  smAdoption?: number; smShare?: number; adoptions2026?: string;
  strategy?: "Antecipar Renovar" | "Conquistar" | "Expandir e Fidelizar" | "Renovar de Imediato"; mappedOpportunity?: "Sim" | "Não";
  ftdOpening?: "FTD em Literatura" | "FTD em Didáticos" | "FTD em Sistema de Ensino" | "FTD em Sistema de Ensino, UDP" | "FTD em UDP" | "FTD em Didáticos, Literatura" | "FTD em Ensino Religioso" | "FTD em Didáticos, Ensino Religioso" | "FTD em Ensino Religioso, Literatura";
  aiActionPlan?: string; healthScore?: number; relationshipTemperature?: "Bloqueador" | "Frio - Transacional" | "Morno - Parceiro" | "Não mapeado" | "Quente - Embaixador";
  riskSignal?: "Nenhum — escola estável" | "Concorrente em conversa avançada" | "Troca recente de direção/mantenedor" | "Restrição financeira da escola" | "Mudança de coordenação pedagógica" | "Reclamação ativa de material ou atendimento" | "Queda de alunos no último ano";
  growthPotential?: "Nenhum identificado" | "Baixo — fricção alta" | "Médio — âncora claro" | "Alto — multiproduto evidente";
  portfolioType?: "Prospecção" | "Base"; currentNetRevenue?: number; smDirectActivation?: number; ecosExperience?: "Sim" | "Não"; bettStand?: "Sim" | "Não"; bettSponsored?: "Sim" | "Não";
};

export type AccountStatus = "Cliente Ativo" | "Cliente Inativo" | "Incluído" | "Aguardando Exclusão" | "Aguardando Inativação";

export type Network = { id: string; name: string; type: string; congregation: string; description: string; observations: string; status: "Ativo" | "Inativo" };
export type Maintainer = { id: string; name: string; cnpj: string; networkId: string; phone: string; email: string; observations: string; status: "Ativo" | "Inativo" };
export type Territory = { id: string; code: string; name: string; vertical: string; regional: string; manager: string; status: "Ativo" | "Inativo" };
export type Consultant = { id: string; name: string; email: string; phone: string; role: string; manager: string; director: string; regional: string; territoryId: string; vertical: string; status: "Ativo" | "Inativo" | "Afastado" };
export type Product = { id: string; name: string; category: "Conteúdo" | "Plataforma" | "Avaliação" | "Soluções Digitais" | "Consultoria" | "Serviços"; subcategory: string; line: string; description: string; status: "Ativo" | "Inativo" };
export type OpportunityProduct = { productId: string; quantity: number; value: number; discount: number };
export type Contract = { id: string; accountId: string; title: string; status: "Ativo" | "Encerrado" | "Em renovação"; startedAt: string; endedAt?: string };
export type HistoryEntry = { id: string; entityType: "Escola" | "Oportunidade" | "Contrato"; entityId: string; changedAt: string; user: string; field: string; oldValue: string; newValue: string };

export type Proposal = {
  id: string; titulo: string; versao: number; valor: number; validade: string;
  status: "Rascunho" | "Enviada" | "Aceita" | "Recusada"; autor: string; createdAt: string;
  servicos: { nome: string; descricao?: string; valor: number }[]; formaPagamento: string;
  condicoesPagamento?: string; aprovacao: { status: "Pendente" | "Aprovada" | "Recusada"; aprovadoPor?: string; aprovadoEm?: string };
  dataInicioProjeto?: string; dataFimPrevista?: string; assinante: { nome: string; cargo?: string; email?: string; assinadoEm?: string };
  escopo?: string[]; observacoes?: string;
};

export const stages: { key: Stage; label: string; color: string }[] = [
  { key: "proposta", label: "Não iniciada", color: "#94A3B8" },
  { key: "negociacao", label: "Diagnóstico (MQL)", color: "#60A5FA" },
  { key: "contrato", label: "Validação Pedagógica (SQL)", color: "#A78BFA" },
  { key: "ganho", label: "Proposta Comercial (SAL)", color: "#FBBF24" },
  { key: "perdido", label: "Negociação (SAL)", color: "#FB923C" },
  { key: "aguardando_assinatura", label: "Aguardando Assinatura (SAL)", color: "#38BDF8" },
  { key: "contrato_assinado", label: "Contrato Assinado (WON)", color: "#10B981" },
  { key: "declinado_perdido", label: "Declinado/Perdido", color: "#FB7185" },
];

const owners = { MS: { name: "Matheus Silva", initials: "MS" }, AC: { name: "Ana Costa", initials: "AC" }, RL: { name: "Rafael Lima", initials: "RL" }, JM: { name: "Júlia Mendes", initials: "JM" } };
const dt = (date: string) => `${date}T10:00:00-03:00`;

type RawAccount = Pick<Account, "id" | "razaoSocial" | "nomeFantasia" | "cnpj" | "segment" | "size" | "website" | "address" | "owner" | "contact" | "createdAt" | "updatedAt">;
type RawOpportunity = Pick<Opportunity, "id" | "company" | "value" | "owner" | "contact" | "createdAt" | "nextMeeting" | "stage" | "segment" | "website" | "description" | "accountId">;

const rawAccounts: RawAccount[] = [
  { id: "construtora-atlas", razaoSocial: "Construtora Atlas Ltda.", nomeFantasia: "Construtora Atlas", cnpj: "12.345.678/0001-90", segment: "Construção Civil", size: "180 colaboradores", website: "atlasconstrucoes.com.br", address: "Av. Paulista, 1250 · Bela Vista · São Paulo, SP", owner: owners.MS, contact: { name: "Carlos Andrade", role: "CEO", email: "carlos.andrade@atlasconstrucoes.com.br" }, createdAt: dt("2026-05-12"), updatedAt: dt("2026-06-27") },
  { id: "grupo-orion", razaoSocial: "Grupo Orion Industrial S.A.", nomeFantasia: "Grupo Orion", cnpj: "23.456.789/0001-21", segment: "Indústria", size: "500–1.000 colaboradores", website: "grupoorion.com.br", address: "Rod. Anhanguera, km 88 · Campinas, SP", owner: owners.AC, contact: { name: "Fernanda Lima", role: "Diretora Financeira", email: "fernanda.lima@grupoorion.com.br" }, createdAt: dt("2026-05-05"), updatedAt: dt("2026-06-28") },
  { id: "zeta-tech", razaoSocial: "Zeta Tecnologia Ltda.", nomeFantasia: "Zeta Tech", cnpj: "34.567.890/0001-32", segment: "Tecnologia", size: "51–200 colaboradores", website: "zetatech.com.br", address: "Rua Oscar Freire, 810 · Pinheiros · São Paulo, SP", owner: owners.RL, contact: { name: "Ricardo Souza", role: "Gerente de TI", email: "ricardo.souza@zetatech.com.br" }, createdAt: dt("2026-05-18"), updatedAt: dt("2026-06-26") },
  { id: "alpha-empreendimentos", razaoSocial: "Alpha Empreendimentos S.A.", nomeFantasia: "Alpha Empreendimentos", cnpj: "45.678.901/0001-43", segment: "Imobiliário", size: "201–500 colaboradores", website: "alpha.com.br", address: "Rua Funchal, 418 · Vila Olímpia · São Paulo, SP", owner: owners.MS, contact: { name: "Pedro Henrique", role: "Diretor", email: "pedro.henrique@alpha.com.br" }, createdAt: dt("2026-04-11"), updatedAt: dt("2026-06-21") },
  { id: "buildcorp", razaoSocial: "BuildCorp Engenharia Ltda.", nomeFantasia: "BuildCorp", cnpj: "56.789.012/0001-54", segment: "Construção", size: "201–500 colaboradores", website: "buildcorp.com.br", address: "Av. Brigadeiro Faria Lima, 1620 · São Paulo, SP", owner: owners.JM, contact: { name: "Marina Reis", role: "COO", email: "marina.reis@buildcorp.com.br" }, createdAt: dt("2026-05-09"), updatedAt: dt("2026-06-24") },
  { id: "obras-cia", razaoSocial: "Obras & Cia Serviços Ltda.", nomeFantasia: "Obras & Cia", cnpj: "67.890.123/0001-65", segment: "Construção", size: "51–200 colaboradores", website: "obrasecia.com.br", address: "Rua das Flores, 230 · Santo André, SP", owner: owners.AC, contact: { name: "Lucas Pinheiro", role: "Sócio", email: "lucas.pinheiro@obrasecia.com.br" }, createdAt: dt("2026-05-14"), updatedAt: dt("2026-06-20") },
  { id: "inova-construtora", razaoSocial: "Inova Construtora Ltda.", nomeFantasia: "Inova Construtora", cnpj: "78.901.234/0001-76", segment: "Construção", size: "51–200 colaboradores", website: "inovaconstrutora.com.br", address: "Av. João Cabral, 752 · São Paulo, SP", owner: owners.RL, contact: { name: "Sofia Martins", role: "CFO", email: "sofia.martins@inovaconstrutora.com.br" }, createdAt: dt("2026-05-21"), updatedAt: dt("2026-06-23") },
  { id: "grupo-prime", razaoSocial: "Grupo Prime Varejo S.A.", nomeFantasia: "Grupo Prime", cnpj: "89.012.345/0001-87", segment: "Varejo", size: "201–500 colaboradores", website: "grupoprime.com.br", address: "Av. Rebouças, 990 · São Paulo, SP", owner: owners.MS, contact: { name: "Diego Vieira", role: "Diretor Comercial", email: "diego.vieira@grupoprime.com.br" }, createdAt: dt("2026-05-24"), updatedAt: dt("2026-06-19") },
  { id: "grupo-sigma", razaoSocial: "Grupo Sigma Serviços S.A.", nomeFantasia: "Grupo Sigma", cnpj: "90.123.456/0001-98", segment: "Serviços", size: "201–500 colaboradores", website: "gruposigma.com.br", address: "Rua Verbo Divino, 1400 · São Paulo, SP", owner: owners.JM, contact: { name: "Renata Alves", role: "VP", email: "renata.alves@gruposigma.com.br" }, createdAt: dt("2026-05-20"), updatedAt: dt("2026-06-22") },
  { id: "projeto-forte", razaoSocial: "Projeto Forte Engenharia Ltda.", nomeFantasia: "Projeto Forte", cnpj: "01.234.567/0001-09", segment: "Engenharia", size: "51–200 colaboradores", website: "projetoforte.com.br", address: "Av. Nove de Julho, 2300 · São Paulo, SP", owner: owners.AC, contact: { name: "Bruno Lacerda", role: "Sócio-fundador", email: "bruno.lacerda@projetoforte.com.br" }, createdAt: dt("2026-05-30"), updatedAt: dt("2026-06-25") },
];

const rawOpportunities: RawOpportunity[] = [
  { id: "construtora-atlas", company: "Construtora Atlas", value: 48000, owner: owners.MS, contact: { name: "Carlos Andrade", role: "CEO" }, createdAt: dt("2026-05-12"), nextMeeting: dt("2026-06-29"), stage: "negociacao", segment: "Construção Civil", website: "atlasconstrucoes.com.br", description: "Gestão financeira e integração com ERP para obras.", accountId: "construtora-atlas" },
  { id: "grupo-orion", company: "Grupo Orion", value: 120000, owner: owners.AC, contact: { name: "Fernanda Lima", role: "Diretora Financeira" }, createdAt: dt("2026-05-05"), nextMeeting: dt("2026-06-30"), stage: "contrato", segment: "Indústria", website: "grupoorion.com.br", description: "Modernização financeira enterprise.", accountId: "grupo-orion" },
  { id: "zeta-tech", company: "Zeta Tech", value: 55000, owner: owners.RL, contact: { name: "Ricardo Souza", role: "Gerente de TI" }, createdAt: dt("2026-05-18"), nextMeeting: dt("2026-06-28"), stage: "negociacao", segment: "Tecnologia", website: "zetatech.com.br", description: "Consolidação de processos operacionais.", accountId: "zeta-tech" },
  { id: "alpha-empreendimentos", company: "Alpha Empreendimentos", value: 185000, owner: owners.MS, contact: { name: "Pedro Henrique", role: "Diretor" }, createdAt: dt("2026-04-11"), nextMeeting: dt("2026-07-02"), stage: "ganho", segment: "Imobiliário", website: "alpha.com.br", description: "Implantação Enterprise.", accountId: "alpha-empreendimentos" },
  { id: "buildcorp", company: "BuildCorp", value: 110000, owner: owners.JM, contact: { name: "Marina Reis", role: "COO" }, createdAt: dt("2026-05-09"), nextMeeting: dt("2026-07-01"), stage: "contrato", segment: "Construção", website: "buildcorp.com.br", description: "Plataforma de gestão de obras.", accountId: "buildcorp" },
  { id: "obras-cia", company: "Obras & Cia", value: 45000, owner: owners.AC, contact: { name: "Lucas Pinheiro", role: "Sócio" }, createdAt: dt("2026-05-14"), nextMeeting: dt("2026-06-29"), stage: "proposta", segment: "Construção", website: "obrasecia.com.br", description: "Diagnóstico comercial.", accountId: "obras-cia" },
  { id: "inova-construtora", company: "Inova Construtora", value: 60000, owner: owners.RL, contact: { name: "Sofia Martins", role: "CFO" }, createdAt: dt("2026-05-21"), nextMeeting: dt("2026-07-03"), stage: "proposta", segment: "Construção", website: "inovaconstrutora.com.br", description: "Visibilidade financeira em obras.", accountId: "inova-construtora" },
  { id: "grupo-prime", company: "Grupo Prime", value: 72000, owner: owners.MS, contact: { name: "Diego Vieira", role: "Diretor Comercial" }, createdAt: dt("2026-05-24"), nextMeeting: dt("2026-06-30"), stage: "proposta", segment: "Varejo", website: "grupoprime.com.br", description: "Dados comerciais unificados.", accountId: "grupo-prime" },
  { id: "grupo-sigma", company: "Grupo Sigma", value: 65000, owner: owners.JM, contact: { name: "Renata Alves", role: "VP" }, createdAt: dt("2026-05-20"), nextMeeting: dt("2026-07-01"), stage: "negociacao", segment: "Serviços", website: "gruposigma.com.br", description: "Automação de indicadores.", accountId: "grupo-sigma" },
  { id: "projeto-forte", company: "Projeto Forte", value: 65000, owner: owners.AC, contact: { name: "Bruno Lacerda", role: "Sócio-fundador" }, createdAt: dt("2026-05-30"), nextMeeting: dt("2026-07-04"), stage: "perdido", segment: "Engenharia", website: "projetoforte.com.br", description: "Planejamento integrado.", accountId: "projeto-forte" },
  { id: "construtora-atlas-expansao", company: "Construtora Atlas", value: 76000, owner: owners.AC, contact: { name: "Carlos Andrade", role: "CEO" }, createdAt: dt("2026-06-01"), nextMeeting: dt("2026-07-06"), stage: "proposta", segment: "Construção Civil", website: "atlasconstrucoes.com.br", description: "Expansão para novas obras e módulos de engenharia.", accountId: "construtora-atlas" },
  { id: "grupo-orion-renovacao", company: "Grupo Orion", value: 88000, owner: owners.MS, contact: { name: "Fernanda Lima", role: "Diretora Financeira" }, createdAt: dt("2026-06-03"), nextMeeting: dt("2026-07-08"), stage: "negociacao", segment: "Indústria", website: "grupoorion.com.br", description: "Renovação e ampliação de licenças Enterprise.", accountId: "grupo-orion" },
  { id: "zeta-tech-analytics", company: "Zeta Tech", value: 35000, owner: owners.RL, contact: { name: "Ricardo Souza", role: "Gerente de TI" }, createdAt: dt("2026-06-06"), nextMeeting: dt("2026-07-10"), stage: "contrato", segment: "Tecnologia", website: "zetatech.com.br", description: "Módulo de analytics e governança de dados.", accountId: "zeta-tech" },
];

type SchoolProfile = Required<Pick<Account, "schoolName" | "razaoSocial" | "nomeFantasia" | "cnpj" | "segment" | "network" | "congregation" | "maintainer" | "networkType" | "networkId" | "state" | "city" | "totalStudents" | "classification" | "studentRange" | "commercialScore" | "salesTerritory" | "commercialVertical" | "accountStatus">>;
const schoolProfiles: Record<string, SchoolProfile> = {
  "construtora-atlas": { schoolName: "Colégio La Salle Paulista", razaoSocial: "Sociedade Educacional La Salle Ltda.", nomeFantasia: "Colégio La Salle Paulista", cnpj: "12.345.678/0001-90", segment: "Educação Básica", network: "Rede La Salle", congregation: "Irmãos Lassalistas", maintainer: "Mantenedora La Salle SP", networkType: "Confessional", networkId: "RLS-001", state: "SP", city: "São Paulo", totalStudents: 1840, classification: "Premium", studentRange: "Faixa 4", commercialScore: 85, salesTerritory: "CSP1", commercialVertical: "Educação Básica", accountStatus: "Cliente Ativo" },
  "grupo-orion": { schoolName: "Colégio Marista Arquidiocesano", razaoSocial: "União Sul Brasileira de Educação e Ensino", nomeFantasia: "Marista Arquidiocesano", cnpj: "23.456.789/0001-21", segment: "Educação Básica", network: "Maristas", congregation: "Irmãos Maristas", maintainer: "UBEE", networkType: "Confessional", networkId: "MAR-014", state: "SP", city: "São Paulo", totalStudents: 3260, classification: "Premium", studentRange: "Faixa 5", commercialScore: 91, salesTerritory: "CSP2", commercialVertical: "Educação Básica", accountStatus: "Cliente Ativo" },
  "zeta-tech": { schoolName: "Colégio Santa Maria", razaoSocial: "Instituto das Irmãs de Santa Maria", nomeFantasia: "Colégio Santa Maria", cnpj: "34.567.890/0001-32", segment: "Educação Básica", network: "Rede Santa Maria", congregation: "Irmãs de Santa Maria", maintainer: "Mantenedora Santa Maria", networkType: "Confessional", networkId: "RSM-022", state: "SP", city: "São Paulo", totalStudents: 1450, classification: "Premium", studentRange: "Faixa 4", commercialScore: 78, salesTerritory: "CSP1", commercialVertical: "Educação Básica", accountStatus: "Cliente Ativo" },
  "alpha-empreendimentos": { schoolName: "Colégio Salesiano Dom Bosco", razaoSocial: "Inspetoria Salesiana de São Paulo", nomeFantasia: "Salesiano Dom Bosco", cnpj: "45.678.901/0001-43", segment: "Educação Básica", network: "Salesianos", congregation: "Salesianos de Dom Bosco", maintainer: "Inspetoria Salesiana", networkType: "Confessional", networkId: "SAL-008", state: "MG", city: "Belo Horizonte", totalStudents: 2120, classification: "Premium", studentRange: "Faixa 5", commercialScore: 88, salesTerritory: "CMG1", commercialVertical: "Educação Básica", accountStatus: "Cliente Ativo" },
  "buildcorp": { schoolName: "Colégio Nossa Senhora das Dores", razaoSocial: "Associação Educacional Nossa Senhora das Dores", nomeFantasia: "Colégio das Dores", cnpj: "56.789.012/0001-54", segment: "Educação Básica", network: "Rede Santa Maria", congregation: "Irmãs de Santa Maria", maintainer: "Mantenedora das Dores", networkType: "Confessional", networkId: "RSM-031", state: "MG", city: "Belo Horizonte", totalStudents: 980, classification: "Intermediário", studentRange: "Faixa 3", commercialScore: 72, salesTerritory: "CMG1", commercialVertical: "Educação Básica", accountStatus: "Cliente Ativo" },
  "obras-cia": { schoolName: "Colégio São José", razaoSocial: "Associação Educacional São José", nomeFantasia: "Colégio São José", cnpj: "67.890.123/0001-65", segment: "Educação Básica", network: "Rede São José", congregation: "Irmãs de São José", maintainer: "Mantenedora São José", networkType: "Confessional", networkId: "RSJ-006", state: "RJ", city: "Rio de Janeiro", totalStudents: 720, classification: "Intermediário", studentRange: "Faixa 2", commercialScore: 67, salesTerritory: "CRJ1", commercialVertical: "Educação Básica", accountStatus: "Incluído" },
  "inova-construtora": { schoolName: "Escola Crescer", razaoSocial: "Escola Crescer Educação Infantil Ltda.", nomeFantasia: "Escola Crescer", cnpj: "78.901.234/0001-76", segment: "Educação Infantil", network: "Independente", congregation: "Não se aplica", maintainer: "Escola Crescer Ltda.", networkType: "Independente", networkId: "IND-045", state: "SP", city: "Campinas", totalStudents: 410, classification: "Popular", studentRange: "Faixa 1", commercialScore: 58, salesTerritory: "CSP2", commercialVertical: "Educação Infantil", accountStatus: "Incluído" },
  "grupo-prime": { schoolName: "Colégio Horizonte", razaoSocial: "Horizonte Educação S.A.", nomeFantasia: "Colégio Horizonte", cnpj: "89.012.345/0001-87", segment: "Educação Básica", network: "Rede Horizonte", congregation: "Não se aplica", maintainer: "Horizonte Educação S.A.", networkType: "Privada", networkId: "HOR-011", state: "SP", city: "Santos", totalStudents: 1120, classification: "Intermediário", studentRange: "Faixa 3", commercialScore: 74, salesTerritory: "CSP1", commercialVertical: "Educação Básica", accountStatus: "Incluído" },
  "grupo-sigma": { schoolName: "Colégio Padre Anchieta", razaoSocial: "Fundação Educacional Anchieta", nomeFantasia: "Colégio Padre Anchieta", cnpj: "90.123.456/0001-98", segment: "Educação Básica", network: "Jesuítas", congregation: "Companhia de Jesus", maintainer: "Fundação Anchieta", networkType: "Confessional", networkId: "JES-003", state: "SP", city: "São Paulo", totalStudents: 1560, classification: "Premium", studentRange: "Faixa 4", commercialScore: 82, salesTerritory: "CSP2", commercialVertical: "Educação Básica", accountStatus: "Cliente Ativo" },
  "projeto-forte": { schoolName: "Colégio Monte Sinai", razaoSocial: "Monte Sinai Educação Ltda.", nomeFantasia: "Colégio Monte Sinai", cnpj: "01.234.567/0001-09", segment: "Educação Básica", network: "Independente", congregation: "Não se aplica", maintainer: "Monte Sinai Educação Ltda.", networkType: "Independente", networkId: "IND-062", state: "PR", city: "Curitiba", totalStudents: 650, classification: "Intermediário", studentRange: "Faixa 2", commercialScore: 43, salesTerritory: "CRJ1", commercialVertical: "Educação Básica", accountStatus: "Aguardando Inativação" },
};

export const seedProducts: Product[] = [
  { id: "plataforma-educacional", name: "Plataforma Educacional", category: "Plataforma", subcategory: "Gestão de aprendizagem", line: "Soluções Escolares", description: "Ambiente integrado para gestão e acompanhamento pedagógico.", status: "Ativo" },
  { id: "conteudo-digital", name: "Conteúdo Digital", category: "Conteúdo", subcategory: "Material didático", line: "Aprendizagem", description: "Conteúdos curriculares digitais para a educação básica.", status: "Ativo" },
  { id: "avaliacao-diagnostica", name: "Avaliação Diagnóstica", category: "Avaliação", subcategory: "Avaliação de aprendizagem", line: "Inteligência Pedagógica", description: "Avaliações e relatórios de evolução dos alunos.", status: "Ativo" },
  { id: "consultoria-implantacao", name: "Consultoria de Implantação", category: "Consultoria", subcategory: "Transformação escolar", line: "Serviços Especializados", description: "Apoio estratégico para adoção e expansão da solução.", status: "Ativo" },
];

export const seedNetworks: Network[] = [
  { id: "RLS-001", name: "Rede La Salle", type: "Confessional", congregation: "Irmãos Lassalistas", description: "Rede de educação básica confessional.", observations: "Carteira estratégica.", status: "Ativo" },
  { id: "MAR-014", name: "Maristas", type: "Confessional", congregation: "Irmãos Maristas", description: "Rede educacional marista.", observations: "Expansão em andamento.", status: "Ativo" },
  { id: "RSM-022", name: "Rede Santa Maria", type: "Confessional", congregation: "Irmãs de Santa Maria", description: "Rede de escolas confessionais.", observations: "Relacionamento consolidado.", status: "Ativo" },
  { id: "SAL-008", name: "Salesianos", type: "Confessional", congregation: "Salesianos de Dom Bosco", description: "Rede salesiana de educação básica.", observations: "", status: "Ativo" },
  { id: "RSJ-006", name: "Rede São José", type: "Confessional", congregation: "Irmãs de São José", description: "Rede confessional regional.", observations: "", status: "Ativo" },
  { id: "IND-001", name: "Independente", type: "Independente", congregation: "Não se aplica", description: "Escolas sem vínculo de rede.", observations: "", status: "Ativo" },
  { id: "HOR-011", name: "Rede Horizonte", type: "Privada", congregation: "Não se aplica", description: "Grupo privado de educação básica.", observations: "", status: "Ativo" },
  { id: "JES-003", name: "Jesuítas", type: "Confessional", congregation: "Companhia de Jesus", description: "Rede jesuíta de educação.", observations: "", status: "Ativo" },
];

export const seedMaintainers: Maintainer[] = [
  { id: "MNT-001", name: "Mantenedora La Salle SP", cnpj: "10.100.100/0001-10", networkId: "RLS-001", phone: "(11) 3000-1001", email: "relacionamento@lasalle.edu.br", observations: "", status: "Ativo" },
  { id: "MNT-002", name: "UBEE", cnpj: "20.200.200/0001-20", networkId: "MAR-014", phone: "(11) 3000-1002", email: "relacionamento@maristas.edu.br", observations: "", status: "Ativo" },
  { id: "MNT-003", name: "Mantenedora Santa Maria", cnpj: "30.300.300/0001-30", networkId: "RSM-022", phone: "(11) 3000-1003", email: "relacionamento@santamaria.edu.br", observations: "", status: "Ativo" },
  { id: "MNT-004", name: "Inspetoria Salesiana", cnpj: "40.400.400/0001-40", networkId: "SAL-008", phone: "(31) 3000-1004", email: "contato@salesianos.edu.br", observations: "", status: "Ativo" },
  { id: "MNT-005", name: "Mantenedora das Dores", cnpj: "50.500.500/0001-50", networkId: "RSM-022", phone: "(31) 3000-1005", email: "contato@dores.edu.br", observations: "", status: "Ativo" },
  { id: "MNT-006", name: "Mantenedora São José", cnpj: "60.600.600/0001-60", networkId: "RSJ-006", phone: "(21) 3000-1006", email: "contato@saojose.edu.br", observations: "", status: "Ativo" },
  { id: "MNT-007", name: "Escola Crescer Ltda.", cnpj: "70.700.700/0001-70", networkId: "IND-001", phone: "(19) 3000-1007", email: "contato@crescer.edu.br", observations: "", status: "Ativo" },
  { id: "MNT-008", name: "Horizonte Educação S.A.", cnpj: "80.800.800/0001-80", networkId: "HOR-011", phone: "(13) 3000-1008", email: "contato@horizonte.edu.br", observations: "", status: "Ativo" },
  { id: "MNT-009", name: "Fundação Anchieta", cnpj: "90.900.900/0001-90", networkId: "JES-003", phone: "(11) 3000-1009", email: "contato@anchieta.edu.br", observations: "", status: "Ativo" },
  { id: "MNT-010", name: "Monte Sinai Educação Ltda.", cnpj: "01.010.010/0001-01", networkId: "IND-001", phone: "(41) 3000-1010", email: "contato@montesinai.edu.br", observations: "", status: "Ativo" },
];

export const seedTerritories: Territory[] = [
  { id: "ter-csp1", code: "CSP1", name: "São Paulo Centro", vertical: "Educação Básica", regional: "Sudeste", manager: "Patrícia Moura", status: "Ativo" },
  { id: "ter-csp2", code: "CSP2", name: "São Paulo Interior", vertical: "Educação Básica", regional: "Sudeste", manager: "Patrícia Moura", status: "Ativo" },
  { id: "ter-cmg1", code: "CMG1", name: "Minas Gerais", vertical: "Educação Básica", regional: "Sudeste", manager: "Ricardo Lima", status: "Ativo" },
  { id: "ter-crj1", code: "CRJ1", name: "Rio de Janeiro", vertical: "Educação Básica", regional: "Sudeste", manager: "Ricardo Lima", status: "Ativo" },
];

export const seedConsultants: Consultant[] = [
  { id: "con-ms", name: "Matheus Silva", email: "matheus.silva@crm.edu.br", phone: "(11) 99999-1001", role: "Consultor Comercial", manager: "Patrícia Moura", director: "Fernanda Castro", regional: "Sudeste", territoryId: "ter-csp1", vertical: "Educação Básica", status: "Ativo" },
  { id: "con-ac", name: "Ana Costa", email: "ana.costa@crm.edu.br", phone: "(11) 99999-1002", role: "Consultora Comercial", manager: "Patrícia Moura", director: "Fernanda Castro", regional: "Sudeste", territoryId: "ter-csp2", vertical: "Educação Básica", status: "Ativo" },
  { id: "con-rl", name: "Rafael Lima", email: "rafael.lima@crm.edu.br", phone: "(31) 99999-1003", role: "Consultor Comercial", manager: "Ricardo Lima", director: "Fernanda Castro", regional: "Sudeste", territoryId: "ter-cmg1", vertical: "Educação Básica", status: "Ativo" },
  { id: "con-jm", name: "Júlia Mendes", email: "julia.mendes@crm.edu.br", phone: "(21) 99999-1004", role: "Consultora Comercial", manager: "Ricardo Lima", director: "Fernanda Castro", regional: "Sudeste", territoryId: "ter-crj1", vertical: "Educação Básica", status: "Ativo" },
];

export const seedContracts: Contract[] = [
  { id: "ctr-lasalle-2026", accountId: "construtora-atlas", title: "Contrato Plataforma Educacional 2026", status: "Ativo", startedAt: dt("2026-01-01"), endedAt: dt("2026-12-31") },
  { id: "ctr-marista-2026", accountId: "grupo-orion", title: "Contrato Conteúdo Digital 2026", status: "Em renovação", startedAt: dt("2025-01-01"), endedAt: dt("2025-12-31") },
];

export const seedHistory: HistoryEntry[] = [
  { id: "hist-001", entityType: "Escola", entityId: "construtora-atlas", changedAt: dt("2026-06-21"), user: "Ana Costa", field: "Território Comercial", oldValue: "CSP2", newValue: "CSP1" },
  { id: "hist-002", entityType: "Escola", entityId: "construtora-atlas", changedAt: dt("2026-05-12"), user: "Matheus Silva", field: "Status da Conta", oldValue: "Incluído", newValue: "Cliente Ativo" },
  { id: "hist-003", entityType: "Escola", entityId: "grupo-orion", changedAt: dt("2026-06-14"), user: "Ana Costa", field: "Consultor Responsável", oldValue: "Matheus Silva", newValue: "Ana Costa" },
];

const consultantIdByInitials: Record<string, string> = { MS: "con-ms", AC: "con-ac", RL: "con-rl", JM: "con-jm" };
const territoryIdByCode: Record<string, string> = { CSP1: "ter-csp1", CSP2: "ter-csp2", CMG1: "ter-cmg1", CRJ1: "ter-crj1" };

export const seedAccounts: Account[] = rawAccounts.map(account => {
  const profile = schoolProfiles[account.id];
  const order = rawAccounts.findIndex(item => item.id === account.id) + 1;
  const networkId = seedNetworks.find(item => item.name === profile.network)?.id ?? "IND-001";
  const maintainerId = seedMaintainers.find(item => item.name === profile.maintainer)?.id ?? "MNT-001";
  return { ...account, ...profile, networkId, maintainerId, territoryId: territoryIdByCode[profile.salesTerritory] ?? "ter-csp1", consultantId: consultantIdByInitials[account.owner.initials] ?? "con-ms", schoolId: `ESC-${String(order).padStart(5, "0")}`, sic: `SIC-${4100 + order}`, mecCode: `35${100000 + order}`, zipCode: `0${order}000-000`, street: "Avenida Educacional", streetNumber: String(100 + order), complement: "Unidade principal", neighborhood: "Centro", municipalityCode: `35${5000 + order}`, microregion: "Microrregião Metropolitana", mesoregion: "Mesorregião Estadual", address: `Avenida Educacional, ${100 + order} · ${profile.city}, ${profile.state}`, size: `${profile.totalStudents} alunos`, earlyChildhoodStudents: Math.round(profile.totalStudents * .2), elementaryOneStudents: Math.round(profile.totalStudents * .32), elementaryTwoStudents: Math.round(profile.totalStudents * .28), highSchoolStudents: Math.round(profile.totalStudents * .2), totalScore: Math.min(100, profile.commercialScore + 4), commercialMo: `MO-${profile.salesTerritory}`, consultant: account.owner, manager: "Gestor Comercial Regional", previousTerritory: profile.salesTerritory, potential: profile.classification === "Premium" ? "Alto" : "Médio", website: `www.${profile.schoolName.toLowerCase().normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").replace(/[^a-z0-9]+/g, "").replace(/(^-|-$)/g, "")}.edu.br` };
});

const opportunityTypes: Opportunity["type"][] = ["Renovação", "Expansão", "Nova Venda", "Cross Sell"];
export const seedOpportunities: Opportunity[] = rawOpportunities.map((opportunity, index) => {
  const profile = schoolProfiles[opportunity.accountId]; const account = seedAccounts.find(item => item.id === opportunity.accountId)!; const type = opportunityTypes[index % opportunityTypes.length]!; const product = seedProducts[index % seedProducts.length]!;
  return { ...opportunity, networkId: account.networkId, maintainerId: account.maintainerId, territoryId: account.territoryId, consultantId: account.consultantId, company: profile.schoolName, schoolName: profile.schoolName, segment: profile.segment, website: `www.${profile.schoolName.toLowerCase().normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").replace(/[^a-z0-9]+/g, "").replace(/(^-|-$)/g, "")}.edu.br`, number: `OPP-EDU-2026-${String(index + 1).padStart(4, "0")}`, type, network: profile.network, congregation: profile.congregation, maintainer: profile.maintainer, territory: profile.salesTerritory, vertical: profile.commercialVertical, probability: 55 + (index % 4) * 10, accountScore: profile.commercialScore, studentRange: profile.studentRange, totalStudents: profile.totalStudents, accountStatus: profile.accountStatus, city: profile.city, state: profile.state, updatedAt: opportunity.createdAt, expectedCloseAt: opportunity.nextMeeting, closedAt: opportunity.stage === "contrato_assinado" || opportunity.stage === "declinado_perdido" ? opportunity.nextMeeting : "Não fechado", pains: "Processos pedagógicos e comerciais descentralizados.", needs: "Visibilidade de indicadores e evolução da aprendizagem.", objective: "Modernizar a operação educacional e apoiar o crescimento da escola.", currentCompetitor: "Solução atual fragmentada", commercialStrategy: "Conectar a necessidade pedagógica ao potencial de expansão da escola.", executiveSummary: "Escola com aderência às soluções educacionais e interlocução ativa com o consultor.", observations: "Acompanhar o calendário pedagógico e o comitê da mantenedora.", products: [{ productId: product.id, quantity: index % 2 + 1, value: opportunity.value, discount: index % 3 === 0 ? 5 : 0 }, ...(index % 3 === 0 ? [{ productId: seedProducts[(index + 1) % seedProducts.length]!.id, quantity: 1, value: Math.round(opportunity.value * .25), discount: 0 }] : [])], description: `${type} — ${product.name}` };
});


export const formatCurrency = (value: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(value);
export const formatCompactCurrency = (value: number) => value < 1000 ? formatCurrency(value) : `R$ ${Math.round(value / 1000)}k`;
export const formatDate = (date: string, time = false) => new Intl.DateTimeFormat("pt-BR", time ? { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" } : { dateStyle: "medium", timeZone: "America/Sao_Paulo" }).format(new Date(date));
