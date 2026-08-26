begin;

create or replace function private.historico_apos_criacao_indireta_oportunidade()
returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
declare escola_nome text; territorio_nome text; responsavel_nome text; alteracoes jsonb; tipo text; nome text; descricao_evento text;
begin
  if auth.uid() is null then return new; end if;
  if new.chave_origem_importacao is null and new.oportunidade_origem_id is null then return new; end if;
  select nome_escola into escola_nome from public.escolas where id=new.escola_id;
  select nome into territorio_nome from public.territorios_comerciais where id=new.territorio_comercial_id;
  select nome_completo into responsavel_nome from public.perfis_usuarios where id=new.consultor_responsavel_id;
  alteracoes:=jsonb_build_array(
    jsonb_build_object('campo','escola','rotulo','Escola','antes',null,'depois',to_jsonb(escola_nome)),
    jsonb_build_object('campo','territorio','rotulo','Território','antes',null,'depois',to_jsonb(territorio_nome)),
    jsonb_build_object('campo','responsavel','rotulo','Responsável','antes',null,'depois',to_jsonb(responsavel_nome)),
    jsonb_build_object('campo','titulo','rotulo','Título','antes',null,'depois',to_jsonb(new.titulo)),
    jsonb_build_object('campo','valor','rotulo','Valor','antes',null,'depois',to_jsonb(new.valor))
  );
  if new.chave_origem_importacao is not null then
    tipo:='opportunity.imported'; nome:='Oportunidade importada'; descricao_evento:='A oportunidade foi criada por uma importação confirmada pelo usuário.';
  else
    tipo:='opportunity.converted_to_base'; nome:='Oportunidade convertida para Base'; descricao_evento:='A oportunidade foi criada na Base a partir de uma oportunidade de Prospecção.';
    alteracoes:=alteracoes||jsonb_build_array(jsonb_build_object('campo','oportunidade_origem_id','rotulo','Oportunidade de origem','antes',null,'depois',to_jsonb(new.oportunidade_origem_id)));
  end if;
  perform private.registrar_historico_oportunidade(new.id,'opportunity',tipo,nome,descricao_evento,alteracoes,'oportunidade',new.id,case when new.chave_origem_importacao is not null then 'import:' else 'conversion:' end||new.id,new.id);
  return new;
end;
$$;

create trigger historico_unificado_apos_criacao_indireta
after insert on public.oportunidades
for each row execute function private.historico_apos_criacao_indireta_oportunidade();

notify pgrst, 'reload schema';
commit;
