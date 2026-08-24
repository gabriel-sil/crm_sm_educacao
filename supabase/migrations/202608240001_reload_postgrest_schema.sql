-- PostgREST mantém um cache das relações expostas pela API REST.  A migração
-- de nomes do CRM preserva as chaves estrangeiras, mas instalações que já
-- estavam em execução podem continuar com o cache anterior até a recarga.
-- A notificação é idempotente e não altera nem recria dados de negócio.
notify pgrst, 'reload schema';
