begin;

-- A migração anterior pode já ter sido aplicada antes da correção dos nomes
-- locais. Este ajuste é idempotente: instalações novas já recebem a versão
-- corrigida em 021 e ambientes existentes recompilam somente a função afetada.
do $$
declare
  definicao text;
begin
  select pg_get_functiondef('private.validar_importacao_escolas(jsonb)'::regprocedure)
  into definicao;

  if position('  v_cnpj text;' in definicao) > 0 then
    return;
  end if;
  if position('  cnpj text;' in definicao) = 0 then
    raise exception 'A função de validação não possui a assinatura interna esperada';
  end if;

  definicao := replace(definicao, '  cnpj text;', '  v_cnpj text;');
  definicao := replace(definicao, '  sic text;', '  v_sic text;');
  definicao := replace(definicao, '  mec text;', '  v_mec text;');
  definicao := replace(definicao, '    cnpj := nullif(', '    v_cnpj := nullif(');
  definicao := replace(definicao, '    sic := nullif(', '    v_sic := nullif(');
  definicao := replace(definicao, '    mec := nullif(', '    v_mec := nullif(');
  definicao := replace(definicao, 'if cnpj is null and sic is null and mec is null then', 'if v_cnpj is null and v_sic is null and v_mec is null then');
  definicao := replace(definicao, 'if cnpj is not null and not private.cnpj_valido_importacao_escolas(cnpj) then', 'if v_cnpj is not null and not private.cnpj_valido_importacao_escolas(v_cnpj) then');
  definicao := replace(definicao, 'case campo when ''cnpj'' then cnpj when ''codigo_sic'' then sic else mec end', 'case campo when ''cnpj'' then v_cnpj when ''codigo_sic'' then v_sic else v_mec end');
  definicao := replace(definicao, 'where cnpj is not null and escola.cnpj = cnpj', 'where v_cnpj is not null and escola.cnpj = v_cnpj');
  definicao := replace(definicao, 'where sic is not null and upper(escola.codigo_sic) = sic', 'where v_sic is not null and upper(escola.codigo_sic) = v_sic');
  definicao := replace(definicao, 'where mec is not null and upper(escola.codigo_mec) = mec', 'where v_mec is not null and upper(escola.codigo_mec) = v_mec');

  execute definicao;
end;
$$;

notify pgrst, 'reload schema';

commit;
