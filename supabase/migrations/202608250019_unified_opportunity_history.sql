begin;

create table public.historico_acoes_oportunidades (
  id uuid primary key default gen_random_uuid(),
  oportunidade_id uuid not null references public.oportunidades(id) on delete restrict,
  categoria text not null check (categoria in ('opportunity', 'stage', 'products', 'simulation', 'note', 'context', 'mover')),
  tipo_acao text not null,
  autor_id uuid references public.perfis_usuarios(id) on delete set null,
  autor_nome text not null,
  ocorrido_em timestamptz not null default now(),
  nome_acao text not null,
  descricao text not null,
  alteracoes jsonb not null default '[]'::jsonb check (jsonb_typeof(alteracoes) = 'array'),
  entidade_tipo text,
  entidade_id uuid,
  correlacao_id uuid not null default gen_random_uuid(),
  chave_idempotencia text not null,
  criado_em timestamptz not null default now(),
  unique (oportunidade_id, chave_idempotencia)
);

create index historico_acoes_oportunidades_cursor_idx
  on public.historico_acoes_oportunidades (oportunidade_id, ocorrido_em desc, id desc);

alter table public.historico_acoes_oportunidades enable row level security;

create policy historico_acoes_oportunidades_leitura
on public.historico_acoes_oportunidades for select to authenticated
using (public.pode_acessar_oportunidade(oportunidade_id));

create or replace function private.bloquear_mutacao_historico_oportunidade()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  raise exception using errcode = '55000', message = 'O histórico comercial é imutável';
end;
$$;

create trigger historico_acoes_oportunidades_append_only
before update or delete on public.historico_acoes_oportunidades
for each row execute function private.bloquear_mutacao_historico_oportunidade();

create or replace function private.diferenca_historico(
  p_campo text, p_rotulo text, p_antes jsonb, p_depois jsonb
) returns jsonb language sql immutable as $$
  select case when p_antes is distinct from p_depois then
    jsonb_build_object('campo', p_campo, 'rotulo', p_rotulo, 'antes', p_antes, 'depois', p_depois)
  else null end
$$;

create or replace function private.registrar_historico_oportunidade(
  p_oportunidade_id uuid,
  p_categoria text,
  p_tipo_acao text,
  p_nome_acao text,
  p_descricao text,
  p_alteracoes jsonb,
  p_entidade_tipo text,
  p_entidade_id uuid,
  p_chave_idempotencia text,
  p_correlacao_id uuid default null
) returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare
  ator_id uuid := auth.uid();
  ator_nome text;
  evento_id uuid;
begin
  -- Processos sem usuário autenticado são auditoria técnica, não timeline comercial.
  if ator_id is null then return null; end if;
  select nome_completo into ator_nome from public.perfis_usuarios where id = ator_id and ativo;
  if ator_nome is null then return null; end if;
  if coalesce(jsonb_array_length(coalesce(p_alteracoes, '[]'::jsonb)), 0) = 0 then return null; end if;

  insert into public.historico_acoes_oportunidades (
    oportunidade_id, categoria, tipo_acao, autor_id, autor_nome, nome_acao, descricao,
    alteracoes, entidade_tipo, entidade_id, correlacao_id, chave_idempotencia
  ) values (
    p_oportunidade_id, p_categoria, p_tipo_acao, ator_id, ator_nome, p_nome_acao, p_descricao,
    p_alteracoes, p_entidade_tipo, p_entidade_id, coalesce(p_correlacao_id, gen_random_uuid()), p_chave_idempotencia
  ) on conflict (oportunidade_id, chave_idempotencia) do nothing
  returning id into evento_id;
  return evento_id;
end;
$$;

revoke all on table public.historico_acoes_oportunidades from public, anon, authenticated;
grant select on table public.historico_acoes_oportunidades to authenticated;
revoke all on function private.registrar_historico_oportunidade(uuid,text,text,text,text,jsonb,text,uuid,text,uuid) from public;

