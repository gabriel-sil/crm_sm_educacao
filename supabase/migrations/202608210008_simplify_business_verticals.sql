begin;

-- A vertical passa a representar exclusivamente o tipo comercial do território.
-- Primeiro preservamos uma linha existente como "Contrato", para que os
-- territórios mantenham uma referência válida durante toda a migração.
alter table public.verticais_negocio
  add column vertical text;

do $$
declare
  id_vertical_contrato uuid;
begin
  select id
    into id_vertical_contrato
  from public.verticais_negocio
  order by
    case when nome = 'Educação Básica' then 0 else 1 end,
    criado_em,
    id
  limit 1;

  if id_vertical_contrato is not null then
    update public.verticais_negocio
    set vertical = 'Contrato'
    where id = id_vertical_contrato;

    update public.territorios_comerciais
    set vertical_negocio_id = id_vertical_contrato
    where vertical_negocio_id is distinct from id_vertical_contrato;

    delete from public.verticais_negocio
    where id <> id_vertical_contrato;
  end if;
end;
$$;

-- O gatilho anterior atualizava colunas que deixam de existir nesta tabela.
drop trigger if exists gatilho_verticais_negocio_atualizar_metadados
  on public.verticais_negocio;

alter table public.verticais_negocio
  drop column codigo,
  drop column nome,
  drop column situacao,
  drop column criado_por,
  drop column atualizado_por,
  drop column versao_registro;

alter table public.verticais_negocio
  alter column vertical set not null,
  add constraint chave_unica_verticais_negocio_vertical unique (vertical),
  add constraint validacao_verticais_negocio_vertical
    check (vertical in ('Contrato', 'Adoção'));

insert into public.verticais_negocio (vertical)
values ('Contrato'), ('Adoção')
on conflict (vertical) do nothing;

create or replace function private.atualizar_registro()
returns trigger
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
begin
  new.atualizado_em := now();

  if tg_table_name = 'verticais_negocio' then
    return new;
  end if;

  new.atualizado_por := auth.uid();
  new.versao_registro := old.versao_registro + 1;
  return new;
end;
$$;

create trigger gatilho_verticais_negocio_atualizar_metadados
before update on public.verticais_negocio
for each row execute function private.atualizar_registro();

commit;
