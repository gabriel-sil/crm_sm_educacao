import { SimulationApproval, SimulationRecord, GeneratedProposal, CommercialParameters, SimulationRole } from "./simulator";
import { AsyncRepository, createLocalRepository } from "./local-repository";
import { runRepositoryOperation } from "./repository-error";
import { createSupabaseSimulatorRepositories } from "./supabase-simulator-repositories";

export interface SimulationRepository extends AsyncRepository<Record<string, SimulationRecord[]>> {}
export interface CommercialParametersRepository extends AsyncRepository<CommercialParameters> {}
export interface ApprovalRepository extends AsyncRepository<SimulationApproval[]> {}
export interface ProposalRepository extends AsyncRepository<GeneratedProposal[]> {}
export interface CurrentProfileRepository extends AsyncRepository<SimulationRole> {}

export type SimulatorDomainState = { simulations: Record<string, SimulationRecord[]>; parameters: CommercialParameters; approvals: SimulationApproval[]; proposals: GeneratedProposal[]; profile: SimulationRole };
export type SimulatorRepositories = { simulations: SimulationRepository; parameters: CommercialParametersRepository; approvals: ApprovalRepository; proposals: ProposalRepository; profile: CurrentProfileRepository };

export function createSimulatorRepositories(namespace = "crm-sm-educacao"): SimulatorRepositories {
  const remote = createSupabaseSimulatorRepositories();
  if (remote) return remote;
  return { simulations: createLocalRepository(`${namespace}:simulations`, 3), parameters: createLocalRepository(`${namespace}:parameters`, 3), approvals: createLocalRepository(`${namespace}:approvals`, 3), proposals: createLocalRepository(`${namespace}:proposals`, 3), profile: createLocalRepository(`${namespace}:profile`, 3) };
}

export async function loadSimulatorDomain(repositories: SimulatorRepositories, fallback: SimulatorDomainState, legacy?: Partial<SimulatorDomainState> | null): Promise<SimulatorDomainState> {
  const [simulations, parameters, approvals, proposals, profile] = await Promise.all([
    runRepositoryOperation("simulações", () => repositories.simulations.load()),
    runRepositoryOperation("parâmetros comerciais", () => repositories.parameters.load()),
    runRepositoryOperation("aprovações", () => repositories.approvals.load()),
    runRepositoryOperation("propostas", () => repositories.proposals.load()),
    runRepositoryOperation("perfil e papel de acesso", () => repositories.profile.load()),
  ]);
  const state = { simulations: simulations ?? legacy?.simulations ?? fallback.simulations, parameters: parameters ?? legacy?.parameters ?? fallback.parameters, approvals: approvals ?? legacy?.approvals ?? fallback.approvals, proposals: proposals ?? legacy?.proposals ?? fallback.proposals, profile: profile ?? legacy?.profile ?? fallback.profile };
  if (!simulations || !parameters || !approvals || !proposals || !profile) await saveSimulatorDomain(repositories, state);
  return state;
}

export async function saveSimulatorDomain(repositories: SimulatorRepositories, state: SimulatorDomainState) {
  await Promise.all([
    runRepositoryOperation("salvamento das simulações", () => repositories.simulations.save(state.simulations)),
    runRepositoryOperation("salvamento dos parâmetros comerciais", () => repositories.parameters.save(state.parameters)),
    runRepositoryOperation("salvamento das aprovações", () => repositories.approvals.save(state.approvals)),
    runRepositoryOperation("salvamento das propostas", () => repositories.proposals.save(state.proposals)),
    runRepositoryOperation("salvamento do perfil", () => repositories.profile.save(state.profile)),
  ]);
}