create or replace function public.listar_historico_oportunidade(
  p_oportunidade_id uuid,
  p_limite integer default 25,
  p_cursor_ocorrido_em timestamptz default null,
  p_cursor_id uuid default null
) returns table(evento jsonb, total_registros bigint)
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  limite integer := greatest(1, least(coalesce(p_limite, 25), 100));
begin
  if not public.pode_acessar_oportunidade(p_oportunidade_id) then
    raise exception using errcode = '42501', message = 'Acesso negado à oportunidade';
  end if;
  return query
  with total as (
    select count(*)::bigint total_encontrado
    from public.historico_acoes_oportunidades h where h.oportunidade_id = p_oportunidade_id
  ), pagina as (
    select h.* from public.historico_acoes_oportunidades h
    where h.oportunidade_id = p_oportunidade_id
      and (p_cursor_ocorrido_em is null or (h.ocorrido_em, h.id) < (p_cursor_ocorrido_em, p_cursor_id))
    order by h.ocorrido_em desc, h.id desc limit limite
  )
  select jsonb_build_object(
    'id', pagina.id, 'oportunidade_id', pagina.oportunidade_id,
    'categoria', pagina.categoria, 'tipo_acao', pagina.tipo_acao,
    'autor_id', pagina.autor_id, 'autor_nome', pagina.autor_nome,
    'ocorrido_em', pagina.ocorrido_em, 'nome_acao', pagina.nome_acao,
    'descricao', pagina.descricao, 'alteracoes', pagina.alteracoes,
    'entidade_tipo', pagina.entidade_tipo, 'entidade_id', pagina.entidade_id,
    'correlacao_id', pagina.correlacao_id
  ), total.total_encontrado
  from pagina cross join total order by pagina.ocorrido_em desc, pagina.id desc;
end;
$$;

-- Notas são reais, somente de inclusão e imutáveis.
create or replace function private.bloquear_mutacao_nota_oportunidade()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  raise exception using errcode = '55000', message = 'Notas de oportunidade não podem ser alteradas ou removidas';
end;
$$;

create trigger notas_oportunidades_append_only
before update or delete on public.notas_oportunidades
for each row execute function private.bloquear_mutacao_nota_oportunidade();

create or replace function public.listar_notas_oportunidade(p_oportunidade_id uuid)
returns setof jsonb language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not public.pode_acessar_oportunidade(p_oportunidade_id) then
    raise exception using errcode = '42501', message = 'Acesso negado à oportunidade';
  end if;
  return query select jsonb_build_object(
    'id', n.id, 'conteudo', n.conteudo, 'criado_em', n.criado_em,
    'autor_id', n.criado_por, 'autor_nome', coalesce(p.nome_completo, 'Usuário removido')
  ) from public.notas_oportunidades n
  left join public.perfis_usuarios p on p.id = n.criado_por
  where n.oportunidade_id = p_oportunidade_id and n.arquivado_em is null
  order by n.criado_em desc, n.id desc;
end;
$$;

create or replace function public.adicionar_nota_oportunidade(
  p_oportunidade_id uuid, p_conteudo text, p_chave_idempotencia uuid
) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare n public.notas_oportunidades%rowtype; ator text;
begin
  if not public.pode_acessar_oportunidade(p_oportunidade_id) then raise exception using errcode='42501', message='Acesso negado à oportunidade'; end if;
  if length(btrim(coalesce(p_conteudo,''))) = 0 or length(p_conteudo) > 5000 then raise exception using errcode='22023', message='A nota deve ter entre 1 e 5.000 caracteres'; end if;
  insert into public.notas_oportunidades(oportunidade_id, conteudo, criado_por, atualizado_por)
  values (p_oportunidade_id, btrim(p_conteudo), auth.uid(), auth.uid()) returning * into n;
  perform private.registrar_historico_oportunidade(p_oportunidade_id,'note','note.created','Nota adicionada','Uma nova nota foi adicionada à oportunidade.',
    jsonb_build_array(jsonb_build_object('campo','conteudo','rotulo','Nota','antes',null,'depois',to_jsonb(n.conteudo))),
    'nota',n.id,'note:'||p_chave_idempotencia,p_chave_idempotencia);
  select nome_completo into ator from public.perfis_usuarios where id=auth.uid();
  return jsonb_build_object('id',n.id,'conteudo',n.conteudo,'criado_em',n.criado_em,'autor_id',auth.uid(),'autor_nome',ator);
end;
$$;

create sequence if not exists public.numero_oportunidade_manual_seq;

