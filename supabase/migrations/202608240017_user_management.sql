begin;

-- O catálogo passa a ser administrável pela central, sem limitar novos nomes.
alter table public.verticais_negocio
  drop constraint if exists validacao_verticais_negocio_vertical;

create or replace function private.usuario_gestao_json(p_usuario_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = public, auth, pg_temp
as $$
  select jsonb_build_object(
    'id', perfil.id,
    'nome_completo', perfil.nome_completo,
    'email_corporativo', perfil.email_corporativo,
    'telefone', perfil.telefone,
    'url_avatar', perfil.url_avatar,
    'ativo', perfil.ativo,
    'codigo_papel_acesso', perfil.codigo_papel_acesso,
    'papel_acesso', case when papel.codigo is null then null else jsonb_build_object(
      'codigo', papel.codigo, 'nome', papel.nome, 'nivel_hierarquia', papel.nivel_hierarquia
    ) end,
    'matricula_funcional', perfil.matricula_funcional,
    'cargo', perfil.cargo,
    'gerente_id', perfil.gerente_id,
    'gerente', case when gerente.id is null then null else jsonb_build_object('id', gerente.id, 'nome', gerente.nome_completo) end,
    'diretor_id', perfil.diretor_id,
    'diretor', case when diretor.id is null then null else jsonb_build_object('id', diretor.id, 'nome', diretor.nome_completo) end,
    'territorio_comercial_id', perfil.territorio_comercial_id,
    'territorio', case when territorio.id is null then null else jsonb_build_object(
      'id', territorio.id,
      'codigo', territorio.codigo,
      'nome', territorio.nome,
      'regiao', jsonb_build_object('id', regiao.id, 'nome', regiao.nome),
      'vertical', jsonb_build_object('id', vertical.id, 'nome', vertical.vertical)
    ) end,
    'situacao_comercial', perfil.situacao_comercial,
    'arquivado_comercial_em', perfil.arquivado_comercial_em,
    'criado_em', perfil.criado_em,
    'criado_por', case when perfil.criado_por is null then null else jsonb_build_object('id', perfil.criado_por, 'nome', criador.nome_completo) end,
    'atualizado_em', perfil.atualizado_em,
    'atualizado_por', case when perfil.atualizado_por is null then null else jsonb_build_object('id', perfil.atualizado_por, 'nome', atualizador.nome_completo) end,
    'versao_registro', perfil.versao_registro,
    'login', case when login.id is null then null else jsonb_build_object(
      'email', login.email,
      'email_confirmado_em', login.email_confirmed_at,
      'ultimo_acesso_em', login.last_sign_in_at,
      'bloqueado_ate', login.banned_until,
      'criado_em', login.created_at,
      'atualizado_em', login.updated_at
    ) end
  )
  from public.perfis_usuarios perfil
  left join public.papeis_acesso papel on papel.codigo = perfil.codigo_papel_acesso
  left join public.perfis_usuarios gerente on gerente.id = perfil.gerente_id
  left join public.perfis_usuarios diretor on diretor.id = perfil.diretor_id
  left join public.territorios_comerciais territorio on territorio.id = perfil.territorio_comercial_id
  left join public.regioes_comerciais regiao on regiao.id = territorio.regiao_comercial_id
  left join public.verticais_negocio vertical on vertical.id = territorio.vertical_negocio_id
  left join public.perfis_usuarios criador on criador.id = perfil.criado_por
  left join public.perfis_usuarios atualizador on atualizador.id = perfil.atualizado_por
  left join auth.users login on login.id = perfil.id
  where perfil.id = p_usuario_id;
$$;

create or replace function public.listar_usuarios_gestao(
  p_busca text default null,
  p_limite integer default 1000,
  p_deslocamento integer default 0
)
returns table(usuario jsonb, total_registros bigint)
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  busca text := nullif(btrim(p_busca), '');
  limite integer := greatest(1, least(coalesce(p_limite, 1000), 1000));
  deslocamento integer := greatest(coalesce(p_deslocamento, 0), 0);
begin
  if auth.uid() is null or not public.perfil_usuario_ativo() then
    raise exception using errcode = '42501', message = 'Perfil autenticado e ativo necessário para consultar usuários';
  end if;

  return query
  with filtrados as (
    select perfil.id, count(*) over() as total_registros
    from public.perfis_usuarios perfil
    left join public.papeis_acesso papel on papel.codigo = perfil.codigo_papel_acesso
    left join public.territorios_comerciais territorio on territorio.id = perfil.territorio_comercial_id
    where busca is null
      or perfil.nome_completo ilike '%' || busca || '%'
      or perfil.email_corporativo ilike '%' || busca || '%'
      or coalesce(perfil.matricula_funcional, '') ilike '%' || busca || '%'
      or coalesce(perfil.cargo, '') ilike '%' || busca || '%'
      or coalesce(papel.nome, '') ilike '%' || busca || '%'
      or coalesce(territorio.codigo, '') ilike '%' || busca || '%'
    order by perfil.nome_completo, perfil.id
    limit limite offset deslocamento
  )
  select private.usuario_gestao_json(filtrados.id), filtrados.total_registros
  from filtrados;
end;
$$;

create or replace function public.listar_papeis_acesso_gestao()
returns setof jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null or not public.perfil_usuario_ativo() then
    raise exception using errcode = '42501', message = 'Perfil autenticado e ativo necessário para consultar papéis';
  end if;
  return query
  select jsonb_build_object(
    'codigo', papel.codigo,
    'nome', papel.nome,
    'nivel_hierarquia', papel.nivel_hierarquia,
    'descricao', papel.descricao,
    'criado_em', papel.criado_em
  )
  from public.papeis_acesso papel
  order by papel.nivel_hierarquia, papel.nome;
end;
$$;

create or replace function public.listar_verticais_negocio_gestao()
returns setof jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null or not public.perfil_usuario_ativo() then
    raise exception using errcode = '42501', message = 'Perfil autenticado e ativo necessário para consultar verticais';
  end if;
  return query
  select jsonb_build_object(
    'id', vertical.id,
    'vertical', vertical.vertical,
    'criado_em', vertical.criado_em,
    'atualizado_em', vertical.atualizado_em
  )
  from public.verticais_negocio vertical
  order by vertical.vertical;
end;
$$;

create or replace function public.listar_regioes_comerciais_gestao()
returns setof jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null or not public.perfil_usuario_ativo() then
    raise exception using errcode = '42501', message = 'Perfil autenticado e ativo necessário para consultar regiões';
  end if;
  return query
  select jsonb_build_object(
    'id', regiao.id,
    'codigo', regiao.codigo,
    'nome', regiao.nome,
    'situacao', regiao.situacao,
    'criado_em', regiao.criado_em,
    'criado_por', case when regiao.criado_por is null then null else jsonb_build_object('id', regiao.criado_por, 'nome', criador.nome_completo) end,
    'atualizado_em', regiao.atualizado_em,
    'atualizado_por', case when regiao.atualizado_por is null then null else jsonb_build_object('id', regiao.atualizado_por, 'nome', atualizador.nome_completo) end,
    'versao_registro', regiao.versao_registro
  )
  from public.regioes_comerciais regiao
  left join public.perfis_usuarios criador on criador.id = regiao.criado_por
  left join public.perfis_usuarios atualizador on atualizador.id = regiao.atualizado_por
  order by regiao.nome;
end;
$$;

create or replace function private.proteger_campos_perfil_usuario()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null or current_setting('app.gestao_usuarios', true) = 'on' then
    return new;
  end if;
  if (new.codigo_papel_acesso, new.ativo) is distinct from (old.codigo_papel_acesso, old.ativo)
     and not public.possui_papel_acesso(array['admin']) then
    raise exception 'Somente administradores podem alterar papel ou acesso do usuário' using errcode = '42501';
  end if;
  if (
    new.matricula_funcional, new.cargo, new.gerente_id, new.diretor_id,
    new.territorio_comercial_id, new.situacao_comercial, new.arquivado_comercial_em
  ) is distinct from (
    old.matricula_funcional, old.cargo, old.gerente_id, old.diretor_id,
    old.territorio_comercial_id, old.situacao_comercial, old.arquivado_comercial_em
  ) and not public.possui_papel_acesso(array['regional_manager', 'national_manager', 'director', 'admin']) then
    raise exception 'O usuário não possui permissão para alterar a estrutura comercial' using errcode = '42501';
  end if;
  return new;
end;
$$;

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
  diretor_id uuid := nullif(btrim(p_perfil ->> 'diretor_id'), '')::uuid;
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
  if gestor_id = usuario_id or diretor_id = usuario_id then
    raise exception using errcode = '23514', message = 'O usuário não pode ser seu próprio gestor ou diretor';
  end if;
  if gestor_id is not null and not exists (select 1 from public.perfis_usuarios where id = gestor_id) then
    raise exception using errcode = '23503', message = 'Gestor inválido';
  end if;
  if diretor_id is not null and not exists (select 1 from public.perfis_usuarios where id = diretor_id) then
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
      diretor_id = diretor_id,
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

create or replace function public.salvar_papel_acesso_gestao(p_papel jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  codigo_original text := nullif(btrim(p_papel ->> 'codigo_original'), '');
  codigo_papel text := nullif(btrim(p_papel ->> 'codigo'), '');
  nome_papel text := nullif(btrim(p_papel ->> 'nome'), '');
  nivel_papel integer := nullif(btrim(p_papel ->> 'nivel_hierarquia'), '')::integer;
  salvo public.papeis_acesso%rowtype;
begin
  if auth.uid() is null or not public.perfil_usuario_ativo() then raise exception using errcode = '42501', message = 'Perfil ativo necessário'; end if;
  if codigo_papel is null or codigo_papel !~ '^[a-z][a-z0-9_]*$' then raise exception using errcode = '22023', message = 'Código de papel inválido'; end if;
  if nome_papel is null then raise exception using errcode = '22023', message = 'Informe o nome do papel'; end if;
  if nivel_papel is null or nivel_papel < 1 then raise exception using errcode = '22023', message = 'Informe um nível hierárquico válido'; end if;
  if codigo_original is null then
    insert into public.papeis_acesso (codigo, nome, nivel_hierarquia, descricao)
    values (codigo_papel, nome_papel, nivel_papel, nullif(btrim(p_papel ->> 'descricao'), '')) returning * into salvo;
  else
    if codigo_papel <> codigo_original then raise exception using errcode = '23514', message = 'O código do papel não pode ser alterado'; end if;
    update public.papeis_acesso set nome = nome_papel, nivel_hierarquia = nivel_papel, descricao = nullif(btrim(p_papel ->> 'descricao'), '')
    where papeis_acesso.codigo = codigo_original returning * into salvo;
    if not found then raise exception using errcode = 'P0002', message = 'Papel de acesso não encontrado'; end if;
  end if;
  return jsonb_build_object('codigo', salvo.codigo, 'nome', salvo.nome, 'nivel_hierarquia', salvo.nivel_hierarquia, 'descricao', salvo.descricao, 'criado_em', salvo.criado_em);
end;
$$;

create or replace function public.salvar_vertical_negocio_gestao(p_vertical jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  item_id uuid := nullif(btrim(p_vertical ->> 'id'), '')::uuid;
  nome text := nullif(btrim(p_vertical ->> 'vertical'), '');
  salvo public.verticais_negocio%rowtype;
begin
  if auth.uid() is null or not public.perfil_usuario_ativo() then raise exception using errcode = '42501', message = 'Perfil ativo necessário'; end if;
  if nome is null then raise exception using errcode = '22023', message = 'Informe o nome da vertical'; end if;
  if item_id is null then
    insert into public.verticais_negocio (vertical) values (nome) returning * into salvo;
  else
    update public.verticais_negocio set vertical = nome where id = item_id returning * into salvo;
    if not found then raise exception using errcode = 'P0002', message = 'Vertical não encontrada'; end if;
  end if;
  return jsonb_build_object('id', salvo.id, 'vertical', salvo.vertical, 'criado_em', salvo.criado_em, 'atualizado_em', salvo.atualizado_em);
end;
$$;

create or replace function public.salvar_regiao_comercial_gestao(p_regiao jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  item_id uuid := nullif(btrim(p_regiao ->> 'id'), '')::uuid;
  nome_regiao text := nullif(btrim(p_regiao ->> 'nome'), '');
  codigo_regiao text;
  salvo public.regioes_comerciais%rowtype;
begin
  if auth.uid() is null or not public.perfil_usuario_ativo() then raise exception using errcode = '42501', message = 'Perfil ativo necessário'; end if;
  if nome_regiao is null then raise exception using errcode = '22023', message = 'Informe o nome da região'; end if;
  if item_id is null then
    codigo_regiao := 'REG-' || upper(substr(md5(gen_random_uuid()::text), 1, 8));
    insert into public.regioes_comerciais (codigo, nome, situacao, criado_por, atualizado_por)
    values (codigo_regiao, nome_regiao, 'active', auth.uid(), auth.uid()) returning * into salvo;
  else
    update public.regioes_comerciais set nome = nome_regiao, atualizado_por = auth.uid() where id = item_id returning * into salvo;
    if not found then raise exception using errcode = 'P0002', message = 'Região não encontrada'; end if;
  end if;
  return jsonb_build_object(
    'id', salvo.id,
    'codigo', salvo.codigo,
    'nome', salvo.nome,
    'situacao', salvo.situacao,
    'criado_em', salvo.criado_em,
    'criado_por', case when salvo.criado_por is null then null else jsonb_build_object('id', salvo.criado_por, 'nome', (select nome_completo from public.perfis_usuarios where id = salvo.criado_por)) end,
    'atualizado_em', salvo.atualizado_em,
    'atualizado_por', case when salvo.atualizado_por is null then null else jsonb_build_object('id', salvo.atualizado_por, 'nome', (select nome_completo from public.perfis_usuarios where id = salvo.atualizado_por)) end,
    'versao_registro', salvo.versao_registro
  );
end;
$$;

revoke all on function public.listar_usuarios_gestao(text, integer, integer) from public;
revoke all on function public.listar_papeis_acesso_gestao() from public;
revoke all on function public.listar_verticais_negocio_gestao() from public;
revoke all on function public.listar_regioes_comerciais_gestao() from public;
revoke all on function public.salvar_perfil_usuario_gestao_interno(jsonb, uuid) from public, authenticated;
revoke all on function public.salvar_papel_acesso_gestao(jsonb) from public;
revoke all on function public.salvar_vertical_negocio_gestao(jsonb) from public;
revoke all on function public.salvar_regiao_comercial_gestao(jsonb) from public;

grant execute on function public.listar_usuarios_gestao(text, integer, integer) to authenticated;
grant execute on function public.listar_papeis_acesso_gestao() to authenticated;
grant execute on function public.listar_verticais_negocio_gestao() to authenticated;
grant execute on function public.listar_regioes_comerciais_gestao() to authenticated;
grant execute on function public.salvar_perfil_usuario_gestao_interno(jsonb, uuid) to service_role;
grant execute on function public.salvar_papel_acesso_gestao(jsonb) to authenticated;
grant execute on function public.salvar_vertical_negocio_gestao(jsonb) to authenticated;
grant execute on function public.salvar_regiao_comercial_gestao(jsonb) to authenticated;

notify pgrst, 'reload schema';
commit;
