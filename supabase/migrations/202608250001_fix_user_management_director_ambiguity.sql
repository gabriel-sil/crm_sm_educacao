begin;

create or replace function public.salvar_perfil_usuario_gestao_interno(
  p_perfil jsonb,
  p_executor_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  usuario_id uuid := nullif(btrim(p_perfil ->> 'id'), '')::uuid;
  nome text := nullif(btrim(p_perfil ->> 'nome_completo'), '');
  email text := lower(nullif(btrim(p_perfil ->> 'email_corporativo'), ''));
  papel text := nullif(btrim(p_perfil ->> 'codigo_papel_acesso'), '');
  matricula text := nullif(btrim(p_perfil ->> 'matricula_funcional'), '');
  gestor_id uuid := nullif(btrim(p_perfil ->> 'gerente_id'), '')::uuid;
  v_diretor_id uuid := nullif(btrim(p_perfil ->> 'diretor_id'), '')::uuid;
  territorio_id uuid := nullif(btrim(p_perfil ->> 'territorio_comercial_id'), '')::uuid;
  situacao text := nullif(btrim(p_perfil ->> 'situacao_comercial'), '');
begin
  if p_executor_id is null or not exists (
    select 1 from public.perfis_usuarios where id = p_executor_id and ativo
  ) then
    raise exception using errcode = '42501', message = 'Executor autenticado e ativo necessário para salvar usuários';
  end if;
  if usuario_id is null or not exists (select 1 from public.perfis_usuarios where id = usuario_id) then
    raise exception using errcode = 'P0002', message = 'Perfil de usuário não encontrado';
  end if;
  if nome is null then raise exception using errcode = '22023', message = 'Informe o nome completo'; end if;
  if email is null or email !~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then
    raise exception using errcode = '22023', message = 'Informe um e-mail válido';
  end if;
  if papel is null or not exists (select 1 from public.papeis_acesso where codigo = papel) then
    raise exception using errcode = '23503', message = 'Papel de acesso inválido';
  end if;
  if situacao not in ('active', 'inactive', 'leave') then
    raise exception using errcode = '22023', message = 'Situação comercial inválida';
  end if;
  if gestor_id = usuario_id or v_diretor_id = usuario_id then
    raise exception using errcode = '23514', message = 'O usuário não pode ser seu próprio gestor ou diretor';
  end if;
  if gestor_id is not null and not exists (select 1 from public.perfis_usuarios where id = gestor_id) then
    raise exception using errcode = '23503', message = 'Gestor inválido';
  end if;
  if v_diretor_id is not null and not exists (select 1 from public.perfis_usuarios where id = v_diretor_id) then
    raise exception using errcode = '23503', message = 'Diretor inválido';
  end if;
  if territorio_id is not null and not exists (select 1 from public.territorios_comerciais where id = territorio_id) then
    raise exception using errcode = '23503', message = 'Território comercial inválido';
  end if;
  if exists (select 1 from public.perfis_usuarios where lower(email_corporativo) = email and id <> usuario_id) then
    raise exception using errcode = '23505', message = 'Já existe um usuário com este e-mail';
  end if;
  if matricula is not null and exists (select 1 from public.perfis_usuarios where matricula_funcional = matricula and id <> usuario_id) then
    raise exception using errcode = '23505', message = 'Já existe um usuário com esta matrícula';
  end if;

  perform set_config('app.gestao_usuarios', 'on', true);
  perform set_config('request.jwt.claim.sub', p_executor_id::text, true);

  update public.perfis_usuarios
  set nome_completo = nome,
      email_corporativo = email,
      telefone = nullif(btrim(p_perfil ->> 'telefone'), ''),
      url_avatar = nullif(btrim(p_perfil ->> 'url_avatar'), ''),
      codigo_papel_acesso = papel,
      matricula_funcional = matricula,
      cargo = nullif(btrim(p_perfil ->> 'cargo'), ''),
      gerente_id = gestor_id,
      diretor_id = v_diretor_id,
      territorio_comercial_id = territorio_id,
      situacao_comercial = situacao,
      ativo = situacao <> 'inactive',
      arquivado_comercial_em = case when situacao = 'inactive' then coalesce(arquivado_comercial_em, now()) else null end,
      criado_por = coalesce(criado_por, p_executor_id),
      atualizado_por = p_executor_id
  where id = usuario_id;

  return private.usuario_gestao_json(usuario_id);
end;
$$;

commit;