create or replace function private.validar_atribuicao_oportunidade(p_territorio_id uuid, p_responsavel_id uuid)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare perfil public.perfis_usuarios%rowtype;
begin
  select * into perfil from public.perfis_usuarios where id=auth.uid() and ativo;
  if not found then raise exception using errcode='42501', message='Perfil ativo necessário'; end if;
  if not exists(select 1 from public.territorios_comerciais where id=p_territorio_id and situacao='active') then raise exception using errcode='23514', message='Território ativo obrigatório'; end if;
  if not exists(select 1 from public.perfis_usuarios where id=p_responsavel_id and ativo and situacao_comercial='active') then raise exception using errcode='23514', message='Responsável ativo obrigatório'; end if;
  if perfil.codigo_papel_acesso='consultant' and (perfil.territorio_comercial_id<>p_territorio_id or perfil.id<>p_responsavel_id) then raise exception using errcode='42501', message='Consultor só pode atribuir a oportunidade a si e ao próprio território'; end if;
  if perfil.codigo_papel_acesso='regional_manager' and (perfil.territorio_comercial_id<>p_territorio_id or not exists(select 1 from public.perfis_usuarios r where r.id=p_responsavel_id and r.codigo_papel_acesso='consultant' and r.territorio_comercial_id=p_territorio_id and r.ativo and r.situacao_comercial='active')) then raise exception using errcode='42501', message='Gerente Regional deve selecionar um consultor ativo do próprio território'; end if;
  if perfil.codigo_papel_acesso not in ('consultant','regional_manager','director','admin') then raise exception using errcode='42501', message='Papel sem permissão para manter oportunidades'; end if;
end;
$$;

create or replace function private.tipo_oportunidade_rotulo(p_tipo text) returns text language sql immutable as $$
 select case p_tipo when 'renewal' then 'Renovação' when 'expansion' then 'Expansão' when 'cross_sell' then 'Cross Sell' when 'new_sale' then 'Nova Venda' else p_tipo end
$$;

create or replace function public.criar_oportunidade(p_cadastro jsonb, p_chave_idempotencia uuid)
returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare o public.oportunidades%rowtype; funil_id uuid; etapa_id uuid; codigo_funil text; tipo text; escola_id uuid; territorio_id uuid; responsavel_id uuid; titulo text; valor numeric; alteracoes jsonb;
begin
  codigo_funil := p_cadastro->>'funil'; tipo := p_cadastro->>'tipo_oportunidade'; escola_id := (p_cadastro->>'escola_id')::uuid; territorio_id := (p_cadastro->>'territorio_comercial_id')::uuid; responsavel_id := (p_cadastro->>'consultor_responsavel_id')::uuid; titulo := btrim(p_cadastro->>'titulo'); valor := coalesce((p_cadastro->>'valor')::numeric,0);
  if codigo_funil not in ('prospecting','base') or tipo not in ('renewal','expansion','cross_sell','new_sale') or titulo is null or titulo='' or valor<0 then raise exception using errcode='22023', message='Dados obrigatórios da oportunidade são inválidos'; end if;
  if not exists(select 1 from public.escolas where id=escola_id and arquivado_em is null) then raise exception using errcode='23514', message='Escola ativa obrigatória'; end if;
  perform private.validar_atribuicao_oportunidade(territorio_id,responsavel_id);
  select f.id,e.id into funil_id,etapa_id from public.funis_comerciais f join public.etapas_funis e on e.funil_comercial_id=f.id and e.codigo='proposta' and e.situacao='active' where f.codigo=codigo_funil;
  insert into public.oportunidades(numero,escola_id,funil_comercial_id,etapa_funil_id,consultor_responsavel_id,territorio_comercial_id,tipo_oportunidade,titulo,descricao,valor,probabilidade,proxima_reuniao_em,previsao_fechamento_em,criado_por,atualizado_por)
  values ('OPP-'||to_char(current_date,'YYYY')||'-'||lpad(nextval('public.numero_oportunidade_manual_seq')::text,6,'0'),escola_id,funil_id,etapa_id,responsavel_id,territorio_id,tipo,titulo,nullif(btrim(p_cadastro->>'descricao'),''),valor,0.10,nullif(p_cadastro->>'proxima_reuniao_em','')::timestamptz,nullif(p_cadastro->>'previsao_fechamento_em','')::timestamptz,auth.uid(),auth.uid()) returning * into o;
  alteracoes := jsonb_build_array(
    jsonb_build_object('campo','escola_id','rotulo','Escola','antes',null,'depois',to_jsonb(escola_id)),
    jsonb_build_object('campo','territorio_comercial_id','rotulo','Território','antes',null,'depois',to_jsonb(territorio_id)),
    jsonb_build_object('campo','consultor_responsavel_id','rotulo','Responsável','antes',null,'depois',to_jsonb(responsavel_id)),
    jsonb_build_object('campo','tipo_oportunidade','rotulo','Tipo','antes',null,'depois',to_jsonb(private.tipo_oportunidade_rotulo(tipo))),
    jsonb_build_object('campo','titulo','rotulo','Título','antes',null,'depois',to_jsonb(titulo)),
    jsonb_build_object('campo','valor','rotulo','Valor','antes',null,'depois',to_jsonb(valor)));
  perform private.registrar_historico_oportunidade(o.id,'opportunity','opportunity.created','Oportunidade criada','A oportunidade foi criada na etapa Não iniciada.',alteracoes,'oportunidade',o.id,'create:'||p_chave_idempotencia,p_chave_idempotencia);
  return o.id;
