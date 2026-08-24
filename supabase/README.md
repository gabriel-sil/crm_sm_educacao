# Banco de dados — CRM SM Educação

O banco é construído exclusivamente pelas migrations versionadas desta pasta.
O arquivo `seed.sql` carrega os mocks iniciais do front-end e usuários locais de
demonstração; ele não migra dados do `localStorage`.

Os schemas da aplicação usam nomes em português sem acentos. O mapeamento
completo está em `naming-map.json` e a versão legível em `DICIONARIO_DADOS.md`.
O comando `pnpm db:naming` documenta a padronização histórica das 67 tabelas de
origem. As migrations posteriores consolidam usuários em `perfis_usuarios` e a
rede diretamente em `escolas`, resultando em 61 tabelas finais; não regenere a
migration histórica para aplicar alterações no modelo consolidado.

## Fluxo local

1. Instale a Supabase CLI e o Docker.
2. Copie `.env.example` para `.env.local`.
3. Execute `pnpm db:start` e copie a URL/chave anônima exibidas para `.env.local`.
4. Execute `pnpm db:reset` para aplicar migrations e seed.
5. Execute `pnpm db:types` sempre que o schema mudar.
6. Inicie o front-end com `pnpm dev`.

No seed local, os usuários terminados em `@crm.edu.br` usam a senha
`crm-demo-2026`. Essas credenciais não devem ser publicadas em ambientes reais.

## Deploy

- Vincule o projeto uma única vez com `supabase link`.
- Revise as migrations e execute `pnpm db:push`.
- Gere novamente os tipos e versione o arquivo `lib/database.types.ts`.
- Configure `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` no
  ambiente do front-end.
- Nunca exponha a chave `service_role` no navegador.

O bucket privado `commercial-documents`, RLS, auditoria e schemas de integração
são criados pelas migrations. Dados comerciais não possuem política de exclusão
e também são protegidos por triggers contra exclusão física; inativação,
arquivamento e novas versões são os caminhos suportados.

Usuários, papel de acesso e estrutura comercial estão consolidados em
`perfis_usuarios`. As oportunidades e os vínculos de escolas usam o UUID desse
perfil como identificador do consultor; perfis sem papel não acessam o CRM.

Cada escola referencia diretamente uma `rede_ensino` obrigatória. A rede
`Independente` representa escolas sem grupo educacional; não existe camada
intermediária entre redes e escolas no modelo atual.

Cada contato pertence diretamente a uma única escola por `contatos.escola_id`.
Uma escola pode possuir vários contatos, mas somente um contato principal ativo.
Trocas de consultor ou território usam `definir_vinculo_comercial_escola` para
encerrar o vínculo vigente e criar o próximo registro na mesma transação.

O cadastro guiado de escolas usa `salvar_cadastro_escola(jsonb)`. A função grava
escola, endereço, perfil comercial, matrículas do ano, contato e vínculo
comercial na mesma transação. O total de alunos fica em
`escolas.quantidade_alunos` e é calculado pela soma dos quatro segmentos
informados. `codigo_municipio`, `complemento`, `microrregiao` e `mesorregiao`
pertencem somente a `redes_ensino`; a RLS permite alterá-los apenas a Diretoria
e Administradores. Os endereços das escolas armazenam somente UF, município,
CEP, logradouro, número e bairro usados pelo formulário atual.
