begin;

create or replace function private.cnpj_valido_importacao_escolas(p_valor text)
returns boolean
language plpgsql
immutable
set search_path = pg_catalog
as $$
declare
  valor text := regexp_replace(coalesce(p_valor, ''), '\D', '', 'g');
  pesos1 integer[] := array[5,4,3,2,9,8,7,6,5,4,3,2];
  pesos2 integer[] := array[6,5,4,3,2,9,8,7,6,5,4,3,2];
  soma integer := 0;
  resto integer;
  digito1 integer;
  digito2 integer;
begin
  if length(valor) <> 14 or valor ~ '^([0-9])\1{13}$' then return false; end if;
  for indice in 1..12 loop soma := soma + substr(valor, indice, 1)::integer * pesos1[indice]; end loop;
  resto := soma % 11;
  digito1 := case when resto < 2 then 0 else 11 - resto end;
  soma := 0;
  for indice in 1..13 loop soma := soma + substr(valor, indice, 1)::integer * pesos2[indice]; end loop;
  resto := soma % 11;
  digito2 := case when resto < 2 then 0 else 11 - resto end;
  return substr(valor, 13, 1)::integer = digito1 and substr(valor, 14, 1)::integer = digito2;
end;
$$;

commit;