end;
$$;

create or replace function public.atualizar_oportunidade(p_oportunidade_id uuid,p_alteracoes jsonb,p_chave_idempotencia uuid)
returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare antes public.oportunidades%rowtype; depois public.oportunidades%rowtype; escola_nova uuid; territorio_novo uuid; responsavel_novo uuid; tipo_novo text; titulo_novo text; descricao_nova text; valor_novo numeric; perfil_papel text; diffs jsonb;
begin
  if not public.pode_acessar_oportunidade(p_oportunidade_id) then raise exception using errcode='42501', message='Acesso negado à oportunidade'; end if;
  select * into antes from public.oportunidades where id=p_oportunidade_id for update;
  escola_nova:=coalesce((p_alteracoes->>'escola_id')::uuid,antes.escola_id); territorio_novo:=coalesce((p_alteracoes->>'territorio_comercial_id')::uuid,antes.territorio_comercial_id); responsavel_novo:=coalesce((p_alteracoes->>'consultor_responsavel_id')::uuid,antes.consultor_responsavel_id); tipo_novo:=coalesce(nullif(p_alteracoes->>'tipo_oportunidade',''),antes.tipo_oportunidade); titulo_novo:=coalesce(nullif(btrim(p_alteracoes->>'titulo'),''),antes.titulo); descricao_nova:=case when p_alteracoes?'descricao' then nullif(btrim(p_alteracoes->>'descricao'),'') else antes.descricao end; valor_novo:=coalesce((p_alteracoes->>'valor')::numeric,antes.valor);
  select codigo_papel_acesso into perfil_papel from public.perfis_usuarios where id=auth.uid();
  if escola_nova is distinct from antes.escola_id and perfil_papel<>'admin' then raise exception using errcode='42501', message='Somente Administrador pode trocar a escola'; end if;
  if not exists(select 1 from public.escolas where id=escola_nova and arquivado_em is null) or tipo_novo not in ('renewal','expansion','cross_sell','new_sale') or valor_novo<0 then raise exception using errcode='23514', message='Dados da oportunidade inválidos'; end if;
  perform private.validar_atribuicao_oportunidade(territorio_novo,responsavel_novo);
  update public.oportunidades set escola_id=escola_nova,territorio_comercial_id=territorio_novo,consultor_responsavel_id=responsavel_novo,tipo_oportunidade=tipo_novo,titulo=titulo_novo,descricao=descricao_nova,valor=valor_novo,proxima_reuniao_em=case when p_alteracoes?'proxima_reuniao_em' then nullif(p_alteracoes->>'proxima_reuniao_em','')::timestamptz else proxima_reuniao_em end,previsao_fechamento_em=case when p_alteracoes?'previsao_fechamento_em' then nullif(p_alteracoes->>'previsao_fechamento_em','')::timestamptz else previsao_fechamento_em end,atualizado_em=now(),atualizado_por=auth.uid(),versao_registro=versao_registro+1 where id=p_oportunidade_id returning * into depois;
  select coalesce(jsonb_agg(d),'[]'::jsonb) into diffs from unnest(array[
    private.diferenca_historico('escola_id','Escola',to_jsonb(antes.escola_id),to_jsonb(depois.escola_id)),private.diferenca_historico('territorio_comercial_id','Território',to_jsonb(antes.territorio_comercial_id),to_jsonb(depois.territorio_comercial_id)),private.diferenca_historico('consultor_responsavel_id','Responsável',to_jsonb(antes.consultor_responsavel_id),to_jsonb(depois.consultor_responsavel_id)),private.diferenca_historico('tipo_oportunidade','Tipo',to_jsonb(private.tipo_oportunidade_rotulo(antes.tipo_oportunidade)),to_jsonb(private.tipo_oportunidade_rotulo(depois.tipo_oportunidade))),private.diferenca_historico('titulo','Título',to_jsonb(antes.titulo),to_jsonb(depois.titulo)),private.diferenca_historico('descricao','Descrição',to_jsonb(antes.descricao),to_jsonb(depois.descricao)),private.diferenca_historico('valor','Valor',to_jsonb(antes.valor),to_jsonb(depois.valor)),private.diferenca_historico('proxima_reuniao_em','Próxima reunião',to_jsonb(antes.proxima_reuniao_em),to_jsonb(depois.proxima_reuniao_em)),private.diferenca_historico('previsao_fechamento_em','Previsão de fechamento',to_jsonb(antes.previsao_fechamento_em),to_jsonb(depois.previsao_fechamento_em))
  ]) d where d is not null;
  perform private.registrar_historico_oportunidade(p_oportunidade_id,'opportunity','opportunity.updated','Oportunidade atualizada','Os dados da oportunidade foram atualizados.',diffs,'oportunidade',p_oportunidade_id,'update:'||p_chave_idempotencia,p_chave_idempotencia);
  return p_oportunidade_id;
