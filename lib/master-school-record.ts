import type { Account, AccountStatus } from "./data";

const object = (value: unknown): Record<string, any> => value && typeof value === "object" ? value as Record<string, any> : {};
const array = (value: unknown): any[] => Array.isArray(value) ? value : [];
const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]).join("").toUpperCase();
const cnpj = (value?: string | null) => {
  const digits = value?.replace(/\D/g, "") ?? "";
  return digits.length === 14 ? digits.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5") : value ?? "";
};
const statusFromDb = (status: string): AccountStatus => ({
  active_customer: "Cliente Ativo", inactive_customer: "Cliente Inativo",
  included: "Incluído", pending_deletion: "Aguardando Exclusão",
  pending_inactivation: "Aguardando Inativação",
}[status] as AccountStatus | undefined) ?? "Incluído";
const classification = (value: unknown): Account["classification"] => ({ premium: "Premium", intermediate: "Intermediário", popular: "Popular" }[String(value)] as Account["classification"] | undefined) ?? "Não informado";

export function mapSchoolRecord(row: Record<string, any>): Account {
  const commercial = object(row.perfil_comercial);
  const address = object(row.endereco_principal);
  const network = object(object(row.organizacao).network);
  const assignment = object(row.vinculo_comercial);
  const consultant = object(assignment.consultant);
  const territory = object(assignment.territory);
  const contactLink = object(array(row.contatos)[0]);
  const contact = object(contactLink.contact);
  const enrollments = array(row.matriculas);
  const latestYear = Math.max(0, ...enrollments.map(item => Number(item.academic_year) || 0));
  const students = (code: string) => enrollments.filter(item => item.segment_code === code && Number(item.academic_year) === latestYear).reduce((total, item) => total + Number(item.student_count ?? 0), 0);
  const consultantName = consultant.nome_completo ?? "Não atribuído";

  return {
    id: row.id ?? "", schoolId: row.codigo_escola ?? "", schoolName: row.nome_escola ?? row.nome_fantasia ?? row.razao_social ?? "Escola sem nome",
    razaoSocial: row.razao_social ?? row.nome_escola ?? "", nomeFantasia: row.nome_fantasia ?? row.nome_escola ?? row.razao_social ?? "Escola sem nome",
    cnpj: cnpj(row.cnpj), sic: row.codigo_sic ?? "", mecCode: row.codigo_mec ?? "", segment: row.segmento ?? "", size: row.porte ?? "", website: row.site ?? "",
    accountStatus: statusFromDb(row.situacao_cadastro), networkId: network.id ?? "", network: network.nome ?? "Independente", congregation: network.congregacao ?? "Não se aplica", networkType: network.tipo_rede ?? "Independente",
    territoryId: territory.id ?? "", salesTerritory: territory.codigo ?? "", commercialVertical: "", consultantId: consultant.id ?? "",
    consultant: { name: consultantName, initials: initials(consultantName) }, owner: { name: consultantName, initials: initials(consultantName) }, manager: "",
    contact: { id: contact.id ?? "", name: contact.nome_completo ?? "", role: contact.cargo ?? "", relationshipRole: contactLink.relationship_role ?? "", phone: contact.telefone ?? "", email: contact.email ?? "", isPrimary: contactLink.is_primary ?? true, validFrom: contactLink.valid_from ?? undefined, validTo: contactLink.valid_to ?? null },
    addressId: address.id ?? undefined, address: [address.logradouro, address.numero_logradouro, address.municipio, address.uf].filter(Boolean).join(" · "), state: address.uf ?? "", city: address.municipio ?? "", zipCode: address.cep ?? "", street: address.logradouro ?? "", streetNumber: address.numero_logradouro ?? "", neighborhood: address.bairro ?? "",
    enrollmentYear: latestYear || new Date().getFullYear(), hasEnrollmentData: enrollments.length > 0, totalStudents: students("educacao_infantil") + students("fundamental_anos_iniciais") + students("fundamental_anos_finais") + students("ensino_medio"), earlyChildhoodStudents: students("educacao_infantil"), elementaryOneStudents: students("fundamental_anos_iniciais"), elementaryTwoStudents: students("fundamental_anos_finais"), highSchoolStudents: students("ensino_medio"),
    classification: classification(commercial.classificacao), studentRange: commercial.faixa_alunos ?? "", commercialScore: Number(commercial.pontuacao_comercial ?? 0), totalScore: Number(commercial.pontuacao_total ?? 0), potential: commercial.potencial ?? "", nec: commercial.nec == null ? "Não informado" : commercial.nec === true ? "Sim" : "Não", healthScore: commercial.pontuacao_saude ?? undefined,
    strategy: commercial.estrategia ?? undefined, isKeyAccount: commercial.conta_estrategica == null ? undefined : commercial.conta_estrategica ? "Sim" : "Não", portfolioType: commercial.tipo_carteira == null ? undefined : commercial.tipo_carteira === "base" ? "Base" : "Prospecção", currentNetRevenue: commercial.receita_liquida_atual ?? undefined, smDirectActivation: commercial.ativacao_sm_direto ?? undefined, pendingValidation: Boolean(commercial.validacao_pendente),
    createdAt: row.criado_em ?? "", updatedAt: row.atualizado_em ?? "", archivedAt: row.arquivado_em ?? null,
    opportunityCount: row.quantidade_oportunidades == null ? undefined : Number(row.quantidade_oportunidades),
    pipelineValue: row.valor_pipeline == null ? undefined : Number(row.valor_pipeline),
  };
}
