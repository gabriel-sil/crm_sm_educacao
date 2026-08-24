begin;

-- Toda escola precisa possuir um perfil comercial para que a identificação
-- NEC tenha uma origem única e sempre persistida.
insert into public.perfis_comerciais_escolas (escola_id, nec)
select escola.id, false
from public.escolas escola
where not exists (
  select 1
  from public.perfis_comerciais_escolas perfil
  where perfil.escola_id = escola.id
);

-- A definição desta entrega é reiniciar toda a base atual como não NEC.
update public.perfis_comerciais_escolas
set nec = false
where nec is distinct from false;

alter table public.perfis_comerciais_escolas
  alter column nec set default false,
  alter column nec set not null;

-- O adaptador mantém os campos de inteligência comercial que não fazem mais
-- parte do formulário e acrescenta a gravação obrigatória do indicador NEC.
create or replace function public.salvar_cadastro_escola_cadastro_mestre(p_cadastro jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  dados_perfil jsonb := coalesce(p_cadastro -> 'perfil_comercial', '{}'::jsonb);
  perfil_existente jsonb := '{}'::jsonb;
  escola_id uuid := nullif(p_cadastro -> 'escola' ->> 'id', '')::uuid;
  valor_nec boolean;
  retorno jsonb;
begin
  if auth.uid() is null then
    raise exception using errcode = '42501', message = 'Sessão autenticada necessária para salvar a escola';
  end if;

  if not (dados_perfil ? 'nec') or jsonb_typeof(dados_perfil -> 'nec') <> 'boolean' then
    raise exception using errcode = '23502', message = 'Informe se a escola é NEC';
  end if;
  valor_nec := (dados_perfil ->> 'nec')::boolean;

  if escola_id is not null then
    select jsonb_strip_nulls(jsonb_build_object(
      'pontuacao_comercial', perfil.pontuacao_comercial,
      'pontuacao_total', perfil.pontuacao_total,
      'potencial', perfil.potencial
    )) into perfil_existente
    from public.perfis_comerciais_escolas perfil
    where perfil.escola_id = escola_id;
  end if;

  if not (dados_perfil ? 'pontuacao_comercial') and perfil_existente ? 'pontuacao_comercial' then
    dados_perfil := dados_perfil || jsonb_build_object('pontuacao_comercial', perfil_existente -> 'pontuacao_comercial');
  end if;
  if not (dados_perfil ? 'pontuacao_total') and perfil_existente ? 'pontuacao_total' then
    dados_perfil := dados_perfil || jsonb_build_object('pontuacao_total', perfil_existente -> 'pontuacao_total');
  end if;
  if not (dados_perfil ? 'potencial') and perfil_existente ? 'potencial' then
    dados_perfil := dados_perfil || jsonb_build_object('potencial', perfil_existente -> 'potencial');
  end if;

  retorno := public.salvar_cadastro_escola_cadastro_mestre_interno(
    p_cadastro || jsonb_build_object('perfil_comercial', dados_perfil)
  );
  escola_id := coalesce(escola_id, nullif(retorno ->> 'id', '')::uuid);

  if escola_id is null then
    raise exception using errcode = 'P0002', message = 'A escola salva não pôde ser identificada';
  end if;

  update public.perfis_comerciais_escolas
  set nec = valor_nec,
      atualizado_por = auth.uid()
  where perfis_comerciais_escolas.escola_id = escola_id;

  select to_jsonb(visao)
  into retorno
  from public.v_visao_360_escolas visao
  where visao.id = escola_id;

  return retorno;
end;
$$;

revoke all on function public.salvar_cadastro_escola_cadastro_mestre(jsonb) from public;
grant execute on function public.salvar_cadastro_escola_cadastro_mestre(jsonb) to authenticated;

notify pgrst, 'reload schema';

commit;