end;
$$;

create or replace function public.salvar_contexto_oportunidade(p_oportunidade_id uuid,p_contexto jsonb,p_chave_idempotencia uuid)
returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare antes public.contextos_oportunidades%rowtype; depois public.contextos_oportunidades%rowtype; diffs jsonb;
begin
  if not public.pode_acessar_oportunidade(p_oportunidade_id) then raise exception using errcode='42501',message='Acesso negado à oportunidade'; end if;
  select * into antes from public.contextos_oportunidades where oportunidade_id=p_oportunidade_id;
  insert into public.contextos_oportunidades(oportunidade_id,dores,necessidades,objetivo,concorrente_atual,tipo_negociacao_comercial,anos_contrato,janela_saida,estrategia_comercial,resumo_executivo,observacoes,criado_por,atualizado_por)
  values(p_oportunidade_id,nullif(p_contexto->>'dores',''),nullif(p_contexto->>'necessidades',''),nullif(p_contexto->>'objetivo',''),nullif(p_contexto->>'concorrente_atual',''),nullif(p_contexto->>'tipo_negociacao_comercial',''),nullif(p_contexto->>'anos_contrato','')::smallint,nullif(p_contexto->>'janela_saida',''),nullif(p_contexto->>'estrategia_comercial',''),nullif(p_contexto->>'resumo_executivo',''),nullif(p_contexto->>'observacoes',''),auth.uid(),auth.uid())
  on conflict(oportunidade_id) do update set dores=excluded.dores,necessidades=excluded.necessidades,objetivo=excluded.objetivo,concorrente_atual=excluded.concorrente_atual,tipo_negociacao_comercial=excluded.tipo_negociacao_comercial,anos_contrato=excluded.anos_contrato,janela_saida=excluded.janela_saida,estrategia_comercial=excluded.estrategia_comercial,resumo_executivo=excluded.resumo_executivo,observacoes=excluded.observacoes,atualizado_em=now(),atualizado_por=auth.uid(),versao_registro=public.contextos_oportunidades.versao_registro+1 returning * into depois;
  select coalesce(jsonb_agg(d),'[]') into diffs from unnest(array[
    private.diferenca_historico('dores','Dores',to_jsonb(antes.dores),to_jsonb(depois.dores)),private.diferenca_historico('necessidades','Necessidades',to_jsonb(antes.necessidades),to_jsonb(depois.necessidades)),private.diferenca_historico('objetivo','Objetivo',to_jsonb(antes.objetivo),to_jsonb(depois.objetivo)),private.diferenca_historico('concorrente_atual','Concorrente atual',to_jsonb(antes.concorrente_atual),to_jsonb(depois.concorrente_atual)),private.diferenca_historico('tipo_negociacao_comercial','Tipo da negociação',to_jsonb(antes.tipo_negociacao_comercial),to_jsonb(depois.tipo_negociacao_comercial)),private.diferenca_historico('anos_contrato','Anos de contrato',to_jsonb(antes.anos_contrato),to_jsonb(depois.anos_contrato)),private.diferenca_historico('janela_saida','Janela de saída',to_jsonb(antes.janela_saida),to_jsonb(depois.janela_saida)),private.diferenca_historico('estrategia_comercial','Estratégia comercial',to_jsonb(antes.estrategia_comercial),to_jsonb(depois.estrategia_comercial)),private.diferenca_historico('resumo_executivo','Resumo executivo',to_jsonb(antes.resumo_executivo),to_jsonb(depois.resumo_executivo)),private.diferenca_historico('observacoes','Observações',to_jsonb(antes.observacoes),to_jsonb(depois.observacoes))
  ]) d where d is not null;
  perform private.registrar_historico_oportunidade(p_oportunidade_id,'context','context.saved','Contexto atualizado','Os dados próprios do contexto da oportunidade foram salvos.',diffs,'contexto',p_oportunidade_id,'context:'||p_chave_idempotencia,p_chave_idempotencia);
  return p_oportunidade_id;
