begin;

-- Estratégia já pertence ao perfil comercial da escola. Valores legados fora
-- do catálogo são removidos antes de tornar a regra obrigatória no banco.
update public.perfis_comerciais_escolas
set estrategia = null
where estrategia is not null
  and estrategia not in (
    'Conquistar',
    'Expandir e Fidelizar',
    'Antecipar Renovação',
    'Renovar de Imediato'
  );

alter table public.perfis_comerciais_escolas
  drop constraint if exists verifica_estrategia_perfil_comercial_escola;

alter table public.perfis_comerciais_escolas
  add constraint verifica_estrategia_perfil_comercial_escola
  check (
    estrategia is null
    or estrategia in (
      'Conquistar',
      'Expandir e Fidelizar',
      'Antecipar Renovação',
      'Renovar de Imediato'
    )
  );

-- A função de validação é extensa e já possui correções posteriores à sua
-- criação. Inserir somente a nova regra preserva a versão ativa no ambiente.
do $migration$
declare
  definicao text;
  ancora text := $anchor$      if nullif(btrim(coalesce(linha ->> 'tipo_carteira', '')), '') is not null and lower(btrim(linha ->> 'tipo_carteira')) not in ('prospecção', 'prospeccao', 'base') then$anchor$;
  validacao text := $validation$      if nullif(btrim(coalesce(linha ->> 'estrategia', '')), '') is not null
        and btrim(linha ->> 'estrategia') not in ('Conquistar', 'Expandir e Fidelizar', 'Antecipar Renovação', 'Renovar de Imediato') then
        erros := erros || jsonb_build_array(jsonb_build_object(
          'linha', linha_numero,
          'campo', 'estrategia',
          'mensagem', 'Use Conquistar, Expandir e Fidelizar, Antecipar Renovação ou Renovar de Imediato.'
        ));
      end if;
$validation$;
begin
  select pg_get_functiondef('private.validar_importacao_escolas(jsonb)'::regprocedure)
  into definicao;

  if position('Antecipar Renovação ou Renovar de Imediato' in definicao) > 0 then
    return;
  end if;
  if position(ancora in definicao) = 0 then
    raise exception 'A função de validação de escolas não possui a âncora esperada';
  end if;

  definicao := replace(definicao, ancora, validacao || ancora);
  execute definicao;
end;
$migration$;

notify pgrst, 'reload schema';

commit;
