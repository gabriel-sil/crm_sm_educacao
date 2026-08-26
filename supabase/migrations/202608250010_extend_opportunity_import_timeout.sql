begin;

-- A carga inicial tem milhares de linhas e faz validações de SIC, etapas e
-- território. O limite da sessão HTTP é curto para essa operação transacional.
alter function private.validacao_importacao_oportunidades_segura(jsonb)
  set statement_timeout = '120s';
alter function public.validar_importacao_oportunidades(jsonb)
  set statement_timeout = '120s';
alter function public.importar_oportunidades(jsonb, text)
  set statement_timeout = '120s';

commit;