end;
$$;

create or replace function public.salvar_respostas_mover(p_oportunidade_id uuid,p_respostas jsonb,p_chave_idempotencia uuid)
returns integer language plpgsql security definer set search_path=public,pg_temp as $$
declare item record; anterior text; diffs jsonb:='[]'; quantidade integer:=0;
begin
  if not public.pode_acessar_oportunidade(p_oportunidade_id) then raise exception using errcode='42501',message='Acesso negado à oportunidade'; end if;
  if jsonb_typeof(p_respostas)<>'object' then raise exception using errcode='22023',message='Respostas MOVER inválidas'; end if;
  for item in select q.id,q.codigo,q.texto_pergunta,btrim(p_respostas->>q.codigo) resposta from public.perguntas_mover q join public.versoes_questionarios_mover v on v.id=q.versao_questionario_id where v.encerrado_em is null and p_respostas?q.codigo loop
    select texto_resposta into anterior from public.respostas_mover where oportunidade_id=p_oportunidade_id and pergunta_id=item.id;
    if anterior is distinct from nullif(item.resposta,'') then
      insert into public.respostas_mover(oportunidade_id,pergunta_id,texto_resposta,criado_por,atualizado_por) values(p_oportunidade_id,item.id,item.resposta,auth.uid(),auth.uid()) on conflict(oportunidade_id,pergunta_id) do update set texto_resposta=excluded.texto_resposta,versao_resposta=public.respostas_mover.versao_resposta+1,atualizado_em=now(),atualizado_por=auth.uid(),versao_registro=public.respostas_mover.versao_registro+1;
      diffs:=diffs||jsonb_build_array(jsonb_build_object('campo',item.codigo,'rotulo',item.texto_pergunta,'antes',to_jsonb(anterior),'depois',to_jsonb(item.resposta))); quantidade:=quantidade+1;
    end if;
  end loop;
  perform private.registrar_historico_oportunidade(p_oportunidade_id,'mover','mover.saved','MOVER atualizado','As respostas MOVER foram salvas em conjunto.',diffs,'mover',p_oportunidade_id,'mover:'||p_chave_idempotencia,p_chave_idempotencia);
  return quantidade;
end;
$$;

-- Integrações transacionais com os fluxos existentes, sem backfill.
create or replace function private.historico_apos_transicao_etapa() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
declare origem text; destino text;
begin
  if new.etapa_origem_id is null then return new; end if;
  select nome into origem from public.etapas_funis where id=new.etapa_origem_id; select nome into destino from public.etapas_funis where id=new.etapa_destino_id;
  perform private.registrar_historico_oportunidade(new.oportunidade_id,'stage','stage.changed','Fase alterada','A oportunidade avançou de '||coalesce(origem,'etapa anterior')||' para '||coalesce(destino,'nova etapa')||'.',jsonb_build_array(jsonb_build_object('campo','fase','rotulo','Fase','antes',to_jsonb(origem),'depois',to_jsonb(destino))),'historico_etapa',new.id,'stage:'||new.id,new.id);
  return new;
end; $$;
create trigger historico_unificado_apos_transicao after insert on public.historico_etapas_oportunidades for each row execute function private.historico_apos_transicao_etapa();

create or replace function private.snapshot_matriz_core(p_versao_id uuid) returns jsonb language sql stable set search_path=public,pg_temp as $$
 select coalesce(jsonb_agg(jsonb_build_object('serie',l.serie,'alunos',l.quantidade_alunos,'produto',p.nome,'disciplinas',l.quantidade_disciplinas,'descontos',(select coalesce(jsonb_agg(c.taxa_desconto order by c.ano_contrato),'[]') from public.condicoes_anuais_matriz_core c where c.linha_core_id=l.id)) order by l.ordem_exibicao),'[]') from public.linhas_matriz_core l left join public.produtos p on p.id=l.produto_core_id where l.versao_matriz_id=p_versao_id
