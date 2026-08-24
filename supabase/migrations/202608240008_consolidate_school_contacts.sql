begin;

do $$
declare
  quantidade_escolas integer;
  quantidade_contatos integer;
  quantidade_vinculos integer;
begin
  if to_regclass('public.vinculos_organizacionais_escolas') is not null then
    raise exception 'A tabela vinculos_organizacionais_escolas deveria ter sido removida antes desta migração.';
  end if;

  if to_regclass('public.vinculos_escolas_contatos') is null then
    raise exception 'A tabela vinculos_escolas_contatos não existe para a consolidação.';
  end if;

  select count(*) into quantidade_escolas from public.escolas;
  select count(*) into quantidade_contatos from public.contatos;
  select count(*) into quantidade_vinculos from public.vinculos_escolas_contatos;

  if quantidade_escolas <> 10 or quantidade_contatos <> 10 or quantidade_vinculos <> 10 then
    raise exception
      'A consolidação esperava 10 escolas, 10 contatos e 10 vínculos; encontrou %, % e %, respectivamente.',
      quantidade_escolas, quantidade_contatos, quantidade_vinculos;
  end if;

  if exists (
    select 1
    from public.vinculos_escolas_contatos vinculo
    left join public.contatos contato on contato.id = vinculo.contato_id
    left join public.escolas escola on escola.id = vinculo.escola_id
    where contato.id is null or escola.id is null
  ) then
    raise exception 'Existem vínculos de contatos órfãos.';
  end if;

  if exists (
    select contato.id
    from public.contatos contato
    left join public.vinculos_escolas_contatos vinculo on vinculo.contato_id = contato.id
    group by contato.id
    having count(vinculo.id) <> 1
  ) then
    raise exception 'Cada contato deve possuir exatamente um vínculo escolar, sem histórico múltiplo.';
  end if;

  if exists (
    select vinculo.contato_id
    from public.vinculos_escolas_contatos vinculo
    group by vinculo.contato_id
    having count(distinct vinculo.escola_id) <> 1
  ) then
    raise exception 'Um mesmo contato está associado a mais de uma escola.';
  end if;

  if exists (
    select 1
    from public.escolas escola
    left join public.redes_ensino rede on rede.id = escola.rede_ensino_id
    where escola.rede_ensino_id is null or rede.id is null
  ) then
    raise exception 'Existem escolas sem uma rede de ensino válida.';
  end if;
end;
$$;

alter table public.contatos
  add column escola_id uuid,
  add column papel_relacionamento text,
  add column principal boolean,
  add column inicio_vigencia timestamptz,
  add column fim_vigencia timestamptz;

update public.contatos contato
set
  escola_id = vinculo.escola_id,
  papel_relacionamento = vinculo.papel_relacionamento,
  principal = vinculo.principal,
  inicio_vigencia = vinculo.inicio_vigencia,
  fim_vigencia = vinculo.fim_vigencia
from public.vinculos_escolas_contatos vinculo
where vinculo.contato_id = contato.id;

do $$
begin
  if exists (
    select 1
    from public.contatos
    where escola_id is null or principal is null or inicio_vigencia is null
  ) then
    raise exception 'A cópia dos vínculos escolares para contatos ficou incompleta.';
  end if;

  if (select count(*) from public.contatos) <> (
    select count(*)
    from public.contatos contato
    join public.escolas escola on escola.id = contato.escola_id
  ) then
    raise exception 'Nem todos os contatos apontam para uma escola válida após a cópia.';
  end if;
end;
$$;

alter table public.contatos
  alter column escola_id set not null,
  alter column principal set default false,
  alter column principal set not null,
  alter column inicio_vigencia set default now(),
  alter column inicio_vigencia set not null,
  add constraint chave_estrangeira_contatos_escola_id
    foreign key (escola_id) references public.escolas(id),
  add constraint validacao_contatos_periodo_vigencia
    check (fim_vigencia is null or fim_vigencia > inicio_vigencia);

create index indice_contatos_escola_ativos
  on public.contatos (escola_id, principal desc, nome_completo)
  where fim_vigencia is null and arquivado_em is null;

create unique index indice_unico_contatos_principal_ativo_por_escola
  on public.contatos (escola_id)
  where principal and fim_vigencia is null and arquivado_em is null;

drop policy if exists politica_contatos_leitura_4d2b2d on public.contatos;
drop policy if exists politica_contatos_insercao_e11b21 on public.contatos;
drop policy if exists politica_contatos_atualizacao_7545df on public.contatos;

