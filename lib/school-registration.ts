import type { Account, Network } from "./data";

const accountStatusToDatabase = (status: Account["accountStatus"]) => ({
  "Cliente Ativo": "active_customer",
  "Cliente Inativo": "inactive_customer",
  "Incluído": "included",
  "Aguardando Exclusão": "pending_deletion",
  "Aguardando Inativação": "pending_inactivation",
}[status]);

export function buildSchoolRegistrationPayload(account: Account, network?: Network, omitCommercialIntelligence = false) {
  const contactHasContent = Boolean(
    account.contact.name.trim()
    || account.contact.role.trim()
    || account.contact.relationshipRole?.trim()
    || account.contact.phone?.trim()
    || account.contact.email.trim()
  );
  const addressHasContent = Boolean(
    account.state.trim()
    || account.city.trim()
    || account.zipCode.trim()
    || account.street.trim()
    || account.streetNumber.trim()
    || account.neighborhood.trim()
  );
  const classification = ({
    Premium: "premium",
    "Intermediário": "intermediate",
    Popular: "popular",
  } as const)[account.classification as "Premium" | "Intermediário" | "Popular"] ?? null;
  const hasEnrollmentData = Boolean(account.hasEnrollmentData
    || account.earlyChildhoodStudents || account.elementaryOneStudents || account.elementaryTwoStudents || account.highSchoolStudents);

  return {
    ano_letivo: account.enrollmentYear || new Date().getFullYear(),
    escola: {
      id: account.id,
      codigo_escola: account.schoolId,
      nome_escola: account.nomeFantasia,
      razao_social: account.razaoSocial,
      nome_fantasia: account.nomeFantasia,
      cnpj: account.cnpj,
      codigo_sic: account.sic,
      codigo_mec: account.mecCode,
      segmento: account.segment,
      porte: account.size,
      site: account.website,
      situacao_cadastro: accountStatusToDatabase(account.accountStatus),
      rede_ensino_id: account.networkId,
    },
    rede: network ? {
      id: network.id,
      codigo_municipio: network.municipalityCode,
      complemento: network.complement,
      microrregiao: network.microregion,
      mesorregiao: network.mesoregion,
    } : null,
    endereco: addressHasContent || account.addressId ? {
      id: account.addressId,
      cep: account.zipCode,
      uf: account.state,
      municipio: account.city,
      logradouro: account.street,
      numero_logradouro: account.streetNumber,
      bairro: account.neighborhood,
    } : null,
    perfil_comercial: {
      classificacao: classification,
      faixa_alunos: account.studentRange,
      nec: account.nec === "Não informado" ? null : account.nec === "Sim",
      validacao_pendente: Boolean(account.pendingValidation),
      ...(!omitCommercialIntelligence ? {
        pontuacao_comercial: account.commercialScore,
        pontuacao_total: account.totalScore,
        potencial: account.potential,
      } : {}),
    },
    matriculas: hasEnrollmentData ? [
      { codigo_segmento: "educacao_infantil", quantidade_alunos: account.earlyChildhoodStudents },
      { codigo_segmento: "fundamental_anos_iniciais", quantidade_alunos: account.elementaryOneStudents },
      { codigo_segmento: "fundamental_anos_finais", quantidade_alunos: account.elementaryTwoStudents },
      { codigo_segmento: "ensino_medio", quantidade_alunos: account.highSchoolStudents },
    ] : [],
    contato: contactHasContent || account.contact.id ? {
      id: account.contact.id,
      nome_completo: account.contact.name,
      cargo: account.contact.role,
      papel_relacionamento: account.contact.relationshipRole ?? "",
      telefone: account.contact.phone ?? "",
      email: account.contact.email,
      inicio_vigencia: account.contact.validFrom,
      fim_vigencia: account.contact.validTo,
    } : null,
    vinculo_comercial: account.territoryId && account.consultantId ? {
      territorio_comercial_id: account.territoryId,
      consultor_id: account.consultantId,
      motivo: "Atualização no cadastro da escola",
    } : null,
  };
}
