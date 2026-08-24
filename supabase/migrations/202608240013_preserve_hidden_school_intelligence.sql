begin;

-- Os campos de inteligência comercial deixaram de ser editáveis no cadastro
-- de escolas. O adaptador mantém os valores existentes quando o formulário
-- não os envia e delega a gravação integral à função já publicada.
alter function public.salvar_cadastro_escola_cadastro_mestre(jsonb)
  rename to salvar_cadastro_escola_cadastro_mestre_interno;

create function public.salvar_cadastro_escola_cadastro_mestre(p_cadastro jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  dados_perfil jsonb := coalesce(p_cadastro -> 'perfil_comercial', '{}'::jsonb);
  perfil_existente jsonb := '{}'::jsonb;
  escola_id uuid := nullif(p_cadastro -> 'escola' ->> 'id', '')::uuid;
begin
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

  return public.salvar_cadastro_escola_cadastro_mestre_interno(
    p_cadastro || jsonb_build_object('perfil_comercial', dados_perfil)
  );
end;
$$;

revoke all on function public.salvar_cadastro_escola_cadastro_mestre(jsonb) from public;
grant execute on function public.salvar_cadastro_escola_cadastro_mestre(jsonb) to authenticated;

notify pgrst, 'reload schema';

commit;