create policy politica_contatos_leitura on public.contatos
  for select to authenticated
  using (
    criado_por = auth.uid()
    or public.pode_acessar_escola(escola_id)
    or public.possui_papel_acesso(array['regional_manager', 'national_manager', 'director', 'admin'])
    or exists (
      select 1
      from public.vinculos_oportunidades_contatos vinculo_oportunidade
      where vinculo_oportunidade.contato_id = contatos.id
        and public.pode_acessar_oportunidade(vinculo_oportunidade.oportunidade_id)
    )
  );

create policy politica_contatos_insercao on public.contatos
  for insert to authenticated
  with check (
    public.pode_acessar_escola(escola_id)
    or public.possui_papel_acesso(array['regional_manager', 'national_manager', 'director', 'admin'])
  );

create policy politica_contatos_atualizacao on public.contatos
  for update to authenticated
  using (
    criado_por = auth.uid()
    or public.pode_acessar_escola(escola_id)
    or public.possui_papel_acesso(array['regional_manager', 'national_manager', 'director', 'admin'])
  )
  with check (
    public.pode_acessar_escola(escola_id)
    or public.possui_papel_acesso(array['regional_manager', 'national_manager', 'director', 'admin'])
  );

create or replace view public.v_visao_360_escolas
with (security_invoker = true)
as
select
  escola.id,
  escola.codigo_escola,
  escola.nome_escola,
  escola.razao_social,
  escola.nome_fantasia,
  escola.cnpj,
  escola.codigo_sic,
  escola.codigo_mec,
  escola.segmento,
  escola.porte,
  escola.site,
  escola.situacao_cadastro,
  to_jsonb(perfil_comercial) - 'escola_id' as perfil_comercial,
  (
    select to_jsonb(endereco) - 'escola_id'
    from public.enderecos_escolas endereco
    where endereco.escola_id = escola.id and endereco.tipo_endereco = 'primary'
    order by endereco.criado_em desc
    limit 1
  ) as endereco_principal,
  jsonb_build_object('network', to_jsonb(rede)) as organizacao,
  (
    select jsonb_build_object(
      'consultant', to_jsonb(consultor),
      'territory', to_jsonb(territorio),
      'valid_from', vinculo.inicio_vigencia
    )
    from public.vinculos_comerciais_escolas vinculo
    join public.perfis_usuarios consultor on consultor.id = vinculo.consultor_id
    join public.territorios_comerciais territorio
      on territorio.id = vinculo.territorio_comercial_id
    where vinculo.escola_id = escola.id
      and vinculo.inicio_vigencia <= now()
      and (vinculo.fim_vigencia is null or vinculo.fim_vigencia > now())
    order by vinculo.inicio_vigencia desc
    limit 1
  ) as vinculo_comercial,
  coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'academic_year', matricula.ano_letivo,
        'segment_code', segmento.codigo,
        'segment_name', segmento.nome,
        'grade', matricula.serie,
        'student_count', matricula.quantidade_alunos,
        'measured_at', matricula.medido_em
      )
      order by matricula.ano_letivo desc, segmento.ordem_exibicao, matricula.serie
    )
    from public.historico_matriculas_escolas matricula
    join public.segmentos_ensino segmento on segmento.id = matricula.segmento_ensino_id
    where matricula.escola_id = escola.id
  ), '[]'::jsonb) as matriculas,
  coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'contact', to_jsonb(contato) - array[
          'escola_id', 'papel_relacionamento', 'principal', 'inicio_vigencia', 'fim_vigencia'
        ],
        'relationship_role', contato.papel_relacionamento,
        'is_primary', contato.principal,
        'valid_from', contato.inicio_vigencia,
        'valid_to', contato.fim_vigencia
      )
      order by contato.principal desc, contato.nome_completo
    )
    from public.contatos contato
    where contato.escola_id = escola.id
      and contato.arquivado_em is null
      and contato.inicio_vigencia <= now()
      and (contato.fim_vigencia is null or contato.fim_vigencia > now())
  ), '[]'::jsonb) as contatos,
  (
    select count(*)::integer
    from public.oportunidades oportunidade
    where oportunidade.escola_id = escola.id and oportunidade.arquivado_em is null
  ) as quantidade_oportunidades,
  escola.criado_em,
  escola.atualizado_em
from public.escolas escola
join public.redes_ensino rede on rede.id = escola.rede_ensino_id
left join public.perfis_comerciais_escolas perfil_comercial
  on perfil_comercial.escola_id = escola.id
where escola.arquivado_em is null;

delete from auditoria.alteracoes_registros
where nome_tabela in ('school_contacts', 'vinculos_escolas_contatos');

drop table public.vinculos_escolas_contatos;

grant select on public.v_visao_360_escolas to authenticated;

notify pgrst, 'reload schema';

commit;