$$;
create or replace function private.historico_apos_matriz_core() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
declare anterior_id uuid; a jsonb; d jsonb; tipo text; nome text;
begin
  if new.origem<>'products' then return new; end if;
  select id into anterior_id from public.versoes_matriz_core where oportunidade_id=new.oportunidade_id and versao<new.versao order by versao desc limit 1;
  a:=private.snapshot_matriz_core(anterior_id); d:=private.snapshot_matriz_core(new.id);
  tipo:=case when jsonb_array_length(a)=0 then 'products.created' when jsonb_array_length(d)=0 or not exists(select 1 from public.linhas_matriz_core l where l.versao_matriz_id=new.id and l.produto_core_id is not null) then 'products.removed' else 'products.updated' end;
  nome:=case tipo when 'products.created' then 'Produtos criados' when 'products.removed' then 'Produtos removidos' else 'Produtos atualizados' end;
  perform private.registrar_historico_oportunidade(new.oportunidade_id,'products',tipo,nome,'A Matriz de Core da oportunidade foi salva.',jsonb_build_array(jsonb_build_object('campo','matriz_core','rotulo','Matriz de Core','antes',a,'depois',d)),'versao_matriz_core',new.id,'core:'||new.id,new.id); return new;
end; $$;
create constraint trigger historico_unificado_apos_matriz after insert on public.versoes_matriz_core deferrable initially deferred for each row execute function private.historico_apos_matriz_core();

create or replace function private.historico_apos_revisao_simulacao() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
declare opp uuid; anterior public.revisoes_simulacoes%rowtype; diffs jsonb;
begin
  select oportunidade_id into opp from public.simulacoes where id=new.simulacao_id;
  select * into anterior from public.revisoes_simulacoes where simulacao_id=new.simulacao_id and numero_revisao<new.numero_revisao order by numero_revisao desc limit 1;
  select coalesce(jsonb_agg(d),'[]') into diffs from unnest(array[private.diferenca_historico('dados_entrada','Dados da simulação',anterior.dados_entrada,new.dados_entrada),private.diferenca_historico('dados_resultado','Resultado da simulação',anterior.dados_resultado,new.dados_resultado)]) d where d is not null;
  perform private.registrar_historico_oportunidade(opp,'simulation',case when new.numero_revisao=1 then 'simulation.created' else 'simulation.revised' end,case when new.numero_revisao=1 then 'Simulador criado' else 'Simulador revisado' end,'A revisão '||new.numero_revisao||' do simulador foi salva.',diffs,'revisao_simulacao',new.id,'simulation:'||new.id,new.id); return new;
end; $$;
create trigger historico_unificado_apos_simulacao after insert on public.revisoes_simulacoes for each row execute function private.historico_apos_revisao_simulacao();

revoke all on function public.listar_historico_oportunidade(uuid,integer,timestamptz,uuid) from public; grant execute on function public.listar_historico_oportunidade(uuid,integer,timestamptz,uuid) to authenticated;
revoke all on function public.listar_notas_oportunidade(uuid) from public; grant execute on function public.listar_notas_oportunidade(uuid) to authenticated;
revoke all on function public.adicionar_nota_oportunidade(uuid,text,uuid) from public; grant execute on function public.adicionar_nota_oportunidade(uuid,text,uuid) to authenticated;
revoke all on function public.criar_oportunidade(jsonb,uuid) from public; grant execute on function public.criar_oportunidade(jsonb,uuid) to authenticated;
revoke all on function public.atualizar_oportunidade(uuid,jsonb,uuid) from public; grant execute on function public.atualizar_oportunidade(uuid,jsonb,uuid) to authenticated;
revoke all on function public.salvar_contexto_oportunidade(uuid,jsonb,uuid) from public; grant execute on function public.salvar_contexto_oportunidade(uuid,jsonb,uuid) to authenticated;
revoke all on function public.salvar_respostas_mover(uuid,jsonb,uuid) from public; grant execute on function public.salvar_respostas_mover(uuid,jsonb,uuid) to authenticated;

notify pgrst, 'reload schema';
commit;
