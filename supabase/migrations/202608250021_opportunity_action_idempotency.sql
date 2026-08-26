begin;

alter table public.notas_oportunidades add column if not exists chave_idempotencia uuid;
create unique index if not exists notas_oportunidades_chave_idempotencia_uidx on public.notas_oportunidades(chave_idempotencia) where chave_idempotencia is not null;
alter table public.oportunidades add column if not exists chave_idempotencia_criacao uuid;
create unique index if not exists oportunidades_chave_idempotencia_criacao_uidx on public.oportunidades(chave_idempotencia_criacao) where chave_idempotencia_criacao is not null;

create or replace function public.adicionar_nota_oportunidade(
  p_oportunidade_id uuid, p_conteudo text, p_chave_idempotencia uuid
) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare n public.notas_oportunidades%rowtype; ator text;
begin
  select * into n from public.notas_oportunidades where chave_idempotencia = p_chave_idempotencia;
  if found then
    select nome_completo into ator from public.perfis_usuarios where id=n.criado_por;
    return jsonb_build_object('id',n.id,'conteudo',n.conteudo,'criado_em',n.criado_em,'autor_id',n.criado_por,'autor_nome',coalesce(ator,'Usuário removido'));
  end if;
  if not public.pode_acessar_oportunidade(p_oportunidade_id) then raise exception using errcode='42501', message='Acesso negado à oportunidade'; end if;
  if length(btrim(coalesce(p_conteudo,''))) = 0 or length(p_conteudo) > 5000 then raise exception using errcode='22023', message='A nota deve ter entre 1 e 5.000 caracteres'; end if;
  insert into public.notas_oportunidades(oportunidade_id, conteudo, criado_por, atualizado_por, chave_idempotencia)
  values (p_oportunidade_id, btrim(p_conteudo), auth.uid(), auth.uid(), p_chave_idempotencia) returning * into n;
  perform private.registrar_historico_oportunidade(p_oportunidade_id,'note','note.created','Nota adicionada','Uma nova nota foi adicionada à oportunidade.',
    jsonb_build_array(jsonb_build_object('campo','conteudo','rotulo','Nota','antes',null,'depois',to_jsonb(n.conteudo))),
    'nota',n.id,'note:'||p_chave_idempotencia,p_chave_idempotencia);
  select nome_completo into ator from public.perfis_usuarios where id=auth.uid();
  return jsonb_build_object('id',n.id,'conteudo',n.conteudo,'criado_em',n.criado_em,'autor_id',auth.uid(),'autor_nome',ator);
end;
$$;

create or replace function public.criar_oportunidade(p_cadastro jsonb, p_chave_idempotencia uuid)
returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare o public.oportunidades%rowtype; existente_id uuid; funil_id uuid; etapa_id uuid; codigo_funil text; tipo text; escola_id uuid; territorio_id uuid; responsavel_id uuid; titulo text; valor numeric; alteracoes jsonb;
begin
  select id into existente_id from public.oportunidades where chave_idempotencia_criacao=p_chave_idempotencia;
  if existente_id is not null then return existente_id; end if;
  codigo_funil := p_cadastro->>'funil'; tipo := p_cadastro->>'tipo_oportunidade'; escola_id := (p_cadastro->>'escola_id')::uuid; territorio_id := (p_cadastro->>'territorio_comercial_id')::uuid; responsavel_id := (p_cadastro->>'consultor_responsavel_id')::uuid; titulo := btrim(p_cadastro->>'titulo'); valor := coalesce((p_cadastro->>'valor')::numeric,0);
  if codigo_funil not in ('prospecting','base') or tipo not in ('renewal','expansion','cross_sell','new_sale') or titulo is null or titulo='' or valor<0 then raise exception using errcode='22023', message='Dados obrigatórios da oportunidade são inválidos'; end if;
  if not exists(select 1 from public.escolas where id=escola_id and arquivado_em is null) then raise exception using errcode='23514', message='Escola ativa obrigatória'; end if;
  perform private.validar_atribuicao_oportunidade(territorio_id,responsavel_id);
  select f.id,e.id into funil_id,etapa_id from public.funis_comerciais f join public.etapas_funis e on e.funil_comercial_id=f.id and e.codigo='proposta' and e.situacao='active' where f.codigo=codigo_funil;
  insert into public.oportunidades(numero,escola_id,funil_comercial_id,etapa_funil_id,consultor_responsavel_id,territorio_comercial_id,tipo_oportunidade,titulo,descricao,valor,probabilidade,proxima_reuniao_em,previsao_fechamento_em,criado_por,atualizado_por,chave_idempotencia_criacao)
  values ('OPP-'||to_char(current_date,'YYYY')||'-'||lpad(nextval('public.numero_oportunidade_manual_seq')::text,6,'0'),escola_id,funil_id,etapa_id,responsavel_id,territorio_id,tipo,titulo,nullif(btrim(p_cadastro->>'descricao'),''),valor,0.10,nullif(p_cadastro->>'proxima_reuniao_em','')::timestamptz,nullif(p_cadastro->>'previsao_fechamento_em','')::timestamptz,auth.uid(),auth.uid(),p_chave_idempotencia) returning * into o;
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

notify pgrst, 'reload schema';
commit;

