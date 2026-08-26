begin;

-- Algumas instalações antigas mantêm regiões apenas por nome. O código é
-- auxiliar para a região técnica da importação e permanece opcional.
alter table public.regioes_comerciais add column if not exists codigo text;
create unique index if not exists indice_unico_regioes_comerciais_codigo
  on public.regioes_comerciais (codigo)
  where codigo is not null;

commit;
