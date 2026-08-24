begin;

-- Fase 1 (expand): consolida os dados sem remover o modelo antigo. A coluna
-- consultor_legado_id mantém a aplicação compatível até a troca das FKs.
alter table public.perfis_usuarios
  add column if not exists codigo_papel_acesso text,
  add column if not exists matricula_funcional text,
  add column if not exists cargo text,
  add column if not exists gerente_id uuid,
  add column if not exists diretor_id uuid,
  add column if not exists territorio_comercial_id uuid,
  add column if not exists situacao_comercial text,
  add column if not exists arquivado_comercial_em timestamptz,
  add column if not exists consultor_legado_id uuid;

do $$
begin
  if exists (select 1 from public.consultores where perfil_usuario_id is null) then
    raise exception 'A consolidação exige que todo consultor esteja ligado a um perfil de usuário';
  end if;

  if exists (
    select perfil_usuario_id
    from public.vinculos_perfis_papeis
    where fim_vigencia is null
    group by perfil_usuario_id
    having count(*) > 1
  ) then
    raise exception 'Há perfis com mais de um papel ativo; consolidação interrompida';
  end if;

  if exists (select 1 from public.vinculos_perfis_papeis where fim_vigencia is not null) then
    raise exception 'Há histórico de papéis; consolidação interrompida para evitar perda silenciosa';
  end if;

  if exists (select 1 from public.vinculos_consultores_territorios where fim_vigencia is not null) then
    raise exception 'Há histórico de territórios; consolidação interrompida para evitar perda silenciosa';
  end if;

  if exists (
    select c.id
    from public.consultores c
    left join public.vinculos_consultores_territorios v
      on v.consultor_id = c.id and v.fim_vigencia is null
    group by c.id
    having count(v.id) <> 1
  ) then
    raise exception 'Todo consultor deve possuir exatamente um território ativo';
  end if;

  if exists (
    select 1
    from public.consultores c
    join public.perfis_usuarios p on p.id = c.perfil_usuario_id
    where lower(trim(p.nome_completo)) <> lower(trim(c.nome_completo))
       or lower(trim(p.email_corporativo)) <> lower(trim(c.email))
  ) then
    raise exception 'Nome ou e-mail divergem entre consultores e perfis; consolidação interrompida';
  end if;

  if exists (
    select 1
    from public.consultores c
    left join public.vinculos_perfis_papeis v
      on v.perfil_usuario_id = c.perfil_usuario_id and v.fim_vigencia is null
    where v.id is null
  ) then
    raise exception 'Há consultor sem papel de acesso ativo; consolidação interrompida';
  end if;
end;
$$;

update public.perfis_usuarios p
set codigo_papel_acesso = v.codigo_papel_acesso
from public.vinculos_perfis_papeis v
where v.perfil_usuario_id = p.id
  and v.fim_vigencia is null;

update public.perfis_usuarios p
set consultor_legado_id = c.id,
    matricula_funcional = c.matricula_funcional,
    telefone = coalesce(nullif(p.telefone, ''), c.telefone),
    cargo = c.cargo,
    situacao_comercial = c.situacao,
    arquivado_comercial_em = c.arquivado_em
from public.consultores c
where c.perfil_usuario_id = p.id;

update public.perfis_usuarios p
set gerente_id = gerente.perfil_usuario_id,
    diretor_id = diretor.perfil_usuario_id
from public.consultores c
left join public.consultores gerente on gerente.id = c.gerente_id
left join public.consultores diretor on diretor.id = c.diretor_id
where c.perfil_usuario_id = p.id;

update public.perfis_usuarios p
set territorio_comercial_id = v.territorio_comercial_id
from public.consultores c
join public.vinculos_consultores_territorios v
  on v.consultor_id = c.id and v.fim_vigencia is null
where c.perfil_usuario_id = p.id;

alter table public.perfis_usuarios
  add constraint chave_estrangeira_perfis_usuarios_codigo_papel_acesso
    foreign key (codigo_papel_acesso) references public.papeis_acesso(codigo),
  add constraint chave_estrangeira_perfis_usuarios_gerente_id
    foreign key (gerente_id) references public.perfis_usuarios(id) on delete set null,
  add constraint chave_estrangeira_perfis_usuarios_diretor_id
    foreign key (diretor_id) references public.perfis_usuarios(id) on delete set null,
  add constraint chave_estrangeira_perfis_usuarios_territorio_comercial_id
    foreign key (territorio_comercial_id) references public.territorios_comerciais(id) on delete set null,
  add constraint validacao_perfis_usuarios_situacao_comercial
    check (situacao_comercial is null or situacao_comercial in ('active', 'inactive', 'leave')),
  add constraint validacao_perfis_usuarios_gerente_diferente
    check (gerente_id is null or gerente_id <> id),
  add constraint validacao_perfis_usuarios_diretor_diferente
    check (diretor_id is null or diretor_id <> id);

create unique index indice_unico_perfis_usuarios_matricula_funcional
  on public.perfis_usuarios (matricula_funcional)
  where matricula_funcional is not null;

create unique index indice_unico_perfis_usuarios_consultor_legado_id
  on public.perfis_usuarios (consultor_legado_id)
  where consultor_legado_id is not null;

create index indice_perfis_usuarios_territorio_comercial_id
  on public.perfis_usuarios (territorio_comercial_id)
  where territorio_comercial_id is not null;

create index indice_perfis_usuarios_gerente_id
  on public.perfis_usuarios (gerente_id)
  where gerente_id is not null;

create or replace function private.proteger_campos_perfil_usuario()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  -- Migrations, seed e service_role não possuem um usuário final em auth.uid().
  if auth.uid() is null then
    return new;
  end if;

  if (new.codigo_papel_acesso, new.ativo) is distinct from
     (old.codigo_papel_acesso, old.ativo)
     and not public.possui_papel_acesso(array['admin']) then
    raise exception 'Somente administradores podem alterar papel ou acesso do usuário'
      using errcode = '42501';
  end if;

  if (
    new.matricula_funcional,
    new.cargo,
    new.gerente_id,
    new.diretor_id,
    new.territorio_comercial_id,
    new.situacao_comercial,
    new.arquivado_comercial_em
  ) is distinct from (
    old.matricula_funcional,
    old.cargo,
    old.gerente_id,
    old.diretor_id,
    old.territorio_comercial_id,
    old.situacao_comercial,
    old.arquivado_comercial_em
  ) and not public.possui_papel_acesso(
    array['regional_manager', 'national_manager', 'director', 'admin']
  ) then
    raise exception 'O usuário não possui permissão para alterar a estrutura comercial'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

drop trigger if exists gatilho_perfis_usuarios_proteger_campos on public.perfis_usuarios;
create trigger gatilho_perfis_usuarios_proteger_campos
before update on public.perfis_usuarios
for each row execute function private.proteger_campos_perfil_usuario();

drop policy if exists politica_perfis_usuarios_atualizacao_comercial on public.perfis_usuarios;
create policy politica_perfis_usuarios_atualizacao_comercial
on public.perfis_usuarios
for update to authenticated
using (public.possui_papel_acesso(array['regional_manager', 'national_manager', 'director', 'admin']))
with check (public.possui_papel_acesso(array['regional_manager', 'national_manager', 'director', 'admin']));

notify pgrst, 'reload schema';
commit;
