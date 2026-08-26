"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Building2, KeyRound, Mail, Pencil, Plus, Search, ShieldCheck, UserRound } from "lucide-react";
import type { AccessRole, BusinessVertical, CommercialRegion, Consultant, Territory, UserProfileStatus, UserProfileSummary } from "../lib/data";
import { formatCurrency } from "../lib/data";
import type { TerritoryInput } from "../lib/territory";
import { validateManagedUser, type ManagedUserInput } from "../lib/user-management";
import { Shell, useOpportunities } from "./opportunities-app";
import { StepModal } from "./step-modal";

type Tab = "users" | "roles" | "verticals" | "regions" | "territories";
const tabs: { key: Tab; label: string }[] = [
  { key: "users", label: "Usuários" }, { key: "roles", label: "Papéis de acesso" },
  { key: "verticals", label: "Verticais" }, { key: "regions", label: "Regiões" }, { key: "territories", label: "Territórios" },
];
const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]).join("").toUpperCase();
const dateTime = (value?: string | null) => value ? new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(new Date(value)) : "—";

function FormField({ label, className = "", children }: { label: string; className?: string; children: React.ReactNode }) {
  return <label className={`form-field ${className}`.trim()}><span>{label}</span>{children}</label>;
}

const emptyUser = (): ManagedUserInput => ({ name: "", email: "", password: "", passwordConfirmation: "", phone: "", avatarUrl: "", employeeCode: "", jobTitle: "", accessRoleCode: "", managerId: "", directorId: "", territoryId: "", status: "Ativo" });
const profileInput = (profile: UserProfileSummary): ManagedUserInput => ({ id: profile.id, name: profile.name, email: profile.email, phone: profile.phone, avatarUrl: profile.avatarUrl, employeeCode: profile.employeeCode, jobTitle: profile.jobTitle, accessRoleCode: profile.accessRoleCode, managerId: profile.managerId, directorId: profile.directorId, territoryId: profile.territoryId, status: profile.status, password: "", passwordConfirmation: "" });

function UserForm({ user, close }: { user?: UserProfileSummary; close: () => void }) {
  const { master, saveManagedUser } = useOpportunities();
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<ManagedUserInput>(() => user ? profileInput(user) : emptyUser());
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const update = <K extends keyof ManagedUserInput>(key: K, value: ManagedUserInput[K]) => setDraft(current => ({ ...current, [key]: value }));
  const territory = master.territories.find(item => item.id === draft.territoryId);
  const hierarchy = master.userProfiles.filter(item => item.id !== user?.id && item.status !== "Inativo");
  const validateStep = () => {
    if (step === 0) {
      if (!draft.name.trim()) return "Informe o nome completo.";
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(draft.email.trim())) return "Informe um e-mail válido.";
      if (!user && (!draft.password || draft.password.length < 8)) return "A senha inicial deve ter no mínimo oito caracteres.";
      if (!user && draft.password !== draft.passwordConfirmation) return "A confirmação da senha não confere.";
    }
    if (step === 1) return validateManagedUser(draft);
    return "";
  };
  const next = () => { const message = validateStep(); if (message) return setError(message); setError(""); setStep(value => value + 1); };
  const save = async () => {
    const message = validateManagedUser(draft);
    if (message) return setError(message);
    setSaving(true); setError("");
    try { await saveManagedUser(draft); close(); } catch (failure) { setError(failure instanceof Error ? failure.message : "Não foi possível salvar o usuário."); setSaving(false); }
  };

  return <StepModal title={user ? "Editar usuário" : "Criar usuário"} description={user ? "Atualize perfil, acesso e vínculo comercial." : "Crie o login e configure o acesso ao CRM."} steps={["Perfil", "Acesso e estrutura", "Revisão"]} step={step} error={error} saving={saving} onClose={close} onBack={() => { setError(""); setStep(value => value - 1); }} onNext={next} onSave={save}>
    {step === 0 && <div className="form-grid">
      <FormField label="Nome completo"><input autoFocus value={draft.name} onChange={event => update("name", event.target.value)} /></FormField>
      <FormField label="E-mail"><input type="email" value={draft.email} onChange={event => update("email", event.target.value)} /></FormField>
      {!user && <><FormField label="Senha inicial"><input type="password" minLength={8} value={draft.password} onChange={event => update("password", event.target.value)} /></FormField><FormField label="Confirmar senha"><input type="password" minLength={8} value={draft.passwordConfirmation} onChange={event => update("passwordConfirmation", event.target.value)} /></FormField></>}
      <FormField label="Telefone"><input value={draft.phone} onChange={event => update("phone", event.target.value)} /></FormField>
      <FormField label="URL do avatar"><input type="url" value={draft.avatarUrl} onChange={event => update("avatarUrl", event.target.value)} /></FormField>
    </div>}
    {step === 1 && <div className="form-grid">
      <FormField label="Matrícula"><input value={draft.employeeCode} onChange={event => update("employeeCode", event.target.value)} /></FormField>
      <FormField label="Cargo"><input value={draft.jobTitle} onChange={event => update("jobTitle", event.target.value)} /></FormField>
      <FormField label="Papel de acesso"><select value={draft.accessRoleCode} onChange={event => update("accessRoleCode", event.target.value)}><option value="">Selecione</option>{master.accessRoles.map(role => <option key={role.code} value={role.code}>{role.name}</option>)}</select></FormField>
      <FormField label="Situação"><select value={draft.status} onChange={event => update("status", event.target.value as UserProfileStatus)}><option>Ativo</option><option>Afastado</option><option>Inativo</option></select></FormField>
      <FormField label="Gestor"><select value={draft.managerId} onChange={event => update("managerId", event.target.value)}><option value="">Sem gestor</option>{hierarchy.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></FormField>
      <FormField label="Diretor"><select value={draft.directorId} onChange={event => update("directorId", event.target.value)}><option value="">Sem diretor</option>{hierarchy.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></FormField>
      <FormField label="Território"><select value={draft.territoryId} onChange={event => update("territoryId", event.target.value)} required={draft.accessRoleCode === "consultant" || draft.accessRoleCode === "regional_manager"}><option value="">{draft.accessRoleCode === "consultant" || draft.accessRoleCode === "regional_manager" ? "Selecione o território" : "Sem território"}</option>{master.territories.map(item => <option key={item.id} value={item.id}>{item.code} · {item.name}</option>)}</select></FormField>
      <FormField label="Região / Vertical"><input readOnly value={territory ? `${territory.regional} · ${territory.vertical}` : "Derivadas do território"} /></FormField>
    </div>}
    {step === 2 && <div className="form-review"><div className="review-card"><span className="page-kicker">Pronto para salvar</span><b>{draft.name}</b><p>{draft.email} · {master.accessRoles.find(item => item.code === draft.accessRoleCode)?.name ?? "Sem papel"}</p><p>{draft.status} · {territory ? `${territory.code} · ${territory.name}` : "Sem vínculo comercial"}</p></div>{user && <TechnicalInfo user={user} />}</div>}
  </StepModal>;
}

function TechnicalInfo({ user }: { user: UserProfileSummary }) {
  const rows = [["ID", user.id], ["Criado em", dateTime(user.createdAt)], ["Criado por", user.createdBy?.name ?? "—"], ["Atualizado em", dateTime(user.updatedAt)], ["Atualizado por", user.updatedBy?.name ?? "—"], ["Versão", user.recordVersion?.toString() ?? "—"], ["Arquivado em", dateTime(user.archivedAt)], ["E-mail confirmado", dateTime(user.emailConfirmedAt)], ["Último acesso", dateTime(user.lastSignInAt)]];
  return <section className="record-info"><h3>Informações do registro</h3><dl>{rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl></section>;
}

function PasswordForm({ user, close }: { user: UserProfileSummary; close: () => void }) {
  const { resetManagedUserPassword } = useOpportunities();
  const [password, setPassword] = useState(""); const [confirmation, setConfirmation] = useState(""); const [error, setError] = useState(""); const [saving, setSaving] = useState(false);
  const save = async () => {
    if (password.length < 8) return setError("A senha deve ter no mínimo oito caracteres.");
    if (password !== confirmation) return setError("A confirmação da senha não confere.");
    setSaving(true); setError("");
    try { await resetManagedUserPassword(user.id, password); close(); } catch (failure) { setError(failure instanceof Error ? failure.message : "Não foi possível redefinir a senha."); setSaving(false); }
  };
  return <StepModal compact title="Definir nova senha" description={user.name} steps={["Senha"]} step={0} error={error} saving={saving} onClose={close} onBack={() => {}} onNext={() => {}} onSave={save}><div className="form-grid"><FormField label="Nova senha"><input autoFocus type="password" minLength={8} value={password} onChange={event => setPassword(event.target.value)} /></FormField><FormField label="Confirmar senha"><input type="password" minLength={8} value={confirmation} onChange={event => setConfirmation(event.target.value)} /></FormField></div></StepModal>;
}

type CatalogItem = AccessRole | BusinessVertical | CommercialRegion;
function CatalogForm({ tab, item, close }: { tab: "roles" | "verticals" | "regions"; item?: CatalogItem; close: () => void }) {
  const { saveAccessRole, saveBusinessVertical, saveCommercialRegion } = useOpportunities();
  const role = tab === "roles" ? item as AccessRole | undefined : undefined;
  const named = tab !== "roles" ? item as BusinessVertical | CommercialRegion | undefined : undefined;
  const [code, setCode] = useState(role?.code ?? ""); const [name, setName] = useState(role?.name ?? named?.name ?? ""); const [rank, setRank] = useState(role?.rank ?? 10); const [description, setDescription] = useState(role?.description ?? ""); const [error, setError] = useState(""); const [saving, setSaving] = useState(false);
  const titles = { roles: "papel de acesso", verticals: "vertical", regions: "região" } as const;
  const save = async () => {
    if (!name.trim() || (tab === "roles" && (!/^[a-z][a-z0-9_]*$/.test(code) || rank < 1))) return setError(tab === "roles" ? "Informe código, nome e nível válidos." : "Informe o nome.");
    setSaving(true); setError("");
    try { if (tab === "roles") await saveAccessRole({ originalCode: role?.code, code, name, rank, description }); else if (tab === "verticals") await saveBusinessVertical({ id: named?.id, name }); else await saveCommercialRegion({ id: named?.id, name }); close(); } catch (failure) { setError(failure instanceof Error ? failure.message : "Não foi possível salvar."); setSaving(false); }
  };
  return <StepModal compact title={`${item ? "Editar" : "Cadastrar"} ${titles[tab]}`} steps={["Cadastro"]} step={0} error={error} saving={saving} onClose={close} onBack={() => {}} onNext={() => {}} onSave={save}><div className="form-grid">{tab === "roles" && <FormField label="Código"><input autoFocus readOnly={Boolean(role)} value={code} onChange={event => setCode(event.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""))} /></FormField>}<FormField label="Nome"><input autoFocus={tab !== "roles"} value={name} onChange={event => setName(event.target.value)} /></FormField>{tab === "roles" && <><FormField label="Nível hierárquico"><input type="number" min={1} value={rank} onChange={event => setRank(Number(event.target.value))} /></FormField><FormField label="Descrição" className="form-field-wide"><textarea value={description} onChange={event => setDescription(event.target.value)} /></FormField></>}</div>{item && <section className="record-info"><h3>Informações do registro</h3><dl><div><dt>ID / Código</dt><dd>{tab === "roles" ? role?.code : named?.id}</dd></div><div><dt>Criado em</dt><dd>{dateTime(item.createdAt)}</dd></div>{"updatedAt" in item && <div><dt>Atualizado em</dt><dd>{dateTime(item.updatedAt)}</dd></div>}</dl></section>}</StepModal>;
}

function TerritoryForm({ territory, close }: { territory?: Territory; close: () => void }) {
  const { master, saveTerritory } = useOpportunities();
  const [draft, setDraft] = useState<TerritoryInput>({ id: territory?.id, code: territory?.code ?? "", name: territory?.name ?? "", regionId: territory?.regionId ?? "", verticalId: territory?.verticalId ?? "" }); const [error, setError] = useState(""); const [saving, setSaving] = useState(false);
  const save = async () => { if (!draft.code.trim() || !draft.name.trim() || !draft.regionId || !draft.verticalId) return setError("Preencha código, nome, região e vertical."); setSaving(true); try { await saveTerritory(draft); close(); } catch (failure) { setError(failure instanceof Error ? failure.message : "Não foi possível salvar o território."); setSaving(false); } };
  return <StepModal compact title={territory ? "Editar território" : "Cadastrar território"} steps={["Cadastro"]} step={0} error={error} saving={saving} onClose={close} onBack={() => {}} onNext={() => {}} onSave={save}><div className="form-grid"><FormField label="Código"><input autoFocus readOnly={Boolean(territory)} value={draft.code} onChange={event => setDraft(current => ({ ...current, code: event.target.value.toUpperCase() }))} /></FormField><FormField label="Nome"><input value={draft.name} onChange={event => setDraft(current => ({ ...current, name: event.target.value }))} /></FormField><FormField label="Região comercial"><select value={draft.regionId} onChange={event => setDraft(current => ({ ...current, regionId: event.target.value }))}><option value="">Selecione</option>{master.commercialRegions.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></FormField><FormField label="Vertical de negócio"><select value={draft.verticalId} onChange={event => setDraft(current => ({ ...current, verticalId: event.target.value }))}><option value="">Selecione</option>{master.businessVerticals.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></FormField></div>{territory && <section className="record-info"><h3>Informações do registro</h3><dl><div><dt>ID</dt><dd>{territory.id}</dd></div><div><dt>Criado em</dt><dd>{dateTime(territory.createdAt)}</dd></div><div><dt>Atualizado em</dt><dd>{dateTime(territory.updatedAt)}</dd></div><div><dt>Versão</dt><dd>{territory.recordVersion ?? "—"}</dd></div></dl></section>}</StepModal>;
}

export function ConsultantsList() {
  const router = useRouter();
  const { master } = useOpportunities();
  const [tab, setTab] = useState<Tab>("users"); const [query, setQuery] = useState(""); const [roleFilter, setRoleFilter] = useState(""); const [statusFilter, setStatusFilter] = useState(""); const [territoryFilter, setTerritoryFilter] = useState("");
  const [userForm, setUserForm] = useState<UserProfileSummary | null | undefined>(); const [passwordUser, setPasswordUser] = useState<UserProfileSummary | undefined>(); const [catalogForm, setCatalogForm] = useState<CatalogItem | null | undefined>(); const [territoryForm, setTerritoryForm] = useState<Territory | null | undefined>();
  const normalized = query.trim().toLowerCase();
  const users = useMemo(() => master.userProfiles.filter(user => (!normalized || `${user.name} ${user.email} ${user.accessRoleName} ${user.employeeCode} ${user.territoryCode}`.toLowerCase().includes(normalized)) && (!roleFilter || user.accessRoleCode === roleFilter) && (!statusFilter || user.status === statusFilter) && (!territoryFilter || user.territoryId === territoryFilter)), [master.userProfiles, normalized, roleFilter, statusFilter, territoryFilter]);
  const catalog = tab === "roles" ? master.accessRoles : tab === "verticals" ? master.businessVerticals : master.commercialRegions;
  const catalogRows = catalog.filter(item => !normalized || ("code" in item ? `${item.code} ${item.name} ${item.description ?? ""}` : item.name).toLowerCase().includes(normalized));
  const territories = master.territories.filter(item => !normalized || `${item.code} ${item.name} ${item.regional} ${item.vertical}`.toLowerCase().includes(normalized));
  const actionLabel = tab === "users" ? "Criar usuário" : tab === "roles" ? "Cadastrar papel" : tab === "verticals" ? "Cadastrar vertical" : tab === "regions" ? "Cadastrar região" : "Cadastrar território";
  const openCreate = () => tab === "users" ? setUserForm(null) : tab === "territories" ? setTerritoryForm(null) : setCatalogForm(null);

  return <Shell><section className="accounts-page consultants-page management-page">
    <header className="accounts-header"><div><span className="page-kicker">Administração</span><h1>Gestão de usuários</h1><p>Perfis, acessos e estrutura comercial em um só lugar.</p></div><button className="dark-button" onClick={openCreate}><Plus size={15} /> {actionLabel}</button></header>
    <nav className="management-tabs" aria-label="Áreas de gestão">{tabs.map(item => <button key={item.key} className={tab === item.key ? "active" : ""} onClick={() => { setTab(item.key); setQuery(""); }}>{item.label}</button>)}</nav>
    <section className="management-toolbar"><label className="search account-search"><Search size={15} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder={`Buscar em ${tabs.find(item => item.key === tab)?.label.toLowerCase()}...`} /></label>{tab === "users" && <div className="management-filters"><select value={roleFilter} onChange={event => setRoleFilter(event.target.value)}><option value="">Todos os papéis</option>{master.accessRoles.map(item => <option key={item.code} value={item.code}>{item.name}</option>)}</select><select value={statusFilter} onChange={event => setStatusFilter(event.target.value)}><option value="">Todas as situações</option><option>Ativo</option><option>Afastado</option><option>Inativo</option></select><select value={territoryFilter} onChange={event => setTerritoryFilter(event.target.value)}><option value="">Todos os territórios</option>{master.territories.map(item => <option key={item.id} value={item.id}>{item.code}</option>)}</select></div>}</section>
    {tab === "users" ? <section key="users" className="accounts-table-wrap"><div className="accounts-table-title"><div><h2>Usuários</h2><p>{users.length} registros encontrados</p></div><span>Perfis e situação do login atualizados pelo banco.</span></div><div className="management-table-scroll"><table className="management-table"><thead><tr><th>Usuário</th><th>Papel</th><th>Cargo</th><th>Território</th><th>Situação</th><th>Último acesso</th><th>Ações</th></tr></thead><tbody>{users.map(user => <tr key={user.id}><td><button className="consultant-cell consultant-name-cell" onClick={() => router.push(`/consultores/${user.id}`)}><span className="account-avatar">{initials(user.name)}</span><span><b>{user.name}</b><small>{user.email}</small></span></button></td><td>{user.accessRoleName || "—"}</td><td>{user.jobTitle || "—"}</td><td>{user.territoryCode || "—"}</td><td><i className={`consultant-status ${user.status.toLowerCase()}`}>{user.status}</i></td><td>{dateTime(user.lastSignInAt)}</td><td><span className="master-actions"><button title="Abrir detalhes" onClick={() => router.push(`/consultores/${user.id}`)}><ArrowUpRight size={14} /></button><button title="Editar usuário" onClick={() => setUserForm(user)}><Pencil size={14} /></button><button title="Definir nova senha" onClick={() => setPasswordUser(user)}><KeyRound size={14} /></button></span></td></tr>)}</tbody></table></div></section>
      : tab === "territories" ? <section key="territories" className="accounts-table-wrap"><div className="accounts-table-title"><div><h2>Territórios</h2><p>{territories.length} registros encontrados</p></div></div><div className="management-table-scroll"><table className="management-table"><thead><tr><th>Código</th><th>Território</th><th>Região</th><th>Vertical</th><th>Atualizado em</th><th>Ações</th></tr></thead><tbody>{territories.map(item => <tr key={item.id}><td><b>{item.code}</b></td><td>{item.name}</td><td>{item.regional}</td><td>{item.vertical}</td><td>{dateTime(item.updatedAt)}</td><td><span className="master-actions"><button title="Editar território" onClick={() => setTerritoryForm(item)}><Pencil size={14} /></button></span></td></tr>)}</tbody></table></div></section>
      : <section key={tab} className="accounts-table-wrap"><div className="accounts-table-title"><div><h2>{tabs.find(item => item.key === tab)?.label}</h2><p>{catalogRows.length} registros encontrados</p></div></div><div className="management-table-scroll"><table className="management-table"><thead><tr>{tab === "roles" && <th>Código</th>}<th>Nome</th>{tab === "roles" && <><th>Nível</th><th>Descrição</th></>}<th>Criado em</th><th>Ações</th></tr></thead><tbody>{catalogRows.map(item => <tr key={tab === "roles" ? (item as AccessRole).code : (item as BusinessVertical | CommercialRegion).id || item.name}>{tab === "roles" && <td><b>{(item as AccessRole).code}</b></td>}<td>{item.name}</td>{tab === "roles" && <><td>{(item as AccessRole).rank}</td><td>{(item as AccessRole).description || "—"}</td></>}<td>{dateTime(item.createdAt)}</td><td><span className="master-actions"><button title="Editar" onClick={() => setCatalogForm(item)}><Pencil size={14} /></button></span></td></tr>)}</tbody></table></div></section>}
    {userForm !== undefined && <UserForm user={userForm ?? undefined} close={() => setUserForm(undefined)} />}{passwordUser && <PasswordForm user={passwordUser} close={() => setPasswordUser(undefined)} />}{catalogForm !== undefined && tab !== "users" && tab !== "territories" && <CatalogForm tab={tab} item={catalogForm ?? undefined} close={() => setCatalogForm(undefined)} />}{territoryForm !== undefined && <TerritoryForm territory={territoryForm ?? undefined} close={() => setTerritoryForm(undefined)} />}
  </section></Shell>;
}

function Portfolio({ consultant }: { consultant: Consultant }) {
  const router = useRouter(); const { master, opportunities } = useOpportunities(); const schools = master.accounts.filter(account => account.consultantId === consultant.id || account.consultantId === consultant.profileId); const linked = opportunities.filter(opportunity => opportunity.consultantId === consultant.id || opportunity.consultantId === consultant.profileId);
  return <section className="consultant-detail-grid"><section className="quick-opportunities"><div className="panel-heading"><div><span className="page-kicker">Carteira</span><h2>Escolas vinculadas</h2></div><Building2 size={18} /></div>{schools.length ? schools.map(school => <button key={school.id} onClick={() => router.push(`/contas-escolas/${school.id}`)}><span><b>{school.schoolName}</b><small>{school.salesTerritory} · {school.city}, {school.state}</small></span><strong>{school.totalStudents} alunos</strong><ArrowUpRight size={16} /></button>) : <div className="relationship-empty">Nenhuma escola vinculada.</div>}</section><section className="quick-opportunities"><div className="panel-heading"><div><span className="page-kicker">Resultados</span><h2>Oportunidades</h2></div></div>{linked.length ? linked.map(opportunity => <button key={opportunity.id} onClick={() => router.push(`/oportunidades/${opportunity.id}`)}><span><b>{opportunity.description}</b><small>{opportunity.schoolName} · {opportunity.stage}</small></span><strong>{formatCurrency(opportunity.value)}</strong><ArrowUpRight size={16} /></button>) : <div className="relationship-empty">Nenhuma oportunidade vinculada.</div>}</section></section>;
}

export function ConsultantDetail({ id }: { id: string }) {
  const router = useRouter(); const { master } = useOpportunities(); const user = master.userProfiles.find(item => item.id === id || item.legacyConsultantId === id); if (!user) return <Shell><div className="not-found">Usuário não encontrado.</div></Shell>; const consultant = master.consultants.find(item => item.profileId === user.id);
  return <Shell><section className="account-detail-page consultant-detail"><button className="breadcrumb" onClick={() => router.push("/consultores")}><ArrowLeft size={15} /> Gestão de usuários</button><header className="account-detail-header"><div className="account-title"><span className="account-avatar consultant-avatar">{initials(user.name)}</span><div><span className="page-kicker">Perfil de usuário</span><h1>{user.name}</h1><p>{user.jobTitle || "Sem cargo"} <i>·</i> {user.status}</p></div></div><div className="account-header-stats"><div><span>Papel</span><b>{user.accessRoleName || "—"}</b></div><div><span>Território</span><b>{user.territoryCode || "—"}</b></div></div></header><section className="company-tab-content consultant-info"><section className="account-profile"><div className="panel-heading"><div><span className="page-kicker">Perfil e acesso</span><h2>Dados do usuário</h2></div><UserRound size={19} /></div><dl>{[["E-mail", user.email], ["Telefone", user.phone || "—"], ["Matrícula", user.employeeCode || "—"], ["Cargo", user.jobTitle || "—"], ["Papel de acesso", user.accessRoleName || "—"], ["Gestor", user.managerName || "—"], ["Diretor", user.directorName || "—"], ["Região", user.regional || "—"], ["Vertical", user.vertical || "—"], ["Território", user.territoryCode ? `${user.territoryCode} · ${user.territoryName}` : "—"], ["Situação", user.status]].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl></section><section className="contact-card"><span className="page-kicker">Login e auditoria</span><h2>Informações do registro</h2><div className="owner-line"><Mail size={15} /><span>E-mail confirmado <b>{dateTime(user.emailConfirmedAt)}</b></span></div><div className="owner-line"><ShieldCheck size={15} /><span>Último acesso <b>{dateTime(user.lastSignInAt)}</b></span></div><TechnicalInfo user={user} /></section></section>{consultant && <Portfolio consultant={consultant} />}</section></Shell>;
}
