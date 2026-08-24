# Documentação completa da base de dados — CRM SM Educação

> Documento estrutural e operacional do ambiente de desenvolvimento. Não contém senhas, chaves, tokens nem registros pessoais/comerciais. As contagens representam uma fotografia e mudam com o uso do sistema.

> **Atualização de 24/08/2026:** `vinculos_perfis_papeis`, `consultores` e
> `vinculos_consultores_territorios` foram consolidadas em `perfis_usuarios` pelas
> migrations `202608240004` e `202608240005`. As seções antigas abaixo permanecem
> apenas como fotografia histórica anterior à consolidação; o modelo vigente está
> descrito em `DICIONARIO_DADOS.md`.

> **Adendo do modelo consolidado (24/08/2026):** a fotografia histórica deste
> documento deve ser lida junto às migrations `202608240004` a `202608240010`.
> O esquema ativo possui 61 tabelas, sem `consultores`, mantenedoras ou tabelas
> intermediárias de contatos e organização. Escolas referenciam redes
> diretamente, contatos referenciam escolas e os dados comerciais do usuário
> estão em `perfis_usuarios`. No cadastro atual,
> `codigo_municipio`, `complemento`, `microrregiao` e `mesorregiao` pertencem a
> `redes_ensino`; `enderecos_escolas` mantém UF, município, CEP, logradouro,
> número e bairro. `escolas.quantidade_alunos` guarda a soma do ano letivo mais
> recente. A gravação do modal é atômica por
> `public.salvar_cadastro_escola(jsonb)`.

> **Atualização de 24/08/2026:** a migration `202608240007` consolidou a rede em
> `escolas.rede_ensino_id` e retirou as duas entidades intermediárias do catálogo
> ativo. O banco da aplicação possuía 62 tabelas após essa etapa. Referências
> posteriores neste documento pertencem exclusivamente à fotografia histórica.

> **Atualização de 24/08/2026:** a migration `202608240008` incorporou os dados
> de `vinculos_escolas_contatos` em `contatos`, preservando os UUIDs usados por
> oportunidades e contratos. O catálogo vigente possui 61 tabelas; as menções à
> tabela removida nas seções abaixo são apenas parte da fotografia histórica.

> **Atualização de 24/08/2026:** a migration `202608240009` adicionou a operação
> transacional `definir_vinculo_comercial_escola`, mantendo o histórico de
> consultor e território sem duplicar a rede da escola. O modelo vigente possui
> 24 funções próprias do CRM.

## 1. Identificação e escopo

- **Projeto:** CRM SM Educação.
- **Ambiente:** desenvolvimento.
- **Banco:** <code>postgres</code>.
- **PostgreSQL:** <code>17.6</code>.
- **Fuso configurado no banco:** <code>UTC</code>.
- **Fotografia capturada em:** <code>2026-08-21 19:00:09.132733+00</code>.
- **Fonte de verdade:** catálogo remoto PostgreSQL, migrations versionadas e <code>supabase/naming-map.json</code>.

### 1.1 O que está coberto

Este documento cobre os 12 schemas selecionados, 104 tabelas, 8 views, 339 rotinas, 12 enums, 197 chaves estrangeiras, 287 índices, 163 políticas RLS e 114 gatilhos não internos. Objetos de catálogo nativos como <code>pg_catalog</code> e <code>information_schema</code> não são reproduzidos porque pertencem ao PostgreSQL, não ao projeto.

### 1.2 Sumário navegável

1. [Identificação e escopo](#1-identificação-e-escopo)
2. [Inventário executivo](#2-inventário-executivo)
3. [Arquitetura e fluxos](#3-arquitetura-e-fluxos)
4. [Schemas e fronteiras](#4-schemas-e-fronteiras)
5. [Convenções e glossário](#5-convenções-e-glossário)
6. [Valores controlados](#6-valores-controlados)
7. [Dicionário microscópico das 104 tabelas](#7-dicionário-microscópico-das-104-tabelas)
8. [Catálogo integral de relacionamentos](#8-catálogo-integral-de-relacionamentos)
9. [Views](#9-views)
10. [Funções do CRM](#10-funções-do-crm)
11. [Funções gerenciadas e extensões](#11-funções-gerenciadas-e-extensões)
12. [Enums, extensões, sequências e publicações](#12-enums-extensões-sequências-e-publicações)
13. [Segurança e matriz de acesso](#13-segurança-e-matriz-de-acesso)
14. [Migrações e ciclo de vida](#14-migrações-e-ciclo-de-vida)
15. [Verificações de completude](#15-verificações-de-completude)

## 2. Inventário executivo

| Objeto | Quantidade |
|---|---:|
| Schemas documentados | 12 |
| Tabelas do CRM | 67 |
| Tabelas gerenciadas pelo Supabase | 37 |
| Tabelas totais | 104 |
| Views | 8 |
| Funções do CRM | 23 |
| Funções gerenciadas/extensões | 316 |
| Funções totais | 339 |
| Enums PostgreSQL | 12 |
| Foreign keys | 197 |
| Primary keys | 104 |
| Constraints UNIQUE | 58 |
| Constraints CHECK | 165 |
| Constraints EXCLUDE | 6 |
| Índices | 287 |
| Políticas RLS | 163 |
| Gatilhos não internos | 114 |
| Tabelas sem FK de entrada ou saída | 14 |
| Linhas armazenadas na fotografia | 968 |
| Espaço total de tabelas e índices | 5 MiB |

### 2.1 Distribuição por schema

| Schema | Dono | Classificação | Tabelas | Views | Funções | Enums | Linhas | Espaço |
|---|---|---|---:|---:|---:|---:|---:|---:|
| <code>auditoria</code> | <code>postgres</code> | CRM | 1 | 0 | 1 | 0 | 280 | 368 KiB |
| <code>auth</code> | <code>supabase_admin</code> | Supabase/Extensão | 23 | 0 | 4 | 9 | 87 | 1,2 MiB |
| <code>extensions</code> | <code>postgres</code> | Supabase/Extensão | 0 | 2 | 274 | 0 | 0 | 0 B |
| <code>graphql</code> | <code>supabase_admin</code> | Supabase/Extensão | 0 | 0 | 0 | 0 | 0 | 0 B |
| <code>graphql_public</code> | <code>supabase_admin</code> | Supabase/Extensão | 0 | 0 | 1 | 0 | 0 | 0 B |
| <code>integracao</code> | <code>postgres</code> | CRM | 6 | 0 | 0 | 0 | 0 | 144 KiB |
| <code>private</code> | <code>postgres</code> | CRM | 0 | 0 | 5 | 0 | 0 | 0 B |
| <code>public</code> | <code>pg_database_owner</code> | CRM | 60 | 5 | 17 | 0 | 448 | 2,81 MiB |
| <code>realtime</code> | <code>supabase_admin</code> | Supabase/Extensão | 3 | 0 | 15 | 2 | 81 | 56 KiB |
| <code>storage</code> | <code>supabase_admin</code> | Supabase/Extensão | 8 | 0 | 17 | 1 | 64 | 240 KiB |
| <code>supabase_migrations</code> | <code>postgres</code> | Supabase/Extensão | 2 | 0 | 0 | 0 | 8 | 184 KiB |
| <code>vault</code> | <code>supabase_admin</code> | Supabase/Extensão | 1 | 1 | 5 | 0 | 0 | 24 KiB |

## 3. Arquitetura e fluxos

O CRM usa PostgreSQL relacional como fonte canônica. JSONB aparece apenas em snapshots, auditoria, metadados e integrações. A autenticação é fornecida por Supabase Auth; arquivos ficam no Storage privado; a camada pública é protegida por RLS e RPCs transacionais.


### Arquitetura geral

```mermaid
flowchart LR
    AUTH[Supabase Auth] --> PERFIS[Perfis e papéis]
    PERFIS --> COMERCIAL[Consultores e territórios]
    COMERCIAL --> ESCOLAS[Redes, mantenedoras e escolas]
    ESCOLAS --> OPORT[Prospecção e Base]
    OPORT --> MOVER[MOVER]
    OPORT --> CORE[Matriz de Core]
    CORE --> SIM[Simulador]
    SIM --> APROV[Aprovações]
    APROV --> PROP[Propostas]
    PROP --> CONTR[Contratos]
    CONTR --> STORAGE[Documentos privados]
    OPORT --> AUD[Auditoria e integrações]
```

### Identidade e estrutura comercial

```mermaid
flowchart LR
    U[auth.users] --> P[perfis_usuarios]
    P --> VPP[vinculos_perfis_papeis]
    PA[papeis_acesso] --> VPP
    P --> C[consultores]
    C --> VCT[vinculos_consultores_territorios]
    T[territorios_comerciais] --> VCT
    R[regioes_comerciais] --> T
    V[verticais_negocio] --> T
```

### Escolas e contatos

```mermaid
flowchart LR
    RE[redes_ensino] --> M[mantenedoras]
    RE --> VOE[vinculos_organizacionais_escolas]
    M --> VOE
    E[escolas] --> VOE
    E --> VCE[vinculos_comerciais_escolas]
    C[consultores] --> VCE
    T[territorios_comerciais] --> VCE
    E --> END[enderecos_escolas]
    E --> VEC[vinculos_escolas_contatos]
    CONT[contatos] --> VEC
    E --> MAT[historico_matriculas_escolas]
```

### Funis e oportunidades

```mermaid
flowchart LR
    F[funis_comerciais] --> ET[etapas_funis]
    ET --> RT[regras_transicao_etapas]
    E[escolas] --> O[oportunidades]
    F --> O
    ET --> O
    O --> CTX[contextos_oportunidades]
    O --> HE[historico_etapas_oportunidades]
    O --> AT[atividades_oportunidades]
    O --> N[notas_oportunidades]
    O -. origem/cópia .-> O
```

### MOVER e Matriz de Core

```mermaid
flowchart LR
    VQ[versoes_questionarios_mover] --> PM[perguntas_mover]
    PM --> RM[respostas_mover]
    O[oportunidades] --> RM
    O --> VMC[versoes_matriz_core]
    VMC --> LMC[linhas_matriz_core]
    LMC --> CAMC[condicoes_anuais_matriz_core]
    P[produtos] --> LMC
```

### Simulador e política comercial

```mermaid
flowchart LR
    VPC[versoes_parametros_comerciais] --> CCP[condicoes_comerciais_produtos]
    VPC --> AA[alcadas_aprovacao]
    O[oportunidades] --> S[simulacoes]
    S --> RS[revisoes_simulacoes]
    VPC --> RS
    RS --> SES[series_ensino_simulacoes]
    SES --> PSS[produtos_series_simulacoes]
    PSS --> CAPS[condicoes_anuais_produtos_simulacoes]
    RS --> RAS[resultados_anuais_simulacoes]
```

### Aprovações, propostas, contratos e documentos

```mermaid
flowchart LR
    RS[revisoes_simulacoes] --> SA[solicitacoes_aprovacao]
    SA --> HA[historico_aprovacoes]
    O[oportunidades] --> P[propostas]
    P --> IP[itens_propostas]
    P --> HSP[historico_situacoes_propostas]
    O --> C[contratos]
    C --> IC[itens_contratos]
    C --> HSC[historico_situacoes_contratos]
    P --> DP[documentos_propostas]
    C --> DC[documentos_contratos]
    D[documentos] --> DP
    D --> DC
    D -. arquivo .-> SO[storage.objects]
```

### Auditoria e integrações

```mermaid
flowchart LR
    CRM[Tabelas do CRM] --> AR[auditoria.alteracoes_registros]
    SO[integracao.sistemas_origem] --> ER[eventos_recebidos]
    SO --> MAP[mapeamentos_entidades]
    CRM --> EP[eventos_a_publicar]
    ER --> EX[execucoes_sincronizacao]
    EP --> EX
    EX --> ES[erros_sincronizacao]
```

### Serviços gerenciados do Supabase

```mermaid
flowchart LR
    AUTH[auth] --> PUBLIC[public]
    PUBLIC --> STORAGE[storage]
    PUBLIC --> RT[realtime]
    EXT[extensions] --> GQL[graphql / graphql_public]
    VAULT[vault] --> SERVER[Integrações de servidor]
    MIG[supabase_migrations] --> PUBLIC
    PRIVATE[private / auditoria / integracao] --> PUBLIC
```

### 3.1 Fluxos transacionais relevantes

- **Prospecção → Base:** a conversão cria uma nova oportunidade, preserva a origem e copia artefatos com rastreabilidade. A oportunidade de prospecção não é transformada destrutivamente.
- **Mudança de etapa:** somente a RPC de transição pode alterar a etapa; ela valida sequência, MOVER, Matriz de Core e simulador e registra histórico imutável.
- **Matriz de Core:** versões são preservadas; apenas uma versão é marcada como atual para cada oportunidade.
- **Simulador:** revisões são imutáveis e guardam snapshots de entrada, parâmetros e resultado para reprodução financeira.
- **Aprovações:** solicitações possuem eventos append-only e respeitam alçadas da versão de parâmetros usada.
- **Propostas e contratos:** estados de negócio têm históricos próprios; documentos são referenciados por metadados e armazenados no Storage.
- **Integrações:** inbox impede duplicidade por idempotência; outbox registra eventos na mesma transação do dado de negócio.
- **Auditoria:** o log técnico complementa, mas não substitui, os históricos de etapa, aprovação, proposta e contrato.

## 4. Schemas e fronteiras

### <code>auditoria</code>

Schema privado do CRM que registra alterações técnicas e preserva rastreabilidade independente dos históricos de negócio.

- Dono: <code>postgres</code>.
- Tabelas: 1; views: 0; funções: 1; enums: 0.
- Classificação: mantido pelo projeto.

### <code>auth</code>

Schema administrado pelo Supabase Auth para usuários, identidades, sessões, MFA, SSO, OAuth e WebAuthn.

- Dono: <code>supabase_admin</code>.
- Tabelas: 23; views: 0; funções: 4; enums: 9.
- Classificação: gerenciado pelo Supabase ou por extensão; não editar manualmente.

### <code>extensions</code>

Schema de instalação de extensões PostgreSQL. Suas rotinas pertencem aos pacotes instalados, não ao CRM.

- Dono: <code>postgres</code>.
- Tabelas: 0; views: 2; funções: 274; enums: 0.
- Classificação: gerenciado pelo Supabase ou por extensão; não editar manualmente.

### <code>graphql</code>

Namespace interno da extensão GraphQL. Neste ambiente não possui tabelas ou rotinas próprias visíveis.

- Dono: <code>supabase_admin</code>.
- Tabelas: 0; views: 0; funções: 0; enums: 0.
- Classificação: gerenciado pelo Supabase ou por extensão; não editar manualmente.

### <code>graphql_public</code>

Interface pública da extensão GraphQL, administrada pela plataforma.

- Dono: <code>supabase_admin</code>.
- Tabelas: 0; views: 0; funções: 1; enums: 0.
- Classificação: gerenciado pelo Supabase ou por extensão; não editar manualmente.

### <code>integracao</code>

Schema privado para inbox, outbox, mapeamentos, execuções e erros de sincronização com sistemas externos.

- Dono: <code>postgres</code>.
- Tabelas: 6; views: 0; funções: 0; enums: 0.
- Classificação: mantido pelo projeto.

### <code>private</code>

Área privada para funções auxiliares, validações e gatilhos que não devem ser chamados diretamente pelo cliente.

- Dono: <code>postgres</code>.
- Tabelas: 0; views: 0; funções: 5; enums: 0.
- Classificação: mantido pelo projeto.

### <code>public</code>

Schema exposto pela API do projeto. Contém as 60 tabelas, 5 views e as RPCs públicas do CRM.

- Dono: <code>pg_database_owner</code>.
- Tabelas: 60; views: 5; funções: 17; enums: 0.
- Classificação: mantido pelo projeto.

### <code>realtime</code>

Schema administrado pelo Supabase Realtime para mensagens, assinaturas e controle de versão do serviço.

- Dono: <code>supabase_admin</code>.
- Tabelas: 3; views: 0; funções: 15; enums: 2.
- Classificação: gerenciado pelo Supabase ou por extensão; não editar manualmente.

### <code>storage</code>

Schema administrado pelo Supabase Storage para buckets, objetos, uploads multipartes e recursos vetoriais.

- Dono: <code>supabase_admin</code>.
- Tabelas: 8; views: 0; funções: 17; enums: 1.
- Classificação: gerenciado pelo Supabase ou por extensão; não editar manualmente.

### <code>supabase_migrations</code>

Controle de migrations e seeds aplicados ao projeto pelo Supabase CLI.

- Dono: <code>postgres</code>.
- Tabelas: 2; views: 0; funções: 0; enums: 0.
- Classificação: gerenciado pelo Supabase ou por extensão; não editar manualmente.

### <code>vault</code>

Schema do Supabase Vault para segredos criptografados. Nunca deve ser consultado diretamente pelo navegador.

- Dono: <code>supabase_admin</code>.
- Tabelas: 1; views: 1; funções: 5; enums: 0.
- Classificação: gerenciado pelo Supabase ou por extensão; não editar manualmente.

## 5. Convenções e glossário

| Conceito | Convenção adotada |
|---|---|
| Identificador | UUID nas entidades do CRM; códigos de negócio ficam em colunas separadas. |
| Datas e horas | `timestamptz`, interpretado em UTC pela aplicação. |
| Datas civis | `date` quando hora e fuso não fazem parte do significado. |
| Dinheiro | `numeric(14,2)` ou precisão explicitamente indicada na coluna. |
| Taxas | Frações decimais, normalmente `numeric(9,6)`; 0,10 representa 10%. |
| Scores | Inteiros com limites definidos por `CHECK`. |
| Situação | Estado atual; históricos de negócio permanecem em tabelas append-only. |
| Vigência | Intervalo `[inicio_vigencia, fim_vigencia)`, com fim nulo representando vigência aberta. |
| Exclusão | Dados comerciais não são apagados fisicamente; usam arquivamento, situação ou gatilho de bloqueio. |
| JSONB | Usado para snapshots imutáveis, auditoria, metadados e payloads; a forma interna é descrita quando controlada pelo CRM. |
| RLS | Segurança por linha aplicada às tabelas expostas; `service_role` é exclusiva do servidor. |
| Core | Produto principal adotado por segmento e série em uma oportunidade. |
| MOVER | Questionário comercial versionado usado como pré-requisito do funil. |
| Prospecção | Oportunidade anterior à conversão para a carteira Base. |
| Base | Nova oportunidade criada de forma rastreável a partir da Prospecção. |

## 6. Valores controlados

Somente catálogos sem dados pessoais ou condições comerciais são reproduzidos.

### 6.1 Papéis de acesso

| Código | Nome | Nível hierárquico |
|---|---|---:|
| <code>consultant</code> | Consultor | 10 |
| <code>regional_manager</code> | Gerente Regional | 20 |
| <code>national_manager</code> | Gerente Nacional | 30 |
| <code>director</code> | Diretoria | 40 |
| <code>admin</code> | Administrador | 50 |

### 6.2 Funis

| Código | Nome | Ordem | Situação |
|---|---|---:|---|
| <code>prospecting</code> | Prospecção | 10 | <code>active</code> |
| <code>base</code> | Base | 20 | <code>active</code> |

### 6.3 Etapas dos funis

| Funil | Código | Nome | Ordem | Terminal |
|---|---|---|---:|---|
| <code>prospecting</code> | <code>proposta</code> | Não iniciada | 10 | não |
| <code>prospecting</code> | <code>negociacao</code> | Diagnóstico (MQL) | 20 | não |
| <code>prospecting</code> | <code>contrato</code> | Validação Pedagógica (SQL) | 30 | não |
| <code>prospecting</code> | <code>ganho</code> | Proposta Comercial (SAL) | 40 | não |
| <code>prospecting</code> | <code>perdido</code> | Negociação (SAL) | 50 | não |
| <code>prospecting</code> | <code>aguardando_assinatura</code> | Aguardando Assinatura (SAL) | 60 | não |
| <code>prospecting</code> | <code>contrato_assinado</code> | Contrato Assinado (WON) | 70 | sim |
| <code>prospecting</code> | <code>declinado_perdido</code> | Declinado / Perdido | 80 | sim |
| <code>base</code> | <code>proposta</code> | Não iniciada | 10 | não |
| <code>base</code> | <code>negociacao</code> | Diagnóstico (MQL) | 20 | não |
| <code>base</code> | <code>contrato</code> | Validação Pedagógica (SQL) | 30 | não |
| <code>base</code> | <code>ganho</code> | Proposta Comercial (SAL) | 40 | não |
| <code>base</code> | <code>perdido</code> | Negociação (SAL) | 50 | não |
| <code>base</code> | <code>aguardando_assinatura</code> | Aguardando Assinatura (SAL) | 60 | não |
| <code>base</code> | <code>contrato_assinado</code> | Contrato Assinado (WON) | 70 | sim |
| <code>base</code> | <code>declinado_perdido</code> | Declinado / Perdido | 80 | sim |

### 6.4 Segmentos de ensino

| Código | Nome | Ordem | Situação |
|---|---|---:|---|
| <code>educacao_infantil</code> | Educação Infantil | 10 | <code>active</code> |
| <code>fundamental_anos_iniciais</code> | Fundamental - Anos Iniciais | 20 | <code>active</code> |
| <code>fundamental_anos_finais</code> | Fundamental - Anos Finais | 30 | <code>active</code> |
| <code>ensino_medio</code> | Ensino Médio | 40 | <code>active</code> |

## 7. Dicionário microscópico das 104 tabelas

Em cada tabela, a contagem é exata no instante da fotografia. As expressões de políticas, índices, constraints e gatilhos são apresentadas conforme o catálogo PostgreSQL.

### 7.0 Índice rápido das tabelas

- **Identidade e estrutura comercial:** [<code>public.perfis_usuarios</code>](#tabela-public-perfis_usuarios), [<code>public.papeis_acesso</code>](#tabela-public-papeis_acesso), [<code>public.vinculos_perfis_papeis</code>](#tabela-public-vinculos_perfis_papeis), [<code>public.verticais_negocio</code>](#tabela-public-verticais_negocio), [<code>public.regioes_comerciais</code>](#tabela-public-regioes_comerciais), [<code>public.consultores</code>](#tabela-public-consultores), [<code>public.territorios_comerciais</code>](#tabela-public-territorios_comerciais), [<code>public.vinculos_consultores_territorios</code>](#tabela-public-vinculos_consultores_territorios).
- **Redes, mantenedoras, escolas e contatos:** [<code>public.redes_ensino</code>](#tabela-public-redes_ensino), [<code>public.mantenedoras</code>](#tabela-public-mantenedoras), [<code>public.escolas</code>](#tabela-public-escolas), [<code>public.vinculos_organizacionais_escolas</code>](#tabela-public-vinculos_organizacionais_escolas), [<code>public.vinculos_comerciais_escolas</code>](#tabela-public-vinculos_comerciais_escolas), [<code>public.enderecos_escolas</code>](#tabela-public-enderecos_escolas), [<code>public.contatos</code>](#tabela-public-contatos), [<code>public.vinculos_escolas_contatos</code>](#tabela-public-vinculos_escolas_contatos), [<code>public.segmentos_ensino</code>](#tabela-public-segmentos_ensino), [<code>public.historico_matriculas_escolas</code>](#tabela-public-historico_matriculas_escolas), [<code>public.perfis_comerciais_escolas</code>](#tabela-public-perfis_comerciais_escolas), [<code>public.produtos</code>](#tabela-public-produtos), [<code>public.segmentos_elegiveis_produtos</code>](#tabela-public-segmentos_elegiveis_produtos), [<code>public.adocoes_produtos_escolas</code>](#tabela-public-adocoes_produtos_escolas).
- **Funis e oportunidades:** [<code>public.funis_comerciais</code>](#tabela-public-funis_comerciais), [<code>public.etapas_funis</code>](#tabela-public-etapas_funis), [<code>public.regras_transicao_etapas</code>](#tabela-public-regras_transicao_etapas), [<code>public.categorias_mover_regras_transicao</code>](#tabela-public-categorias_mover_regras_transicao), [<code>public.oportunidades</code>](#tabela-public-oportunidades), [<code>public.contextos_oportunidades</code>](#tabela-public-contextos_oportunidades), [<code>public.vinculos_oportunidades_contatos</code>](#tabela-public-vinculos_oportunidades_contatos), [<code>public.historico_etapas_oportunidades</code>](#tabela-public-historico_etapas_oportunidades), [<code>public.atividades_oportunidades</code>](#tabela-public-atividades_oportunidades), [<code>public.notas_oportunidades</code>](#tabela-public-notas_oportunidades).
- **MOVER e Matriz de Core:** [<code>public.versoes_questionarios_mover</code>](#tabela-public-versoes_questionarios_mover), [<code>public.perguntas_mover</code>](#tabela-public-perguntas_mover), [<code>public.respostas_mover</code>](#tabela-public-respostas_mover), [<code>public.versoes_matriz_core</code>](#tabela-public-versoes_matriz_core), [<code>public.linhas_matriz_core</code>](#tabela-public-linhas_matriz_core), [<code>public.condicoes_anuais_matriz_core</code>](#tabela-public-condicoes_anuais_matriz_core).
- **Política comercial e simulador:** [<code>public.versoes_parametros_comerciais</code>](#tabela-public-versoes_parametros_comerciais), [<code>public.condicoes_comerciais_produtos</code>](#tabela-public-condicoes_comerciais_produtos), [<code>public.alcadas_aprovacao</code>](#tabela-public-alcadas_aprovacao), [<code>public.simulacoes</code>](#tabela-public-simulacoes), [<code>public.revisoes_simulacoes</code>](#tabela-public-revisoes_simulacoes), [<code>public.series_ensino_simulacoes</code>](#tabela-public-series_ensino_simulacoes), [<code>public.produtos_series_simulacoes</code>](#tabela-public-produtos_series_simulacoes), [<code>public.condicoes_anuais_produtos_simulacoes</code>](#tabela-public-condicoes_anuais_produtos_simulacoes), [<code>public.resultados_anuais_simulacoes</code>](#tabela-public-resultados_anuais_simulacoes), [<code>public.configuracoes_ecommerce_simulacoes</code>](#tabela-public-configuracoes_ecommerce_simulacoes), [<code>public.itens_bonificacao_simulacoes</code>](#tabela-public-itens_bonificacao_simulacoes).
- **Aprovações, propostas, contratos e documentos:** [<code>public.solicitacoes_aprovacao</code>](#tabela-public-solicitacoes_aprovacao), [<code>public.historico_aprovacoes</code>](#tabela-public-historico_aprovacoes), [<code>public.propostas</code>](#tabela-public-propostas), [<code>public.itens_propostas</code>](#tabela-public-itens_propostas), [<code>public.historico_situacoes_propostas</code>](#tabela-public-historico_situacoes_propostas), [<code>public.contratos</code>](#tabela-public-contratos), [<code>public.itens_contratos</code>](#tabela-public-itens_contratos), [<code>public.historico_situacoes_contratos</code>](#tabela-public-historico_situacoes_contratos), [<code>public.documentos</code>](#tabela-public-documentos), [<code>public.documentos_propostas</code>](#tabela-public-documentos_propostas), [<code>public.documentos_contratos</code>](#tabela-public-documentos_contratos).
- **Auditoria:** [<code>auditoria.alteracoes_registros</code>](#tabela-auditoria-alteracoes_registros).
- **Integrações:** [<code>integracao.erros_sincronizacao</code>](#tabela-integracao-erros_sincronizacao), [<code>integracao.eventos_a_publicar</code>](#tabela-integracao-eventos_a_publicar), [<code>integracao.eventos_recebidos</code>](#tabela-integracao-eventos_recebidos), [<code>integracao.execucoes_sincronizacao</code>](#tabela-integracao-execucoes_sincronizacao), [<code>integracao.mapeamentos_entidades</code>](#tabela-integracao-mapeamentos_entidades), [<code>integracao.sistemas_origem</code>](#tabela-integracao-sistemas_origem).
- **Supabase auth:** [<code>auth.audit_log_entries</code>](#tabela-auth-audit_log_entries), [<code>auth.custom_oauth_providers</code>](#tabela-auth-custom_oauth_providers), [<code>auth.flow_state</code>](#tabela-auth-flow_state), [<code>auth.identities</code>](#tabela-auth-identities), [<code>auth.instances</code>](#tabela-auth-instances), [<code>auth.mfa_amr_claims</code>](#tabela-auth-mfa_amr_claims), [<code>auth.mfa_challenges</code>](#tabela-auth-mfa_challenges), [<code>auth.mfa_factors</code>](#tabela-auth-mfa_factors), [<code>auth.oauth_authorizations</code>](#tabela-auth-oauth_authorizations), [<code>auth.oauth_client_states</code>](#tabela-auth-oauth_client_states), [<code>auth.oauth_clients</code>](#tabela-auth-oauth_clients), [<code>auth.oauth_consents</code>](#tabela-auth-oauth_consents), [<code>auth.one_time_tokens</code>](#tabela-auth-one_time_tokens), [<code>auth.refresh_tokens</code>](#tabela-auth-refresh_tokens), [<code>auth.saml_providers</code>](#tabela-auth-saml_providers), [<code>auth.saml_relay_states</code>](#tabela-auth-saml_relay_states), [<code>auth.schema_migrations</code>](#tabela-auth-schema_migrations), [<code>auth.sessions</code>](#tabela-auth-sessions), [<code>auth.sso_domains</code>](#tabela-auth-sso_domains), [<code>auth.sso_providers</code>](#tabela-auth-sso_providers), [<code>auth.users</code>](#tabela-auth-users), [<code>auth.webauthn_challenges</code>](#tabela-auth-webauthn_challenges), [<code>auth.webauthn_credentials</code>](#tabela-auth-webauthn_credentials).
- **Supabase storage:** [<code>storage.buckets</code>](#tabela-storage-buckets), [<code>storage.buckets_analytics</code>](#tabela-storage-buckets_analytics), [<code>storage.buckets_vectors</code>](#tabela-storage-buckets_vectors), [<code>storage.migrations</code>](#tabela-storage-migrations), [<code>storage.objects</code>](#tabela-storage-objects), [<code>storage.s3_multipart_uploads</code>](#tabela-storage-s3_multipart_uploads), [<code>storage.s3_multipart_uploads_parts</code>](#tabela-storage-s3_multipart_uploads_parts), [<code>storage.vector_indexes</code>](#tabela-storage-vector_indexes).
- **Supabase realtime:** [<code>realtime.messages</code>](#tabela-realtime-messages), [<code>realtime.schema_migrations</code>](#tabela-realtime-schema_migrations), [<code>realtime.subscription</code>](#tabela-realtime-subscription).
- **Supabase vault:** [<code>vault.secrets</code>](#tabela-vault-secrets).
- **Supabase supabase_migrations:** [<code>supabase_migrations.schema_migrations</code>](#tabela-supabase_migrations-schema_migrations), [<code>supabase_migrations.seed_files</code>](#tabela-supabase_migrations-seed_files).

### 7.1 Identidade e estrutura comercial

<a id="tabela-public-perfis_usuarios"></a>
### <code>public.perfis_usuarios</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>public.profiles</code>.
- **Finalidade:** Perfil corporativo do usuário autenticado, ligado por UUID ao cadastro mantido em auth.users.
- **Colunas:** 11.
- **Linhas na fotografia:** 5.
- **Tamanho:** dados 8 KiB, índices 32 KiB, total 48 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** persistente e controlado por regras, RLS e gatilhos do CRM.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>—</code> | PK; FK → auth.users.id; NOT NULL | Referência a auth.users (id). | Identificador técnico |
| 2 | <code>nome_completo</code> | <code>full_name</code> | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Nome completo armazenado por public.perfis_usuarios. | Dado pessoal |
| 3 | <code>email_corporativo</code> | <code>business_email</code> | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Email corporativo armazenado por public.perfis_usuarios. | Dado pessoal |
| 4 | <code>telefone</code> | <code>phone</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Telefone armazenado por public.perfis_usuarios. | Dado pessoal |
| 5 | <code>url_avatar</code> | <code>avatar_url</code> | <code>text; collation default</code> | sim | <code>—</code> | — | URL avatar armazenado por public.perfis_usuarios. | Operacional |
| 6 | <code>ativo</code> | <code>is_active</code> | <code>boolean</code> | não | <code>true</code> | NOT NULL | Indica se o registro permanece ativo para uso operacional. | Operacional |
| 7 | <code>criado_em</code> | <code>created_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC de criação do registro. | Operacional |
| 8 | <code>atualizado_em</code> | <code>updated_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC da última alteração do registro. | Operacional |
| 9 | <code>criado_por</code> | <code>created_by</code> | <code>uuid</code> | sim | <code>auth.uid()</code> | FK → public.perfis_usuarios.id | Referência a public.perfis_usuarios (id). | Operacional |
| 10 | <code>atualizado_por</code> | <code>updated_by</code> | <code>uuid</code> | sim | <code>auth.uid()</code> | FK → public.perfis_usuarios.id | Referência a public.perfis_usuarios (id). | Operacional |
| 11 | <code>versao_registro</code> | <code>row_version</code> | <code>bigint</code> | não | <code>1</code> | NOT NULL | Contador usado para controle de concorrência e versionamento otimista. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_estrangeira_perfis_usuarios_atualizado_por</code> | FOREIGN KEY | atualizado_por | <code>FOREIGN KEY (atualizado_por) REFERENCES perfis_usuarios(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_perfis_usuarios_criado_por</code> | FOREIGN KEY | criado_por | <code>FOREIGN KEY (criado_por) REFERENCES perfis_usuarios(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_perfis_usuarios_id</code> | FOREIGN KEY | id | <code>FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE</code> | sim | não |
| <code>chave_primaria_perfis_usuarios</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>validacao_perfis_usuarios_email_corporativo_723945</code> | CHECK | email_corporativo | <code>CHECK (email_corporativo ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'::text)</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 opcional:** <code>public.perfis_usuarios(atualizado_por)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — N:1 opcional:** <code>public.perfis_usuarios(criado_por)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — 1:1 obrigatória:** <code>public.perfis_usuarios(id)</code> → <code>auth.users(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>CASCADE</code>.
- **Entrada:** <code>public.adocoes_produtos_escolas(criado_por)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_adocoes_produtos_escolas_criado_por</code>.
- **Entrada:** <code>public.atividades_oportunidades(criado_por)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_atividades_oportunidades_criado_por</code>.
- **Entrada:** <code>public.consultores(atualizado_por)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_consultores_atualizado_por</code>.
- **Entrada:** <code>public.consultores(criado_por)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_consultores_criado_por</code>.
- **Entrada:** <code>public.consultores(perfil_usuario_id)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_consultores_perfil_usuario_id</code>.
- **Entrada:** <code>public.contatos(atualizado_por)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_contatos_atualizado_por</code>.
- **Entrada:** <code>public.contatos(criado_por)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_contatos_criado_por</code>.
- **Entrada:** <code>public.contextos_oportunidades(atualizado_por)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_contextos_oportunidades_atualizado_por</code>.
- **Entrada:** <code>public.contextos_oportunidades(criado_por)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_contextos_oportunidades_criado_por</code>.
- **Entrada:** <code>public.contratos(atualizado_por)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_contratos_atualizado_por</code>.
- **Entrada:** <code>public.contratos(criado_por)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_contratos_criado_por</code>.
- **Entrada:** <code>public.documentos(criado_por)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_documentos_criado_por</code>.
- **Entrada:** <code>public.enderecos_escolas(atualizado_por)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_enderecos_escolas_atualizado_por</code>.
- **Entrada:** <code>public.enderecos_escolas(criado_por)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_enderecos_escolas_criado_por</code>.
- **Entrada:** <code>public.escolas(atualizado_por)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_escolas_atualizado_por</code>.
- **Entrada:** <code>public.escolas(criado_por)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_escolas_criado_por</code>.
- **Entrada:** <code>public.etapas_funis(atualizado_por)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_etapas_funis_atualizado_por</code>.
- **Entrada:** <code>public.etapas_funis(criado_por)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_etapas_funis_criado_por</code>.
- **Entrada:** <code>public.funis_comerciais(atualizado_por)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_funis_comerciais_atualizado_por</code>.
- **Entrada:** <code>public.funis_comerciais(criado_por)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_funis_comerciais_criado_por</code>.
- **Entrada:** <code>public.historico_aprovacoes(perfil_autor_id)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_historico_aprovacoes_perfil_autor_id</code>.
- **Entrada:** <code>public.historico_etapas_oportunidades(alterado_por)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_historico_etapas_oportunidades_alterado_por</code>.
- **Entrada:** <code>public.historico_matriculas_escolas(criado_por)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_historico_matriculas_escolas_criado_por</code>.
- **Entrada:** <code>public.historico_situacoes_contratos(alterado_por)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_historico_situacoes_contratos_alterado_por</code>.
- **Entrada:** <code>public.historico_situacoes_propostas(alterado_por)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_historico_situacoes_propostas_alterado_por</code>.
- **Entrada:** <code>public.mantenedoras(atualizado_por)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_mantenedoras_atualizado_por</code>.
- **Entrada:** <code>public.mantenedoras(criado_por)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_mantenedoras_criado_por</code>.
- **Entrada:** <code>public.notas_oportunidades(atualizado_por)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_notas_oportunidades_atualizado_por</code>.
- **Entrada:** <code>public.notas_oportunidades(criado_por)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_notas_oportunidades_criado_por</code>.
- **Entrada:** <code>public.oportunidades(atualizado_por)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_oportunidades_atualizado_por</code>.
- **Entrada:** <code>public.oportunidades(criado_por)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_oportunidades_criado_por</code>.
- **Entrada:** <code>public.perfis_comerciais_escolas(atualizado_por)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_perfis_comerciais_escolas_atualizado_por</code>.
- **Entrada:** <code>public.perfis_comerciais_escolas(criado_por)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_perfis_comerciais_escolas_criado_por</code>.
- **Entrada:** <code>public.perfis_usuarios(atualizado_por)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_perfis_usuarios_atualizado_por</code>.
- **Entrada:** <code>public.perfis_usuarios(criado_por)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_perfis_usuarios_criado_por</code>.
- **Entrada:** <code>public.produtos(atualizado_por)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_produtos_atualizado_por</code>.
- **Entrada:** <code>public.produtos(criado_por)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_produtos_criado_por</code>.
- **Entrada:** <code>public.propostas(atualizado_por)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_propostas_atualizado_por</code>.
- **Entrada:** <code>public.propostas(criado_por)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_propostas_criado_por</code>.
- **Entrada:** <code>public.redes_ensino(atualizado_por)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_redes_ensino_atualizado_por</code>.
- **Entrada:** <code>public.redes_ensino(criado_por)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_redes_ensino_criado_por</code>.
- **Entrada:** <code>public.regioes_comerciais(atualizado_por)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_regioes_comerciais_atualizado_por</code>.
- **Entrada:** <code>public.regioes_comerciais(criado_por)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_regioes_comerciais_criado_por</code>.
- **Entrada:** <code>public.regras_transicao_etapas(criado_por)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_regras_transicao_etapas_criado_por</code>.
- **Entrada:** <code>public.respostas_mover(atualizado_por)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_respostas_mover_atualizado_por</code>.
- **Entrada:** <code>public.respostas_mover(criado_por)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_respostas_mover_criado_por</code>.
- **Entrada:** <code>public.revisoes_simulacoes(criado_por)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_revisoes_simulacoes_criado_por</code>.
- **Entrada:** <code>public.segmentos_elegiveis_produtos(criado_por)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_segmentos_elegiveis_produtos_criado_por</code>.
- **Entrada:** <code>public.simulacoes(atualizado_por)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_simulacoes_atualizado_por</code>.
- **Entrada:** <code>public.simulacoes(criado_por)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_simulacoes_criado_por</code>.
- **Entrada:** <code>public.solicitacoes_aprovacao(atualizado_por)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_solicitacoes_aprovacao_atualizado_por</code>.
- **Entrada:** <code>public.solicitacoes_aprovacao(decidido_por)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_solicitacoes_aprovacao_decidido_por</code>.
- **Entrada:** <code>public.solicitacoes_aprovacao(solicitado_por)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_solicitacoes_aprovacao_solicitado_por</code>.
- **Entrada:** <code>public.territorios_comerciais(atualizado_por)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_territorios_comerciais_atualizado_por</code>.
- **Entrada:** <code>public.territorios_comerciais(criado_por)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_territorios_comerciais_criado_por</code>.
- **Entrada:** <code>public.versoes_matriz_core(criado_por)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_versoes_matriz_core_criado_por</code>.
- **Entrada:** <code>public.versoes_parametros_comerciais(criado_por)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_versoes_parametros_comerciais_criado_por</code>.
- **Entrada:** <code>public.versoes_questionarios_mover(criado_por)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_versoes_questionarios_mover_criado_por</code>.
- **Entrada:** <code>public.vinculos_comerciais_escolas(criado_por)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_vinculos_comerciais_escolas_criado_por</code>.
- **Entrada:** <code>public.vinculos_consultores_territorios(atribuido_por)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_vinculos_consultores_territorios_atrib_0239a5</code>.
- **Entrada:** <code>public.vinculos_escolas_contatos(criado_por)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_vinculos_escolas_contatos_criado_por</code>.
- **Entrada:** <code>public.vinculos_oportunidades_contatos(criado_por)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_vinculos_oportunidades_contatos_criado_por</code>.
- **Entrada:** <code>public.vinculos_organizacionais_escolas(criado_por)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_vinculos_organizacionais_escolas_criado_por</code>.
- **Entrada:** <code>public.vinculos_perfis_papeis(atribuido_por)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_vinculos_perfis_papeis_atribuido_por</code>.
- **Entrada:** <code>public.vinculos_perfis_papeis(perfil_usuario_id)</code> referencia <code>public.perfis_usuarios(id)</code> pela constraint <code>chave_estrangeira_vinculos_perfis_papeis_perfil_usuario_id</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_perfis_usuarios</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_perfis_usuarios ON public.perfis_usuarios USING btree (id)</code> |
| <code>indice_unico_perfis_usuarios_expressao_565c23</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX indice_unico_perfis_usuarios_expressao_565c23 ON public.perfis_usuarios USING btree (lower(email_corporativo))</code> |

#### Segurança por linha e privilégios

| Política | Modo | Operação | Papéis | USING | WITH CHECK |
|---|---|---|---|---|---|
| <code>politica_perfis_usuarios_atualizacao_87328c</code> | PERMISSIVE | <code>UPDATE</code> | authenticated | <code>((id = auth.uid()) OR possui_papel_acesso(ARRAY['admin'::text]))</code> | <code>((id = auth.uid()) OR possui_papel_acesso(ARRAY['admin'::text]))</code> |
| <code>politica_perfis_usuarios_leitura_8bcd53</code> | PERMISSIVE | <code>SELECT</code> | authenticated | <code>true</code> | — |
- **Privilégios de tabela:** anon: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; authenticated: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

| Nome | Estado | Função | Definição |
|---|---|---|---|
| <code>gatilho_perfis_usuarios_atualizar_metadados</code> | habilitado | <code>private.atualizar_registro</code> | <code>CREATE TRIGGER gatilho_perfis_usuarios_atualizar_metadados BEFORE UPDATE ON perfis_usuarios FOR EACH ROW EXECUTE FUNCTION private.atualizar_registro()</code> |
| <code>gatilho_perfis_usuarios_auditoria</code> | habilitado | <code>auditoria.registrar_alteracao</code> | <code>CREATE TRIGGER gatilho_perfis_usuarios_auditoria AFTER INSERT OR DELETE OR UPDATE ON perfis_usuarios FOR EACH ROW EXECUTE FUNCTION auditoria.registrar_alteracao()</code> |

<a id="tabela-public-papeis_acesso"></a>
### <code>public.papeis_acesso</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>public.roles</code>.
- **Finalidade:** Catálogo dos papéis de autorização do CRM e de sua hierarquia organizacional.
- **Colunas:** 5.
- **Linhas na fotografia:** 5.
- **Tamanho:** dados 8 KiB, índices 32 KiB, total 48 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** persistente e controlado por regras, RLS e gatilhos do CRM.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>codigo</code> | <code>code</code> | <code>text; collation default</code> | não | <code>—</code> | PK; NOT NULL | Código estável usado por regras, integrações e filtros. | Operacional |
| 2 | <code>nome</code> | <code>name</code> | <code>text; collation default</code> | não | <code>—</code> | UNIQUE; NOT NULL | Nome legível apresentado aos usuários. | Operacional |
| 3 | <code>nivel_hierarquia</code> | <code>hierarchy_rank</code> | <code>smallint</code> | não | <code>—</code> | NOT NULL | Nivel hierarquia armazenado por public.papeis_acesso. | Operacional |
| 4 | <code>descricao</code> | <code>description</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Descrição textual complementar. | Operacional |
| 5 | <code>criado_em</code> | <code>created_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC de criação do registro. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_primaria_papeis_acesso</code> | PRIMARY KEY | codigo | <code>PRIMARY KEY (codigo)</code> | sim | não |
| <code>chave_unica_papeis_acesso_nome</code> | UNIQUE | nome | <code>UNIQUE (nome)</code> | sim | não |
| <code>validacao_papeis_acesso_codigo_43f072</code> | CHECK | codigo | <code>CHECK (codigo ~ '^[a-z][a-z0-9_]*$'::text)</code> | sim | não |

#### Relacionamentos

- **Entrada:** <code>public.alcadas_aprovacao(codigo_papel_acesso)</code> referencia <code>public.papeis_acesso(codigo)</code> pela constraint <code>chave_estrangeira_alcadas_aprovacao_codigo_papel_acesso</code>.
- **Entrada:** <code>public.historico_aprovacoes(codigo_papel_autor)</code> referencia <code>public.papeis_acesso(codigo)</code> pela constraint <code>chave_estrangeira_historico_aprovacoes_codigo_papel_autor</code>.
- **Entrada:** <code>public.revisoes_simulacoes(codigo_papel_necessario)</code> referencia <code>public.papeis_acesso(codigo)</code> pela constraint <code>chave_estrangeira_revisoes_simulacoes_codigo_papel_necessario</code>.
- **Entrada:** <code>public.solicitacoes_aprovacao(codigo_papel_necessario)</code> referencia <code>public.papeis_acesso(codigo)</code> pela constraint <code>chave_estrangeira_solicitacoes_aprovacao_codigo_papel_ne_8d3aaa</code>.
- **Entrada:** <code>public.solicitacoes_aprovacao(codigo_papel_solicitante)</code> referencia <code>public.papeis_acesso(codigo)</code> pela constraint <code>chave_estrangeira_solicitacoes_aprovacao_codigo_papel_so_464ead</code>.
- **Entrada:** <code>public.vinculos_perfis_papeis(codigo_papel_acesso)</code> referencia <code>public.papeis_acesso(codigo)</code> pela constraint <code>chave_estrangeira_vinculos_perfis_papeis_codigo_papel_acesso</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_papeis_acesso</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_papeis_acesso ON public.papeis_acesso USING btree (codigo)</code> |
| <code>chave_unica_papeis_acesso_nome</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX chave_unica_papeis_acesso_nome ON public.papeis_acesso USING btree (nome)</code> |

#### Segurança por linha e privilégios

| Política | Modo | Operação | Papéis | USING | WITH CHECK |
|---|---|---|---|---|---|
| <code>politica_papeis_acesso_leitura_2c9d6c</code> | PERMISSIVE | <code>SELECT</code> | authenticated | <code>true</code> | — |
- **Privilégios de tabela:** anon: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; authenticated: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

Nenhum gatilho não interno.

<a id="tabela-public-vinculos_perfis_papeis"></a>
### <code>public.vinculos_perfis_papeis</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>public.profile_roles</code>.
- **Finalidade:** Atribuições temporais de papéis aos perfis, preservando histórico de vigência.
- **Colunas:** 7.
- **Linhas na fotografia:** 5.
- **Tamanho:** dados 8 KiB, índices 24 KiB, total 40 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** persistente e controlado por regras, RLS e gatilhos do CRM.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>gen_random_uuid()</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>perfil_usuario_id</code> | <code>profile_id</code> | <code>uuid</code> | não | <code>—</code> | FK → public.perfis_usuarios.id; NOT NULL | Referência a public.perfis_usuarios (id). | Identificador técnico |
| 3 | <code>codigo_papel_acesso</code> | <code>role_code</code> | <code>text; collation default</code> | não | <code>—</code> | FK → public.papeis_acesso.codigo; NOT NULL | Referência a public.papeis_acesso (codigo). | Operacional |
| 4 | <code>inicio_vigencia</code> | <code>valid_from</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Início inclusivo do período de vigência. | Operacional |
| 5 | <code>fim_vigencia</code> | <code>valid_to</code> | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Fim exclusivo ou opcional do período de vigência. | Operacional |
| 6 | <code>atribuido_por</code> | <code>assigned_by</code> | <code>uuid</code> | sim | <code>—</code> | FK → public.perfis_usuarios.id | Referência a public.perfis_usuarios (id). | Operacional |
| 7 | <code>criado_em</code> | <code>created_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC de criação do registro. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_estrangeira_vinculos_perfis_papeis_atribuido_por</code> | FOREIGN KEY | atribuido_por | <code>FOREIGN KEY (atribuido_por) REFERENCES perfis_usuarios(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_vinculos_perfis_papeis_codigo_papel_acesso</code> | FOREIGN KEY | codigo_papel_acesso | <code>FOREIGN KEY (codigo_papel_acesso) REFERENCES papeis_acesso(codigo)</code> | sim | não |
| <code>chave_estrangeira_vinculos_perfis_papeis_perfil_usuario_id</code> | FOREIGN KEY | perfil_usuario_id | <code>FOREIGN KEY (perfil_usuario_id) REFERENCES perfis_usuarios(id) ON DELETE CASCADE</code> | sim | não |
| <code>chave_primaria_vinculos_perfis_papeis</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>sem_sobreposicao_vinculos_perfis_papeis_perfil_usuario_i_c5d595</code> | EXCLUDE | perfil_usuario_id, codigo_papel_acesso | <code>EXCLUDE USING gist (perfil_usuario_id WITH =, codigo_papel_acesso WITH =, tstzrange(inicio_vigencia, COALESCE(fim_vigencia, 'infinity'::timestamp with time zone), '[)'::text) WITH &amp;&amp;)</code> | sim | não |
| <code>validacao_vinculos_perfis_papeis_fim_vigencia_inicio_vig_b6a8f2</code> | CHECK | fim_vigencia, inicio_vigencia | <code>CHECK (fim_vigencia IS NULL OR fim_vigencia &gt; inicio_vigencia)</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 opcional:** <code>public.vinculos_perfis_papeis(atribuido_por)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — N:1 obrigatória:** <code>public.vinculos_perfis_papeis(codigo_papel_acesso)</code> → <code>public.papeis_acesso(codigo)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.
- **Saída — N:1 obrigatória:** <code>public.vinculos_perfis_papeis(perfil_usuario_id)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>CASCADE</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_vinculos_perfis_papeis</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_vinculos_perfis_papeis ON public.vinculos_perfis_papeis USING btree (id)</code> |
| <code>sem_sobreposicao_vinculos_perfis_papeis_perfil_usuario_i_c5d595</code> | <code>gist</code> | exclusão | — | <code>CREATE INDEX sem_sobreposicao_vinculos_perfis_papeis_perfil_usuario_i_c5d595 ON public.vinculos_perfis_papeis USING gist (perfil_usuario_id, codigo_papel_acesso, tstzrange(inicio_vigencia, COALESCE(fim_vigencia, 'infinity'::timestamp with time zone), '[)'::text))</code> |

#### Segurança por linha e privilégios

| Política | Modo | Operação | Papéis | USING | WITH CHECK |
|---|---|---|---|---|---|
| <code>politica_vinculos_perfis_papeis_atualizacao_f79629</code> | PERMISSIVE | <code>UPDATE</code> | authenticated | <code>possui_papel_acesso(ARRAY['admin'::text])</code> | <code>possui_papel_acesso(ARRAY['admin'::text])</code> |
| <code>politica_vinculos_perfis_papeis_insercao_ee7e97</code> | PERMISSIVE | <code>INSERT</code> | authenticated | — | <code>possui_papel_acesso(ARRAY['admin'::text])</code> |
| <code>politica_vinculos_perfis_papeis_leitura_5a7c96</code> | PERMISSIVE | <code>SELECT</code> | authenticated | <code>((perfil_usuario_id = auth.uid()) OR possui_papel_acesso(ARRAY['national_manager'::text, 'director'::text, 'admin'::text]))</code> | — |
- **Privilégios de tabela:** anon: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; authenticated: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

| Nome | Estado | Função | Definição |
|---|---|---|---|
| <code>gatilho_vinculos_perfis_papeis_auditoria</code> | habilitado | <code>auditoria.registrar_alteracao</code> | <code>CREATE TRIGGER gatilho_vinculos_perfis_papeis_auditoria AFTER INSERT OR DELETE OR UPDATE ON vinculos_perfis_papeis FOR EACH ROW EXECUTE FUNCTION auditoria.registrar_alteracao()</code> |

<a id="tabela-public-verticais_negocio"></a>
### <code>public.verticais_negocio</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>public.business_verticals</code>.
- **Finalidade:** Catálogo dos dois tipos comerciais usados para classificar territórios: Contrato e Adoção.
- **Colunas:** 4.
- **Linhas esperadas após a migration:** 2.
- **Tamanho:** variável conforme o ambiente.
- **RLS:** habilitada.
- **Ciclo de vida:** persistente e controlado por regras, RLS e gatilhos do CRM.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>gen_random_uuid()</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>vertical</code> | — | <code>text; collation default</code> | não | <code>—</code> | UNIQUE; NOT NULL; CHECK | Tipo comercial: exclusivamente <code>Contrato</code> ou <code>Adoção</code>. | Operacional |
| 3 | <code>criado_em</code> | <code>created_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC de criação do registro. | Operacional |
| 4 | <code>atualizado_em</code> | <code>updated_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC da última alteração do registro. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_primaria_verticais_negocio</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>chave_unica_verticais_negocio_vertical</code> | UNIQUE | vertical | <code>UNIQUE (vertical)</code> | sim | não |
| <code>validacao_verticais_negocio_vertical</code> | CHECK | vertical | <code>CHECK (vertical IN ('Contrato', 'Adoção'))</code> | sim | não |

#### Relacionamentos

- **Entrada:** <code>public.territorios_comerciais(vertical_negocio_id)</code> referencia <code>public.verticais_negocio(id)</code> pela constraint <code>chave_estrangeira_territorios_comerciais_vertical_negocio_id</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_verticais_negocio</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_verticais_negocio ON public.verticais_negocio USING btree (id)</code> |
| <code>chave_unica_verticais_negocio_vertical</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX chave_unica_verticais_negocio_vertical ON public.verticais_negocio USING btree (vertical)</code> |

#### Segurança por linha e privilégios

| Política | Modo | Operação | Papéis | USING | WITH CHECK |
|---|---|---|---|---|---|
| <code>politica_verticais_negocio_atualizacao_686701</code> | PERMISSIVE | <code>UPDATE</code> | authenticated | <code>pode_gerenciar_dados_mestres()</code> | <code>pode_gerenciar_dados_mestres()</code> |
| <code>politica_verticais_negocio_insercao_0408ad</code> | PERMISSIVE | <code>INSERT</code> | authenticated | — | <code>pode_gerenciar_dados_mestres()</code> |
| <code>politica_verticais_negocio_leitura_655753</code> | PERMISSIVE | <code>SELECT</code> | authenticated | <code>true</code> | — |
- **Privilégios de tabela:** anon: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; authenticated: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

| Nome | Estado | Função | Definição |
|---|---|---|---|
| <code>gatilho_verticais_negocio_atualizar_metadados</code> | habilitado | <code>private.atualizar_registro</code> | <code>CREATE TRIGGER gatilho_verticais_negocio_atualizar_metadados BEFORE UPDATE ON verticais_negocio FOR EACH ROW EXECUTE FUNCTION private.atualizar_registro()</code>. Para esta tabela, a função atualiza somente <code>atualizado_em</code>. |

<a id="tabela-public-regioes_comerciais"></a>
### <code>public.regioes_comerciais</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>public.sales_regions</code>.
- **Finalidade:** Catálogo das regiões comerciais da SM Educação.
- **Colunas:** 9.
- **Linhas na fotografia:** 5.
- **Tamanho:** dados 8 KiB, índices 48 KiB, total 64 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** persistente e controlado por regras, RLS e gatilhos do CRM.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>gen_random_uuid()</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>codigo</code> | <code>code</code> | <code>text; collation default</code> | não | <code>—</code> | UNIQUE; NOT NULL | Código estável usado por regras, integrações e filtros. | Operacional |
| 3 | <code>nome</code> | <code>name</code> | <code>text; collation default</code> | não | <code>—</code> | UNIQUE; NOT NULL | Nome legível apresentado aos usuários. | Operacional |
| 4 | <code>situacao</code> | <code>status</code> | <code>text; collation default</code> | não | <code>'active'::text</code> | NOT NULL | Situação atual do registro dentro de seu ciclo de vida. | Operacional |
| 5 | <code>criado_em</code> | <code>created_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC de criação do registro. | Operacional |
| 6 | <code>atualizado_em</code> | <code>updated_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC da última alteração do registro. | Operacional |
| 7 | <code>criado_por</code> | <code>created_by</code> | <code>uuid</code> | sim | <code>auth.uid()</code> | FK → public.perfis_usuarios.id | Referência a public.perfis_usuarios (id). | Operacional |
| 8 | <code>atualizado_por</code> | <code>updated_by</code> | <code>uuid</code> | sim | <code>auth.uid()</code> | FK → public.perfis_usuarios.id | Referência a public.perfis_usuarios (id). | Operacional |
| 9 | <code>versao_registro</code> | <code>row_version</code> | <code>bigint</code> | não | <code>1</code> | NOT NULL | Contador usado para controle de concorrência e versionamento otimista. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_estrangeira_regioes_comerciais_atualizado_por</code> | FOREIGN KEY | atualizado_por | <code>FOREIGN KEY (atualizado_por) REFERENCES perfis_usuarios(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_regioes_comerciais_criado_por</code> | FOREIGN KEY | criado_por | <code>FOREIGN KEY (criado_por) REFERENCES perfis_usuarios(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_primaria_regioes_comerciais</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>chave_unica_regioes_comerciais_codigo</code> | UNIQUE | codigo | <code>UNIQUE (codigo)</code> | sim | não |
| <code>chave_unica_regioes_comerciais_nome</code> | UNIQUE | nome | <code>UNIQUE (nome)</code> | sim | não |
| <code>validacao_regioes_comerciais_situacao_a240ea</code> | CHECK | situacao | <code>CHECK (situacao = ANY (ARRAY['active'::text, 'inactive'::text]))</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 opcional:** <code>public.regioes_comerciais(atualizado_por)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — N:1 opcional:** <code>public.regioes_comerciais(criado_por)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Entrada:** <code>public.territorios_comerciais(regiao_comercial_id)</code> referencia <code>public.regioes_comerciais(id)</code> pela constraint <code>chave_estrangeira_territorios_comerciais_regiao_comercial_id</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_regioes_comerciais</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_regioes_comerciais ON public.regioes_comerciais USING btree (id)</code> |
| <code>chave_unica_regioes_comerciais_codigo</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX chave_unica_regioes_comerciais_codigo ON public.regioes_comerciais USING btree (codigo)</code> |
| <code>chave_unica_regioes_comerciais_nome</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX chave_unica_regioes_comerciais_nome ON public.regioes_comerciais USING btree (nome)</code> |

#### Segurança por linha e privilégios

| Política | Modo | Operação | Papéis | USING | WITH CHECK |
|---|---|---|---|---|---|
| <code>politica_regioes_comerciais_atualizacao_298639</code> | PERMISSIVE | <code>UPDATE</code> | authenticated | <code>pode_gerenciar_dados_mestres()</code> | <code>pode_gerenciar_dados_mestres()</code> |
| <code>politica_regioes_comerciais_insercao_56fd4a</code> | PERMISSIVE | <code>INSERT</code> | authenticated | — | <code>pode_gerenciar_dados_mestres()</code> |
| <code>politica_regioes_comerciais_leitura_9da307</code> | PERMISSIVE | <code>SELECT</code> | authenticated | <code>true</code> | — |
- **Privilégios de tabela:** anon: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; authenticated: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

| Nome | Estado | Função | Definição |
|---|---|---|---|
| <code>gatilho_regioes_comerciais_atualizar_metadados</code> | habilitado | <code>private.atualizar_registro</code> | <code>CREATE TRIGGER gatilho_regioes_comerciais_atualizar_metadados BEFORE UPDATE ON regioes_comerciais FOR EACH ROW EXECUTE FUNCTION private.atualizar_registro()</code> |

<a id="tabela-public-consultores"></a>
### <code>public.consultores</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>public.consultants</code>.
- **Finalidade:** Cadastro comercial de consultores e gestores, opcionalmente associado a um usuário autenticado.
- **Colunas:** 16.
- **Linhas na fotografia:** todos os registros existentes foram preservados pela migração.
- **Tamanho:** dados 8 KiB, índices 64 KiB, total 80 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** persistente e controlado por regras, RLS e gatilhos do CRM.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>gen_random_uuid()</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>matricula_funcional</code> | <code>employee_code</code> | <code>text; collation default</code> | não | <code>—</code> | UNIQUE; NOT NULL | Matricula funcional armazenado por public.consultores. | Identificador corporativo |
| 3 | <code>perfil_usuario_id</code> | <code>profile_id</code> | <code>uuid</code> | sim | <code>—</code> | FK → public.perfis_usuarios.id; UNIQUE | Referência a public.perfis_usuarios (id). | Identificador técnico |
| 4 | <code>nome_completo</code> | <code>full_name</code> | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Nome completo armazenado por public.consultores. | Dado pessoal |
| 5 | <code>email</code> | — | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Email armazenado por public.consultores. | Dado pessoal |
| 6 | <code>telefone</code> | <code>phone</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Telefone armazenado por public.consultores. | Dado pessoal |
| 7 | <code>cargo</code> | <code>job_title</code> | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Cargo armazenado por public.consultores. | Operacional |
| 8 | <code>gerente_id</code> | <code>manager_id</code> | <code>uuid</code> | sim | <code>—</code> | FK → public.consultores.id | Referência a public.consultores (id). | Identificador técnico |
| 9 | <code>diretor_id</code> | <code>director_id</code> | <code>uuid</code> | sim | <code>—</code> | FK → public.consultores.id | Referência a public.consultores (id). | Identificador técnico |
| 10 | <code>situacao</code> | <code>status</code> | <code>text; collation default</code> | não | <code>'active'::text</code> | NOT NULL | Situação atual do registro dentro de seu ciclo de vida. | Operacional |
| 11 | <code>arquivado_em</code> | <code>archived_at</code> | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Data e hora em que o registro foi arquivado logicamente. | Operacional |
| 12 | <code>criado_em</code> | <code>created_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC de criação do registro. | Operacional |
| 13 | <code>atualizado_em</code> | <code>updated_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC da última alteração do registro. | Operacional |
| 14 | <code>criado_por</code> | <code>created_by</code> | <code>uuid</code> | sim | <code>auth.uid()</code> | FK → public.perfis_usuarios.id | Referência a public.perfis_usuarios (id). | Operacional |
| 15 | <code>atualizado_por</code> | <code>updated_by</code> | <code>uuid</code> | sim | <code>auth.uid()</code> | FK → public.perfis_usuarios.id | Referência a public.perfis_usuarios (id). | Operacional |
| 16 | <code>versao_registro</code> | <code>row_version</code> | <code>bigint</code> | não | <code>1</code> | NOT NULL | Contador usado para controle de concorrência e versionamento otimista. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_estrangeira_consultores_atualizado_por</code> | FOREIGN KEY | atualizado_por | <code>FOREIGN KEY (atualizado_por) REFERENCES perfis_usuarios(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_consultores_criado_por</code> | FOREIGN KEY | criado_por | <code>FOREIGN KEY (criado_por) REFERENCES perfis_usuarios(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_consultores_diretor_id</code> | FOREIGN KEY | diretor_id | <code>FOREIGN KEY (diretor_id) REFERENCES consultores(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_consultores_gerente_id</code> | FOREIGN KEY | gerente_id | <code>FOREIGN KEY (gerente_id) REFERENCES consultores(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_consultores_perfil_usuario_id</code> | FOREIGN KEY | perfil_usuario_id | <code>FOREIGN KEY (perfil_usuario_id) REFERENCES perfis_usuarios(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_primaria_consultores</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>chave_unica_consultores_matricula_funcional</code> | UNIQUE | matricula_funcional | <code>UNIQUE (matricula_funcional)</code> | sim | não |
| <code>chave_unica_consultores_perfil_usuario_id</code> | UNIQUE | perfil_usuario_id | <code>UNIQUE (perfil_usuario_id)</code> | sim | não |
| <code>validacao_consultores_diretor_id_id_1a2d32</code> | CHECK | diretor_id, id | <code>CHECK (diretor_id IS NULL OR diretor_id &lt;&gt; id)</code> | sim | não |
| <code>validacao_consultores_email_b31364</code> | CHECK | email | <code>CHECK (email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'::text)</code> | sim | não |
| <code>validacao_consultores_gerente_id_id_2b28aa</code> | CHECK | gerente_id, id | <code>CHECK (gerente_id IS NULL OR gerente_id &lt;&gt; id)</code> | sim | não |
| <code>validacao_consultores_situacao_0e73b2</code> | CHECK | situacao | <code>CHECK (situacao = ANY (ARRAY['active'::text, 'inactive'::text, 'leave'::text]))</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 opcional:** <code>public.consultores(atualizado_por)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — N:1 opcional:** <code>public.consultores(criado_por)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — N:1 opcional:** <code>public.consultores(diretor_id)</code> → <code>public.consultores(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — N:1 opcional:** <code>public.consultores(gerente_id)</code> → <code>public.consultores(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — 1:1 opcional:** <code>public.consultores(perfil_usuario_id)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Entrada:** <code>public.consultores(diretor_id)</code> referencia <code>public.consultores(id)</code> pela constraint <code>chave_estrangeira_consultores_diretor_id</code>.
- **Entrada:** <code>public.consultores(gerente_id)</code> referencia <code>public.consultores(id)</code> pela constraint <code>chave_estrangeira_consultores_gerente_id</code>.
- **Entrada:** <code>public.oportunidades(consultor_responsavel_id)</code> referencia <code>public.consultores(id)</code> pela constraint <code>chave_estrangeira_oportunidades_consultor_responsavel_id</code>.
- **Entrada:** <code>public.vinculos_comerciais_escolas(consultor_id)</code> referencia <code>public.consultores(id)</code> pela constraint <code>chave_estrangeira_vinculos_comerciais_escolas_consultor_id</code>.
- **Entrada:** <code>public.vinculos_consultores_territorios(consultor_id)</code> referencia <code>public.consultores(id)</code> pela constraint <code>chave_estrangeira_vinculos_consultores_territorios_consultor_id</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_consultores</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_consultores ON public.consultores USING btree (id)</code> |
| <code>chave_unica_consultores_matricula_funcional</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX chave_unica_consultores_matricula_funcional ON public.consultores USING btree (matricula_funcional)</code> |
| <code>chave_unica_consultores_perfil_usuario_id</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX chave_unica_consultores_perfil_usuario_id ON public.consultores USING btree (perfil_usuario_id)</code> |
| <code>indice_unico_consultores_expressao_08a0d9</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX indice_unico_consultores_expressao_08a0d9 ON public.consultores USING btree (lower(email))</code> |

#### Segurança por linha e privilégios

| Política | Modo | Operação | Papéis | USING | WITH CHECK |
|---|---|---|---|---|---|
| <code>politica_consultores_atualizacao_f47ca5</code> | PERMISSIVE | <code>UPDATE</code> | authenticated | <code>((perfil_usuario_id = auth.uid()) OR possui_papel_acesso(ARRAY['regional_manager'::text, 'national_manager'::text, 'director'::text, 'admin'::text]))</code> | <code>((perfil_usuario_id = auth.uid()) OR possui_papel_acesso(ARRAY['regional_manager'::text, 'national_manager'::text, 'director'::text, 'admin'::text]))</code> |
| <code>politica_consultores_insercao_c046c2</code> | PERMISSIVE | <code>INSERT</code> | authenticated | — | <code>possui_papel_acesso(ARRAY['national_manager'::text, 'director'::text, 'admin'::text])</code> |
| <code>politica_consultores_leitura_b53494</code> | PERMISSIVE | <code>SELECT</code> | authenticated | <code>true</code> | — |
- **Privilégios de tabela:** anon: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; authenticated: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

| Nome | Estado | Função | Definição |
|---|---|---|---|
| <code>gatilho_consultores_atualizar_metadados</code> | habilitado | <code>private.atualizar_registro</code> | <code>CREATE TRIGGER gatilho_consultores_atualizar_metadados BEFORE UPDATE ON consultores FOR EACH ROW EXECUTE FUNCTION private.atualizar_registro()</code> |
| <code>gatilho_consultores_auditoria</code> | habilitado | <code>auditoria.registrar_alteracao</code> | <code>CREATE TRIGGER gatilho_consultores_auditoria AFTER INSERT OR DELETE OR UPDATE ON consultores FOR EACH ROW EXECUTE FUNCTION auditoria.registrar_alteracao()</code> |
| <code>gatilho_consultores_impedir_exclusao</code> | habilitado | <code>private.impedir_exclusao_comercial</code> | <code>CREATE TRIGGER gatilho_consultores_impedir_exclusao BEFORE DELETE ON consultores FOR EACH ROW EXECUTE FUNCTION private.impedir_exclusao_comercial()</code> |

<a id="tabela-public-territorios_comerciais"></a>
### <code>public.territorios_comerciais</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>public.territories</code>.
- **Finalidade:** Territórios de vendas vinculados a região e vertical de negócio.
- **Colunas:** 10.
- **Linhas na fotografia:** 4.
- **Tamanho:** dados 8 KiB, índices 32 KiB, total 48 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** persistente e controlado por regras, RLS e gatilhos do CRM.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>gen_random_uuid()</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>codigo</code> | <code>code</code> | <code>text; collation default</code> | não | <code>—</code> | UNIQUE; NOT NULL | Código estável usado por regras, integrações e filtros. | Operacional |
| 3 | <code>nome</code> | <code>name</code> | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Nome legível apresentado aos usuários. | Operacional |
| 4 | <code>regiao_comercial_id</code> | <code>region_id</code> | <code>uuid</code> | não | <code>—</code> | FK → public.regioes_comerciais.id; NOT NULL | Referência a public.regioes_comerciais (id). | Identificador técnico |
| 5 | <code>vertical_negocio_id</code> | <code>vertical_id</code> | <code>uuid</code> | não | <code>—</code> | FK → public.verticais_negocio.id; NOT NULL | Referência a public.verticais_negocio (id). | Identificador técnico |
| 6 | <code>criado_em</code> | <code>created_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC de criação do registro. | Operacional |
| 7 | <code>atualizado_em</code> | <code>updated_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC da última alteração do registro. | Operacional |
| 8 | <code>criado_por</code> | <code>created_by</code> | <code>uuid</code> | sim | <code>auth.uid()</code> | FK → public.perfis_usuarios.id | Referência a public.perfis_usuarios (id). | Operacional |
| 9 | <code>atualizado_por</code> | <code>updated_by</code> | <code>uuid</code> | sim | <code>auth.uid()</code> | FK → public.perfis_usuarios.id | Referência a public.perfis_usuarios (id). | Operacional |
| 10 | <code>versao_registro</code> | <code>row_version</code> | <code>bigint</code> | não | <code>1</code> | NOT NULL | Contador usado para controle de concorrência e versionamento otimista. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_estrangeira_territorios_comerciais_atualizado_por</code> | FOREIGN KEY | atualizado_por | <code>FOREIGN KEY (atualizado_por) REFERENCES perfis_usuarios(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_territorios_comerciais_criado_por</code> | FOREIGN KEY | criado_por | <code>FOREIGN KEY (criado_por) REFERENCES perfis_usuarios(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_territorios_comerciais_regiao_comercial_id</code> | FOREIGN KEY | regiao_comercial_id | <code>FOREIGN KEY (regiao_comercial_id) REFERENCES regioes_comerciais(id)</code> | sim | não |
| <code>chave_estrangeira_territorios_comerciais_vertical_negocio_id</code> | FOREIGN KEY | vertical_negocio_id | <code>FOREIGN KEY (vertical_negocio_id) REFERENCES verticais_negocio(id)</code> | sim | não |
| <code>chave_primaria_territorios_comerciais</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>chave_unica_territorios_comerciais_codigo</code> | UNIQUE | codigo | <code>UNIQUE (codigo)</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 opcional:** <code>public.territorios_comerciais(atualizado_por)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — N:1 opcional:** <code>public.territorios_comerciais(criado_por)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — N:1 obrigatória:** <code>public.territorios_comerciais(regiao_comercial_id)</code> → <code>public.regioes_comerciais(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.
- **Saída — N:1 obrigatória:** <code>public.territorios_comerciais(vertical_negocio_id)</code> → <code>public.verticais_negocio(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.
- **Entrada:** <code>public.vinculos_comerciais_escolas(territorio_comercial_id)</code> referencia <code>public.territorios_comerciais(id)</code> pela constraint <code>chave_estrangeira_vinculos_comerciais_escolas_territorio_e02c7e</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_territorios_comerciais</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_territorios_comerciais ON public.territorios_comerciais USING btree (id)</code> |
| <code>chave_unica_territorios_comerciais_codigo</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX chave_unica_territorios_comerciais_codigo ON public.territorios_comerciais USING btree (codigo)</code> |

#### Segurança por linha e privilégios

| Política | Modo | Operação | Papéis | USING | WITH CHECK |
|---|---|---|---|---|---|
| <code>politica_territorios_comerciais_atualizacao_77f3f1</code> | PERMISSIVE | <code>UPDATE</code> | authenticated | <code>pode_gerenciar_dados_mestres()</code> | <code>pode_gerenciar_dados_mestres()</code> |
| <code>politica_territorios_comerciais_insercao_df15c0</code> | PERMISSIVE | <code>INSERT</code> | authenticated | — | <code>pode_gerenciar_dados_mestres()</code> |
| <code>politica_territorios_comerciais_leitura_a1c9be</code> | PERMISSIVE | <code>SELECT</code> | authenticated | <code>true</code> | — |
- **Privilégios de tabela:** anon: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; authenticated: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

| Nome | Estado | Função | Definição |
|---|---|---|---|
| <code>gatilho_territorios_comerciais_atualizar_metadados</code> | habilitado | <code>private.atualizar_registro</code> | <code>CREATE TRIGGER gatilho_territorios_comerciais_atualizar_metadados BEFORE UPDATE ON territorios_comerciais FOR EACH ROW EXECUTE FUNCTION private.atualizar_registro()</code> |

<a id="tabela-public-vinculos_consultores_territorios"></a>
### <code>public.vinculos_consultores_territorios</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>public.consultant_territory_assignments</code>.
- **Finalidade:** Histórico temporal da responsabilidade de consultores sobre territórios.
- **Colunas:** 9.
- **Linhas na fotografia:** 4.
- **Tamanho:** dados 8 KiB, índices 40 KiB, total 56 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** persistente e controlado por regras, RLS e gatilhos do CRM.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>gen_random_uuid()</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>consultor_id</code> | <code>consultant_id</code> | <code>uuid</code> | não | <code>—</code> | FK → public.consultores.id; NOT NULL | Referência a public.consultores (id). | Identificador técnico |
| 3 | <code>territorio_comercial_id</code> | <code>territory_id</code> | <code>uuid</code> | não | <code>—</code> | FK → public.territorios_comerciais.id; NOT NULL | Referência a public.territorios_comerciais (id). | Identificador técnico |
| 4 | <code>principal</code> | <code>is_primary</code> | <code>boolean</code> | não | <code>false</code> | NOT NULL | Indicador booleano de principal. | Operacional |
| 5 | <code>inicio_vigencia</code> | <code>valid_from</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Início inclusivo do período de vigência. | Operacional |
| 6 | <code>fim_vigencia</code> | <code>valid_to</code> | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Fim exclusivo ou opcional do período de vigência. | Operacional |
| 7 | <code>motivo</code> | <code>reason</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Motivo armazenado por public.vinculos_consultores_territorios. | Operacional |
| 8 | <code>atribuido_por</code> | <code>assigned_by</code> | <code>uuid</code> | sim | <code>—</code> | FK → public.perfis_usuarios.id | Referência a public.perfis_usuarios (id). | Operacional |
| 9 | <code>criado_em</code> | <code>created_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC de criação do registro. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_estrangeira_vinculos_consultores_territorios_atrib_0239a5</code> | FOREIGN KEY | atribuido_por | <code>FOREIGN KEY (atribuido_por) REFERENCES perfis_usuarios(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_vinculos_consultores_territorios_consultor_id</code> | FOREIGN KEY | consultor_id | <code>FOREIGN KEY (consultor_id) REFERENCES consultores(id)</code> | sim | não |
| <code>chave_estrangeira_vinculos_consultores_territorios_terri_086def</code> | FOREIGN KEY | territorio_comercial_id | <code>FOREIGN KEY (territorio_comercial_id) REFERENCES territorios_comerciais(id)</code> | sim | não |
| <code>chave_primaria_vinculos_consultores_territorios</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>sem_sobreposicao_vinculos_consultores_territorios_consul_bc1534</code> | EXCLUDE | consultor_id, territorio_comercial_id | <code>EXCLUDE USING gist (consultor_id WITH =, territorio_comercial_id WITH =, tstzrange(inicio_vigencia, COALESCE(fim_vigencia, 'infinity'::timestamp with time zone), '[)'::text) WITH &amp;&amp;)</code> | sim | não |
| <code>validacao_vinculos_consultores_territorios_fim_vigencia__d60aaa</code> | CHECK | fim_vigencia, inicio_vigencia | <code>CHECK (fim_vigencia IS NULL OR fim_vigencia &gt; inicio_vigencia)</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 opcional:** <code>public.vinculos_consultores_territorios(atribuido_por)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — N:1 obrigatória:** <code>public.vinculos_consultores_territorios(consultor_id)</code> → <code>public.consultores(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.
- **Saída — N:1 obrigatória:** <code>public.vinculos_consultores_territorios(territorio_comercial_id)</code> → <code>public.territorios_comerciais(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_vinculos_consultores_territorios</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_vinculos_consultores_territorios ON public.vinculos_consultores_territorios USING btree (id)</code> |
| <code>indice_unico_vinculos_consultores_territorios_consultor__b80ea5</code> | <code>btree</code> | único | <code>(principal AND (fim_vigencia IS NULL))</code> | <code>CREATE UNIQUE INDEX indice_unico_vinculos_consultores_territorios_consultor__b80ea5 ON public.vinculos_consultores_territorios USING btree (consultor_id) WHERE (principal AND (fim_vigencia IS NULL))</code> |
| <code>sem_sobreposicao_vinculos_consultores_territorios_consul_bc1534</code> | <code>gist</code> | exclusão | — | <code>CREATE INDEX sem_sobreposicao_vinculos_consultores_territorios_consul_bc1534 ON public.vinculos_consultores_territorios USING gist (consultor_id, territorio_comercial_id, tstzrange(inicio_vigencia, COALESCE(fim_vigencia, 'infinity'::timestamp with time zone), '[)'::text))</code> |

#### Segurança por linha e privilégios

| Política | Modo | Operação | Papéis | USING | WITH CHECK |
|---|---|---|---|---|---|
| <code>politica_vinculos_consultores_territorios_atualizacao_cc01d2</code> | PERMISSIVE | <code>UPDATE</code> | authenticated | <code>possui_papel_acesso(ARRAY['regional_manager'::text, 'national_manager'::text, 'director'::text, 'admin'::text])</code> | <code>possui_papel_acesso(ARRAY['regional_manager'::text, 'national_manager'::text, 'director'::text, 'admin'::text])</code> |
| <code>politica_vinculos_consultores_territorios_insercao_c88a55</code> | PERMISSIVE | <code>INSERT</code> | authenticated | — | <code>possui_papel_acesso(ARRAY['regional_manager'::text, 'national_manager'::text, 'director'::text, 'admin'::text])</code> |
| <code>politica_vinculos_consultores_territorios_leitura_fe7d3b</code> | PERMISSIVE | <code>SELECT</code> | authenticated | <code>true</code> | — |
- **Privilégios de tabela:** anon: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; authenticated: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

| Nome | Estado | Função | Definição |
|---|---|---|---|
| <code>gatilho_vinculos_consultores_territorios_auditoria</code> | habilitado | <code>auditoria.registrar_alteracao</code> | <code>CREATE TRIGGER gatilho_vinculos_consultores_territorios_auditoria AFTER INSERT OR DELETE OR UPDATE ON vinculos_consultores_territorios FOR EACH ROW EXECUTE FUNCTION auditoria.registrar_alteracao()</code> |
| <code>gatilho_vinculos_consultores_territorios_impedir_exclusao</code> | habilitado | <code>private.impedir_exclusao_comercial</code> | <code>CREATE TRIGGER gatilho_vinculos_consultores_territorios_impedir_exclusao BEFORE DELETE ON vinculos_consultores_territorios FOR EACH ROW EXECUTE FUNCTION private.impedir_exclusao_comercial()</code> |

### 7.2 Redes, mantenedoras, escolas e contatos

<a id="tabela-public-redes_ensino"></a>
### <code>public.redes_ensino</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>public.networks</code>.
- **Finalidade:** Cadastro das redes de ensino que agrupam mantenedoras e escolas.
- **Colunas:** 14.
- **Linhas na fotografia:** 8.
- **Tamanho:** dados 8 KiB, índices 56 KiB, total 72 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** persistente e controlado por regras, RLS e gatilhos do CRM.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>gen_random_uuid()</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>codigo</code> | <code>code</code> | <code>text; collation default</code> | não | <code>—</code> | UNIQUE; NOT NULL | Código estável usado por regras, integrações e filtros. | Operacional |
| 3 | <code>nome</code> | <code>name</code> | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Nome legível apresentado aos usuários. | Operacional |
| 4 | <code>tipo_rede</code> | <code>network_type</code> | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Tipo rede armazenado por public.redes_ensino. | Operacional |
| 5 | <code>congregacao</code> | <code>congregation</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Congregacao armazenado por public.redes_ensino. | Operacional |
| 6 | <code>descricao</code> | <code>description</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Descrição textual complementar. | Operacional |
| 7 | <code>observacoes</code> | <code>observations</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Observacoes armazenado por public.redes_ensino. | Operacional |
| 8 | <code>situacao</code> | <code>status</code> | <code>text; collation default</code> | não | <code>'active'::text</code> | NOT NULL | Situação atual do registro dentro de seu ciclo de vida. | Operacional |
| 9 | <code>arquivado_em</code> | <code>archived_at</code> | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Data e hora em que o registro foi arquivado logicamente. | Operacional |
| 10 | <code>criado_em</code> | <code>created_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC de criação do registro. | Operacional |
| 11 | <code>atualizado_em</code> | <code>updated_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC da última alteração do registro. | Operacional |
| 12 | <code>criado_por</code> | <code>created_by</code> | <code>uuid</code> | sim | <code>auth.uid()</code> | FK → public.perfis_usuarios.id | Referência a public.perfis_usuarios (id). | Operacional |
| 13 | <code>atualizado_por</code> | <code>updated_by</code> | <code>uuid</code> | sim | <code>auth.uid()</code> | FK → public.perfis_usuarios.id | Referência a public.perfis_usuarios (id). | Operacional |
| 14 | <code>versao_registro</code> | <code>row_version</code> | <code>bigint</code> | não | <code>1</code> | NOT NULL | Contador usado para controle de concorrência e versionamento otimista. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_estrangeira_redes_ensino_atualizado_por</code> | FOREIGN KEY | atualizado_por | <code>FOREIGN KEY (atualizado_por) REFERENCES perfis_usuarios(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_redes_ensino_criado_por</code> | FOREIGN KEY | criado_por | <code>FOREIGN KEY (criado_por) REFERENCES perfis_usuarios(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_primaria_redes_ensino</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>chave_unica_redes_ensino_codigo</code> | UNIQUE | codigo | <code>UNIQUE (codigo)</code> | sim | não |
| <code>validacao_redes_ensino_situacao_f2376f</code> | CHECK | situacao | <code>CHECK (situacao = ANY (ARRAY['active'::text, 'inactive'::text]))</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 opcional:** <code>public.redes_ensino(atualizado_por)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — N:1 opcional:** <code>public.redes_ensino(criado_por)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Entrada:** <code>public.mantenedoras(rede_ensino_id)</code> referencia <code>public.redes_ensino(id)</code> pela constraint <code>chave_estrangeira_mantenedoras_rede_ensino_id</code>.
- **Entrada:** <code>public.vinculos_organizacionais_escolas(rede_ensino_id)</code> referencia <code>public.redes_ensino(id)</code> pela constraint <code>chave_estrangeira_vinculos_organizacionais_escolas_rede__8843a1</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_redes_ensino</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_redes_ensino ON public.redes_ensino USING btree (id)</code> |
| <code>chave_unica_redes_ensino_codigo</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX chave_unica_redes_ensino_codigo ON public.redes_ensino USING btree (codigo)</code> |
| <code>indice_redes_ensino_nome_c3647d</code> | <code>gin</code> | normal | — | <code>CREATE INDEX indice_redes_ensino_nome_c3647d ON public.redes_ensino USING gin (nome extensions.gin_trgm_ops)</code> |

#### Segurança por linha e privilégios

| Política | Modo | Operação | Papéis | USING | WITH CHECK |
|---|---|---|---|---|---|
| <code>politica_redes_ensino_atualizacao_1fdb14</code> | PERMISSIVE | <code>UPDATE</code> | authenticated | <code>pode_gerenciar_dados_mestres()</code> | <code>pode_gerenciar_dados_mestres()</code> |
| <code>politica_redes_ensino_insercao_b5073a</code> | PERMISSIVE | <code>INSERT</code> | authenticated | — | <code>pode_gerenciar_dados_mestres()</code> |
| <code>politica_redes_ensino_leitura_2f590a</code> | PERMISSIVE | <code>SELECT</code> | authenticated | <code>true</code> | — |
- **Privilégios de tabela:** anon: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; authenticated: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

| Nome | Estado | Função | Definição |
|---|---|---|---|
| <code>gatilho_redes_ensino_atualizar_metadados</code> | habilitado | <code>private.atualizar_registro</code> | <code>CREATE TRIGGER gatilho_redes_ensino_atualizar_metadados BEFORE UPDATE ON redes_ensino FOR EACH ROW EXECUTE FUNCTION private.atualizar_registro()</code> |
| <code>gatilho_redes_ensino_auditoria</code> | habilitado | <code>auditoria.registrar_alteracao</code> | <code>CREATE TRIGGER gatilho_redes_ensino_auditoria AFTER INSERT OR DELETE OR UPDATE ON redes_ensino FOR EACH ROW EXECUTE FUNCTION auditoria.registrar_alteracao()</code> |
| <code>gatilho_redes_ensino_impedir_exclusao</code> | habilitado | <code>private.impedir_exclusao_comercial</code> | <code>CREATE TRIGGER gatilho_redes_ensino_impedir_exclusao BEFORE DELETE ON redes_ensino FOR EACH ROW EXECUTE FUNCTION private.impedir_exclusao_comercial()</code> |

<a id="tabela-public-mantenedoras"></a>
### <code>public.mantenedoras</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>public.maintainers</code>.
- **Finalidade:** Entidades mantenedoras vinculadas a redes de ensino.
- **Colunas:** 15.
- **Linhas na fotografia:** 10.
- **Tamanho:** dados 8 KiB, índices 88 KiB, total 104 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** persistente e controlado por regras, RLS e gatilhos do CRM.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>gen_random_uuid()</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>codigo</code> | <code>code</code> | <code>text; collation default</code> | não | <code>—</code> | UNIQUE; NOT NULL | Código estável usado por regras, integrações e filtros. | Operacional |
| 3 | <code>rede_ensino_id</code> | <code>network_id</code> | <code>uuid</code> | não | <code>—</code> | FK → public.redes_ensino.id; NOT NULL | Referência a public.redes_ensino (id). | Identificador técnico |
| 4 | <code>nome</code> | <code>name</code> | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Nome legível apresentado aos usuários. | Operacional |
| 5 | <code>cnpj</code> | — | <code>text; collation default</code> | sim | <code>—</code> | — | Cnpj armazenado por public.mantenedoras. | Identificador corporativo |
| 6 | <code>telefone</code> | <code>phone</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Telefone armazenado por public.mantenedoras. | Dado pessoal |
| 7 | <code>email</code> | — | <code>text; collation default</code> | sim | <code>—</code> | — | Email armazenado por public.mantenedoras. | Dado pessoal |
| 8 | <code>observacoes</code> | <code>observations</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Observacoes armazenado por public.mantenedoras. | Operacional |
| 9 | <code>situacao</code> | <code>status</code> | <code>text; collation default</code> | não | <code>'active'::text</code> | NOT NULL | Situação atual do registro dentro de seu ciclo de vida. | Operacional |
| 10 | <code>arquivado_em</code> | <code>archived_at</code> | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Data e hora em que o registro foi arquivado logicamente. | Operacional |
| 11 | <code>criado_em</code> | <code>created_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC de criação do registro. | Operacional |
| 12 | <code>atualizado_em</code> | <code>updated_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC da última alteração do registro. | Operacional |
| 13 | <code>criado_por</code> | <code>created_by</code> | <code>uuid</code> | sim | <code>auth.uid()</code> | FK → public.perfis_usuarios.id | Referência a public.perfis_usuarios (id). | Operacional |
| 14 | <code>atualizado_por</code> | <code>updated_by</code> | <code>uuid</code> | sim | <code>auth.uid()</code> | FK → public.perfis_usuarios.id | Referência a public.perfis_usuarios (id). | Operacional |
| 15 | <code>versao_registro</code> | <code>row_version</code> | <code>bigint</code> | não | <code>1</code> | NOT NULL | Contador usado para controle de concorrência e versionamento otimista. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_estrangeira_mantenedoras_atualizado_por</code> | FOREIGN KEY | atualizado_por | <code>FOREIGN KEY (atualizado_por) REFERENCES perfis_usuarios(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_mantenedoras_criado_por</code> | FOREIGN KEY | criado_por | <code>FOREIGN KEY (criado_por) REFERENCES perfis_usuarios(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_mantenedoras_rede_ensino_id</code> | FOREIGN KEY | rede_ensino_id | <code>FOREIGN KEY (rede_ensino_id) REFERENCES redes_ensino(id)</code> | sim | não |
| <code>chave_primaria_mantenedoras</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>chave_unica_mantenedoras_codigo</code> | UNIQUE | codigo | <code>UNIQUE (codigo)</code> | sim | não |
| <code>validacao_mantenedoras_cnpj_963dde</code> | CHECK | cnpj | <code>CHECK (cnpj IS NULL OR cnpj ~ '^[0-9]{14}$'::text)</code> | sim | não |
| <code>validacao_mantenedoras_situacao_d73e5b</code> | CHECK | situacao | <code>CHECK (situacao = ANY (ARRAY['active'::text, 'inactive'::text]))</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 opcional:** <code>public.mantenedoras(atualizado_por)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — N:1 opcional:** <code>public.mantenedoras(criado_por)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — N:1 obrigatória:** <code>public.mantenedoras(rede_ensino_id)</code> → <code>public.redes_ensino(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.
- **Entrada:** <code>public.vinculos_organizacionais_escolas(mantenedora_id)</code> referencia <code>public.mantenedoras(id)</code> pela constraint <code>chave_estrangeira_vinculos_organizacionais_escolas_mante_ff74ed</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_mantenedoras</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_mantenedoras ON public.mantenedoras USING btree (id)</code> |
| <code>chave_unica_mantenedoras_codigo</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX chave_unica_mantenedoras_codigo ON public.mantenedoras USING btree (codigo)</code> |
| <code>indice_mantenedoras_nome_4b2617</code> | <code>gin</code> | normal | — | <code>CREATE INDEX indice_mantenedoras_nome_4b2617 ON public.mantenedoras USING gin (nome extensions.gin_trgm_ops)</code> |
| <code>indice_mantenedoras_rede_ensino_id_situacao_77d62b</code> | <code>btree</code> | normal | — | <code>CREATE INDEX indice_mantenedoras_rede_ensino_id_situacao_77d62b ON public.mantenedoras USING btree (rede_ensino_id, situacao)</code> |
| <code>indice_unico_mantenedoras_cnpj_06d247</code> | <code>btree</code> | único | <code>(cnpj IS NOT NULL)</code> | <code>CREATE UNIQUE INDEX indice_unico_mantenedoras_cnpj_06d247 ON public.mantenedoras USING btree (cnpj) WHERE (cnpj IS NOT NULL)</code> |

#### Segurança por linha e privilégios

| Política | Modo | Operação | Papéis | USING | WITH CHECK |
|---|---|---|---|---|---|
| <code>politica_mantenedoras_atualizacao_77b53f</code> | PERMISSIVE | <code>UPDATE</code> | authenticated | <code>pode_gerenciar_dados_mestres()</code> | <code>pode_gerenciar_dados_mestres()</code> |
| <code>politica_mantenedoras_insercao_0f429b</code> | PERMISSIVE | <code>INSERT</code> | authenticated | — | <code>pode_gerenciar_dados_mestres()</code> |
| <code>politica_mantenedoras_leitura_555c3c</code> | PERMISSIVE | <code>SELECT</code> | authenticated | <code>true</code> | — |
- **Privilégios de tabela:** anon: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; authenticated: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

| Nome | Estado | Função | Definição |
|---|---|---|---|
| <code>gatilho_mantenedoras_atualizar_metadados</code> | habilitado | <code>private.atualizar_registro</code> | <code>CREATE TRIGGER gatilho_mantenedoras_atualizar_metadados BEFORE UPDATE ON mantenedoras FOR EACH ROW EXECUTE FUNCTION private.atualizar_registro()</code> |
| <code>gatilho_mantenedoras_auditoria</code> | habilitado | <code>auditoria.registrar_alteracao</code> | <code>CREATE TRIGGER gatilho_mantenedoras_auditoria AFTER INSERT OR DELETE OR UPDATE ON mantenedoras FOR EACH ROW EXECUTE FUNCTION auditoria.registrar_alteracao()</code> |
| <code>gatilho_mantenedoras_impedir_exclusao</code> | habilitado | <code>private.impedir_exclusao_comercial</code> | <code>CREATE TRIGGER gatilho_mantenedoras_impedir_exclusao BEFORE DELETE ON mantenedoras FOR EACH ROW EXECUTE FUNCTION private.impedir_exclusao_comercial()</code> |

<a id="tabela-public-escolas"></a>
### <code>public.escolas</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>public.schools</code>.
- **Finalidade:** Cadastro mestre e estável das escolas atendidas ou prospectadas pelo CRM.
- **Colunas:** 18.
- **Linhas na fotografia:** 10.
- **Tamanho:** dados 8 KiB, índices 120 KiB, total 136 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** persistente e controlado por regras, RLS e gatilhos do CRM.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>gen_random_uuid()</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>codigo_escola</code> | <code>school_code</code> | <code>text; collation default</code> | não | <code>—</code> | UNIQUE; NOT NULL | Codigo escola armazenado por public.escolas. | Operacional |
| 3 | <code>nome_escola</code> | <code>school_name</code> | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Nome escola armazenado por public.escolas. | Operacional |
| 4 | <code>razao_social</code> | <code>legal_name</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Razao social armazenado por public.escolas. | Operacional |
| 5 | <code>nome_fantasia</code> | <code>trade_name</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Nome fantasia armazenado por public.escolas. | Operacional |
| 6 | <code>cnpj</code> | — | <code>text; collation default</code> | sim | <code>—</code> | — | Cnpj armazenado por public.escolas. | Identificador corporativo |
| 7 | <code>codigo_sic</code> | <code>sic_code</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Codigo sic armazenado por public.escolas. | Identificador corporativo |
| 8 | <code>codigo_mec</code> | <code>mec_code</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Codigo mec armazenado por public.escolas. | Identificador corporativo |
| 9 | <code>segmento</code> | <code>segment</code> | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Segmento armazenado por public.escolas. | Operacional |
| 10 | <code>porte</code> | <code>size_label</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Porte armazenado por public.escolas. | Operacional |
| 11 | <code>site</code> | <code>website</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Site armazenado por public.escolas. | Operacional |
| 12 | <code>situacao_cadastro</code> | <code>account_status</code> | <code>text; collation default</code> | não | <code>'included'::text</code> | NOT NULL | Situacao cadastro armazenado por public.escolas. | Operacional |
| 13 | <code>arquivado_em</code> | <code>archived_at</code> | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Data e hora em que o registro foi arquivado logicamente. | Operacional |
| 14 | <code>criado_em</code> | <code>created_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC de criação do registro. | Operacional |
| 15 | <code>atualizado_em</code> | <code>updated_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC da última alteração do registro. | Operacional |
| 16 | <code>criado_por</code> | <code>created_by</code> | <code>uuid</code> | sim | <code>auth.uid()</code> | FK → public.perfis_usuarios.id | Referência a public.perfis_usuarios (id). | Operacional |
| 17 | <code>atualizado_por</code> | <code>updated_by</code> | <code>uuid</code> | sim | <code>auth.uid()</code> | FK → public.perfis_usuarios.id | Referência a public.perfis_usuarios (id). | Operacional |
| 18 | <code>versao_registro</code> | <code>row_version</code> | <code>bigint</code> | não | <code>1</code> | NOT NULL | Contador usado para controle de concorrência e versionamento otimista. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_estrangeira_escolas_atualizado_por</code> | FOREIGN KEY | atualizado_por | <code>FOREIGN KEY (atualizado_por) REFERENCES perfis_usuarios(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_escolas_criado_por</code> | FOREIGN KEY | criado_por | <code>FOREIGN KEY (criado_por) REFERENCES perfis_usuarios(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_primaria_escolas</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>chave_unica_escolas_codigo_escola</code> | UNIQUE | codigo_escola | <code>UNIQUE (codigo_escola)</code> | sim | não |
| <code>validacao_escolas_cnpj_7e5799</code> | CHECK | cnpj | <code>CHECK (cnpj IS NULL OR cnpj ~ '^[0-9]{14}$'::text)</code> | sim | não |
| <code>validacao_escolas_situacao_cadastro_497e66</code> | CHECK | situacao_cadastro | <code>CHECK (situacao_cadastro = ANY (ARRAY['active_customer'::text, 'inactive_customer'::text, 'included'::text, 'pending_deletion'::text, 'pending_inactivation'::text]))</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 opcional:** <code>public.escolas(atualizado_por)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — N:1 opcional:** <code>public.escolas(criado_por)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Entrada:** <code>public.adocoes_produtos_escolas(escola_id)</code> referencia <code>public.escolas(id)</code> pela constraint <code>chave_estrangeira_adocoes_produtos_escolas_escola_id</code>.
- **Entrada:** <code>public.contratos(escola_id)</code> referencia <code>public.escolas(id)</code> pela constraint <code>chave_estrangeira_contratos_escola_id</code>.
- **Entrada:** <code>public.enderecos_escolas(escola_id)</code> referencia <code>public.escolas(id)</code> pela constraint <code>chave_estrangeira_enderecos_escolas_escola_id</code>.
- **Entrada:** <code>public.historico_matriculas_escolas(escola_id)</code> referencia <code>public.escolas(id)</code> pela constraint <code>chave_estrangeira_historico_matriculas_escolas_escola_id</code>.
- **Entrada:** <code>public.oportunidades(escola_id)</code> referencia <code>public.escolas(id)</code> pela constraint <code>chave_estrangeira_oportunidades_escola_id</code>.
- **Entrada:** <code>public.perfis_comerciais_escolas(escola_id)</code> referencia <code>public.escolas(id)</code> pela constraint <code>chave_estrangeira_perfis_comerciais_escolas_escola_id</code>.
- **Entrada:** <code>public.revisoes_simulacoes(escola_id)</code> referencia <code>public.escolas(id)</code> pela constraint <code>chave_estrangeira_revisoes_simulacoes_escola_id</code>.
- **Entrada:** <code>public.vinculos_comerciais_escolas(escola_id)</code> referencia <code>public.escolas(id)</code> pela constraint <code>chave_estrangeira_vinculos_comerciais_escolas_escola_id</code>.
- **Entrada:** <code>public.vinculos_escolas_contatos(escola_id)</code> referencia <code>public.escolas(id)</code> pela constraint <code>chave_estrangeira_vinculos_escolas_contatos_escola_id</code>.
- **Entrada:** <code>public.vinculos_organizacionais_escolas(escola_id)</code> referencia <code>public.escolas(id)</code> pela constraint <code>chave_estrangeira_vinculos_organizacionais_escolas_escola_id</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_escolas</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_escolas ON public.escolas USING btree (id)</code> |
| <code>chave_unica_escolas_codigo_escola</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX chave_unica_escolas_codigo_escola ON public.escolas USING btree (codigo_escola)</code> |
| <code>indice_escolas_nome_escola_5370e2</code> | <code>gin</code> | normal | — | <code>CREATE INDEX indice_escolas_nome_escola_5370e2 ON public.escolas USING gin (nome_escola extensions.gin_trgm_ops)</code> |
| <code>indice_escolas_situacao_cadastro_atualizado_em_759ace</code> | <code>btree</code> | normal | <code>(arquivado_em IS NULL)</code> | <code>CREATE INDEX indice_escolas_situacao_cadastro_atualizado_em_759ace ON public.escolas USING btree (situacao_cadastro, atualizado_em DESC) WHERE (arquivado_em IS NULL)</code> |
| <code>indice_unico_escolas_cnpj_eee9ce</code> | <code>btree</code> | único | <code>(cnpj IS NOT NULL)</code> | <code>CREATE UNIQUE INDEX indice_unico_escolas_cnpj_eee9ce ON public.escolas USING btree (cnpj) WHERE (cnpj IS NOT NULL)</code> |
| <code>indice_unico_escolas_codigo_mec_079311</code> | <code>btree</code> | único | <code>(codigo_mec IS NOT NULL)</code> | <code>CREATE UNIQUE INDEX indice_unico_escolas_codigo_mec_079311 ON public.escolas USING btree (codigo_mec) WHERE (codigo_mec IS NOT NULL)</code> |
| <code>indice_unico_escolas_codigo_sic_672658</code> | <code>btree</code> | único | <code>(codigo_sic IS NOT NULL)</code> | <code>CREATE UNIQUE INDEX indice_unico_escolas_codigo_sic_672658 ON public.escolas USING btree (codigo_sic) WHERE (codigo_sic IS NOT NULL)</code> |

#### Segurança por linha e privilégios

| Política | Modo | Operação | Papéis | USING | WITH CHECK |
|---|---|---|---|---|---|
| <code>politica_escolas_atualizacao_98c8c1</code> | PERMISSIVE | <code>UPDATE</code> | authenticated | <code>pode_acessar_escola(id)</code> | <code>pode_acessar_escola(id)</code> |
| <code>politica_escolas_insercao_7fedaf</code> | PERMISSIVE | <code>INSERT</code> | authenticated | — | <code>(auth.uid() IS NOT NULL)</code> |
| <code>politica_escolas_leitura_a5293d</code> | PERMISSIVE | <code>SELECT</code> | authenticated | <code>pode_acessar_escola(id)</code> | — |
- **Privilégios de tabela:** anon: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; authenticated: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

| Nome | Estado | Função | Definição |
|---|---|---|---|
| <code>gatilho_escolas_atualizar_metadados</code> | habilitado | <code>private.atualizar_registro</code> | <code>CREATE TRIGGER gatilho_escolas_atualizar_metadados BEFORE UPDATE ON escolas FOR EACH ROW EXECUTE FUNCTION private.atualizar_registro()</code> |
| <code>gatilho_escolas_auditoria</code> | habilitado | <code>auditoria.registrar_alteracao</code> | <code>CREATE TRIGGER gatilho_escolas_auditoria AFTER INSERT OR DELETE OR UPDATE ON escolas FOR EACH ROW EXECUTE FUNCTION auditoria.registrar_alteracao()</code> |
| <code>gatilho_escolas_impedir_exclusao</code> | habilitado | <code>private.impedir_exclusao_comercial</code> | <code>CREATE TRIGGER gatilho_escolas_impedir_exclusao BEFORE DELETE ON escolas FOR EACH ROW EXECUTE FUNCTION private.impedir_exclusao_comercial()</code> |

<a id="tabela-public-vinculos_organizacionais_escolas"></a>
### <code>public.vinculos_organizacionais_escolas</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>public.school_organization_assignments</code>.
- **Finalidade:** Histórico temporal de rede e mantenedora de cada escola, incluindo escolas independentes.
- **Colunas:** 10.
- **Linhas na fotografia:** 10.
- **Tamanho:** dados 8 KiB, índices 24 KiB, total 40 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** persistente e controlado por regras, RLS e gatilhos do CRM.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>gen_random_uuid()</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>escola_id</code> | <code>school_id</code> | <code>uuid</code> | não | <code>—</code> | FK → public.escolas.id; NOT NULL | Referência a public.escolas (id). | Identificador técnico |
| 3 | <code>rede_ensino_id</code> | <code>network_id</code> | <code>uuid</code> | sim | <code>—</code> | FK → public.redes_ensino.id | Referência a public.redes_ensino (id). | Identificador técnico |
| 4 | <code>mantenedora_id</code> | <code>maintainer_id</code> | <code>uuid</code> | sim | <code>—</code> | FK → public.mantenedoras.id | Referência a public.mantenedoras (id). | Identificador técnico |
| 5 | <code>inicio_vigencia</code> | <code>valid_from</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Início inclusivo do período de vigência. | Operacional |
| 6 | <code>fim_vigencia</code> | <code>valid_to</code> | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Fim exclusivo ou opcional do período de vigência. | Operacional |
| 7 | <code>origem</code> | <code>source</code> | <code>text; collation default</code> | não | <code>'crm'::text</code> | NOT NULL | Origem armazenado por public.vinculos_organizacionais_escolas. | Operacional |
| 8 | <code>motivo</code> | <code>reason</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Motivo armazenado por public.vinculos_organizacionais_escolas. | Operacional |
| 9 | <code>criado_em</code> | <code>created_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC de criação do registro. | Operacional |
| 10 | <code>criado_por</code> | <code>created_by</code> | <code>uuid</code> | sim | <code>auth.uid()</code> | FK → public.perfis_usuarios.id | Referência a public.perfis_usuarios (id). | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_estrangeira_vinculos_organizacionais_escolas_criado_por</code> | FOREIGN KEY | criado_por | <code>FOREIGN KEY (criado_por) REFERENCES perfis_usuarios(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_vinculos_organizacionais_escolas_escola_id</code> | FOREIGN KEY | escola_id | <code>FOREIGN KEY (escola_id) REFERENCES escolas(id)</code> | sim | não |
| <code>chave_estrangeira_vinculos_organizacionais_escolas_mante_ff74ed</code> | FOREIGN KEY | mantenedora_id | <code>FOREIGN KEY (mantenedora_id) REFERENCES mantenedoras(id)</code> | sim | não |
| <code>chave_estrangeira_vinculos_organizacionais_escolas_rede__8843a1</code> | FOREIGN KEY | rede_ensino_id | <code>FOREIGN KEY (rede_ensino_id) REFERENCES redes_ensino(id)</code> | sim | não |
| <code>chave_primaria_vinculos_organizacionais_escolas</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>sem_sobreposicao_vinculos_organizacionais_escolas_escola_id</code> | EXCLUDE | escola_id | <code>EXCLUDE USING gist (escola_id WITH =, tstzrange(inicio_vigencia, COALESCE(fim_vigencia, 'infinity'::timestamp with time zone), '[)'::text) WITH &amp;&amp;)</code> | sim | não |
| <code>validacao_vinculos_organizacionais_escolas_fim_vigencia__a685a4</code> | CHECK | fim_vigencia, inicio_vigencia | <code>CHECK (fim_vigencia IS NULL OR fim_vigencia &gt; inicio_vigencia)</code> | sim | não |
| <code>validacao_vinculos_organizacionais_escolas_mantenedora_i_75987f</code> | CHECK | mantenedora_id, rede_ensino_id | <code>CHECK (mantenedora_id IS NULL OR rede_ensino_id IS NOT NULL)</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 opcional:** <code>public.vinculos_organizacionais_escolas(criado_por)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — N:1 obrigatória:** <code>public.vinculos_organizacionais_escolas(escola_id)</code> → <code>public.escolas(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.
- **Saída — N:1 opcional:** <code>public.vinculos_organizacionais_escolas(mantenedora_id)</code> → <code>public.mantenedoras(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.
- **Saída — N:1 opcional:** <code>public.vinculos_organizacionais_escolas(rede_ensino_id)</code> → <code>public.redes_ensino(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_vinculos_organizacionais_escolas</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_vinculos_organizacionais_escolas ON public.vinculos_organizacionais_escolas USING btree (id)</code> |
| <code>sem_sobreposicao_vinculos_organizacionais_escolas_escola_id</code> | <code>gist</code> | exclusão | — | <code>CREATE INDEX sem_sobreposicao_vinculos_organizacionais_escolas_escola_id ON public.vinculos_organizacionais_escolas USING gist (escola_id, tstzrange(inicio_vigencia, COALESCE(fim_vigencia, 'infinity'::timestamp with time zone), '[)'::text))</code> |

#### Segurança por linha e privilégios

| Política | Modo | Operação | Papéis | USING | WITH CHECK |
|---|---|---|---|---|---|
| <code>politica_vinculos_organizacionais_escolas_atualizacao_750fe0</code> | PERMISSIVE | <code>UPDATE</code> | authenticated | <code>pode_acessar_escola(escola_id)</code> | <code>pode_acessar_escola(escola_id)</code> |
| <code>politica_vinculos_organizacionais_escolas_insercao_80f89d</code> | PERMISSIVE | <code>INSERT</code> | authenticated | — | <code>pode_acessar_escola(escola_id)</code> |
| <code>politica_vinculos_organizacionais_escolas_leitura_be36a4</code> | PERMISSIVE | <code>SELECT</code> | authenticated | <code>pode_acessar_escola(escola_id)</code> | — |
- **Privilégios de tabela:** anon: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; authenticated: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

| Nome | Estado | Função | Definição |
|---|---|---|---|
| <code>gatilho_vinculos_organizacionais_escolas_auditoria</code> | habilitado | <code>auditoria.registrar_alteracao</code> | <code>CREATE TRIGGER gatilho_vinculos_organizacionais_escolas_auditoria AFTER INSERT OR DELETE OR UPDATE ON vinculos_organizacionais_escolas FOR EACH ROW EXECUTE FUNCTION auditoria.registrar_alteracao()</code> |
| <code>gatilho_vinculos_organizacionais_escolas_impedir_exclusao</code> | habilitado | <code>private.impedir_exclusao_comercial</code> | <code>CREATE TRIGGER gatilho_vinculos_organizacionais_escolas_impedir_exclusao BEFORE DELETE ON vinculos_organizacionais_escolas FOR EACH ROW EXECUTE FUNCTION private.impedir_exclusao_comercial()</code> |
| <code>gatilho_vinculos_organizacionais_escolas_validar_vinculo</code> | habilitado | <code>private.validar_vinculo_organizacional_escola</code> | <code>CREATE TRIGGER gatilho_vinculos_organizacionais_escolas_validar_vinculo BEFORE INSERT OR UPDATE ON vinculos_organizacionais_escolas FOR EACH ROW EXECUTE FUNCTION private.validar_vinculo_organizacional_escola()</code> |

<a id="tabela-public-vinculos_comerciais_escolas"></a>
### <code>public.vinculos_comerciais_escolas</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>public.school_sales_assignments</code>.
- **Finalidade:** Histórico temporal do consultor e território responsáveis por cada escola.
- **Colunas:** 10.
- **Linhas na fotografia:** 10.
- **Tamanho:** dados 8 KiB, índices 56 KiB, total 72 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** persistente e controlado por regras, RLS e gatilhos do CRM.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>gen_random_uuid()</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>escola_id</code> | <code>school_id</code> | <code>uuid</code> | não | <code>—</code> | FK → public.escolas.id; NOT NULL | Referência a public.escolas (id). | Identificador técnico |
| 3 | <code>territorio_comercial_id</code> | <code>territory_id</code> | <code>uuid</code> | não | <code>—</code> | FK → public.territorios_comerciais.id; NOT NULL | Referência a public.territorios_comerciais (id). | Identificador técnico |
| 4 | <code>consultor_id</code> | <code>consultant_id</code> | <code>uuid</code> | não | <code>—</code> | FK → public.consultores.id; NOT NULL | Referência a public.consultores (id). | Identificador técnico |
| 5 | <code>inicio_vigencia</code> | <code>valid_from</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Início inclusivo do período de vigência. | Operacional |
| 6 | <code>fim_vigencia</code> | <code>valid_to</code> | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Fim exclusivo ou opcional do período de vigência. | Operacional |
| 7 | <code>motivo</code> | <code>reason</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Motivo armazenado por public.vinculos_comerciais_escolas. | Operacional |
| 8 | <code>origem</code> | <code>source</code> | <code>text; collation default</code> | não | <code>'crm'::text</code> | NOT NULL | Origem armazenado por public.vinculos_comerciais_escolas. | Operacional |
| 9 | <code>criado_em</code> | <code>created_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC de criação do registro. | Operacional |
| 10 | <code>criado_por</code> | <code>created_by</code> | <code>uuid</code> | sim | <code>auth.uid()</code> | FK → public.perfis_usuarios.id | Referência a public.perfis_usuarios (id). | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_estrangeira_vinculos_comerciais_escolas_consultor_id</code> | FOREIGN KEY | consultor_id | <code>FOREIGN KEY (consultor_id) REFERENCES consultores(id)</code> | sim | não |
| <code>chave_estrangeira_vinculos_comerciais_escolas_criado_por</code> | FOREIGN KEY | criado_por | <code>FOREIGN KEY (criado_por) REFERENCES perfis_usuarios(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_vinculos_comerciais_escolas_escola_id</code> | FOREIGN KEY | escola_id | <code>FOREIGN KEY (escola_id) REFERENCES escolas(id)</code> | sim | não |
| <code>chave_estrangeira_vinculos_comerciais_escolas_territorio_e02c7e</code> | FOREIGN KEY | territorio_comercial_id | <code>FOREIGN KEY (territorio_comercial_id) REFERENCES territorios_comerciais(id)</code> | sim | não |
| <code>chave_primaria_vinculos_comerciais_escolas</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>sem_sobreposicao_vinculos_comerciais_escolas_escola_id</code> | EXCLUDE | escola_id | <code>EXCLUDE USING gist (escola_id WITH =, tstzrange(inicio_vigencia, COALESCE(fim_vigencia, 'infinity'::timestamp with time zone), '[)'::text) WITH &amp;&amp;)</code> | sim | não |
| <code>validacao_vinculos_comerciais_escolas_fim_vigencia_inici_512d59</code> | CHECK | fim_vigencia, inicio_vigencia | <code>CHECK (fim_vigencia IS NULL OR fim_vigencia &gt; inicio_vigencia)</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 obrigatória:** <code>public.vinculos_comerciais_escolas(consultor_id)</code> → <code>public.consultores(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.
- **Saída — N:1 opcional:** <code>public.vinculos_comerciais_escolas(criado_por)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — N:1 obrigatória:** <code>public.vinculos_comerciais_escolas(escola_id)</code> → <code>public.escolas(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.
- **Saída — N:1 obrigatória:** <code>public.vinculos_comerciais_escolas(territorio_comercial_id)</code> → <code>public.territorios_comerciais(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_vinculos_comerciais_escolas</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_vinculos_comerciais_escolas ON public.vinculos_comerciais_escolas USING btree (id)</code> |
| <code>indice_vinculos_comerciais_escolas_consultor_id_escola_i_fbf384</code> | <code>btree</code> | normal | <code>(fim_vigencia IS NULL)</code> | <code>CREATE INDEX indice_vinculos_comerciais_escolas_consultor_id_escola_i_fbf384 ON public.vinculos_comerciais_escolas USING btree (consultor_id, escola_id) WHERE (fim_vigencia IS NULL)</code> |
| <code>indice_vinculos_comerciais_escolas_territorio_comercial__d731a0</code> | <code>btree</code> | normal | <code>(fim_vigencia IS NULL)</code> | <code>CREATE INDEX indice_vinculos_comerciais_escolas_territorio_comercial__d731a0 ON public.vinculos_comerciais_escolas USING btree (territorio_comercial_id, escola_id) WHERE (fim_vigencia IS NULL)</code> |
| <code>sem_sobreposicao_vinculos_comerciais_escolas_escola_id</code> | <code>gist</code> | exclusão | — | <code>CREATE INDEX sem_sobreposicao_vinculos_comerciais_escolas_escola_id ON public.vinculos_comerciais_escolas USING gist (escola_id, tstzrange(inicio_vigencia, COALESCE(fim_vigencia, 'infinity'::timestamp with time zone), '[)'::text))</code> |

#### Segurança por linha e privilégios

| Política | Modo | Operação | Papéis | USING | WITH CHECK |
|---|---|---|---|---|---|
| <code>politica_vinculos_comerciais_escolas_atualizacao_5959ac</code> | PERMISSIVE | <code>UPDATE</code> | authenticated | <code>(pode_acessar_escola(escola_id) OR possui_papel_acesso(ARRAY['regional_manager'::text, 'national_manager'::text, 'director'::text, 'admin'::text]))</code> | <code>(pode_acessar_escola(escola_id) OR possui_papel_acesso(ARRAY['regional_manager'::text, 'national_manager'::text, 'director'::text, 'admin'::text]))</code> |
| <code>politica_vinculos_comerciais_escolas_insercao_327a14</code> | PERMISSIVE | <code>INSERT</code> | authenticated | — | <code>(pode_acessar_escola(escola_id) OR (consultor_id = obter_consultor_atual_id()) OR possui_papel_acesso(ARRAY['regional_manager'::text, 'national_manager'::text, 'director'::text, 'admin'::text]))</code> |
| <code>politica_vinculos_comerciais_escolas_leitura_62078b</code> | PERMISSIVE | <code>SELECT</code> | authenticated | <code>pode_acessar_escola(escola_id)</code> | — |
- **Privilégios de tabela:** anon: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; authenticated: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

| Nome | Estado | Função | Definição |
|---|---|---|---|
| <code>gatilho_vinculos_comerciais_escolas_auditoria</code> | habilitado | <code>auditoria.registrar_alteracao</code> | <code>CREATE TRIGGER gatilho_vinculos_comerciais_escolas_auditoria AFTER INSERT OR DELETE OR UPDATE ON vinculos_comerciais_escolas FOR EACH ROW EXECUTE FUNCTION auditoria.registrar_alteracao()</code> |
| <code>gatilho_vinculos_comerciais_escolas_impedir_exclusao</code> | habilitado | <code>private.impedir_exclusao_comercial</code> | <code>CREATE TRIGGER gatilho_vinculos_comerciais_escolas_impedir_exclusao BEFORE DELETE ON vinculos_comerciais_escolas FOR EACH ROW EXECUTE FUNCTION private.impedir_exclusao_comercial()</code> |

<a id="tabela-public-enderecos_escolas"></a>
### <code>public.enderecos_escolas</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>public.school_addresses</code>.
- **Finalidade:** Endereços físicos das escolas, com indicação do endereço principal.
- **Colunas:** 21.
- **Linhas na fotografia:** 10.
- **Tamanho:** dados 8 KiB, índices 32 KiB, total 48 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** persistente e controlado por regras, RLS e gatilhos do CRM.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>gen_random_uuid()</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>escola_id</code> | <code>school_id</code> | <code>uuid</code> | não | <code>—</code> | FK → public.escolas.id; NOT NULL | Referência a public.escolas (id). | Identificador técnico |
| 3 | <code>tipo_endereco</code> | <code>address_type</code> | <code>text; collation default</code> | não | <code>'primary'::text</code> | NOT NULL | Tipo endereco armazenado por public.enderecos_escolas. | Dado pessoal |
| 4 | <code>cep</code> | <code>postal_code</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Cep armazenado por public.enderecos_escolas. | Dado pessoal |
| 5 | <code>uf</code> | <code>state_code</code> | <code>character(2); collation default</code> | sim | <code>—</code> | — | Uf armazenado por public.enderecos_escolas. | Operacional |
| 6 | <code>municipio</code> | <code>city</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Municipio armazenado por public.enderecos_escolas. | Operacional |
| 7 | <code>codigo_municipio</code> | <code>municipality_code</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Codigo municipio armazenado por public.enderecos_escolas. | Operacional |
| 8 | <code>logradouro</code> | <code>street</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Logradouro armazenado por public.enderecos_escolas. | Operacional |
| 9 | <code>numero_logradouro</code> | <code>street_number</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Numero logradouro armazenado por public.enderecos_escolas. | Operacional |
| 10 | <code>complemento</code> | <code>complement</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Complemento armazenado por public.enderecos_escolas. | Operacional |
| 11 | <code>bairro</code> | <code>neighborhood</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Bairro armazenado por public.enderecos_escolas. | Dado pessoal |
| 12 | <code>microrregiao</code> | <code>microregion</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Microrregiao armazenado por public.enderecos_escolas. | Operacional |
| 13 | <code>mesorregiao</code> | <code>mesoregion</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Mesorregiao armazenado por public.enderecos_escolas. | Operacional |
| 14 | <code>principal</code> | <code>is_primary</code> | <code>boolean</code> | não | <code>true</code> | NOT NULL | Indicador booleano de principal. | Operacional |
| 15 | <code>inicio_vigencia</code> | <code>valid_from</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Início inclusivo do período de vigência. | Operacional |
| 16 | <code>fim_vigencia</code> | <code>valid_to</code> | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Fim exclusivo ou opcional do período de vigência. | Operacional |
| 17 | <code>criado_em</code> | <code>created_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC de criação do registro. | Operacional |
| 18 | <code>atualizado_em</code> | <code>updated_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC da última alteração do registro. | Operacional |
| 19 | <code>criado_por</code> | <code>created_by</code> | <code>uuid</code> | sim | <code>auth.uid()</code> | FK → public.perfis_usuarios.id | Referência a public.perfis_usuarios (id). | Operacional |
| 20 | <code>atualizado_por</code> | <code>updated_by</code> | <code>uuid</code> | sim | <code>auth.uid()</code> | FK → public.perfis_usuarios.id | Referência a public.perfis_usuarios (id). | Operacional |
| 21 | <code>versao_registro</code> | <code>row_version</code> | <code>bigint</code> | não | <code>1</code> | NOT NULL | Contador usado para controle de concorrência e versionamento otimista. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_estrangeira_enderecos_escolas_atualizado_por</code> | FOREIGN KEY | atualizado_por | <code>FOREIGN KEY (atualizado_por) REFERENCES perfis_usuarios(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_enderecos_escolas_criado_por</code> | FOREIGN KEY | criado_por | <code>FOREIGN KEY (criado_por) REFERENCES perfis_usuarios(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_enderecos_escolas_escola_id</code> | FOREIGN KEY | escola_id | <code>FOREIGN KEY (escola_id) REFERENCES escolas(id)</code> | sim | não |
| <code>chave_primaria_enderecos_escolas</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>validacao_enderecos_escolas_fim_vigencia_inicio_vigencia_cdb6c6</code> | CHECK | fim_vigencia, inicio_vigencia | <code>CHECK (fim_vigencia IS NULL OR fim_vigencia &gt; inicio_vigencia)</code> | sim | não |
| <code>validacao_enderecos_escolas_tipo_endereco_a20ac4</code> | CHECK | tipo_endereco | <code>CHECK (tipo_endereco = ANY (ARRAY['primary'::text, 'billing'::text, 'shipping'::text, 'other'::text]))</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 opcional:** <code>public.enderecos_escolas(atualizado_por)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — N:1 opcional:** <code>public.enderecos_escolas(criado_por)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — N:1 obrigatória:** <code>public.enderecos_escolas(escola_id)</code> → <code>public.escolas(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_enderecos_escolas</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_enderecos_escolas ON public.enderecos_escolas USING btree (id)</code> |
| <code>indice_unico_enderecos_escolas_escola_id_5a6c8e</code> | <code>btree</code> | único | <code>(principal AND (fim_vigencia IS NULL))</code> | <code>CREATE UNIQUE INDEX indice_unico_enderecos_escolas_escola_id_5a6c8e ON public.enderecos_escolas USING btree (escola_id) WHERE (principal AND (fim_vigencia IS NULL))</code> |

#### Segurança por linha e privilégios

| Política | Modo | Operação | Papéis | USING | WITH CHECK |
|---|---|---|---|---|---|
| <code>politica_enderecos_escolas_atualizacao_99c1cc</code> | PERMISSIVE | <code>UPDATE</code> | authenticated | <code>pode_acessar_escola(escola_id)</code> | <code>pode_acessar_escola(escola_id)</code> |
| <code>politica_enderecos_escolas_insercao_43530f</code> | PERMISSIVE | <code>INSERT</code> | authenticated | — | <code>pode_acessar_escola(escola_id)</code> |
| <code>politica_enderecos_escolas_leitura_211f10</code> | PERMISSIVE | <code>SELECT</code> | authenticated | <code>pode_acessar_escola(escola_id)</code> | — |
- **Privilégios de tabela:** anon: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; authenticated: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

| Nome | Estado | Função | Definição |
|---|---|---|---|
| <code>gatilho_enderecos_escolas_atualizar_metadados</code> | habilitado | <code>private.atualizar_registro</code> | <code>CREATE TRIGGER gatilho_enderecos_escolas_atualizar_metadados BEFORE UPDATE ON enderecos_escolas FOR EACH ROW EXECUTE FUNCTION private.atualizar_registro()</code> |
| <code>gatilho_enderecos_escolas_auditoria</code> | habilitado | <code>auditoria.registrar_alteracao</code> | <code>CREATE TRIGGER gatilho_enderecos_escolas_auditoria AFTER INSERT OR DELETE OR UPDATE ON enderecos_escolas FOR EACH ROW EXECUTE FUNCTION auditoria.registrar_alteracao()</code> |
| <code>gatilho_enderecos_escolas_impedir_exclusao</code> | habilitado | <code>private.impedir_exclusao_comercial</code> | <code>CREATE TRIGGER gatilho_enderecos_escolas_impedir_exclusao BEFORE DELETE ON enderecos_escolas FOR EACH ROW EXECUTE FUNCTION private.impedir_exclusao_comercial()</code> |

<a id="tabela-public-contatos"></a>
### <code>public.contatos</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>public.contacts</code>.
- **Finalidade:** Pessoas de contato relacionadas às escolas e oportunidades.
- **Colunas:** 11.
- **Linhas na fotografia:** 10.
- **Tamanho:** dados 8 KiB, índices 56 KiB, total 72 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** persistente e controlado por regras, RLS e gatilhos do CRM.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>gen_random_uuid()</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>nome_completo</code> | <code>full_name</code> | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Nome completo armazenado por public.contatos. | Dado pessoal |
| 3 | <code>cargo</code> | <code>job_title</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Cargo armazenado por public.contatos. | Operacional |
| 4 | <code>email</code> | — | <code>text; collation default</code> | sim | <code>—</code> | — | Email armazenado por public.contatos. | Dado pessoal |
| 5 | <code>telefone</code> | <code>phone</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Telefone armazenado por public.contatos. | Dado pessoal |
| 6 | <code>arquivado_em</code> | <code>archived_at</code> | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Data e hora em que o registro foi arquivado logicamente. | Operacional |
| 7 | <code>criado_em</code> | <code>created_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC de criação do registro. | Operacional |
| 8 | <code>atualizado_em</code> | <code>updated_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC da última alteração do registro. | Operacional |
| 9 | <code>criado_por</code> | <code>created_by</code> | <code>uuid</code> | sim | <code>auth.uid()</code> | FK → public.perfis_usuarios.id | Referência a public.perfis_usuarios (id). | Operacional |
| 10 | <code>atualizado_por</code> | <code>updated_by</code> | <code>uuid</code> | sim | <code>auth.uid()</code> | FK → public.perfis_usuarios.id | Referência a public.perfis_usuarios (id). | Operacional |
| 11 | <code>versao_registro</code> | <code>row_version</code> | <code>bigint</code> | não | <code>1</code> | NOT NULL | Contador usado para controle de concorrência e versionamento otimista. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_estrangeira_contatos_atualizado_por</code> | FOREIGN KEY | atualizado_por | <code>FOREIGN KEY (atualizado_por) REFERENCES perfis_usuarios(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_contatos_criado_por</code> | FOREIGN KEY | criado_por | <code>FOREIGN KEY (criado_por) REFERENCES perfis_usuarios(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_primaria_contatos</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>validacao_contatos_email_f5d91d</code> | CHECK | email | <code>CHECK (email IS NULL OR email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'::text)</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 opcional:** <code>public.contatos(atualizado_por)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — N:1 opcional:** <code>public.contatos(criado_por)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Entrada:** <code>public.contratos(contato_signatario_id)</code> referencia <code>public.contatos(id)</code> pela constraint <code>chave_estrangeira_contratos_contato_signatario_id</code>.
- **Entrada:** <code>public.vinculos_escolas_contatos(contato_id)</code> referencia <code>public.contatos(id)</code> pela constraint <code>chave_estrangeira_vinculos_escolas_contatos_contato_id</code>.
- **Entrada:** <code>public.vinculos_oportunidades_contatos(contato_id)</code> referencia <code>public.contatos(id)</code> pela constraint <code>chave_estrangeira_vinculos_oportunidades_contatos_contato_id</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_contatos</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_contatos ON public.contatos USING btree (id)</code> |
| <code>indice_contatos_expressao_348801</code> | <code>btree</code> | normal | <code>(email IS NOT NULL)</code> | <code>CREATE INDEX indice_contatos_expressao_348801 ON public.contatos USING btree (lower(email)) WHERE (email IS NOT NULL)</code> |
| <code>indice_contatos_nome_completo_16b297</code> | <code>gin</code> | normal | — | <code>CREATE INDEX indice_contatos_nome_completo_16b297 ON public.contatos USING gin (nome_completo extensions.gin_trgm_ops)</code> |

#### Segurança por linha e privilégios

| Política | Modo | Operação | Papéis | USING | WITH CHECK |
|---|---|---|---|---|---|
| <code>politica_contatos_atualizacao_7545df</code> | PERMISSIVE | <code>UPDATE</code> | authenticated | <code>((criado_por = auth.uid()) OR possui_papel_acesso(ARRAY['regional_manager'::text, 'national_manager'::text, 'director'::text, 'admin'::text]))</code> | <code>((criado_por = auth.uid()) OR possui_papel_acesso(ARRAY['regional_manager'::text, 'national_manager'::text, 'director'::text, 'admin'::text]))</code> |
| <code>politica_contatos_insercao_e11b21</code> | PERMISSIVE | <code>INSERT</code> | authenticated | — | <code>(auth.uid() IS NOT NULL)</code> |
| <code>politica_contatos_leitura_4d2b2d</code> | PERMISSIVE | <code>SELECT</code> | authenticated | <code>((criado_por = auth.uid()) OR possui_papel_acesso(ARRAY['national_manager'::text, 'director'::text, 'admin'::text]) OR (EXISTS ( SELECT 1    FROM vinculos_escolas_contatos sc   WHERE ((sc.contato_id = contatos.id) AND pode_acessar_escola(sc.escola_id)))) OR (EXISTS ( SELECT 1    FROM vinculos_oportunidades_contatos oc   WHERE ((oc.contato_id = contatos.id) AND pode_acessar_oportunidade(oc.oportunidade_id)))))</code> | — |
- **Privilégios de tabela:** anon: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; authenticated: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

| Nome | Estado | Função | Definição |
|---|---|---|---|
| <code>gatilho_contatos_atualizar_metadados</code> | habilitado | <code>private.atualizar_registro</code> | <code>CREATE TRIGGER gatilho_contatos_atualizar_metadados BEFORE UPDATE ON contatos FOR EACH ROW EXECUTE FUNCTION private.atualizar_registro()</code> |
| <code>gatilho_contatos_auditoria</code> | habilitado | <code>auditoria.registrar_alteracao</code> | <code>CREATE TRIGGER gatilho_contatos_auditoria AFTER INSERT OR DELETE OR UPDATE ON contatos FOR EACH ROW EXECUTE FUNCTION auditoria.registrar_alteracao()</code> |
| <code>gatilho_contatos_impedir_exclusao</code> | habilitado | <code>private.impedir_exclusao_comercial</code> | <code>CREATE TRIGGER gatilho_contatos_impedir_exclusao BEFORE DELETE ON contatos FOR EACH ROW EXECUTE FUNCTION private.impedir_exclusao_comercial()</code> |

<a id="tabela-public-vinculos_escolas_contatos"></a>
### <code>public.vinculos_escolas_contatos</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>public.school_contacts</code>.
- **Finalidade:** Relacionamento temporal entre escolas e contatos, incluindo papel e contato principal.
- **Colunas:** 9.
- **Linhas na fotografia:** 10.
- **Tamanho:** dados 8 KiB, índices 40 KiB, total 56 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** persistente e controlado por regras, RLS e gatilhos do CRM.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>gen_random_uuid()</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>escola_id</code> | <code>school_id</code> | <code>uuid</code> | não | <code>—</code> | FK → public.escolas.id; NOT NULL | Referência a public.escolas (id). | Identificador técnico |
| 3 | <code>contato_id</code> | <code>contact_id</code> | <code>uuid</code> | não | <code>—</code> | FK → public.contatos.id; NOT NULL | Referência a public.contatos (id). | Identificador técnico |
| 4 | <code>papel_relacionamento</code> | <code>relationship_role</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Papel relacionamento armazenado por public.vinculos_escolas_contatos. | Operacional |
| 5 | <code>principal</code> | <code>is_primary</code> | <code>boolean</code> | não | <code>false</code> | NOT NULL | Indicador booleano de principal. | Operacional |
| 6 | <code>inicio_vigencia</code> | <code>valid_from</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Início inclusivo do período de vigência. | Operacional |
| 7 | <code>fim_vigencia</code> | <code>valid_to</code> | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Fim exclusivo ou opcional do período de vigência. | Operacional |
| 8 | <code>criado_em</code> | <code>created_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC de criação do registro. | Operacional |
| 9 | <code>criado_por</code> | <code>created_by</code> | <code>uuid</code> | sim | <code>auth.uid()</code> | FK → public.perfis_usuarios.id | Referência a public.perfis_usuarios (id). | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_estrangeira_vinculos_escolas_contatos_contato_id</code> | FOREIGN KEY | contato_id | <code>FOREIGN KEY (contato_id) REFERENCES contatos(id)</code> | sim | não |
| <code>chave_estrangeira_vinculos_escolas_contatos_criado_por</code> | FOREIGN KEY | criado_por | <code>FOREIGN KEY (criado_por) REFERENCES perfis_usuarios(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_vinculos_escolas_contatos_escola_id</code> | FOREIGN KEY | escola_id | <code>FOREIGN KEY (escola_id) REFERENCES escolas(id)</code> | sim | não |
| <code>chave_primaria_vinculos_escolas_contatos</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>sem_sobreposicao_vinculos_escolas_contatos_escola_id_contato_id</code> | EXCLUDE | escola_id, contato_id | <code>EXCLUDE USING gist (escola_id WITH =, contato_id WITH =, tstzrange(inicio_vigencia, COALESCE(fim_vigencia, 'infinity'::timestamp with time zone), '[)'::text) WITH &amp;&amp;)</code> | sim | não |
| <code>validacao_vinculos_escolas_contatos_fim_vigencia_inicio__01f5fd</code> | CHECK | fim_vigencia, inicio_vigencia | <code>CHECK (fim_vigencia IS NULL OR fim_vigencia &gt; inicio_vigencia)</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 obrigatória:** <code>public.vinculos_escolas_contatos(contato_id)</code> → <code>public.contatos(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.
- **Saída — N:1 opcional:** <code>public.vinculos_escolas_contatos(criado_por)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — N:1 obrigatória:** <code>public.vinculos_escolas_contatos(escola_id)</code> → <code>public.escolas(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_vinculos_escolas_contatos</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_vinculos_escolas_contatos ON public.vinculos_escolas_contatos USING btree (id)</code> |
| <code>indice_unico_vinculos_escolas_contatos_escola_id_abc8e9</code> | <code>btree</code> | único | <code>(principal AND (fim_vigencia IS NULL))</code> | <code>CREATE UNIQUE INDEX indice_unico_vinculos_escolas_contatos_escola_id_abc8e9 ON public.vinculos_escolas_contatos USING btree (escola_id) WHERE (principal AND (fim_vigencia IS NULL))</code> |
| <code>sem_sobreposicao_vinculos_escolas_contatos_escola_id_contato_id</code> | <code>gist</code> | exclusão | — | <code>CREATE INDEX sem_sobreposicao_vinculos_escolas_contatos_escola_id_contato_id ON public.vinculos_escolas_contatos USING gist (escola_id, contato_id, tstzrange(inicio_vigencia, COALESCE(fim_vigencia, 'infinity'::timestamp with time zone), '[)'::text))</code> |

#### Segurança por linha e privilégios

| Política | Modo | Operação | Papéis | USING | WITH CHECK |
|---|---|---|---|---|---|
| <code>politica_vinculos_escolas_contatos_atualizacao_cb44a8</code> | PERMISSIVE | <code>UPDATE</code> | authenticated | <code>pode_acessar_escola(escola_id)</code> | <code>pode_acessar_escola(escola_id)</code> |
| <code>politica_vinculos_escolas_contatos_insercao_04f106</code> | PERMISSIVE | <code>INSERT</code> | authenticated | — | <code>pode_acessar_escola(escola_id)</code> |
| <code>politica_vinculos_escolas_contatos_leitura_074abd</code> | PERMISSIVE | <code>SELECT</code> | authenticated | <code>pode_acessar_escola(escola_id)</code> | — |
- **Privilégios de tabela:** anon: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; authenticated: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

| Nome | Estado | Função | Definição |
|---|---|---|---|
| <code>gatilho_vinculos_escolas_contatos_auditoria</code> | habilitado | <code>auditoria.registrar_alteracao</code> | <code>CREATE TRIGGER gatilho_vinculos_escolas_contatos_auditoria AFTER INSERT OR DELETE OR UPDATE ON vinculos_escolas_contatos FOR EACH ROW EXECUTE FUNCTION auditoria.registrar_alteracao()</code> |
| <code>gatilho_vinculos_escolas_contatos_impedir_exclusao</code> | habilitado | <code>private.impedir_exclusao_comercial</code> | <code>CREATE TRIGGER gatilho_vinculos_escolas_contatos_impedir_exclusao BEFORE DELETE ON vinculos_escolas_contatos FOR EACH ROW EXECUTE FUNCTION private.impedir_exclusao_comercial()</code> |

<a id="tabela-public-segmentos_ensino"></a>
### <code>public.segmentos_ensino</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>public.education_segments</code>.
- **Finalidade:** Catálogo ordenado dos segmentos de ensino usados em matrículas, produtos e simulações.
- **Colunas:** 5.
- **Linhas na fotografia:** 4.
- **Tamanho:** dados 8 KiB, índices 64 KiB, total 80 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** persistente e controlado por regras, RLS e gatilhos do CRM.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>gen_random_uuid()</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>codigo</code> | <code>code</code> | <code>text; collation default</code> | não | <code>—</code> | UNIQUE; NOT NULL | Código estável usado por regras, integrações e filtros. | Operacional |
| 3 | <code>nome</code> | <code>name</code> | <code>text; collation default</code> | não | <code>—</code> | UNIQUE; NOT NULL | Nome legível apresentado aos usuários. | Operacional |
| 4 | <code>ordem_exibicao</code> | <code>display_order</code> | <code>smallint</code> | não | <code>—</code> | UNIQUE; NOT NULL | Ordem exibicao armazenado por public.segmentos_ensino. | Operacional |
| 5 | <code>situacao</code> | <code>status</code> | <code>text; collation default</code> | não | <code>'active'::text</code> | NOT NULL | Situação atual do registro dentro de seu ciclo de vida. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_primaria_segmentos_ensino</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>chave_unica_segmentos_ensino_codigo</code> | UNIQUE | codigo | <code>UNIQUE (codigo)</code> | sim | não |
| <code>chave_unica_segmentos_ensino_nome</code> | UNIQUE | nome | <code>UNIQUE (nome)</code> | sim | não |
| <code>chave_unica_segmentos_ensino_ordem_exibicao</code> | UNIQUE | ordem_exibicao | <code>UNIQUE (ordem_exibicao)</code> | sim | não |
| <code>validacao_segmentos_ensino_situacao_0dc5e4</code> | CHECK | situacao | <code>CHECK (situacao = ANY (ARRAY['active'::text, 'inactive'::text]))</code> | sim | não |

#### Relacionamentos

- **Entrada:** <code>public.historico_matriculas_escolas(segmento_ensino_id)</code> referencia <code>public.segmentos_ensino(id)</code> pela constraint <code>chave_estrangeira_historico_matriculas_escolas_segmento__1c19c7</code>.
- **Entrada:** <code>public.linhas_matriz_core(segmento_ensino_id)</code> referencia <code>public.segmentos_ensino(id)</code> pela constraint <code>chave_estrangeira_linhas_matriz_core_segmento_ensino_id</code>.
- **Entrada:** <code>public.segmentos_elegiveis_produtos(segmento_ensino_id)</code> referencia <code>public.segmentos_ensino(id)</code> pela constraint <code>chave_estrangeira_segmentos_elegiveis_produtos_segmento__44107f</code>.
- **Entrada:** <code>public.series_ensino_simulacoes(segmento_ensino_id)</code> referencia <code>public.segmentos_ensino(id)</code> pela constraint <code>chave_estrangeira_series_ensino_simulacoes_segmento_ensino_id</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_segmentos_ensino</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_segmentos_ensino ON public.segmentos_ensino USING btree (id)</code> |
| <code>chave_unica_segmentos_ensino_codigo</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX chave_unica_segmentos_ensino_codigo ON public.segmentos_ensino USING btree (codigo)</code> |
| <code>chave_unica_segmentos_ensino_nome</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX chave_unica_segmentos_ensino_nome ON public.segmentos_ensino USING btree (nome)</code> |
| <code>chave_unica_segmentos_ensino_ordem_exibicao</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX chave_unica_segmentos_ensino_ordem_exibicao ON public.segmentos_ensino USING btree (ordem_exibicao)</code> |

#### Segurança por linha e privilégios

| Política | Modo | Operação | Papéis | USING | WITH CHECK |
|---|---|---|---|---|---|
| <code>politica_segmentos_ensino_atualizacao_97ccd0</code> | PERMISSIVE | <code>UPDATE</code> | authenticated | <code>pode_gerenciar_dados_mestres()</code> | <code>pode_gerenciar_dados_mestres()</code> |
| <code>politica_segmentos_ensino_insercao_e18647</code> | PERMISSIVE | <code>INSERT</code> | authenticated | — | <code>pode_gerenciar_dados_mestres()</code> |
| <code>politica_segmentos_ensino_leitura_9a16b4</code> | PERMISSIVE | <code>SELECT</code> | authenticated | <code>true</code> | — |
- **Privilégios de tabela:** anon: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; authenticated: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

Nenhum gatilho não interno.

<a id="tabela-public-historico_matriculas_escolas"></a>
### <code>public.historico_matriculas_escolas</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>public.school_enrollment_snapshots</code>.
- **Finalidade:** Fotografias anuais da quantidade de alunos por escola, segmento e série.
- **Colunas:** 10.
- **Linhas na fotografia:** 40.
- **Tamanho:** dados 8 KiB, índices 32 KiB, total 48 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** histórico/append-only ou protegido contra mutação.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>gen_random_uuid()</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>escola_id</code> | <code>school_id</code> | <code>uuid</code> | não | <code>—</code> | FK → public.escolas.id; NOT NULL | Referência a public.escolas (id). | Identificador técnico |
| 3 | <code>ano_letivo</code> | <code>academic_year</code> | <code>smallint</code> | não | <code>—</code> | NOT NULL | Ano letivo armazenado por public.historico_matriculas_escolas. | Operacional |
| 4 | <code>segmento_ensino_id</code> | <code>segment_id</code> | <code>uuid</code> | não | <code>—</code> | FK → public.segmentos_ensino.id; NOT NULL | Referência a public.segmentos_ensino (id). | Identificador técnico |
| 5 | <code>serie</code> | <code>grade</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Serie armazenado por public.historico_matriculas_escolas. | Operacional |
| 6 | <code>quantidade_alunos</code> | <code>student_count</code> | <code>integer</code> | não | <code>—</code> | NOT NULL | Quantidade de alunos. | Operacional |
| 7 | <code>medido_em</code> | <code>measured_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora referente a medido. | Operacional |
| 8 | <code>origem</code> | <code>source</code> | <code>text; collation default</code> | não | <code>'crm'::text</code> | NOT NULL | Origem armazenado por public.historico_matriculas_escolas. | Operacional |
| 9 | <code>criado_em</code> | <code>created_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC de criação do registro. | Operacional |
| 10 | <code>criado_por</code> | <code>created_by</code> | <code>uuid</code> | sim | <code>auth.uid()</code> | FK → public.perfis_usuarios.id | Referência a public.perfis_usuarios (id). | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_estrangeira_historico_matriculas_escolas_criado_por</code> | FOREIGN KEY | criado_por | <code>FOREIGN KEY (criado_por) REFERENCES perfis_usuarios(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_historico_matriculas_escolas_escola_id</code> | FOREIGN KEY | escola_id | <code>FOREIGN KEY (escola_id) REFERENCES escolas(id)</code> | sim | não |
| <code>chave_estrangeira_historico_matriculas_escolas_segmento__1c19c7</code> | FOREIGN KEY | segmento_ensino_id | <code>FOREIGN KEY (segmento_ensino_id) REFERENCES segmentos_ensino(id)</code> | sim | não |
| <code>chave_primaria_historico_matriculas_escolas</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>validacao_historico_matriculas_escolas_ano_letivo_f47189</code> | CHECK | ano_letivo | <code>CHECK (ano_letivo &gt;= 2000 AND ano_letivo &lt;= 2200)</code> | sim | não |
| <code>validacao_historico_matriculas_escolas_quantidade_alunos_ca5d9d</code> | CHECK | quantidade_alunos | <code>CHECK (quantidade_alunos &gt;= 0)</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 opcional:** <code>public.historico_matriculas_escolas(criado_por)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — N:1 obrigatória:** <code>public.historico_matriculas_escolas(escola_id)</code> → <code>public.escolas(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.
- **Saída — N:1 obrigatória:** <code>public.historico_matriculas_escolas(segmento_ensino_id)</code> → <code>public.segmentos_ensino(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_historico_matriculas_escolas</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_historico_matriculas_escolas ON public.historico_matriculas_escolas USING btree (id)</code> |
| <code>indice_unico_historico_matriculas_escolas_escola_id_ano__2f1ebc</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX indice_unico_historico_matriculas_escolas_escola_id_ano__2f1ebc ON public.historico_matriculas_escolas USING btree (escola_id, ano_letivo, segmento_ensino_id, COALESCE(serie, ''::text))</code> |

#### Segurança por linha e privilégios

| Política | Modo | Operação | Papéis | USING | WITH CHECK |
|---|---|---|---|---|---|
| <code>politica_historico_matriculas_escolas_atualizacao_c32a8b</code> | PERMISSIVE | <code>UPDATE</code> | authenticated | <code>pode_acessar_escola(escola_id)</code> | <code>pode_acessar_escola(escola_id)</code> |
| <code>politica_historico_matriculas_escolas_insercao_ba537b</code> | PERMISSIVE | <code>INSERT</code> | authenticated | — | <code>pode_acessar_escola(escola_id)</code> |
| <code>politica_historico_matriculas_escolas_leitura_d09ecd</code> | PERMISSIVE | <code>SELECT</code> | authenticated | <code>pode_acessar_escola(escola_id)</code> | — |
- **Privilégios de tabela:** anon: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; authenticated: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

| Nome | Estado | Função | Definição |
|---|---|---|---|
| <code>gatilho_historico_matriculas_escolas_auditoria</code> | habilitado | <code>auditoria.registrar_alteracao</code> | <code>CREATE TRIGGER gatilho_historico_matriculas_escolas_auditoria AFTER INSERT OR DELETE OR UPDATE ON historico_matriculas_escolas FOR EACH ROW EXECUTE FUNCTION auditoria.registrar_alteracao()</code> |
| <code>gatilho_historico_matriculas_escolas_impedir_exclusao</code> | habilitado | <code>private.impedir_exclusao_comercial</code> | <code>CREATE TRIGGER gatilho_historico_matriculas_escolas_impedir_exclusao BEFORE DELETE ON historico_matriculas_escolas FOR EACH ROW EXECUTE FUNCTION private.impedir_exclusao_comercial()</code> |

<a id="tabela-public-perfis_comerciais_escolas"></a>
### <code>public.perfis_comerciais_escolas</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>public.school_commercial_profiles</code>.
- **Finalidade:** Características, scores, potencial, estratégia, riscos e classificação comercial da escola.
- **Colunas:** 32.
- **Linhas na fotografia:** 10.
- **Tamanho:** dados 8 KiB, índices 16 KiB, total 32 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** persistente e controlado por regras, RLS e gatilhos do CRM.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>escola_id</code> | <code>school_id</code> | <code>uuid</code> | não | <code>—</code> | PK; FK → public.escolas.id; NOT NULL | Referência a public.escolas (id). | Identificador técnico |
| 2 | <code>classificacao</code> | <code>classification</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Classificacao armazenado por public.perfis_comerciais_escolas. | Operacional |
| 3 | <code>faixa_alunos</code> | <code>student_range</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Faixa alunos armazenado por public.perfis_comerciais_escolas. | Operacional |
| 4 | <code>pontuacao_comercial</code> | <code>commercial_score</code> | <code>smallint</code> | sim | <code>—</code> | — | Pontuacao comercial armazenado por public.perfis_comerciais_escolas. | Operacional |
| 5 | <code>pontuacao_total</code> | <code>total_score</code> | <code>smallint</code> | sim | <code>—</code> | — | Pontuacao total armazenado por public.perfis_comerciais_escolas. | Operacional |
| 6 | <code>potencial</code> | <code>potential</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Potencial armazenado por public.perfis_comerciais_escolas. | Operacional |
| 7 | <code>provincia</code> | <code>province</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Provincia armazenado por public.perfis_comerciais_escolas. | Operacional |
| 8 | <code>confissao</code> | <code>confession</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Confissao armazenado por public.perfis_comerciais_escolas. | Operacional |
| 9 | <code>pertence_rede</code> | <code>is_network</code> | <code>boolean</code> | sim | <code>—</code> | — | Pertence rede armazenado por public.perfis_comerciais_escolas. | Operacional |
| 10 | <code>nec</code> | — | <code>boolean</code> | sim | <code>—</code> | — | Nec armazenado por public.perfis_comerciais_escolas. | Operacional |
| 11 | <code>classe_matriz</code> | <code>matrix_class</code> | <code>character(1); collation default</code> | sim | <code>—</code> | — | Classe matriz armazenado por public.perfis_comerciais_escolas. | Operacional |
| 12 | <code>estrategia</code> | <code>strategy</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Estrategia armazenado por public.perfis_comerciais_escolas. | Operacional |
| 13 | <code>oportunidade_mapeada</code> | <code>mapped_opportunity</code> | <code>boolean</code> | sim | <code>—</code> | — | Oportunidade mapeada armazenado por public.perfis_comerciais_escolas. | Operacional |
| 14 | <code>abertura_ftd</code> | <code>ftd_opening</code> | <code>boolean</code> | sim | <code>—</code> | — | Abertura ftd armazenado por public.perfis_comerciais_escolas. | Operacional |
| 15 | <code>plano_acao_ia</code> | <code>ai_action_plan</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Plano acao ia armazenado por public.perfis_comerciais_escolas. | Operacional |
| 16 | <code>pontuacao_saude</code> | <code>health_score</code> | <code>smallint</code> | sim | <code>—</code> | — | Pontuacao saude armazenado por public.perfis_comerciais_escolas. | Operacional |
| 17 | <code>temperatura_relacionamento</code> | <code>relationship_temperature</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Temperatura relacionamento armazenado por public.perfis_comerciais_escolas. | Operacional |
| 18 | <code>sinal_risco</code> | <code>risk_signal</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Sinal risco armazenado por public.perfis_comerciais_escolas. | Operacional |
| 19 | <code>potencial_crescimento</code> | <code>growth_potential</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Potencial crescimento armazenado por public.perfis_comerciais_escolas. | Operacional |
| 20 | <code>conta_estrategica</code> | <code>is_key_account</code> | <code>boolean</code> | sim | <code>—</code> | — | Conta estrategica armazenado por public.perfis_comerciais_escolas. | Operacional |
| 21 | <code>tipo_carteira</code> | <code>portfolio_type</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Tipo carteira armazenado por public.perfis_comerciais_escolas. | Operacional |
| 22 | <code>receita_liquida_atual</code> | <code>current_net_revenue</code> | <code>numeric(14,2)</code> | sim | <code>—</code> | — | Receita liquida atual armazenado por public.perfis_comerciais_escolas. | Financeiro/comercial |
| 23 | <code>ativacao_sm_direto</code> | <code>sm_direct_activation</code> | <code>numeric(14,2)</code> | sim | <code>—</code> | — | Ativacao sm direto armazenado por public.perfis_comerciais_escolas. | Operacional |
| 24 | <code>experiencia_ecos</code> | <code>ecos_experience</code> | <code>boolean</code> | sim | <code>—</code> | — | Experiencia ecos armazenado por public.perfis_comerciais_escolas. | Operacional |
| 25 | <code>estande_bett</code> | <code>bett_stand</code> | <code>boolean</code> | sim | <code>—</code> | — | Estande bett armazenado por public.perfis_comerciais_escolas. | Operacional |
| 26 | <code>patrocinado_bett</code> | <code>bett_sponsored</code> | <code>boolean</code> | sim | <code>—</code> | — | Patrocinado bett armazenado por public.perfis_comerciais_escolas. | Operacional |
| 27 | <code>validacao_pendente</code> | <code>pending_validation</code> | <code>boolean</code> | não | <code>false</code> | NOT NULL | Validacao pendente armazenado por public.perfis_comerciais_escolas. | Operacional |
| 28 | <code>criado_em</code> | <code>created_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC de criação do registro. | Operacional |
| 29 | <code>atualizado_em</code> | <code>updated_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC da última alteração do registro. | Operacional |
| 30 | <code>criado_por</code> | <code>created_by</code> | <code>uuid</code> | sim | <code>auth.uid()</code> | FK → public.perfis_usuarios.id | Referência a public.perfis_usuarios (id). | Operacional |
| 31 | <code>atualizado_por</code> | <code>updated_by</code> | <code>uuid</code> | sim | <code>auth.uid()</code> | FK → public.perfis_usuarios.id | Referência a public.perfis_usuarios (id). | Operacional |
| 32 | <code>versao_registro</code> | <code>row_version</code> | <code>bigint</code> | não | <code>1</code> | NOT NULL | Contador usado para controle de concorrência e versionamento otimista. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_estrangeira_perfis_comerciais_escolas_atualizado_por</code> | FOREIGN KEY | atualizado_por | <code>FOREIGN KEY (atualizado_por) REFERENCES perfis_usuarios(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_perfis_comerciais_escolas_criado_por</code> | FOREIGN KEY | criado_por | <code>FOREIGN KEY (criado_por) REFERENCES perfis_usuarios(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_perfis_comerciais_escolas_escola_id</code> | FOREIGN KEY | escola_id | <code>FOREIGN KEY (escola_id) REFERENCES escolas(id)</code> | sim | não |
| <code>chave_primaria_perfis_comerciais_escolas</code> | PRIMARY KEY | escola_id | <code>PRIMARY KEY (escola_id)</code> | sim | não |
| <code>validacao_perfis_comerciais_escolas_ativacao_sm_direto_475407</code> | CHECK | ativacao_sm_direto | <code>CHECK (ativacao_sm_direto IS NULL OR ativacao_sm_direto &gt;= 0::numeric)</code> | sim | não |
| <code>validacao_perfis_comerciais_escolas_classe_matriz_bf4889</code> | CHECK | classe_matriz | <code>CHECK (classe_matriz IS NULL OR (classe_matriz = ANY (ARRAY['A'::bpchar, 'B'::bpchar, 'C'::bpchar, 'D'::bpchar, 'E'::bpchar])))</code> | sim | não |
| <code>validacao_perfis_comerciais_escolas_classificacao_84e4fe</code> | CHECK | classificacao | <code>CHECK (classificacao = ANY (ARRAY['premium'::text, 'intermediate'::text, 'popular'::text]))</code> | sim | não |
| <code>validacao_perfis_comerciais_escolas_confissao_250785</code> | CHECK | confissao | <code>CHECK (confissao IS NULL OR (confissao = ANY (ARRAY['catholic'::text, 'secular'::text])))</code> | sim | não |
| <code>validacao_perfis_comerciais_escolas_pontuacao_comercial_be990c</code> | CHECK | pontuacao_comercial | <code>CHECK (pontuacao_comercial &gt;= 0 AND pontuacao_comercial &lt;= 100)</code> | sim | não |
| <code>validacao_perfis_comerciais_escolas_pontuacao_saude_f95ad4</code> | CHECK | pontuacao_saude | <code>CHECK (pontuacao_saude &gt;= 0 AND pontuacao_saude &lt;= 100)</code> | sim | não |
| <code>validacao_perfis_comerciais_escolas_pontuacao_total_445103</code> | CHECK | pontuacao_total | <code>CHECK (pontuacao_total &gt;= 0 AND pontuacao_total &lt;= 100)</code> | sim | não |
| <code>validacao_perfis_comerciais_escolas_receita_liquida_atua_c6b421</code> | CHECK | receita_liquida_atual | <code>CHECK (receita_liquida_atual IS NULL OR receita_liquida_atual &gt;= 0::numeric)</code> | sim | não |
| <code>validacao_perfis_comerciais_escolas_tipo_carteira_c34258</code> | CHECK | tipo_carteira | <code>CHECK (tipo_carteira IS NULL OR (tipo_carteira = ANY (ARRAY['prospecting'::text, 'base'::text])))</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 opcional:** <code>public.perfis_comerciais_escolas(atualizado_por)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — N:1 opcional:** <code>public.perfis_comerciais_escolas(criado_por)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — 1:1 obrigatória:** <code>public.perfis_comerciais_escolas(escola_id)</code> → <code>public.escolas(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_perfis_comerciais_escolas</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_perfis_comerciais_escolas ON public.perfis_comerciais_escolas USING btree (escola_id)</code> |

#### Segurança por linha e privilégios

| Política | Modo | Operação | Papéis | USING | WITH CHECK |
|---|---|---|---|---|---|
| <code>politica_perfis_comerciais_escolas_atualizacao_ddbaf0</code> | PERMISSIVE | <code>UPDATE</code> | authenticated | <code>pode_acessar_escola(escola_id)</code> | <code>pode_acessar_escola(escola_id)</code> |
| <code>politica_perfis_comerciais_escolas_insercao_b35eef</code> | PERMISSIVE | <code>INSERT</code> | authenticated | — | <code>pode_acessar_escola(escola_id)</code> |
| <code>politica_perfis_comerciais_escolas_leitura_a4bacd</code> | PERMISSIVE | <code>SELECT</code> | authenticated | <code>pode_acessar_escola(escola_id)</code> | — |
- **Privilégios de tabela:** anon: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; authenticated: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

| Nome | Estado | Função | Definição |
|---|---|---|---|
| <code>gatilho_perfis_comerciais_escolas_atualizar_metadados</code> | habilitado | <code>private.atualizar_registro</code> | <code>CREATE TRIGGER gatilho_perfis_comerciais_escolas_atualizar_metadados BEFORE UPDATE ON perfis_comerciais_escolas FOR EACH ROW EXECUTE FUNCTION private.atualizar_registro()</code> |
| <code>gatilho_perfis_comerciais_escolas_auditoria</code> | habilitado | <code>auditoria.registrar_alteracao</code> | <code>CREATE TRIGGER gatilho_perfis_comerciais_escolas_auditoria AFTER INSERT OR DELETE OR UPDATE ON perfis_comerciais_escolas FOR EACH ROW EXECUTE FUNCTION auditoria.registrar_alteracao()</code> |
| <code>gatilho_perfis_comerciais_escolas_impedir_exclusao</code> | habilitado | <code>private.impedir_exclusao_comercial</code> | <code>CREATE TRIGGER gatilho_perfis_comerciais_escolas_impedir_exclusao BEFORE DELETE ON perfis_comerciais_escolas FOR EACH ROW EXECUTE FUNCTION private.impedir_exclusao_comercial()</code> |

<a id="tabela-public-produtos"></a>
### <code>public.produtos</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>public.products</code>.
- **Finalidade:** Catálogo mestre de produtos comercializados pela SM Educação.
- **Colunas:** 14.
- **Linhas na fotografia:** 16.
- **Tamanho:** dados 8 KiB, índices 56 KiB, total 72 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** persistente e controlado por regras, RLS e gatilhos do CRM.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>gen_random_uuid()</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>codigo</code> | <code>code</code> | <code>text; collation default</code> | não | <code>—</code> | UNIQUE; NOT NULL | Código estável usado por regras, integrações e filtros. | Operacional |
| 3 | <code>nome</code> | <code>name</code> | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Nome legível apresentado aos usuários. | Operacional |
| 4 | <code>categoria</code> | <code>category</code> | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Categoria armazenado por public.produtos. | Operacional |
| 5 | <code>subcategoria</code> | <code>subcategory</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Subcategoria armazenado por public.produtos. | Operacional |
| 6 | <code>linha_produto</code> | <code>product_line</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Linha produto armazenado por public.produtos. | Operacional |
| 7 | <code>descricao</code> | <code>description</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Descrição textual complementar. | Operacional |
| 8 | <code>situacao</code> | <code>status</code> | <code>text; collation default</code> | não | <code>'active'::text</code> | NOT NULL | Situação atual do registro dentro de seu ciclo de vida. | Operacional |
| 9 | <code>arquivado_em</code> | <code>archived_at</code> | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Data e hora em que o registro foi arquivado logicamente. | Operacional |
| 10 | <code>criado_em</code> | <code>created_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC de criação do registro. | Operacional |
| 11 | <code>atualizado_em</code> | <code>updated_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC da última alteração do registro. | Operacional |
| 12 | <code>criado_por</code> | <code>created_by</code> | <code>uuid</code> | sim | <code>auth.uid()</code> | FK → public.perfis_usuarios.id | Referência a public.perfis_usuarios (id). | Operacional |
| 13 | <code>atualizado_por</code> | <code>updated_by</code> | <code>uuid</code> | sim | <code>auth.uid()</code> | FK → public.perfis_usuarios.id | Referência a public.perfis_usuarios (id). | Operacional |
| 14 | <code>versao_registro</code> | <code>row_version</code> | <code>bigint</code> | não | <code>1</code> | NOT NULL | Contador usado para controle de concorrência e versionamento otimista. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_estrangeira_produtos_atualizado_por</code> | FOREIGN KEY | atualizado_por | <code>FOREIGN KEY (atualizado_por) REFERENCES perfis_usuarios(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_produtos_criado_por</code> | FOREIGN KEY | criado_por | <code>FOREIGN KEY (criado_por) REFERENCES perfis_usuarios(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_primaria_produtos</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>chave_unica_produtos_codigo</code> | UNIQUE | codigo | <code>UNIQUE (codigo)</code> | sim | não |
| <code>validacao_produtos_categoria_8a7a32</code> | CHECK | categoria | <code>CHECK (categoria = ANY (ARRAY['core'::text, 'complementary'::text]))</code> | sim | não |
| <code>validacao_produtos_situacao_1c8327</code> | CHECK | situacao | <code>CHECK (situacao = ANY (ARRAY['active'::text, 'inactive'::text]))</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 opcional:** <code>public.produtos(atualizado_por)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — N:1 opcional:** <code>public.produtos(criado_por)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Entrada:** <code>public.adocoes_produtos_escolas(produto_id)</code> referencia <code>public.produtos(id)</code> pela constraint <code>chave_estrangeira_adocoes_produtos_escolas_produto_id</code>.
- **Entrada:** <code>public.condicoes_comerciais_produtos(produto_id)</code> referencia <code>public.produtos(id)</code> pela constraint <code>chave_estrangeira_condicoes_comerciais_produtos_produto_id</code>.
- **Entrada:** <code>public.itens_contratos(produto_id)</code> referencia <code>public.produtos(id)</code> pela constraint <code>chave_estrangeira_itens_contratos_produto_id</code>.
- **Entrada:** <code>public.itens_propostas(produto_id)</code> referencia <code>public.produtos(id)</code> pela constraint <code>chave_estrangeira_itens_propostas_produto_id</code>.
- **Entrada:** <code>public.linhas_matriz_core(produto_core_id)</code> referencia <code>public.produtos(id)</code> pela constraint <code>chave_estrangeira_linhas_matriz_core_produto_core_id</code>.
- **Entrada:** <code>public.produtos_series_simulacoes(produto_id)</code> referencia <code>public.produtos(id)</code> pela constraint <code>chave_estrangeira_produtos_series_simulacoes_produto_id</code>.
- **Entrada:** <code>public.segmentos_elegiveis_produtos(produto_id)</code> referencia <code>public.produtos(id)</code> pela constraint <code>chave_estrangeira_segmentos_elegiveis_produtos_produto_id</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_produtos</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_produtos ON public.produtos USING btree (id)</code> |
| <code>chave_unica_produtos_codigo</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX chave_unica_produtos_codigo ON public.produtos USING btree (codigo)</code> |
| <code>indice_produtos_nome_13b4aa</code> | <code>gin</code> | normal | — | <code>CREATE INDEX indice_produtos_nome_13b4aa ON public.produtos USING gin (nome extensions.gin_trgm_ops)</code> |

#### Segurança por linha e privilégios

| Política | Modo | Operação | Papéis | USING | WITH CHECK |
|---|---|---|---|---|---|
| <code>politica_produtos_atualizacao_190be9</code> | PERMISSIVE | <code>UPDATE</code> | authenticated | <code>pode_gerenciar_dados_mestres()</code> | <code>pode_gerenciar_dados_mestres()</code> |
| <code>politica_produtos_insercao_a949de</code> | PERMISSIVE | <code>INSERT</code> | authenticated | — | <code>pode_gerenciar_dados_mestres()</code> |
| <code>politica_produtos_leitura_d58d3f</code> | PERMISSIVE | <code>SELECT</code> | authenticated | <code>true</code> | — |
- **Privilégios de tabela:** anon: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; authenticated: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

| Nome | Estado | Função | Definição |
|---|---|---|---|
| <code>gatilho_produtos_atualizar_metadados</code> | habilitado | <code>private.atualizar_registro</code> | <code>CREATE TRIGGER gatilho_produtos_atualizar_metadados BEFORE UPDATE ON produtos FOR EACH ROW EXECUTE FUNCTION private.atualizar_registro()</code> |
| <code>gatilho_produtos_impedir_exclusao</code> | habilitado | <code>private.impedir_exclusao_comercial</code> | <code>CREATE TRIGGER gatilho_produtos_impedir_exclusao BEFORE DELETE ON produtos FOR EACH ROW EXECUTE FUNCTION private.impedir_exclusao_comercial()</code> |

<a id="tabela-public-segmentos_elegiveis_produtos"></a>
### <code>public.segmentos_elegiveis_produtos</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>public.product_segment_eligibility</code>.
- **Finalidade:** Compatibilidade muitos-para-muitos entre produtos e segmentos de ensino.
- **Colunas:** 4.
- **Linhas na fotografia:** 64.
- **Tamanho:** dados 8 KiB, índices 16 KiB, total 24 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** persistente e controlado por regras, RLS e gatilhos do CRM.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>produto_id</code> | <code>product_id</code> | <code>uuid</code> | não | <code>—</code> | PK; FK → public.produtos.id; NOT NULL | Referência a public.produtos (id). | Identificador técnico |
| 2 | <code>segmento_ensino_id</code> | <code>segment_id</code> | <code>uuid</code> | não | <code>—</code> | PK; FK → public.segmentos_ensino.id; NOT NULL | Referência a public.segmentos_ensino (id). | Identificador técnico |
| 3 | <code>criado_em</code> | <code>created_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC de criação do registro. | Operacional |
| 4 | <code>criado_por</code> | <code>created_by</code> | <code>uuid</code> | sim | <code>auth.uid()</code> | FK → public.perfis_usuarios.id | Referência a public.perfis_usuarios (id). | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_estrangeira_segmentos_elegiveis_produtos_criado_por</code> | FOREIGN KEY | criado_por | <code>FOREIGN KEY (criado_por) REFERENCES perfis_usuarios(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_segmentos_elegiveis_produtos_produto_id</code> | FOREIGN KEY | produto_id | <code>FOREIGN KEY (produto_id) REFERENCES produtos(id)</code> | sim | não |
| <code>chave_estrangeira_segmentos_elegiveis_produtos_segmento__44107f</code> | FOREIGN KEY | segmento_ensino_id | <code>FOREIGN KEY (segmento_ensino_id) REFERENCES segmentos_ensino(id)</code> | sim | não |
| <code>chave_primaria_segmentos_elegiveis_produtos</code> | PRIMARY KEY | produto_id, segmento_ensino_id | <code>PRIMARY KEY (produto_id, segmento_ensino_id)</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 opcional:** <code>public.segmentos_elegiveis_produtos(criado_por)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — N:1 obrigatória:** <code>public.segmentos_elegiveis_produtos(produto_id)</code> → <code>public.produtos(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.
- **Saída — N:1 obrigatória:** <code>public.segmentos_elegiveis_produtos(segmento_ensino_id)</code> → <code>public.segmentos_ensino(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_segmentos_elegiveis_produtos</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_segmentos_elegiveis_produtos ON public.segmentos_elegiveis_produtos USING btree (produto_id, segmento_ensino_id)</code> |

#### Segurança por linha e privilégios

| Política | Modo | Operação | Papéis | USING | WITH CHECK |
|---|---|---|---|---|---|
| <code>politica_segmentos_elegiveis_produtos_atualizacao_258a33</code> | PERMISSIVE | <code>UPDATE</code> | authenticated | <code>pode_gerenciar_dados_mestres()</code> | <code>pode_gerenciar_dados_mestres()</code> |
| <code>politica_segmentos_elegiveis_produtos_insercao_2840ed</code> | PERMISSIVE | <code>INSERT</code> | authenticated | — | <code>pode_gerenciar_dados_mestres()</code> |
| <code>politica_segmentos_elegiveis_produtos_leitura_db0edd</code> | PERMISSIVE | <code>SELECT</code> | authenticated | <code>true</code> | — |
- **Privilégios de tabela:** anon: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; authenticated: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

Nenhum gatilho não interno.

<a id="tabela-public-adocoes_produtos_escolas"></a>
### <code>public.adocoes_produtos_escolas</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>public.school_product_adoptions</code>.
- **Finalidade:** Histórico temporal dos produtos já adotados por cada escola.
- **Colunas:** 9.
- **Linhas na fotografia:** 0.
- **Tamanho:** dados 0 B, índices 16 KiB, total 24 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** persistente e controlado por regras, RLS e gatilhos do CRM.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>gen_random_uuid()</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>escola_id</code> | <code>school_id</code> | <code>uuid</code> | não | <code>—</code> | FK → public.escolas.id; NOT NULL | Referência a public.escolas (id). | Identificador técnico |
| 3 | <code>produto_id</code> | <code>product_id</code> | <code>uuid</code> | não | <code>—</code> | FK → public.produtos.id; NOT NULL | Referência a public.produtos (id). | Identificador técnico |
| 4 | <code>ano_campanha</code> | <code>campaign_year</code> | <code>smallint</code> | sim | <code>—</code> | — | Ano campanha armazenado por public.adocoes_produtos_escolas. | Operacional |
| 5 | <code>inicio_vigencia</code> | <code>valid_from</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Início inclusivo do período de vigência. | Operacional |
| 6 | <code>fim_vigencia</code> | <code>valid_to</code> | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Fim exclusivo ou opcional do período de vigência. | Operacional |
| 7 | <code>origem</code> | <code>source</code> | <code>text; collation default</code> | não | <code>'crm'::text</code> | NOT NULL | Origem armazenado por public.adocoes_produtos_escolas. | Operacional |
| 8 | <code>criado_em</code> | <code>created_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC de criação do registro. | Operacional |
| 9 | <code>criado_por</code> | <code>created_by</code> | <code>uuid</code> | sim | <code>auth.uid()</code> | FK → public.perfis_usuarios.id | Referência a public.perfis_usuarios (id). | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_estrangeira_adocoes_produtos_escolas_criado_por</code> | FOREIGN KEY | criado_por | <code>FOREIGN KEY (criado_por) REFERENCES perfis_usuarios(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_adocoes_produtos_escolas_escola_id</code> | FOREIGN KEY | escola_id | <code>FOREIGN KEY (escola_id) REFERENCES escolas(id)</code> | sim | não |
| <code>chave_estrangeira_adocoes_produtos_escolas_produto_id</code> | FOREIGN KEY | produto_id | <code>FOREIGN KEY (produto_id) REFERENCES produtos(id)</code> | sim | não |
| <code>chave_primaria_adocoes_produtos_escolas</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>sem_sobreposicao_adocoes_produtos_escolas_escola_id_produto_id</code> | EXCLUDE | escola_id, produto_id | <code>EXCLUDE USING gist (escola_id WITH =, produto_id WITH =, tstzrange(inicio_vigencia, COALESCE(fim_vigencia, 'infinity'::timestamp with time zone), '[)'::text) WITH &amp;&amp;)</code> | sim | não |
| <code>validacao_adocoes_produtos_escolas_ano_campanha_385a20</code> | CHECK | ano_campanha | <code>CHECK (ano_campanha &gt;= 2000 AND ano_campanha &lt;= 2200)</code> | sim | não |
| <code>validacao_adocoes_produtos_escolas_fim_vigencia_inicio_v_7e4fde</code> | CHECK | fim_vigencia, inicio_vigencia | <code>CHECK (fim_vigencia IS NULL OR fim_vigencia &gt; inicio_vigencia)</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 opcional:** <code>public.adocoes_produtos_escolas(criado_por)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — N:1 obrigatória:** <code>public.adocoes_produtos_escolas(escola_id)</code> → <code>public.escolas(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.
- **Saída — N:1 obrigatória:** <code>public.adocoes_produtos_escolas(produto_id)</code> → <code>public.produtos(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_adocoes_produtos_escolas</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_adocoes_produtos_escolas ON public.adocoes_produtos_escolas USING btree (id)</code> |
| <code>sem_sobreposicao_adocoes_produtos_escolas_escola_id_produto_id</code> | <code>gist</code> | exclusão | — | <code>CREATE INDEX sem_sobreposicao_adocoes_produtos_escolas_escola_id_produto_id ON public.adocoes_produtos_escolas USING gist (escola_id, produto_id, tstzrange(inicio_vigencia, COALESCE(fim_vigencia, 'infinity'::timestamp with time zone), '[)'::text))</code> |

#### Segurança por linha e privilégios

| Política | Modo | Operação | Papéis | USING | WITH CHECK |
|---|---|---|---|---|---|
| <code>politica_adocoes_produtos_escolas_atualizacao_134582</code> | PERMISSIVE | <code>UPDATE</code> | authenticated | <code>pode_acessar_escola(escola_id)</code> | <code>pode_acessar_escola(escola_id)</code> |
| <code>politica_adocoes_produtos_escolas_insercao_8ae7c4</code> | PERMISSIVE | <code>INSERT</code> | authenticated | — | <code>pode_acessar_escola(escola_id)</code> |
| <code>politica_adocoes_produtos_escolas_leitura_d9a8c4</code> | PERMISSIVE | <code>SELECT</code> | authenticated | <code>pode_acessar_escola(escola_id)</code> | — |
- **Privilégios de tabela:** anon: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; authenticated: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

| Nome | Estado | Função | Definição |
|---|---|---|---|
| <code>gatilho_adocoes_produtos_escolas_auditoria</code> | habilitado | <code>auditoria.registrar_alteracao</code> | <code>CREATE TRIGGER gatilho_adocoes_produtos_escolas_auditoria AFTER INSERT OR DELETE OR UPDATE ON adocoes_produtos_escolas FOR EACH ROW EXECUTE FUNCTION auditoria.registrar_alteracao()</code> |
| <code>gatilho_adocoes_produtos_escolas_impedir_exclusao</code> | habilitado | <code>private.impedir_exclusao_comercial</code> | <code>CREATE TRIGGER gatilho_adocoes_produtos_escolas_impedir_exclusao BEFORE DELETE ON adocoes_produtos_escolas FOR EACH ROW EXECUTE FUNCTION private.impedir_exclusao_comercial()</code> |

### 7.3 Funis e oportunidades

<a id="tabela-public-funis_comerciais"></a>
### <code>public.funis_comerciais</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>public.pipelines</code>.
- **Finalidade:** Definição dos funis comerciais, incluindo Prospecção e Base.
- **Colunas:** 11.
- **Linhas na fotografia:** 2.
- **Tamanho:** dados 8 KiB, índices 64 KiB, total 80 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** persistente e controlado por regras, RLS e gatilhos do CRM.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>gen_random_uuid()</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>codigo</code> | <code>code</code> | <code>text; collation default</code> | não | <code>—</code> | UNIQUE; NOT NULL | Código estável usado por regras, integrações e filtros. | Operacional |
| 3 | <code>nome</code> | <code>name</code> | <code>text; collation default</code> | não | <code>—</code> | UNIQUE; NOT NULL | Nome legível apresentado aos usuários. | Operacional |
| 4 | <code>descricao</code> | <code>description</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Descrição textual complementar. | Operacional |
| 5 | <code>ordem_exibicao</code> | <code>display_order</code> | <code>smallint</code> | não | <code>—</code> | UNIQUE; NOT NULL | Ordem exibicao armazenado por public.funis_comerciais. | Operacional |
| 6 | <code>situacao</code> | <code>status</code> | <code>text; collation default</code> | não | <code>'active'::text</code> | NOT NULL | Situação atual do registro dentro de seu ciclo de vida. | Operacional |
| 7 | <code>criado_em</code> | <code>created_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC de criação do registro. | Operacional |
| 8 | <code>atualizado_em</code> | <code>updated_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC da última alteração do registro. | Operacional |
| 9 | <code>criado_por</code> | <code>created_by</code> | <code>uuid</code> | sim | <code>auth.uid()</code> | FK → public.perfis_usuarios.id | Referência a public.perfis_usuarios (id). | Operacional |
| 10 | <code>atualizado_por</code> | <code>updated_by</code> | <code>uuid</code> | sim | <code>auth.uid()</code> | FK → public.perfis_usuarios.id | Referência a public.perfis_usuarios (id). | Operacional |
| 11 | <code>versao_registro</code> | <code>row_version</code> | <code>bigint</code> | não | <code>1</code> | NOT NULL | Contador usado para controle de concorrência e versionamento otimista. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_estrangeira_funis_comerciais_atualizado_por</code> | FOREIGN KEY | atualizado_por | <code>FOREIGN KEY (atualizado_por) REFERENCES perfis_usuarios(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_funis_comerciais_criado_por</code> | FOREIGN KEY | criado_por | <code>FOREIGN KEY (criado_por) REFERENCES perfis_usuarios(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_primaria_funis_comerciais</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>chave_unica_funis_comerciais_codigo</code> | UNIQUE | codigo | <code>UNIQUE (codigo)</code> | sim | não |
| <code>chave_unica_funis_comerciais_nome</code> | UNIQUE | nome | <code>UNIQUE (nome)</code> | sim | não |
| <code>chave_unica_funis_comerciais_ordem_exibicao</code> | UNIQUE | ordem_exibicao | <code>UNIQUE (ordem_exibicao)</code> | sim | não |
| <code>validacao_funis_comerciais_situacao_3f66d5</code> | CHECK | situacao | <code>CHECK (situacao = ANY (ARRAY['active'::text, 'inactive'::text]))</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 opcional:** <code>public.funis_comerciais(atualizado_por)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — N:1 opcional:** <code>public.funis_comerciais(criado_por)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Entrada:** <code>public.etapas_funis(funil_comercial_id)</code> referencia <code>public.funis_comerciais(id)</code> pela constraint <code>chave_estrangeira_etapas_funis_funil_comercial_id</code>.
- **Entrada:** <code>public.oportunidades(funil_comercial_id)</code> referencia <code>public.funis_comerciais(id)</code> pela constraint <code>chave_estrangeira_oportunidades_funil_comercial_id</code>.
- **Entrada:** <code>public.regras_transicao_etapas(funil_comercial_id)</code> referencia <code>public.funis_comerciais(id)</code> pela constraint <code>chave_estrangeira_regras_transicao_etapas_funil_comercial_id</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_funis_comerciais</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_funis_comerciais ON public.funis_comerciais USING btree (id)</code> |
| <code>chave_unica_funis_comerciais_codigo</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX chave_unica_funis_comerciais_codigo ON public.funis_comerciais USING btree (codigo)</code> |
| <code>chave_unica_funis_comerciais_nome</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX chave_unica_funis_comerciais_nome ON public.funis_comerciais USING btree (nome)</code> |
| <code>chave_unica_funis_comerciais_ordem_exibicao</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX chave_unica_funis_comerciais_ordem_exibicao ON public.funis_comerciais USING btree (ordem_exibicao)</code> |

#### Segurança por linha e privilégios

| Política | Modo | Operação | Papéis | USING | WITH CHECK |
|---|---|---|---|---|---|
| <code>politica_funis_comerciais_atualizacao_f5c953</code> | PERMISSIVE | <code>UPDATE</code> | authenticated | <code>pode_gerenciar_dados_mestres()</code> | <code>pode_gerenciar_dados_mestres()</code> |
| <code>politica_funis_comerciais_insercao_3bb03b</code> | PERMISSIVE | <code>INSERT</code> | authenticated | — | <code>pode_gerenciar_dados_mestres()</code> |
| <code>politica_funis_comerciais_leitura_0c6379</code> | PERMISSIVE | <code>SELECT</code> | authenticated | <code>true</code> | — |
- **Privilégios de tabela:** anon: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; authenticated: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

| Nome | Estado | Função | Definição |
|---|---|---|---|
| <code>gatilho_funis_comerciais_atualizar_metadados</code> | habilitado | <code>private.atualizar_registro</code> | <code>CREATE TRIGGER gatilho_funis_comerciais_atualizar_metadados BEFORE UPDATE ON funis_comerciais FOR EACH ROW EXECUTE FUNCTION private.atualizar_registro()</code> |

<a id="tabela-public-etapas_funis"></a>
### <code>public.etapas_funis</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>public.pipeline_stages</code>.
- **Finalidade:** Etapas ordenadas de cada funil, com configuração de terminalidade e apresentação.
- **Colunas:** 14.
- **Linhas na fotografia:** 16.
- **Tamanho:** dados 8 KiB, índices 64 KiB, total 80 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** persistente e controlado por regras, RLS e gatilhos do CRM.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>gen_random_uuid()</code> | PK; UNIQUE; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>funil_comercial_id</code> | <code>pipeline_id</code> | <code>uuid</code> | não | <code>—</code> | FK → public.funis_comerciais.id; UNIQUE; NOT NULL | Referência a public.funis_comerciais (id). | Identificador técnico |
| 3 | <code>codigo</code> | <code>code</code> | <code>text; collation default</code> | não | <code>—</code> | UNIQUE; NOT NULL | Código estável usado por regras, integrações e filtros. | Operacional |
| 4 | <code>nome</code> | <code>name</code> | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Nome legível apresentado aos usuários. | Operacional |
| 5 | <code>ordem_exibicao</code> | <code>display_order</code> | <code>smallint</code> | não | <code>—</code> | UNIQUE; NOT NULL | Ordem exibicao armazenado por public.etapas_funis. | Operacional |
| 6 | <code>cor</code> | <code>color</code> | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Cor armazenado por public.etapas_funis. | Operacional |
| 7 | <code>terminal</code> | <code>is_terminal</code> | <code>boolean</code> | não | <code>false</code> | NOT NULL | Indicador booleano de terminal. | Operacional |
| 8 | <code>resultado</code> | <code>outcome</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Resultado armazenado por public.etapas_funis. | Operacional |
| 9 | <code>situacao</code> | <code>status</code> | <code>text; collation default</code> | não | <code>'active'::text</code> | NOT NULL | Situação atual do registro dentro de seu ciclo de vida. | Operacional |
| 10 | <code>criado_em</code> | <code>created_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC de criação do registro. | Operacional |
| 11 | <code>atualizado_em</code> | <code>updated_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC da última alteração do registro. | Operacional |
| 12 | <code>criado_por</code> | <code>created_by</code> | <code>uuid</code> | sim | <code>auth.uid()</code> | FK → public.perfis_usuarios.id | Referência a public.perfis_usuarios (id). | Operacional |
| 13 | <code>atualizado_por</code> | <code>updated_by</code> | <code>uuid</code> | sim | <code>auth.uid()</code> | FK → public.perfis_usuarios.id | Referência a public.perfis_usuarios (id). | Operacional |
| 14 | <code>versao_registro</code> | <code>row_version</code> | <code>bigint</code> | não | <code>1</code> | NOT NULL | Contador usado para controle de concorrência e versionamento otimista. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_estrangeira_etapas_funis_atualizado_por</code> | FOREIGN KEY | atualizado_por | <code>FOREIGN KEY (atualizado_por) REFERENCES perfis_usuarios(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_etapas_funis_criado_por</code> | FOREIGN KEY | criado_por | <code>FOREIGN KEY (criado_por) REFERENCES perfis_usuarios(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_etapas_funis_funil_comercial_id</code> | FOREIGN KEY | funil_comercial_id | <code>FOREIGN KEY (funil_comercial_id) REFERENCES funis_comerciais(id)</code> | sim | não |
| <code>chave_primaria_etapas_funis</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>chave_unica_etapas_funis_funil_comercial_id_codigo</code> | UNIQUE | funil_comercial_id, codigo | <code>UNIQUE (funil_comercial_id, codigo)</code> | sim | não |
| <code>chave_unica_etapas_funis_funil_comercial_id_ordem_exibicao</code> | UNIQUE | funil_comercial_id, ordem_exibicao | <code>UNIQUE (funil_comercial_id, ordem_exibicao)</code> | sim | não |
| <code>chave_unica_etapas_funis_id_funil_comercial_id</code> | UNIQUE | id, funil_comercial_id | <code>UNIQUE (id, funil_comercial_id)</code> | sim | não |
| <code>validacao_etapas_funis_resultado_68576f</code> | CHECK | resultado | <code>CHECK (resultado IS NULL OR (resultado = ANY (ARRAY['won'::text, 'lost'::text])))</code> | sim | não |
| <code>validacao_etapas_funis_situacao_60db75</code> | CHECK | situacao | <code>CHECK (situacao = ANY (ARRAY['active'::text, 'inactive'::text]))</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 opcional:** <code>public.etapas_funis(atualizado_por)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — N:1 opcional:** <code>public.etapas_funis(criado_por)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — N:1 obrigatória:** <code>public.etapas_funis(funil_comercial_id)</code> → <code>public.funis_comerciais(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.
- **Entrada:** <code>public.historico_etapas_oportunidades(etapa_destino_id)</code> referencia <code>public.etapas_funis(id)</code> pela constraint <code>chave_estrangeira_historico_etapas_oportunidades_etapa_d_14d9ce</code>.
- **Entrada:** <code>public.historico_etapas_oportunidades(etapa_origem_id)</code> referencia <code>public.etapas_funis(id)</code> pela constraint <code>chave_estrangeira_historico_etapas_oportunidades_etapa_o_f074e2</code>.
- **Entrada:** <code>public.oportunidades(etapa_funil_id, funil_comercial_id)</code> referencia <code>public.etapas_funis(id, funil_comercial_id)</code> pela constraint <code>chave_estrangeira_oportunidades_etapa_funil_id_funil_com_e42668</code>.
- **Entrada:** <code>public.regras_transicao_etapas(etapa_destino_id, funil_comercial_id)</code> referencia <code>public.etapas_funis(id, funil_comercial_id)</code> pela constraint <code>chave_estrangeira_regras_transicao_etapas_etapa_destino__0898d0</code>.
- **Entrada:** <code>public.regras_transicao_etapas(etapa_origem_id, funil_comercial_id)</code> referencia <code>public.etapas_funis(id, funil_comercial_id)</code> pela constraint <code>chave_estrangeira_regras_transicao_etapas_etapa_origem_i_7ddad2</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_etapas_funis</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_etapas_funis ON public.etapas_funis USING btree (id)</code> |
| <code>chave_unica_etapas_funis_funil_comercial_id_codigo</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX chave_unica_etapas_funis_funil_comercial_id_codigo ON public.etapas_funis USING btree (funil_comercial_id, codigo)</code> |
| <code>chave_unica_etapas_funis_funil_comercial_id_ordem_exibicao</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX chave_unica_etapas_funis_funil_comercial_id_ordem_exibicao ON public.etapas_funis USING btree (funil_comercial_id, ordem_exibicao)</code> |
| <code>chave_unica_etapas_funis_id_funil_comercial_id</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX chave_unica_etapas_funis_id_funil_comercial_id ON public.etapas_funis USING btree (id, funil_comercial_id)</code> |

#### Segurança por linha e privilégios

| Política | Modo | Operação | Papéis | USING | WITH CHECK |
|---|---|---|---|---|---|
| <code>politica_etapas_funis_atualizacao_eb0b6e</code> | PERMISSIVE | <code>UPDATE</code> | authenticated | <code>pode_gerenciar_dados_mestres()</code> | <code>pode_gerenciar_dados_mestres()</code> |
| <code>politica_etapas_funis_insercao_11e719</code> | PERMISSIVE | <code>INSERT</code> | authenticated | — | <code>pode_gerenciar_dados_mestres()</code> |
| <code>politica_etapas_funis_leitura_bd88b3</code> | PERMISSIVE | <code>SELECT</code> | authenticated | <code>true</code> | — |
- **Privilégios de tabela:** anon: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; authenticated: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

| Nome | Estado | Função | Definição |
|---|---|---|---|
| <code>gatilho_etapas_funis_atualizar_metadados</code> | habilitado | <code>private.atualizar_registro</code> | <code>CREATE TRIGGER gatilho_etapas_funis_atualizar_metadados BEFORE UPDATE ON etapas_funis FOR EACH ROW EXECUTE FUNCTION private.atualizar_registro()</code> |

<a id="tabela-public-regras_transicao_etapas"></a>
### <code>public.regras_transicao_etapas</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>public.pipeline_transition_rules</code>.
- **Finalidade:** Pré-requisitos e limites para movimentação entre etapas do mesmo funil.
- **Colunas:** 11.
- **Linhas na fotografia:** 12.
- **Tamanho:** dados 8 KiB, índices 32 KiB, total 40 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** persistente e controlado por regras, RLS e gatilhos do CRM.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>gen_random_uuid()</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>funil_comercial_id</code> | <code>pipeline_id</code> | <code>uuid</code> | não | <code>—</code> | FK → public.etapas_funis.funil_comercial_id; FK → public.etapas_funis.funil_comercial_id; FK → public.funis_comerciais.id; UNIQUE; NOT NULL | Referência a public.etapas_funis (funil_comercial_id). | Identificador técnico |
| 3 | <code>etapa_origem_id</code> | <code>from_stage_id</code> | <code>uuid</code> | não | <code>—</code> | FK → public.etapas_funis.id; UNIQUE; NOT NULL | Referência a public.etapas_funis (id). | Identificador técnico |
| 4 | <code>etapa_destino_id</code> | <code>to_stage_id</code> | <code>uuid</code> | não | <code>—</code> | FK → public.etapas_funis.id; UNIQUE; NOT NULL | Referência a public.etapas_funis (id). | Identificador técnico |
| 5 | <code>exige_matriz_core</code> | <code>requires_core_matrix</code> | <code>boolean</code> | não | <code>false</code> | NOT NULL | Exige matriz core armazenado por public.regras_transicao_etapas. | Operacional |
| 6 | <code>exige_simulacao</code> | <code>requires_simulation</code> | <code>boolean</code> | não | <code>false</code> | NOT NULL | Exige simulacao armazenado por public.regras_transicao_etapas. | Operacional |
| 7 | <code>exige_aprovacao_completa</code> | <code>requires_full_approval</code> | <code>boolean</code> | não | <code>false</code> | NOT NULL | Exige aprovacao completa armazenado por public.regras_transicao_etapas. | Operacional |
| 8 | <code>somente_proxima_etapa</code> | <code>only_next_stage</code> | <code>boolean</code> | não | <code>false</code> | NOT NULL | Somente proxima etapa armazenado por public.regras_transicao_etapas. | Operacional |
| 9 | <code>confirmacao_necessaria</code> | <code>confirmation_required</code> | <code>boolean</code> | não | <code>true</code> | NOT NULL | Confirmacao necessaria armazenado por public.regras_transicao_etapas. | Operacional |
| 10 | <code>criado_em</code> | <code>created_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC de criação do registro. | Operacional |
| 11 | <code>criado_por</code> | <code>created_by</code> | <code>uuid</code> | sim | <code>auth.uid()</code> | FK → public.perfis_usuarios.id | Referência a public.perfis_usuarios (id). | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_estrangeira_regras_transicao_etapas_criado_por</code> | FOREIGN KEY | criado_por | <code>FOREIGN KEY (criado_por) REFERENCES perfis_usuarios(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_regras_transicao_etapas_etapa_destino__0898d0</code> | FOREIGN KEY | etapa_destino_id, funil_comercial_id | <code>FOREIGN KEY (etapa_destino_id, funil_comercial_id) REFERENCES etapas_funis(id, funil_comercial_id)</code> | sim | não |
| <code>chave_estrangeira_regras_transicao_etapas_etapa_origem_i_7ddad2</code> | FOREIGN KEY | etapa_origem_id, funil_comercial_id | <code>FOREIGN KEY (etapa_origem_id, funil_comercial_id) REFERENCES etapas_funis(id, funil_comercial_id)</code> | sim | não |
| <code>chave_estrangeira_regras_transicao_etapas_funil_comercial_id</code> | FOREIGN KEY | funil_comercial_id | <code>FOREIGN KEY (funil_comercial_id) REFERENCES funis_comerciais(id)</code> | sim | não |
| <code>chave_primaria_regras_transicao_etapas</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>chave_unica_regras_transicao_etapas_funil_comercial_id_e_b9bbdc</code> | UNIQUE | funil_comercial_id, etapa_origem_id, etapa_destino_id | <code>UNIQUE (funil_comercial_id, etapa_origem_id, etapa_destino_id)</code> | sim | não |
| <code>validacao_regras_transicao_etapas_etapa_origem_id_etapa__a4cd23</code> | CHECK | etapa_origem_id, etapa_destino_id | <code>CHECK (etapa_origem_id &lt;&gt; etapa_destino_id)</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 opcional:** <code>public.regras_transicao_etapas(criado_por)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — N:1 obrigatória:** <code>public.regras_transicao_etapas(etapa_destino_id, funil_comercial_id)</code> → <code>public.etapas_funis(id, funil_comercial_id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.
- **Saída — N:1 obrigatória:** <code>public.regras_transicao_etapas(etapa_origem_id, funil_comercial_id)</code> → <code>public.etapas_funis(id, funil_comercial_id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.
- **Saída — N:1 obrigatória:** <code>public.regras_transicao_etapas(funil_comercial_id)</code> → <code>public.funis_comerciais(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.
- **Entrada:** <code>public.categorias_mover_regras_transicao(regra_transicao_id)</code> referencia <code>public.regras_transicao_etapas(id)</code> pela constraint <code>chave_estrangeira_categorias_mover_regras_transicao_regr_96fb61</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_regras_transicao_etapas</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_regras_transicao_etapas ON public.regras_transicao_etapas USING btree (id)</code> |
| <code>chave_unica_regras_transicao_etapas_funil_comercial_id_e_b9bbdc</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX chave_unica_regras_transicao_etapas_funil_comercial_id_e_b9bbdc ON public.regras_transicao_etapas USING btree (funil_comercial_id, etapa_origem_id, etapa_destino_id)</code> |

#### Segurança por linha e privilégios

| Política | Modo | Operação | Papéis | USING | WITH CHECK |
|---|---|---|---|---|---|
| <code>politica_regras_transicao_etapas_atualizacao_664ad0</code> | PERMISSIVE | <code>UPDATE</code> | authenticated | <code>pode_gerenciar_dados_mestres()</code> | <code>pode_gerenciar_dados_mestres()</code> |
| <code>politica_regras_transicao_etapas_insercao_a9d310</code> | PERMISSIVE | <code>INSERT</code> | authenticated | — | <code>pode_gerenciar_dados_mestres()</code> |
| <code>politica_regras_transicao_etapas_leitura_094aae</code> | PERMISSIVE | <code>SELECT</code> | authenticated | <code>true</code> | — |
- **Privilégios de tabela:** anon: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; authenticated: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

Nenhum gatilho não interno.

<a id="tabela-public-categorias_mover_regras_transicao"></a>
### <code>public.categorias_mover_regras_transicao</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>public.transition_rule_mover_categories</code>.
- **Finalidade:** Categorias MOVER exigidas por uma regra de transição.
- **Colunas:** 3.
- **Linhas na fotografia:** 5.
- **Tamanho:** dados 8 KiB, índices 32 KiB, total 48 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** persistente e controlado por regras, RLS e gatilhos do CRM.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>regra_transicao_id</code> | <code>transition_rule_id</code> | <code>uuid</code> | não | <code>—</code> | PK; FK → public.regras_transicao_etapas.id; UNIQUE; NOT NULL | Referência a public.regras_transicao_etapas (id). | Identificador corporativo |
| 2 | <code>categoria</code> | <code>category</code> | <code>text; collation default</code> | não | <code>—</code> | PK; NOT NULL | Categoria armazenado por public.categorias_mover_regras_transicao. | Operacional |
| 3 | <code>ordem_exibicao</code> | <code>display_order</code> | <code>smallint</code> | não | <code>—</code> | UNIQUE; NOT NULL | Ordem exibicao armazenado por public.categorias_mover_regras_transicao. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_estrangeira_categorias_mover_regras_transicao_regr_96fb61</code> | FOREIGN KEY | regra_transicao_id | <code>FOREIGN KEY (regra_transicao_id) REFERENCES regras_transicao_etapas(id) ON DELETE CASCADE</code> | sim | não |
| <code>chave_primaria_categorias_mover_regras_transicao</code> | PRIMARY KEY | regra_transicao_id, categoria | <code>PRIMARY KEY (regra_transicao_id, categoria)</code> | sim | não |
| <code>chave_unica_categorias_mover_regras_transicao_regra_tran_96de89</code> | UNIQUE | regra_transicao_id, ordem_exibicao | <code>UNIQUE (regra_transicao_id, ordem_exibicao)</code> | sim | não |
| <code>validacao_categorias_mover_regras_transicao_categoria_190d51</code> | CHECK | categoria | <code>CHECK (categoria = ANY (ARRAY['map'::text, 'obstacle'::text, 'validation'::text, 'event'::text, 'event_reconfirmation'::text]))</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 obrigatória:** <code>public.categorias_mover_regras_transicao(regra_transicao_id)</code> → <code>public.regras_transicao_etapas(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>CASCADE</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_categorias_mover_regras_transicao</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_categorias_mover_regras_transicao ON public.categorias_mover_regras_transicao USING btree (regra_transicao_id, categoria)</code> |
| <code>chave_unica_categorias_mover_regras_transicao_regra_tran_96de89</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX chave_unica_categorias_mover_regras_transicao_regra_tran_96de89 ON public.categorias_mover_regras_transicao USING btree (regra_transicao_id, ordem_exibicao)</code> |

#### Segurança por linha e privilégios

| Política | Modo | Operação | Papéis | USING | WITH CHECK |
|---|---|---|---|---|---|
| <code>politica_categorias_mover_regras_transicao_atualizacao_a3fe27</code> | PERMISSIVE | <code>UPDATE</code> | authenticated | <code>pode_gerenciar_dados_mestres()</code> | <code>pode_gerenciar_dados_mestres()</code> |
| <code>politica_categorias_mover_regras_transicao_insercao_8f53d1</code> | PERMISSIVE | <code>INSERT</code> | authenticated | — | <code>pode_gerenciar_dados_mestres()</code> |
| <code>politica_categorias_mover_regras_transicao_leitura_0addd4</code> | PERMISSIVE | <code>SELECT</code> | authenticated | <code>true</code> | — |
- **Privilégios de tabela:** anon: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; authenticated: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

Nenhum gatilho não interno.

<a id="tabela-public-oportunidades"></a>
### <code>public.oportunidades</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>public.opportunities</code>.
- **Finalidade:** Registro central das oportunidades comerciais, sua escola, funil, etapa, responsável, valor e linhagem.
- **Colunas:** 23.
- **Linhas na fotografia:** 13.
- **Tamanho:** dados 8 KiB, índices 144 KiB, total 160 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** persistente e controlado por regras, RLS e gatilhos do CRM.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>gen_random_uuid()</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>numero</code> | <code>number</code> | <code>text; collation default</code> | não | <code>—</code> | UNIQUE; NOT NULL | Número comercial legível e único do registro. | Operacional |
| 3 | <code>escola_id</code> | <code>school_id</code> | <code>uuid</code> | não | <code>—</code> | FK → public.escolas.id; NOT NULL | Referência a public.escolas (id). | Identificador técnico |
| 4 | <code>funil_comercial_id</code> | <code>pipeline_id</code> | <code>uuid</code> | não | <code>—</code> | FK → public.etapas_funis.funil_comercial_id; FK → public.funis_comerciais.id; NOT NULL | Referência a public.etapas_funis (funil_comercial_id). | Identificador técnico |
| 5 | <code>etapa_funil_id</code> | <code>stage_id</code> | <code>uuid</code> | não | <code>—</code> | FK → public.etapas_funis.id; NOT NULL | Referência a public.etapas_funis (id). | Identificador técnico |
| 6 | <code>consultor_responsavel_id</code> | <code>owner_consultant_id</code> | <code>uuid</code> | não | <code>—</code> | FK → public.consultores.id; NOT NULL | Referência a public.consultores (id). | Identificador técnico |
| 7 | <code>oportunidade_origem_id</code> | <code>source_opportunity_id</code> | <code>uuid</code> | sim | <code>—</code> | FK → public.oportunidades.id | Referência a public.oportunidades (id). | Identificador técnico |
| 8 | <code>copiado_de_id</code> | <code>copied_from_id</code> | <code>uuid</code> | sim | <code>—</code> | FK → public.oportunidades.id | Referência a public.oportunidades (id). | Identificador técnico |
| 9 | <code>tipo_oportunidade</code> | <code>opportunity_type</code> | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Classificação da oportunidade; os códigos permitidos estão definidos pela constraint CHECK da tabela. | Operacional |
| 10 | <code>titulo</code> | <code>title</code> | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Título curto apresentado nas telas e relatórios. | Operacional |
| 11 | <code>descricao</code> | <code>description</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Descrição textual complementar. | Operacional |
| 12 | <code>valor</code> | <code>amount</code> | <code>numeric(14,2)</code> | não | <code>0</code> | NOT NULL | Valor monetário total associado ao registro. | Financeiro/comercial |
| 13 | <code>probabilidade</code> | <code>probability</code> | <code>numeric(9,6)</code> | não | <code>0</code> | NOT NULL | Probabilidade de fechamento representada como fração entre 0 e 1. | Operacional |
| 14 | <code>proxima_reuniao_em</code> | <code>next_meeting_at</code> | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Data e hora referente a proxima reuniao. | Operacional |
| 15 | <code>previsao_fechamento_em</code> | <code>expected_close_at</code> | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Data e hora referente a previsao fechamento. | Operacional |
| 16 | <code>fechado_em</code> | <code>closed_at</code> | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Data e hora referente a fechado. | Operacional |
| 17 | <code>convertido_em</code> | <code>transformed_at</code> | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Data e hora referente a convertido. | Operacional |
| 18 | <code>arquivado_em</code> | <code>archived_at</code> | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Data e hora em que o registro foi arquivado logicamente. | Operacional |
| 19 | <code>criado_em</code> | <code>created_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC de criação do registro. | Operacional |
| 20 | <code>atualizado_em</code> | <code>updated_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC da última alteração do registro. | Operacional |
| 21 | <code>criado_por</code> | <code>created_by</code> | <code>uuid</code> | sim | <code>auth.uid()</code> | FK → public.perfis_usuarios.id | Referência a public.perfis_usuarios (id). | Operacional |
| 22 | <code>atualizado_por</code> | <code>updated_by</code> | <code>uuid</code> | sim | <code>auth.uid()</code> | FK → public.perfis_usuarios.id | Referência a public.perfis_usuarios (id). | Operacional |
| 23 | <code>versao_registro</code> | <code>row_version</code> | <code>bigint</code> | não | <code>1</code> | NOT NULL | Contador usado para controle de concorrência e versionamento otimista. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_estrangeira_oportunidades_atualizado_por</code> | FOREIGN KEY | atualizado_por | <code>FOREIGN KEY (atualizado_por) REFERENCES perfis_usuarios(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_oportunidades_consultor_responsavel_id</code> | FOREIGN KEY | consultor_responsavel_id | <code>FOREIGN KEY (consultor_responsavel_id) REFERENCES consultores(id)</code> | sim | não |
| <code>chave_estrangeira_oportunidades_copiado_de_id</code> | FOREIGN KEY | copiado_de_id | <code>FOREIGN KEY (copiado_de_id) REFERENCES oportunidades(id) ON DELETE RESTRICT</code> | sim | não |
| <code>chave_estrangeira_oportunidades_criado_por</code> | FOREIGN KEY | criado_por | <code>FOREIGN KEY (criado_por) REFERENCES perfis_usuarios(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_oportunidades_escola_id</code> | FOREIGN KEY | escola_id | <code>FOREIGN KEY (escola_id) REFERENCES escolas(id)</code> | sim | não |
| <code>chave_estrangeira_oportunidades_etapa_funil_id_funil_com_e42668</code> | FOREIGN KEY | etapa_funil_id, funil_comercial_id | <code>FOREIGN KEY (etapa_funil_id, funil_comercial_id) REFERENCES etapas_funis(id, funil_comercial_id)</code> | sim | não |
| <code>chave_estrangeira_oportunidades_funil_comercial_id</code> | FOREIGN KEY | funil_comercial_id | <code>FOREIGN KEY (funil_comercial_id) REFERENCES funis_comerciais(id)</code> | sim | não |
| <code>chave_estrangeira_oportunidades_oportunidade_origem_id</code> | FOREIGN KEY | oportunidade_origem_id | <code>FOREIGN KEY (oportunidade_origem_id) REFERENCES oportunidades(id) ON DELETE RESTRICT</code> | sim | não |
| <code>chave_primaria_oportunidades</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>chave_unica_oportunidades_numero</code> | UNIQUE | numero | <code>UNIQUE (numero)</code> | sim | não |
| <code>validacao_oportunidades_probabilidade_cc27c2</code> | CHECK | probabilidade | <code>CHECK (probabilidade &gt;= 0::numeric AND probabilidade &lt;= 1::numeric)</code> | sim | não |
| <code>validacao_oportunidades_tipo_oportunidade_30b60b</code> | CHECK | tipo_oportunidade | <code>CHECK (tipo_oportunidade = ANY (ARRAY['renewal'::text, 'expansion'::text, 'cross_sell'::text, 'new_sale'::text]))</code> | sim | não |
| <code>validacao_oportunidades_valor_364715</code> | CHECK | valor | <code>CHECK (valor &gt;= 0::numeric)</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 opcional:** <code>public.oportunidades(atualizado_por)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — N:1 obrigatória:** <code>public.oportunidades(consultor_responsavel_id)</code> → <code>public.consultores(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.
- **Saída — N:1 opcional:** <code>public.oportunidades(copiado_de_id)</code> → <code>public.oportunidades(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>RESTRICT</code>.
- **Saída — N:1 opcional:** <code>public.oportunidades(criado_por)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — N:1 obrigatória:** <code>public.oportunidades(escola_id)</code> → <code>public.escolas(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.
- **Saída — N:1 obrigatória:** <code>public.oportunidades(etapa_funil_id, funil_comercial_id)</code> → <code>public.etapas_funis(id, funil_comercial_id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.
- **Saída — N:1 obrigatória:** <code>public.oportunidades(funil_comercial_id)</code> → <code>public.funis_comerciais(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.
- **Saída — N:1 opcional:** <code>public.oportunidades(oportunidade_origem_id)</code> → <code>public.oportunidades(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>RESTRICT</code>.
- **Entrada:** <code>public.atividades_oportunidades(oportunidade_id)</code> referencia <code>public.oportunidades(id)</code> pela constraint <code>chave_estrangeira_atividades_oportunidades_oportunidade_id</code>.
- **Entrada:** <code>public.contextos_oportunidades(oportunidade_id)</code> referencia <code>public.oportunidades(id)</code> pela constraint <code>chave_estrangeira_contextos_oportunidades_oportunidade_id</code>.
- **Entrada:** <code>public.contratos(oportunidade_id)</code> referencia <code>public.oportunidades(id)</code> pela constraint <code>chave_estrangeira_contratos_oportunidade_id</code>.
- **Entrada:** <code>public.historico_etapas_oportunidades(oportunidade_id)</code> referencia <code>public.oportunidades(id)</code> pela constraint <code>chave_estrangeira_historico_etapas_oportunidades_oportun_948102</code>.
- **Entrada:** <code>public.notas_oportunidades(oportunidade_id)</code> referencia <code>public.oportunidades(id)</code> pela constraint <code>chave_estrangeira_notas_oportunidades_oportunidade_id</code>.
- **Entrada:** <code>public.oportunidades(copiado_de_id)</code> referencia <code>public.oportunidades(id)</code> pela constraint <code>chave_estrangeira_oportunidades_copiado_de_id</code>.
- **Entrada:** <code>public.oportunidades(oportunidade_origem_id)</code> referencia <code>public.oportunidades(id)</code> pela constraint <code>chave_estrangeira_oportunidades_oportunidade_origem_id</code>.
- **Entrada:** <code>public.propostas(oportunidade_id)</code> referencia <code>public.oportunidades(id)</code> pela constraint <code>chave_estrangeira_propostas_oportunidade_id</code>.
- **Entrada:** <code>public.respostas_mover(oportunidade_id)</code> referencia <code>public.oportunidades(id)</code> pela constraint <code>chave_estrangeira_respostas_mover_oportunidade_id</code>.
- **Entrada:** <code>public.simulacoes(oportunidade_id)</code> referencia <code>public.oportunidades(id)</code> pela constraint <code>chave_estrangeira_simulacoes_oportunidade_id</code>.
- **Entrada:** <code>public.solicitacoes_aprovacao(oportunidade_id)</code> referencia <code>public.oportunidades(id)</code> pela constraint <code>chave_estrangeira_solicitacoes_aprovacao_oportunidade_id</code>.
- **Entrada:** <code>public.versoes_matriz_core(oportunidade_id)</code> referencia <code>public.oportunidades(id)</code> pela constraint <code>chave_estrangeira_versoes_matriz_core_oportunidade_id</code>.
- **Entrada:** <code>public.vinculos_oportunidades_contatos(oportunidade_id)</code> referencia <code>public.oportunidades(id)</code> pela constraint <code>chave_estrangeira_vinculos_oportunidades_contatos_oportu_7e5619</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_oportunidades</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_oportunidades ON public.oportunidades USING btree (id)</code> |
| <code>chave_unica_oportunidades_numero</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX chave_unica_oportunidades_numero ON public.oportunidades USING btree (numero)</code> |
| <code>indice_oportunidades_consultor_responsavel_id_etapa_funi_613b17</code> | <code>btree</code> | normal | <code>(arquivado_em IS NULL)</code> | <code>CREATE INDEX indice_oportunidades_consultor_responsavel_id_etapa_funi_613b17 ON public.oportunidades USING btree (consultor_responsavel_id, etapa_funil_id, atualizado_em DESC) WHERE (arquivado_em IS NULL)</code> |
| <code>indice_oportunidades_escola_id_criado_em_1403de</code> | <code>btree</code> | normal | — | <code>CREATE INDEX indice_oportunidades_escola_id_criado_em_1403de ON public.oportunidades USING btree (escola_id, criado_em DESC)</code> |
| <code>indice_oportunidades_funil_comercial_id_etapa_funil_id_p_342449</code> | <code>btree</code> | normal | <code>(arquivado_em IS NULL)</code> | <code>CREATE INDEX indice_oportunidades_funil_comercial_id_etapa_funil_id_p_342449 ON public.oportunidades USING btree (funil_comercial_id, etapa_funil_id, previsao_fechamento_em DESC) WHERE (arquivado_em IS NULL)</code> |
| <code>indice_oportunidades_numero_bc8f8e</code> | <code>gin</code> | normal | — | <code>CREATE INDEX indice_oportunidades_numero_bc8f8e ON public.oportunidades USING gin (numero extensions.gin_trgm_ops)</code> |
| <code>indice_oportunidades_oportunidade_origem_id_5398e7</code> | <code>btree</code> | normal | <code>(oportunidade_origem_id IS NOT NULL)</code> | <code>CREATE INDEX indice_oportunidades_oportunidade_origem_id_5398e7 ON public.oportunidades USING btree (oportunidade_origem_id) WHERE (oportunidade_origem_id IS NOT NULL)</code> |
| <code>indice_oportunidades_titulo_194818</code> | <code>gin</code> | normal | — | <code>CREATE INDEX indice_oportunidades_titulo_194818 ON public.oportunidades USING gin (titulo extensions.gin_trgm_ops)</code> |

#### Segurança por linha e privilégios

| Política | Modo | Operação | Papéis | USING | WITH CHECK |
|---|---|---|---|---|---|
| <code>politica_oportunidades_atualizacao_fb7d56</code> | PERMISSIVE | <code>UPDATE</code> | authenticated | <code>pode_acessar_oportunidade(id)</code> | <code>pode_acessar_escola(escola_id)</code> |
| <code>politica_oportunidades_insercao_785d96</code> | PERMISSIVE | <code>INSERT</code> | authenticated | — | <code>(pode_acessar_escola(escola_id) OR (consultor_responsavel_id = obter_consultor_atual_id()) OR (criado_por = auth.uid()))</code> |
| <code>politica_oportunidades_leitura_ad4767</code> | PERMISSIVE | <code>SELECT</code> | authenticated | <code>pode_acessar_oportunidade(id)</code> | — |
- **Privilégios de tabela:** anon: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; authenticated: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

| Nome | Estado | Função | Definição |
|---|---|---|---|
| <code>gatilho_oportunidades_atualizar_metadados</code> | habilitado | <code>private.atualizar_registro</code> | <code>CREATE TRIGGER gatilho_oportunidades_atualizar_metadados BEFORE UPDATE ON oportunidades FOR EACH ROW EXECUTE FUNCTION private.atualizar_registro()</code> |
| <code>gatilho_oportunidades_auditoria</code> | habilitado | <code>auditoria.registrar_alteracao</code> | <code>CREATE TRIGGER gatilho_oportunidades_auditoria AFTER INSERT OR DELETE OR UPDATE ON oportunidades FOR EACH ROW EXECUTE FUNCTION auditoria.registrar_alteracao()</code> |
| <code>gatilho_oportunidades_impedir_exclusao</code> | habilitado | <code>private.impedir_exclusao_comercial</code> | <code>CREATE TRIGGER gatilho_oportunidades_impedir_exclusao BEFORE DELETE ON oportunidades FOR EACH ROW EXECUTE FUNCTION private.impedir_exclusao_comercial()</code> |
| <code>gatilho_oportunidades_proteger_etapa</code> | habilitado | <code>private.proteger_alteracao_etapa_oportunidade</code> | <code>CREATE TRIGGER gatilho_oportunidades_proteger_etapa BEFORE UPDATE OF etapa_funil_id ON oportunidades FOR EACH ROW EXECUTE FUNCTION private.proteger_alteracao_etapa_oportunidade()</code> |

<a id="tabela-public-contextos_oportunidades"></a>
### <code>public.contextos_oportunidades</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>public.opportunity_contexts</code>.
- **Finalidade:** Contexto estratégico e executivo individual de cada oportunidade.
- **Colunas:** 16.
- **Linhas na fotografia:** 13.
- **Tamanho:** dados 8 KiB, índices 16 KiB, total 32 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** persistente e controlado por regras, RLS e gatilhos do CRM.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>oportunidade_id</code> | <code>opportunity_id</code> | <code>uuid</code> | não | <code>—</code> | PK; FK → public.oportunidades.id; NOT NULL | Referência a public.oportunidades (id). | Identificador técnico |
| 2 | <code>dores</code> | <code>pains</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Dores armazenado por public.contextos_oportunidades. | Operacional |
| 3 | <code>necessidades</code> | <code>needs</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Necessidades armazenado por public.contextos_oportunidades. | Operacional |
| 4 | <code>objetivo</code> | <code>objective</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Objetivo armazenado por public.contextos_oportunidades. | Operacional |
| 5 | <code>concorrente_atual</code> | <code>current_competitor</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Concorrente atual armazenado por public.contextos_oportunidades. | Operacional |
| 6 | <code>tipo_negociacao_comercial</code> | <code>commercial_deal_type</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Tipo negociacao comercial armazenado por public.contextos_oportunidades. | Operacional |
| 7 | <code>anos_contrato</code> | <code>contract_years</code> | <code>smallint</code> | sim | <code>—</code> | — | Prazo total do contrato em anos. | Operacional |
| 8 | <code>janela_saida</code> | <code>exit_window</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Janela saida armazenado por public.contextos_oportunidades. | Operacional |
| 9 | <code>estrategia_comercial</code> | <code>commercial_strategy</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Estrategia comercial armazenado por public.contextos_oportunidades. | Operacional |
| 10 | <code>resumo_executivo</code> | <code>executive_summary</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Resumo executivo armazenado por public.contextos_oportunidades. | Operacional |
| 11 | <code>observacoes</code> | <code>observations</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Observacoes armazenado por public.contextos_oportunidades. | Operacional |
| 12 | <code>criado_em</code> | <code>created_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC de criação do registro. | Operacional |
| 13 | <code>atualizado_em</code> | <code>updated_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC da última alteração do registro. | Operacional |
| 14 | <code>criado_por</code> | <code>created_by</code> | <code>uuid</code> | sim | <code>auth.uid()</code> | FK → public.perfis_usuarios.id | Referência a public.perfis_usuarios (id). | Operacional |
| 15 | <code>atualizado_por</code> | <code>updated_by</code> | <code>uuid</code> | sim | <code>auth.uid()</code> | FK → public.perfis_usuarios.id | Referência a public.perfis_usuarios (id). | Operacional |
| 16 | <code>versao_registro</code> | <code>row_version</code> | <code>bigint</code> | não | <code>1</code> | NOT NULL | Contador usado para controle de concorrência e versionamento otimista. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_estrangeira_contextos_oportunidades_atualizado_por</code> | FOREIGN KEY | atualizado_por | <code>FOREIGN KEY (atualizado_por) REFERENCES perfis_usuarios(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_contextos_oportunidades_criado_por</code> | FOREIGN KEY | criado_por | <code>FOREIGN KEY (criado_por) REFERENCES perfis_usuarios(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_contextos_oportunidades_oportunidade_id</code> | FOREIGN KEY | oportunidade_id | <code>FOREIGN KEY (oportunidade_id) REFERENCES oportunidades(id) ON DELETE CASCADE</code> | sim | não |
| <code>chave_primaria_contextos_oportunidades</code> | PRIMARY KEY | oportunidade_id | <code>PRIMARY KEY (oportunidade_id)</code> | sim | não |
| <code>validacao_contextos_oportunidades_anos_contrato_b282c1</code> | CHECK | anos_contrato | <code>CHECK (anos_contrato IS NULL OR anos_contrato &gt;= 1 AND anos_contrato &lt;= 10)</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 opcional:** <code>public.contextos_oportunidades(atualizado_por)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — N:1 opcional:** <code>public.contextos_oportunidades(criado_por)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — 1:1 obrigatória:** <code>public.contextos_oportunidades(oportunidade_id)</code> → <code>public.oportunidades(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>CASCADE</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_contextos_oportunidades</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_contextos_oportunidades ON public.contextos_oportunidades USING btree (oportunidade_id)</code> |

#### Segurança por linha e privilégios

| Política | Modo | Operação | Papéis | USING | WITH CHECK |
|---|---|---|---|---|---|
| <code>politica_contextos_oportunidades_atualizacao_4a5e77</code> | PERMISSIVE | <code>UPDATE</code> | authenticated | <code>pode_acessar_oportunidade(oportunidade_id)</code> | <code>pode_acessar_oportunidade(oportunidade_id)</code> |
| <code>politica_contextos_oportunidades_insercao_290e22</code> | PERMISSIVE | <code>INSERT</code> | authenticated | — | <code>pode_acessar_oportunidade(oportunidade_id)</code> |
| <code>politica_contextos_oportunidades_leitura_974e38</code> | PERMISSIVE | <code>SELECT</code> | authenticated | <code>pode_acessar_oportunidade(oportunidade_id)</code> | — |
- **Privilégios de tabela:** anon: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; authenticated: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

| Nome | Estado | Função | Definição |
|---|---|---|---|
| <code>gatilho_contextos_oportunidades_atualizar_metadados</code> | habilitado | <code>private.atualizar_registro</code> | <code>CREATE TRIGGER gatilho_contextos_oportunidades_atualizar_metadados BEFORE UPDATE ON contextos_oportunidades FOR EACH ROW EXECUTE FUNCTION private.atualizar_registro()</code> |
| <code>gatilho_contextos_oportunidades_auditoria</code> | habilitado | <code>auditoria.registrar_alteracao</code> | <code>CREATE TRIGGER gatilho_contextos_oportunidades_auditoria AFTER INSERT OR DELETE OR UPDATE ON contextos_oportunidades FOR EACH ROW EXECUTE FUNCTION auditoria.registrar_alteracao()</code> |
| <code>gatilho_contextos_oportunidades_impedir_exclusao</code> | habilitado | <code>private.impedir_exclusao_comercial</code> | <code>CREATE TRIGGER gatilho_contextos_oportunidades_impedir_exclusao BEFORE DELETE ON contextos_oportunidades FOR EACH ROW EXECUTE FUNCTION private.impedir_exclusao_comercial()</code> |

<a id="tabela-public-vinculos_oportunidades_contatos"></a>
### <code>public.vinculos_oportunidades_contatos</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>public.opportunity_contacts</code>.
- **Finalidade:** Participantes de uma oportunidade e o respectivo papel na negociação.
- **Colunas:** 8.
- **Linhas na fotografia:** 13.
- **Tamanho:** dados 8 KiB, índices 48 KiB, total 64 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** persistente e controlado por regras, RLS e gatilhos do CRM.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>gen_random_uuid()</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>oportunidade_id</code> | <code>opportunity_id</code> | <code>uuid</code> | não | <code>—</code> | FK → public.oportunidades.id; UNIQUE; NOT NULL | Referência a public.oportunidades (id). | Identificador técnico |
| 3 | <code>contato_id</code> | <code>contact_id</code> | <code>uuid</code> | não | <code>—</code> | FK → public.contatos.id; UNIQUE; NOT NULL | Referência a public.contatos (id). | Identificador técnico |
| 4 | <code>papel_participacao</code> | <code>participation_role</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Papel participacao armazenado por public.vinculos_oportunidades_contatos. | Operacional |
| 5 | <code>principal</code> | <code>is_primary</code> | <code>boolean</code> | não | <code>false</code> | NOT NULL | Indicador booleano de principal. | Operacional |
| 6 | <code>copiado_de_id</code> | <code>copied_from_id</code> | <code>uuid</code> | sim | <code>—</code> | FK → public.vinculos_oportunidades_contatos.id | Referência a public.vinculos_oportunidades_contatos (id). | Identificador técnico |
| 7 | <code>criado_em</code> | <code>created_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC de criação do registro. | Operacional |
| 8 | <code>criado_por</code> | <code>created_by</code> | <code>uuid</code> | sim | <code>auth.uid()</code> | FK → public.perfis_usuarios.id | Referência a public.perfis_usuarios (id). | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_estrangeira_vinculos_oportunidades_contatos_contato_id</code> | FOREIGN KEY | contato_id | <code>FOREIGN KEY (contato_id) REFERENCES contatos(id)</code> | sim | não |
| <code>chave_estrangeira_vinculos_oportunidades_contatos_copiado_de_id</code> | FOREIGN KEY | copiado_de_id | <code>FOREIGN KEY (copiado_de_id) REFERENCES vinculos_oportunidades_contatos(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_vinculos_oportunidades_contatos_criado_por</code> | FOREIGN KEY | criado_por | <code>FOREIGN KEY (criado_por) REFERENCES perfis_usuarios(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_vinculos_oportunidades_contatos_oportu_7e5619</code> | FOREIGN KEY | oportunidade_id | <code>FOREIGN KEY (oportunidade_id) REFERENCES oportunidades(id) ON DELETE CASCADE</code> | sim | não |
| <code>chave_primaria_vinculos_oportunidades_contatos</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>chave_unica_vinculos_oportunidades_contatos_oportunidade_df5bcc</code> | UNIQUE | oportunidade_id, contato_id | <code>UNIQUE (oportunidade_id, contato_id)</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 obrigatória:** <code>public.vinculos_oportunidades_contatos(contato_id)</code> → <code>public.contatos(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.
- **Saída — N:1 opcional:** <code>public.vinculos_oportunidades_contatos(copiado_de_id)</code> → <code>public.vinculos_oportunidades_contatos(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — N:1 opcional:** <code>public.vinculos_oportunidades_contatos(criado_por)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — N:1 obrigatória:** <code>public.vinculos_oportunidades_contatos(oportunidade_id)</code> → <code>public.oportunidades(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>CASCADE</code>.
- **Entrada:** <code>public.vinculos_oportunidades_contatos(copiado_de_id)</code> referencia <code>public.vinculos_oportunidades_contatos(id)</code> pela constraint <code>chave_estrangeira_vinculos_oportunidades_contatos_copiado_de_id</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_vinculos_oportunidades_contatos</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_vinculos_oportunidades_contatos ON public.vinculos_oportunidades_contatos USING btree (id)</code> |
| <code>chave_unica_vinculos_oportunidades_contatos_oportunidade_df5bcc</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX chave_unica_vinculos_oportunidades_contatos_oportunidade_df5bcc ON public.vinculos_oportunidades_contatos USING btree (oportunidade_id, contato_id)</code> |
| <code>indice_unico_vinculos_oportunidades_contatos_oportunidad_5a416a</code> | <code>btree</code> | único | <code>principal</code> | <code>CREATE UNIQUE INDEX indice_unico_vinculos_oportunidades_contatos_oportunidad_5a416a ON public.vinculos_oportunidades_contatos USING btree (oportunidade_id) WHERE principal</code> |

#### Segurança por linha e privilégios

| Política | Modo | Operação | Papéis | USING | WITH CHECK |
|---|---|---|---|---|---|
| <code>politica_vinculos_oportunidades_contatos_atualizacao_ba434e</code> | PERMISSIVE | <code>UPDATE</code> | authenticated | <code>pode_acessar_oportunidade(oportunidade_id)</code> | <code>pode_acessar_oportunidade(oportunidade_id)</code> |
| <code>politica_vinculos_oportunidades_contatos_insercao_62edb6</code> | PERMISSIVE | <code>INSERT</code> | authenticated | — | <code>pode_acessar_oportunidade(oportunidade_id)</code> |
| <code>politica_vinculos_oportunidades_contatos_leitura_746ae4</code> | PERMISSIVE | <code>SELECT</code> | authenticated | <code>pode_acessar_oportunidade(oportunidade_id)</code> | — |
- **Privilégios de tabela:** anon: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; authenticated: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

| Nome | Estado | Função | Definição |
|---|---|---|---|
| <code>gatilho_vinculos_oportunidades_contatos_auditoria</code> | habilitado | <code>auditoria.registrar_alteracao</code> | <code>CREATE TRIGGER gatilho_vinculos_oportunidades_contatos_auditoria AFTER INSERT OR DELETE OR UPDATE ON vinculos_oportunidades_contatos FOR EACH ROW EXECUTE FUNCTION auditoria.registrar_alteracao()</code> |
| <code>gatilho_vinculos_oportunidades_contatos_impedir_exclusao</code> | habilitado | <code>private.impedir_exclusao_comercial</code> | <code>CREATE TRIGGER gatilho_vinculos_oportunidades_contatos_impedir_exclusao BEFORE DELETE ON vinculos_oportunidades_contatos FOR EACH ROW EXECUTE FUNCTION private.impedir_exclusao_comercial()</code> |

<a id="tabela-public-historico_etapas_oportunidades"></a>
### <code>public.historico_etapas_oportunidades</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>public.opportunity_stage_events</code>.
- **Finalidade:** Linha do tempo imutável das mudanças de etapa das oportunidades.
- **Colunas:** 8.
- **Linhas na fotografia:** 13.
- **Tamanho:** dados 8 KiB, índices 32 KiB, total 48 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** histórico/append-only ou protegido contra mutação.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>gen_random_uuid()</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>oportunidade_id</code> | <code>opportunity_id</code> | <code>uuid</code> | não | <code>—</code> | FK → public.oportunidades.id; NOT NULL | Referência a public.oportunidades (id). | Identificador técnico |
| 3 | <code>etapa_origem_id</code> | <code>from_stage_id</code> | <code>uuid</code> | sim | <code>—</code> | FK → public.etapas_funis.id | Referência a public.etapas_funis (id). | Identificador técnico |
| 4 | <code>etapa_destino_id</code> | <code>to_stage_id</code> | <code>uuid</code> | não | <code>—</code> | FK → public.etapas_funis.id; NOT NULL | Referência a public.etapas_funis (id). | Identificador técnico |
| 5 | <code>motivo</code> | <code>reason</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Motivo armazenado por public.historico_etapas_oportunidades. | Operacional |
| 6 | <code>metadados</code> | <code>metadata</code> | <code>jsonb</code> | não | <code>'{}'::jsonb</code> | NOT NULL | Objeto JSONB para metadados; não há JSON Schema imposto pelo PostgreSQL. | Estruturado/possivelmente sensível |
| 7 | <code>alterado_por</code> | <code>changed_by</code> | <code>uuid</code> | sim | <code>—</code> | FK → public.perfis_usuarios.id | Referência a public.perfis_usuarios (id). | Operacional |
| 8 | <code>alterado_em</code> | <code>changed_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora referente a alterado. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_estrangeira_historico_etapas_oportunidades_alterado_por</code> | FOREIGN KEY | alterado_por | <code>FOREIGN KEY (alterado_por) REFERENCES perfis_usuarios(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_historico_etapas_oportunidades_etapa_d_14d9ce</code> | FOREIGN KEY | etapa_destino_id | <code>FOREIGN KEY (etapa_destino_id) REFERENCES etapas_funis(id)</code> | sim | não |
| <code>chave_estrangeira_historico_etapas_oportunidades_etapa_o_f074e2</code> | FOREIGN KEY | etapa_origem_id | <code>FOREIGN KEY (etapa_origem_id) REFERENCES etapas_funis(id)</code> | sim | não |
| <code>chave_estrangeira_historico_etapas_oportunidades_oportun_948102</code> | FOREIGN KEY | oportunidade_id | <code>FOREIGN KEY (oportunidade_id) REFERENCES oportunidades(id)</code> | sim | não |
| <code>chave_primaria_historico_etapas_oportunidades</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 opcional:** <code>public.historico_etapas_oportunidades(alterado_por)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — N:1 obrigatória:** <code>public.historico_etapas_oportunidades(etapa_destino_id)</code> → <code>public.etapas_funis(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.
- **Saída — N:1 opcional:** <code>public.historico_etapas_oportunidades(etapa_origem_id)</code> → <code>public.etapas_funis(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.
- **Saída — N:1 obrigatória:** <code>public.historico_etapas_oportunidades(oportunidade_id)</code> → <code>public.oportunidades(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_historico_etapas_oportunidades</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_historico_etapas_oportunidades ON public.historico_etapas_oportunidades USING btree (id)</code> |
| <code>indice_historico_etapas_oportunidades_oportunidade_id_al_858e55</code> | <code>btree</code> | normal | — | <code>CREATE INDEX indice_historico_etapas_oportunidades_oportunidade_id_al_858e55 ON public.historico_etapas_oportunidades USING btree (oportunidade_id, alterado_em DESC)</code> |

#### Segurança por linha e privilégios

| Política | Modo | Operação | Papéis | USING | WITH CHECK |
|---|---|---|---|---|---|
| <code>politica_historico_etapas_oportunidades_insercao_453fd2</code> | PERMISSIVE | <code>INSERT</code> | authenticated | — | <code>pode_acessar_oportunidade(oportunidade_id)</code> |
| <code>politica_historico_etapas_oportunidades_leitura_bf7ab6</code> | PERMISSIVE | <code>SELECT</code> | authenticated | <code>pode_acessar_oportunidade(oportunidade_id)</code> | — |
- **Privilégios de tabela:** anon: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; authenticated: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

| Nome | Estado | Função | Definição |
|---|---|---|---|
| <code>gatilho_historico_etapas_oportunidades_impedir_alteracao</code> | habilitado | <code>private.impedir_alteracao</code> | <code>CREATE TRIGGER gatilho_historico_etapas_oportunidades_impedir_alteracao BEFORE DELETE OR UPDATE ON historico_etapas_oportunidades FOR EACH ROW EXECUTE FUNCTION private.impedir_alteracao()</code> |
| <code>gatilho_historico_etapas_oportunidades_impedir_exclusao</code> | habilitado | <code>private.impedir_exclusao_comercial</code> | <code>CREATE TRIGGER gatilho_historico_etapas_oportunidades_impedir_exclusao BEFORE DELETE ON historico_etapas_oportunidades FOR EACH ROW EXECUTE FUNCTION private.impedir_exclusao_comercial()</code> |

<a id="tabela-public-atividades_oportunidades"></a>
### <code>public.atividades_oportunidades</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>public.opportunity_activities</code>.
- **Finalidade:** Reuniões, ligações, tarefas e demais interações executadas em uma oportunidade.
- **Colunas:** 10.
- **Linhas na fotografia:** 0.
- **Tamanho:** dados 0 B, índices 16 KiB, total 24 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** persistente e controlado por regras, RLS e gatilhos do CRM.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>gen_random_uuid()</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>oportunidade_id</code> | <code>opportunity_id</code> | <code>uuid</code> | não | <code>—</code> | FK → public.oportunidades.id; NOT NULL | Referência a public.oportunidades (id). | Identificador técnico |
| 3 | <code>tipo_atividade</code> | <code>activity_type</code> | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Tipo atividade armazenado por public.atividades_oportunidades. | Operacional |
| 4 | <code>titulo</code> | <code>title</code> | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Título curto apresentado nas telas e relatórios. | Operacional |
| 5 | <code>descricao</code> | <code>description</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Descrição textual complementar. | Operacional |
| 6 | <code>ocorrido_em</code> | <code>occurred_at</code> | <code>timestamp with time zone</code> | não | <code>—</code> | NOT NULL | Data e hora referente a ocorrido. | Operacional |
| 7 | <code>copiado_de_id</code> | <code>copied_from_id</code> | <code>uuid</code> | sim | <code>—</code> | FK → public.atividades_oportunidades.id | Referência a public.atividades_oportunidades (id). | Identificador técnico |
| 8 | <code>criado_em</code> | <code>created_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC de criação do registro. | Operacional |
| 9 | <code>criado_por</code> | <code>created_by</code> | <code>uuid</code> | sim | <code>auth.uid()</code> | FK → public.perfis_usuarios.id | Referência a public.perfis_usuarios (id). | Operacional |
| 10 | <code>arquivado_em</code> | <code>archived_at</code> | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Data e hora em que o registro foi arquivado logicamente. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_estrangeira_atividades_oportunidades_copiado_de_id</code> | FOREIGN KEY | copiado_de_id | <code>FOREIGN KEY (copiado_de_id) REFERENCES atividades_oportunidades(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_atividades_oportunidades_criado_por</code> | FOREIGN KEY | criado_por | <code>FOREIGN KEY (criado_por) REFERENCES perfis_usuarios(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_atividades_oportunidades_oportunidade_id</code> | FOREIGN KEY | oportunidade_id | <code>FOREIGN KEY (oportunidade_id) REFERENCES oportunidades(id)</code> | sim | não |
| <code>chave_primaria_atividades_oportunidades</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>validacao_atividades_oportunidades_tipo_atividade_f446c4</code> | CHECK | tipo_atividade | <code>CHECK (tipo_atividade = ANY (ARRAY['meeting'::text, 'call'::text, 'email'::text, 'task'::text, 'system'::text, 'other'::text]))</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 opcional:** <code>public.atividades_oportunidades(copiado_de_id)</code> → <code>public.atividades_oportunidades(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — N:1 opcional:** <code>public.atividades_oportunidades(criado_por)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — N:1 obrigatória:** <code>public.atividades_oportunidades(oportunidade_id)</code> → <code>public.oportunidades(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.
- **Entrada:** <code>public.atividades_oportunidades(copiado_de_id)</code> referencia <code>public.atividades_oportunidades(id)</code> pela constraint <code>chave_estrangeira_atividades_oportunidades_copiado_de_id</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_atividades_oportunidades</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_atividades_oportunidades ON public.atividades_oportunidades USING btree (id)</code> |
| <code>indice_atividades_oportunidades_oportunidade_id_ocorrido_6e128d</code> | <code>btree</code> | normal | <code>(arquivado_em IS NULL)</code> | <code>CREATE INDEX indice_atividades_oportunidades_oportunidade_id_ocorrido_6e128d ON public.atividades_oportunidades USING btree (oportunidade_id, ocorrido_em DESC) WHERE (arquivado_em IS NULL)</code> |

#### Segurança por linha e privilégios

| Política | Modo | Operação | Papéis | USING | WITH CHECK |
|---|---|---|---|---|---|
| <code>politica_atividades_oportunidades_atualizacao_79326f</code> | PERMISSIVE | <code>UPDATE</code> | authenticated | <code>pode_acessar_oportunidade(oportunidade_id)</code> | <code>pode_acessar_oportunidade(oportunidade_id)</code> |
| <code>politica_atividades_oportunidades_insercao_34c139</code> | PERMISSIVE | <code>INSERT</code> | authenticated | — | <code>pode_acessar_oportunidade(oportunidade_id)</code> |
| <code>politica_atividades_oportunidades_leitura_10c37d</code> | PERMISSIVE | <code>SELECT</code> | authenticated | <code>pode_acessar_oportunidade(oportunidade_id)</code> | — |
- **Privilégios de tabela:** anon: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; authenticated: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

| Nome | Estado | Função | Definição |
|---|---|---|---|
| <code>gatilho_atividades_oportunidades_auditoria</code> | habilitado | <code>auditoria.registrar_alteracao</code> | <code>CREATE TRIGGER gatilho_atividades_oportunidades_auditoria AFTER INSERT OR DELETE OR UPDATE ON atividades_oportunidades FOR EACH ROW EXECUTE FUNCTION auditoria.registrar_alteracao()</code> |
| <code>gatilho_atividades_oportunidades_impedir_exclusao</code> | habilitado | <code>private.impedir_exclusao_comercial</code> | <code>CREATE TRIGGER gatilho_atividades_oportunidades_impedir_exclusao BEFORE DELETE ON atividades_oportunidades FOR EACH ROW EXECUTE FUNCTION private.impedir_exclusao_comercial()</code> |

<a id="tabela-public-notas_oportunidades"></a>
### <code>public.notas_oportunidades</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>public.opportunity_notes</code>.
- **Finalidade:** Notas livres de acompanhamento, com autoria, edição controlada e arquivamento.
- **Colunas:** 10.
- **Linhas na fotografia:** 0.
- **Tamanho:** dados 0 B, índices 16 KiB, total 24 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** persistente e controlado por regras, RLS e gatilhos do CRM.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>gen_random_uuid()</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>oportunidade_id</code> | <code>opportunity_id</code> | <code>uuid</code> | não | <code>—</code> | FK → public.oportunidades.id; NOT NULL | Referência a public.oportunidades (id). | Identificador técnico |
| 3 | <code>conteudo</code> | <code>body</code> | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Conteudo armazenado por public.notas_oportunidades. | Operacional |
| 4 | <code>arquivado_em</code> | <code>archived_at</code> | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Data e hora em que o registro foi arquivado logicamente. | Operacional |
| 5 | <code>copiado_de_id</code> | <code>copied_from_id</code> | <code>uuid</code> | sim | <code>—</code> | FK → public.notas_oportunidades.id | Referência a public.notas_oportunidades (id). | Identificador técnico |
| 6 | <code>criado_em</code> | <code>created_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC de criação do registro. | Operacional |
| 7 | <code>atualizado_em</code> | <code>updated_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC da última alteração do registro. | Operacional |
| 8 | <code>criado_por</code> | <code>created_by</code> | <code>uuid</code> | sim | <code>auth.uid()</code> | FK → public.perfis_usuarios.id | Referência a public.perfis_usuarios (id). | Operacional |
| 9 | <code>atualizado_por</code> | <code>updated_by</code> | <code>uuid</code> | sim | <code>auth.uid()</code> | FK → public.perfis_usuarios.id | Referência a public.perfis_usuarios (id). | Operacional |
| 10 | <code>versao_registro</code> | <code>row_version</code> | <code>bigint</code> | não | <code>1</code> | NOT NULL | Contador usado para controle de concorrência e versionamento otimista. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_estrangeira_notas_oportunidades_atualizado_por</code> | FOREIGN KEY | atualizado_por | <code>FOREIGN KEY (atualizado_por) REFERENCES perfis_usuarios(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_notas_oportunidades_copiado_de_id</code> | FOREIGN KEY | copiado_de_id | <code>FOREIGN KEY (copiado_de_id) REFERENCES notas_oportunidades(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_notas_oportunidades_criado_por</code> | FOREIGN KEY | criado_por | <code>FOREIGN KEY (criado_por) REFERENCES perfis_usuarios(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_notas_oportunidades_oportunidade_id</code> | FOREIGN KEY | oportunidade_id | <code>FOREIGN KEY (oportunidade_id) REFERENCES oportunidades(id)</code> | sim | não |
| <code>chave_primaria_notas_oportunidades</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>validacao_notas_oportunidades_conteudo_d0d168</code> | CHECK | conteudo | <code>CHECK (length(TRIM(BOTH FROM conteudo)) &gt; 0)</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 opcional:** <code>public.notas_oportunidades(atualizado_por)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — N:1 opcional:** <code>public.notas_oportunidades(copiado_de_id)</code> → <code>public.notas_oportunidades(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — N:1 opcional:** <code>public.notas_oportunidades(criado_por)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — N:1 obrigatória:** <code>public.notas_oportunidades(oportunidade_id)</code> → <code>public.oportunidades(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.
- **Entrada:** <code>public.notas_oportunidades(copiado_de_id)</code> referencia <code>public.notas_oportunidades(id)</code> pela constraint <code>chave_estrangeira_notas_oportunidades_copiado_de_id</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_notas_oportunidades</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_notas_oportunidades ON public.notas_oportunidades USING btree (id)</code> |
| <code>indice_notas_oportunidades_oportunidade_id_criado_em_6c2391</code> | <code>btree</code> | normal | <code>(arquivado_em IS NULL)</code> | <code>CREATE INDEX indice_notas_oportunidades_oportunidade_id_criado_em_6c2391 ON public.notas_oportunidades USING btree (oportunidade_id, criado_em DESC) WHERE (arquivado_em IS NULL)</code> |

#### Segurança por linha e privilégios

| Política | Modo | Operação | Papéis | USING | WITH CHECK |
|---|---|---|---|---|---|
| <code>politica_notas_oportunidades_atualizacao_ff46be</code> | PERMISSIVE | <code>UPDATE</code> | authenticated | <code>pode_acessar_oportunidade(oportunidade_id)</code> | <code>pode_acessar_oportunidade(oportunidade_id)</code> |
| <code>politica_notas_oportunidades_insercao_578163</code> | PERMISSIVE | <code>INSERT</code> | authenticated | — | <code>pode_acessar_oportunidade(oportunidade_id)</code> |
| <code>politica_notas_oportunidades_leitura_34f4b0</code> | PERMISSIVE | <code>SELECT</code> | authenticated | <code>pode_acessar_oportunidade(oportunidade_id)</code> | — |
- **Privilégios de tabela:** anon: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; authenticated: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

| Nome | Estado | Função | Definição |
|---|---|---|---|
| <code>gatilho_notas_oportunidades_atualizar_metadados</code> | habilitado | <code>private.atualizar_registro</code> | <code>CREATE TRIGGER gatilho_notas_oportunidades_atualizar_metadados BEFORE UPDATE ON notas_oportunidades FOR EACH ROW EXECUTE FUNCTION private.atualizar_registro()</code> |
| <code>gatilho_notas_oportunidades_auditoria</code> | habilitado | <code>auditoria.registrar_alteracao</code> | <code>CREATE TRIGGER gatilho_notas_oportunidades_auditoria AFTER INSERT OR DELETE OR UPDATE ON notas_oportunidades FOR EACH ROW EXECUTE FUNCTION auditoria.registrar_alteracao()</code> |
| <code>gatilho_notas_oportunidades_impedir_exclusao</code> | habilitado | <code>private.impedir_exclusao_comercial</code> | <code>CREATE TRIGGER gatilho_notas_oportunidades_impedir_exclusao BEFORE DELETE ON notas_oportunidades FOR EACH ROW EXECUTE FUNCTION private.impedir_exclusao_comercial()</code> |

### 7.4 MOVER e Matriz de Core

<a id="tabela-public-versoes_questionarios_mover"></a>
### <code>public.versoes_questionarios_mover</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>public.mover_question_sets</code>.
- **Finalidade:** Versões publicadas do questionário MOVER.
- **Colunas:** 7.
- **Linhas na fotografia:** 1.
- **Tamanho:** dados 8 KiB, índices 48 KiB, total 64 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** persistente e controlado por regras, RLS e gatilhos do CRM.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>gen_random_uuid()</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>versao</code> | <code>version</code> | <code>integer</code> | não | <code>—</code> | UNIQUE; NOT NULL | Versao armazenado por public.versoes_questionarios_mover. | Operacional |
| 3 | <code>nome</code> | <code>name</code> | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Nome legível apresentado aos usuários. | Operacional |
| 4 | <code>inicio_vigencia</code> | <code>valid_from</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Início inclusivo do período de vigência. | Operacional |
| 5 | <code>encerrado_em</code> | <code>retired_at</code> | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Data e hora referente a encerrado. | Operacional |
| 6 | <code>criado_em</code> | <code>created_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC de criação do registro. | Operacional |
| 7 | <code>criado_por</code> | <code>created_by</code> | <code>uuid</code> | sim | <code>auth.uid()</code> | FK → public.perfis_usuarios.id | Referência a public.perfis_usuarios (id). | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_estrangeira_versoes_questionarios_mover_criado_por</code> | FOREIGN KEY | criado_por | <code>FOREIGN KEY (criado_por) REFERENCES perfis_usuarios(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_primaria_versoes_questionarios_mover</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>chave_unica_versoes_questionarios_mover_versao</code> | UNIQUE | versao | <code>UNIQUE (versao)</code> | sim | não |
| <code>validacao_versoes_questionarios_mover_encerrado_em_inici_85deb5</code> | CHECK | encerrado_em, inicio_vigencia | <code>CHECK (encerrado_em IS NULL OR encerrado_em &gt; inicio_vigencia)</code> | sim | não |
| <code>validacao_versoes_questionarios_mover_versao_748f43</code> | CHECK | versao | <code>CHECK (versao &gt; 0)</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 opcional:** <code>public.versoes_questionarios_mover(criado_por)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Entrada:** <code>public.perguntas_mover(versao_questionario_id)</code> referencia <code>public.versoes_questionarios_mover(id)</code> pela constraint <code>chave_estrangeira_perguntas_mover_versao_questionario_id</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_versoes_questionarios_mover</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_versoes_questionarios_mover ON public.versoes_questionarios_mover USING btree (id)</code> |
| <code>chave_unica_versoes_questionarios_mover_versao</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX chave_unica_versoes_questionarios_mover_versao ON public.versoes_questionarios_mover USING btree (versao)</code> |
| <code>indice_unico_versoes_questionarios_mover_expressao_33921f</code> | <code>btree</code> | único | <code>(encerrado_em IS NULL)</code> | <code>CREATE UNIQUE INDEX indice_unico_versoes_questionarios_mover_expressao_33921f ON public.versoes_questionarios_mover USING btree ((true)) WHERE (encerrado_em IS NULL)</code> |

#### Segurança por linha e privilégios

| Política | Modo | Operação | Papéis | USING | WITH CHECK |
|---|---|---|---|---|---|
| <code>politica_versoes_questionarios_mover_atualizacao_7e6509</code> | PERMISSIVE | <code>UPDATE</code> | authenticated | <code>pode_gerenciar_dados_mestres()</code> | <code>pode_gerenciar_dados_mestres()</code> |
| <code>politica_versoes_questionarios_mover_insercao_8cbb03</code> | PERMISSIVE | <code>INSERT</code> | authenticated | — | <code>pode_gerenciar_dados_mestres()</code> |
| <code>politica_versoes_questionarios_mover_leitura_d8cdf8</code> | PERMISSIVE | <code>SELECT</code> | authenticated | <code>true</code> | — |
- **Privilégios de tabela:** anon: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; authenticated: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

Nenhum gatilho não interno.

<a id="tabela-public-perguntas_mover"></a>
### <code>public.perguntas_mover</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>public.mover_questions</code>.
- **Finalidade:** Perguntas versionadas e categorizadas do MOVER.
- **Colunas:** 9.
- **Linhas na fotografia:** 24.
- **Tamanho:** dados 16 KiB, índices 48 KiB, total 96 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** persistente e controlado por regras, RLS e gatilhos do CRM.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>gen_random_uuid()</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>versao_questionario_id</code> | <code>question_set_id</code> | <code>uuid</code> | não | <code>—</code> | FK → public.versoes_questionarios_mover.id; UNIQUE; NOT NULL | Referência a public.versoes_questionarios_mover (id). | Identificador técnico |
| 3 | <code>codigo</code> | <code>code</code> | <code>text; collation default</code> | não | <code>—</code> | UNIQUE; NOT NULL | Código estável usado por regras, integrações e filtros. | Operacional |
| 4 | <code>categoria</code> | <code>category</code> | <code>text; collation default</code> | não | <code>—</code> | UNIQUE; NOT NULL | Categoria armazenado por public.perguntas_mover. | Operacional |
| 5 | <code>ordem_exibicao</code> | <code>display_order</code> | <code>smallint</code> | não | <code>—</code> | UNIQUE; NOT NULL | Ordem exibicao armazenado por public.perguntas_mover. | Operacional |
| 6 | <code>texto_pergunta</code> | <code>question_text</code> | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Texto pergunta armazenado por public.perguntas_mover. | Operacional |
| 7 | <code>tamanho_maximo</code> | <code>max_length</code> | <code>smallint</code> | não | <code>400</code> | NOT NULL | Tamanho maximo armazenado por public.perguntas_mover. | Operacional |
| 8 | <code>obrigatorio</code> | <code>is_required</code> | <code>boolean</code> | não | <code>true</code> | NOT NULL | Indicador booleano de obrigatorio. | Operacional |
| 9 | <code>criado_em</code> | <code>created_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC de criação do registro. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_estrangeira_perguntas_mover_versao_questionario_id</code> | FOREIGN KEY | versao_questionario_id | <code>FOREIGN KEY (versao_questionario_id) REFERENCES versoes_questionarios_mover(id)</code> | sim | não |
| <code>chave_primaria_perguntas_mover</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>chave_unica_perguntas_mover_versao_questionario_id_categ_f9e93c</code> | UNIQUE | versao_questionario_id, categoria, ordem_exibicao | <code>UNIQUE (versao_questionario_id, categoria, ordem_exibicao)</code> | sim | não |
| <code>chave_unica_perguntas_mover_versao_questionario_id_codigo</code> | UNIQUE | versao_questionario_id, codigo | <code>UNIQUE (versao_questionario_id, codigo)</code> | sim | não |
| <code>validacao_perguntas_mover_categoria_691c3c</code> | CHECK | categoria | <code>CHECK (categoria = ANY (ARRAY['map'::text, 'obstacle'::text, 'validation'::text, 'event'::text, 'event_reconfirmation'::text]))</code> | sim | não |
| <code>validacao_perguntas_mover_tamanho_maximo_51abf3</code> | CHECK | tamanho_maximo | <code>CHECK (tamanho_maximo &gt;= 1 AND tamanho_maximo &lt;= 4000)</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 obrigatória:** <code>public.perguntas_mover(versao_questionario_id)</code> → <code>public.versoes_questionarios_mover(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.
- **Entrada:** <code>public.respostas_mover(pergunta_id)</code> referencia <code>public.perguntas_mover(id)</code> pela constraint <code>chave_estrangeira_respostas_mover_pergunta_id</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_perguntas_mover</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_perguntas_mover ON public.perguntas_mover USING btree (id)</code> |
| <code>chave_unica_perguntas_mover_versao_questionario_id_categ_f9e93c</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX chave_unica_perguntas_mover_versao_questionario_id_categ_f9e93c ON public.perguntas_mover USING btree (versao_questionario_id, categoria, ordem_exibicao)</code> |
| <code>chave_unica_perguntas_mover_versao_questionario_id_codigo</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX chave_unica_perguntas_mover_versao_questionario_id_codigo ON public.perguntas_mover USING btree (versao_questionario_id, codigo)</code> |

#### Segurança por linha e privilégios

| Política | Modo | Operação | Papéis | USING | WITH CHECK |
|---|---|---|---|---|---|
| <code>politica_perguntas_mover_atualizacao_ef8baf</code> | PERMISSIVE | <code>UPDATE</code> | authenticated | <code>pode_gerenciar_dados_mestres()</code> | <code>pode_gerenciar_dados_mestres()</code> |
| <code>politica_perguntas_mover_insercao_e77d04</code> | PERMISSIVE | <code>INSERT</code> | authenticated | — | <code>pode_gerenciar_dados_mestres()</code> |
| <code>politica_perguntas_mover_leitura_a452d4</code> | PERMISSIVE | <code>SELECT</code> | authenticated | <code>true</code> | — |
- **Privilégios de tabela:** anon: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; authenticated: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

Nenhum gatilho não interno.

<a id="tabela-public-respostas_mover"></a>
### <code>public.respostas_mover</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>public.mover_answers</code>.
- **Finalidade:** Respostas de cada oportunidade às perguntas da versão MOVER vigente.
- **Colunas:** 11.
- **Linhas na fotografia:** 0.
- **Tamanho:** dados 0 B, índices 24 KiB, total 32 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** persistente e controlado por regras, RLS e gatilhos do CRM.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>gen_random_uuid()</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>oportunidade_id</code> | <code>opportunity_id</code> | <code>uuid</code> | não | <code>—</code> | FK → public.oportunidades.id; UNIQUE; NOT NULL | Referência a public.oportunidades (id). | Identificador técnico |
| 3 | <code>pergunta_id</code> | <code>question_id</code> | <code>uuid</code> | não | <code>—</code> | FK → public.perguntas_mover.id; UNIQUE; NOT NULL | Referência a public.perguntas_mover (id). | Identificador técnico |
| 4 | <code>texto_resposta</code> | <code>answer_text</code> | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Texto resposta armazenado por public.respostas_mover. | Operacional |
| 5 | <code>versao_resposta</code> | <code>answer_version</code> | <code>integer</code> | não | <code>1</code> | NOT NULL | Versao resposta armazenado por public.respostas_mover. | Operacional |
| 6 | <code>copiado_de_id</code> | <code>copied_from_id</code> | <code>uuid</code> | sim | <code>—</code> | FK → public.respostas_mover.id | Referência a public.respostas_mover (id). | Identificador técnico |
| 7 | <code>criado_em</code> | <code>created_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC de criação do registro. | Operacional |
| 8 | <code>atualizado_em</code> | <code>updated_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC da última alteração do registro. | Operacional |
| 9 | <code>criado_por</code> | <code>created_by</code> | <code>uuid</code> | sim | <code>auth.uid()</code> | FK → public.perfis_usuarios.id | Referência a public.perfis_usuarios (id). | Operacional |
| 10 | <code>atualizado_por</code> | <code>updated_by</code> | <code>uuid</code> | sim | <code>auth.uid()</code> | FK → public.perfis_usuarios.id | Referência a public.perfis_usuarios (id). | Operacional |
| 11 | <code>versao_registro</code> | <code>row_version</code> | <code>bigint</code> | não | <code>1</code> | NOT NULL | Contador usado para controle de concorrência e versionamento otimista. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_estrangeira_respostas_mover_atualizado_por</code> | FOREIGN KEY | atualizado_por | <code>FOREIGN KEY (atualizado_por) REFERENCES perfis_usuarios(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_respostas_mover_copiado_de_id</code> | FOREIGN KEY | copiado_de_id | <code>FOREIGN KEY (copiado_de_id) REFERENCES respostas_mover(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_respostas_mover_criado_por</code> | FOREIGN KEY | criado_por | <code>FOREIGN KEY (criado_por) REFERENCES perfis_usuarios(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_respostas_mover_oportunidade_id</code> | FOREIGN KEY | oportunidade_id | <code>FOREIGN KEY (oportunidade_id) REFERENCES oportunidades(id)</code> | sim | não |
| <code>chave_estrangeira_respostas_mover_pergunta_id</code> | FOREIGN KEY | pergunta_id | <code>FOREIGN KEY (pergunta_id) REFERENCES perguntas_mover(id)</code> | sim | não |
| <code>chave_primaria_respostas_mover</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>chave_unica_respostas_mover_oportunidade_id_pergunta_id</code> | UNIQUE | oportunidade_id, pergunta_id | <code>UNIQUE (oportunidade_id, pergunta_id)</code> | sim | não |
| <code>validacao_respostas_mover_versao_resposta_7c7255</code> | CHECK | versao_resposta | <code>CHECK (versao_resposta &gt; 0)</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 opcional:** <code>public.respostas_mover(atualizado_por)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — N:1 opcional:** <code>public.respostas_mover(copiado_de_id)</code> → <code>public.respostas_mover(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — N:1 opcional:** <code>public.respostas_mover(criado_por)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — N:1 obrigatória:** <code>public.respostas_mover(oportunidade_id)</code> → <code>public.oportunidades(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.
- **Saída — N:1 obrigatória:** <code>public.respostas_mover(pergunta_id)</code> → <code>public.perguntas_mover(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.
- **Entrada:** <code>public.respostas_mover(copiado_de_id)</code> referencia <code>public.respostas_mover(id)</code> pela constraint <code>chave_estrangeira_respostas_mover_copiado_de_id</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_respostas_mover</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_respostas_mover ON public.respostas_mover USING btree (id)</code> |
| <code>chave_unica_respostas_mover_oportunidade_id_pergunta_id</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX chave_unica_respostas_mover_oportunidade_id_pergunta_id ON public.respostas_mover USING btree (oportunidade_id, pergunta_id)</code> |
| <code>indice_respostas_mover_oportunidade_id_pergunta_id_0089dc</code> | <code>btree</code> | normal | — | <code>CREATE INDEX indice_respostas_mover_oportunidade_id_pergunta_id_0089dc ON public.respostas_mover USING btree (oportunidade_id, pergunta_id)</code> |

#### Segurança por linha e privilégios

| Política | Modo | Operação | Papéis | USING | WITH CHECK |
|---|---|---|---|---|---|
| <code>politica_respostas_mover_atualizacao_3ee56c</code> | PERMISSIVE | <code>UPDATE</code> | authenticated | <code>pode_acessar_oportunidade(oportunidade_id)</code> | <code>pode_acessar_oportunidade(oportunidade_id)</code> |
| <code>politica_respostas_mover_insercao_ac8074</code> | PERMISSIVE | <code>INSERT</code> | authenticated | — | <code>pode_acessar_oportunidade(oportunidade_id)</code> |
| <code>politica_respostas_mover_leitura_9e75fc</code> | PERMISSIVE | <code>SELECT</code> | authenticated | <code>pode_acessar_oportunidade(oportunidade_id)</code> | — |
- **Privilégios de tabela:** anon: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; authenticated: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

| Nome | Estado | Função | Definição |
|---|---|---|---|
| <code>gatilho_respostas_mover_atualizar_metadados</code> | habilitado | <code>private.atualizar_registro</code> | <code>CREATE TRIGGER gatilho_respostas_mover_atualizar_metadados BEFORE UPDATE ON respostas_mover FOR EACH ROW EXECUTE FUNCTION private.atualizar_registro()</code> |
| <code>gatilho_respostas_mover_auditoria</code> | habilitado | <code>auditoria.registrar_alteracao</code> | <code>CREATE TRIGGER gatilho_respostas_mover_auditoria AFTER INSERT OR DELETE OR UPDATE ON respostas_mover FOR EACH ROW EXECUTE FUNCTION auditoria.registrar_alteracao()</code> |
| <code>gatilho_respostas_mover_impedir_exclusao</code> | habilitado | <code>private.impedir_exclusao_comercial</code> | <code>CREATE TRIGGER gatilho_respostas_mover_impedir_exclusao BEFORE DELETE ON respostas_mover FOR EACH ROW EXECUTE FUNCTION private.impedir_exclusao_comercial()</code> |

<a id="tabela-public-versoes_matriz_core"></a>
### <code>public.versoes_matriz_core</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>public.core_matrix_versions</code>.
- **Finalidade:** Versões da Matriz de Core de uma oportunidade e indicação da versão canônica atual.
- **Colunas:** 9.
- **Linhas na fotografia:** 13.
- **Tamanho:** dados 8 KiB, índices 48 KiB, total 64 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** persistente e controlado por regras, RLS e gatilhos do CRM.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>gen_random_uuid()</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>oportunidade_id</code> | <code>opportunity_id</code> | <code>uuid</code> | não | <code>—</code> | FK → public.oportunidades.id; UNIQUE; NOT NULL | Referência a public.oportunidades (id). | Identificador técnico |
| 3 | <code>versao</code> | <code>version</code> | <code>integer</code> | não | <code>—</code> | UNIQUE; NOT NULL | Versao armazenado por public.versoes_matriz_core. | Operacional |
| 4 | <code>origem</code> | <code>source</code> | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Origem armazenado por public.versoes_matriz_core. | Operacional |
| 5 | <code>revisao_simulacao_origem_id</code> | <code>source_simulation_revision_id</code> | <code>uuid</code> | sim | <code>—</code> | FK → public.revisoes_simulacoes.id | Referência a public.revisoes_simulacoes (id). | Identificador técnico |
| 6 | <code>atual</code> | <code>is_current</code> | <code>boolean</code> | não | <code>true</code> | NOT NULL | Indicador booleano de atual. | Operacional |
| 7 | <code>copiado_de_id</code> | <code>copied_from_id</code> | <code>uuid</code> | sim | <code>—</code> | FK → public.versoes_matriz_core.id | Referência a public.versoes_matriz_core (id). | Identificador técnico |
| 8 | <code>criado_em</code> | <code>created_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC de criação do registro. | Operacional |
| 9 | <code>criado_por</code> | <code>created_by</code> | <code>uuid</code> | sim | <code>auth.uid()</code> | FK → public.perfis_usuarios.id | Referência a public.perfis_usuarios (id). | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_estrangeira_versoes_matriz_core_copiado_de_id</code> | FOREIGN KEY | copiado_de_id | <code>FOREIGN KEY (copiado_de_id) REFERENCES versoes_matriz_core(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_versoes_matriz_core_criado_por</code> | FOREIGN KEY | criado_por | <code>FOREIGN KEY (criado_por) REFERENCES perfis_usuarios(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_versoes_matriz_core_oportunidade_id</code> | FOREIGN KEY | oportunidade_id | <code>FOREIGN KEY (oportunidade_id) REFERENCES oportunidades(id)</code> | sim | não |
| <code>chave_estrangeira_versoes_matriz_core_revisao_simulacao__63cf88</code> | FOREIGN KEY | revisao_simulacao_origem_id | <code>FOREIGN KEY (revisao_simulacao_origem_id) REFERENCES revisoes_simulacoes(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_primaria_versoes_matriz_core</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>chave_unica_versoes_matriz_core_oportunidade_id_versao</code> | UNIQUE | oportunidade_id, versao | <code>UNIQUE (oportunidade_id, versao)</code> | sim | não |
| <code>validacao_versoes_matriz_core_origem_a9ff46</code> | CHECK | origem | <code>CHECK (origem = ANY (ARRAY['migration'::text, 'products'::text, 'simulator'::text]))</code> | sim | não |
| <code>validacao_versoes_matriz_core_versao_8c0521</code> | CHECK | versao | <code>CHECK (versao &gt; 0)</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 opcional:** <code>public.versoes_matriz_core(copiado_de_id)</code> → <code>public.versoes_matriz_core(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — N:1 opcional:** <code>public.versoes_matriz_core(criado_por)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — N:1 obrigatória:** <code>public.versoes_matriz_core(oportunidade_id)</code> → <code>public.oportunidades(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.
- **Saída — N:1 opcional:** <code>public.versoes_matriz_core(revisao_simulacao_origem_id)</code> → <code>public.revisoes_simulacoes(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Entrada:** <code>public.linhas_matriz_core(versao_matriz_id)</code> referencia <code>public.versoes_matriz_core(id)</code> pela constraint <code>chave_estrangeira_linhas_matriz_core_versao_matriz_id</code>.
- **Entrada:** <code>public.versoes_matriz_core(copiado_de_id)</code> referencia <code>public.versoes_matriz_core(id)</code> pela constraint <code>chave_estrangeira_versoes_matriz_core_copiado_de_id</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_versoes_matriz_core</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_versoes_matriz_core ON public.versoes_matriz_core USING btree (id)</code> |
| <code>chave_unica_versoes_matriz_core_oportunidade_id_versao</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX chave_unica_versoes_matriz_core_oportunidade_id_versao ON public.versoes_matriz_core USING btree (oportunidade_id, versao)</code> |
| <code>indice_unico_versoes_matriz_core_oportunidade_id_c6e593</code> | <code>btree</code> | único | <code>atual</code> | <code>CREATE UNIQUE INDEX indice_unico_versoes_matriz_core_oportunidade_id_c6e593 ON public.versoes_matriz_core USING btree (oportunidade_id) WHERE atual</code> |

#### Segurança por linha e privilégios

| Política | Modo | Operação | Papéis | USING | WITH CHECK |
|---|---|---|---|---|---|
| <code>politica_versoes_matriz_core_atualizacao_6a9dbb</code> | PERMISSIVE | <code>UPDATE</code> | authenticated | <code>pode_acessar_oportunidade(oportunidade_id)</code> | <code>pode_acessar_oportunidade(oportunidade_id)</code> |
| <code>politica_versoes_matriz_core_insercao_3775b6</code> | PERMISSIVE | <code>INSERT</code> | authenticated | — | <code>pode_acessar_oportunidade(oportunidade_id)</code> |
| <code>politica_versoes_matriz_core_leitura_d64378</code> | PERMISSIVE | <code>SELECT</code> | authenticated | <code>pode_acessar_oportunidade(oportunidade_id)</code> | — |
- **Privilégios de tabela:** anon: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; authenticated: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

| Nome | Estado | Função | Definição |
|---|---|---|---|
| <code>gatilho_versoes_matriz_core_auditoria</code> | habilitado | <code>auditoria.registrar_alteracao</code> | <code>CREATE TRIGGER gatilho_versoes_matriz_core_auditoria AFTER INSERT OR DELETE OR UPDATE ON versoes_matriz_core FOR EACH ROW EXECUTE FUNCTION auditoria.registrar_alteracao()</code> |
| <code>gatilho_versoes_matriz_core_impedir_exclusao</code> | habilitado | <code>private.impedir_exclusao_comercial</code> | <code>CREATE TRIGGER gatilho_versoes_matriz_core_impedir_exclusao BEFORE DELETE ON versoes_matriz_core FOR EACH ROW EXECUTE FUNCTION private.impedir_exclusao_comercial()</code> |

<a id="tabela-public-linhas_matriz_core"></a>
### <code>public.linhas_matriz_core</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>public.core_matrix_rows</code>.
- **Finalidade:** Composição da Matriz de Core por segmento, série, alunos, disciplinas e produto.
- **Colunas:** 9.
- **Linhas na fotografia:** 13.
- **Tamanho:** dados 8 KiB, índices 48 KiB, total 64 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** persistente e controlado por regras, RLS e gatilhos do CRM.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>gen_random_uuid()</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>versao_matriz_id</code> | <code>matrix_version_id</code> | <code>uuid</code> | não | <code>—</code> | FK → public.versoes_matriz_core.id; UNIQUE; NOT NULL | Referência a public.versoes_matriz_core (id). | Identificador técnico |
| 3 | <code>segmento_ensino_id</code> | <code>segment_id</code> | <code>uuid</code> | não | <code>—</code> | FK → public.segmentos_ensino.id; UNIQUE; NOT NULL | Referência a public.segmentos_ensino (id). | Identificador técnico |
| 4 | <code>serie</code> | <code>grade</code> | <code>text; collation default</code> | não | <code>—</code> | UNIQUE; NOT NULL | Serie armazenado por public.linhas_matriz_core. | Operacional |
| 5 | <code>quantidade_alunos</code> | <code>student_count</code> | <code>integer</code> | não | <code>—</code> | NOT NULL | Quantidade de alunos. | Operacional |
| 6 | <code>produto_core_id</code> | <code>core_product_id</code> | <code>uuid</code> | sim | <code>—</code> | FK → public.produtos.id | Referência a public.produtos (id). | Identificador técnico |
| 7 | <code>quantidade_disciplinas</code> | <code>discipline_count</code> | <code>smallint</code> | não | <code>1</code> | NOT NULL | Quantidade de disciplinas. | Operacional |
| 8 | <code>ordem_exibicao</code> | <code>display_order</code> | <code>smallint</code> | não | <code>—</code> | UNIQUE; NOT NULL | Ordem exibicao armazenado por public.linhas_matriz_core. | Operacional |
| 9 | <code>copiado_de_id</code> | <code>copied_from_id</code> | <code>uuid</code> | sim | <code>—</code> | FK → public.linhas_matriz_core.id | Referência a public.linhas_matriz_core (id). | Identificador técnico |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_estrangeira_linhas_matriz_core_copiado_de_id</code> | FOREIGN KEY | copiado_de_id | <code>FOREIGN KEY (copiado_de_id) REFERENCES linhas_matriz_core(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_linhas_matriz_core_produto_core_id</code> | FOREIGN KEY | produto_core_id | <code>FOREIGN KEY (produto_core_id) REFERENCES produtos(id)</code> | sim | não |
| <code>chave_estrangeira_linhas_matriz_core_segmento_ensino_id</code> | FOREIGN KEY | segmento_ensino_id | <code>FOREIGN KEY (segmento_ensino_id) REFERENCES segmentos_ensino(id)</code> | sim | não |
| <code>chave_estrangeira_linhas_matriz_core_versao_matriz_id</code> | FOREIGN KEY | versao_matriz_id | <code>FOREIGN KEY (versao_matriz_id) REFERENCES versoes_matriz_core(id) ON DELETE CASCADE</code> | sim | não |
| <code>chave_primaria_linhas_matriz_core</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>chave_unica_linhas_matriz_core_versao_matriz_id_ordem_exibicao</code> | UNIQUE | versao_matriz_id, ordem_exibicao | <code>UNIQUE (versao_matriz_id, ordem_exibicao)</code> | sim | não |
| <code>chave_unica_linhas_matriz_core_versao_matriz_id_segmento_caff43</code> | UNIQUE | versao_matriz_id, segmento_ensino_id, serie | <code>UNIQUE (versao_matriz_id, segmento_ensino_id, serie)</code> | sim | não |
| <code>validacao_linhas_matriz_core_quantidade_alunos_2ea411</code> | CHECK | quantidade_alunos | <code>CHECK (quantidade_alunos &gt;= 0)</code> | sim | não |
| <code>validacao_linhas_matriz_core_quantidade_disciplinas_0315aa</code> | CHECK | quantidade_disciplinas | <code>CHECK (quantidade_disciplinas &gt; 0)</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 opcional:** <code>public.linhas_matriz_core(copiado_de_id)</code> → <code>public.linhas_matriz_core(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — N:1 opcional:** <code>public.linhas_matriz_core(produto_core_id)</code> → <code>public.produtos(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.
- **Saída — N:1 obrigatória:** <code>public.linhas_matriz_core(segmento_ensino_id)</code> → <code>public.segmentos_ensino(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.
- **Saída — N:1 obrigatória:** <code>public.linhas_matriz_core(versao_matriz_id)</code> → <code>public.versoes_matriz_core(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>CASCADE</code>.
- **Entrada:** <code>public.condicoes_anuais_matriz_core(linha_core_id)</code> referencia <code>public.linhas_matriz_core(id)</code> pela constraint <code>chave_estrangeira_condicoes_anuais_matriz_core_linha_core_id</code>.
- **Entrada:** <code>public.linhas_matriz_core(copiado_de_id)</code> referencia <code>public.linhas_matriz_core(id)</code> pela constraint <code>chave_estrangeira_linhas_matriz_core_copiado_de_id</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_linhas_matriz_core</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_linhas_matriz_core ON public.linhas_matriz_core USING btree (id)</code> |
| <code>chave_unica_linhas_matriz_core_versao_matriz_id_ordem_exibicao</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX chave_unica_linhas_matriz_core_versao_matriz_id_ordem_exibicao ON public.linhas_matriz_core USING btree (versao_matriz_id, ordem_exibicao)</code> |
| <code>chave_unica_linhas_matriz_core_versao_matriz_id_segmento_caff43</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX chave_unica_linhas_matriz_core_versao_matriz_id_segmento_caff43 ON public.linhas_matriz_core USING btree (versao_matriz_id, segmento_ensino_id, serie)</code> |

#### Segurança por linha e privilégios

| Política | Modo | Operação | Papéis | USING | WITH CHECK |
|---|---|---|---|---|---|
| <code>politica_linhas_matriz_core_insercao_479cc7</code> | PERMISSIVE | <code>INSERT</code> | authenticated | — | <code>(EXISTS ( SELECT 1    FROM versoes_matriz_core v   WHERE ((v.id = linhas_matriz_core.versao_matriz_id) AND pode_acessar_oportunidade(v.oportunidade_id))))</code> |
| <code>politica_linhas_matriz_core_leitura_006b0c</code> | PERMISSIVE | <code>SELECT</code> | authenticated | <code>(EXISTS ( SELECT 1    FROM versoes_matriz_core v   WHERE ((v.id = linhas_matriz_core.versao_matriz_id) AND pode_acessar_oportunidade(v.oportunidade_id))))</code> | — |
- **Privilégios de tabela:** anon: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; authenticated: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

| Nome | Estado | Função | Definição |
|---|---|---|---|
| <code>gatilho_linhas_matriz_core_auditoria</code> | habilitado | <code>auditoria.registrar_alteracao</code> | <code>CREATE TRIGGER gatilho_linhas_matriz_core_auditoria AFTER INSERT OR DELETE OR UPDATE ON linhas_matriz_core FOR EACH ROW EXECUTE FUNCTION auditoria.registrar_alteracao()</code> |
| <code>gatilho_linhas_matriz_core_impedir_exclusao</code> | habilitado | <code>private.impedir_exclusao_comercial</code> | <code>CREATE TRIGGER gatilho_linhas_matriz_core_impedir_exclusao BEFORE DELETE ON linhas_matriz_core FOR EACH ROW EXECUTE FUNCTION private.impedir_exclusao_comercial()</code> |

<a id="tabela-public-condicoes_anuais_matriz_core"></a>
### <code>public.condicoes_anuais_matriz_core</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>public.core_matrix_row_years</code>.
- **Finalidade:** Descontos e condições anuais de cada linha da Matriz de Core.
- **Colunas:** 3.
- **Linhas na fotografia:** 39.
- **Tamanho:** dados 8 KiB, índices 16 KiB, total 24 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** persistente e controlado por regras, RLS e gatilhos do CRM.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>linha_core_id</code> | <code>core_row_id</code> | <code>uuid</code> | não | <code>—</code> | PK; FK → public.linhas_matriz_core.id; NOT NULL | Referência a public.linhas_matriz_core (id). | Identificador técnico |
| 2 | <code>ano_contrato</code> | <code>contract_year</code> | <code>smallint</code> | não | <code>—</code> | PK; NOT NULL | Ano contrato armazenado por public.condicoes_anuais_matriz_core. | Operacional |
| 3 | <code>taxa_desconto</code> | <code>discount_rate</code> | <code>numeric(9,6)</code> | não | <code>0</code> | NOT NULL | Taxa fracionária de desconto. | Financeiro/comercial |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_estrangeira_condicoes_anuais_matriz_core_linha_core_id</code> | FOREIGN KEY | linha_core_id | <code>FOREIGN KEY (linha_core_id) REFERENCES linhas_matriz_core(id) ON DELETE CASCADE</code> | sim | não |
| <code>chave_primaria_condicoes_anuais_matriz_core</code> | PRIMARY KEY | linha_core_id, ano_contrato | <code>PRIMARY KEY (linha_core_id, ano_contrato)</code> | sim | não |
| <code>validacao_condicoes_anuais_matriz_core_ano_contrato_b0dd2c</code> | CHECK | ano_contrato | <code>CHECK (ano_contrato &gt;= 1 AND ano_contrato &lt;= 10)</code> | sim | não |
| <code>validacao_condicoes_anuais_matriz_core_taxa_desconto_a400b4</code> | CHECK | taxa_desconto | <code>CHECK (taxa_desconto &gt;= 0::numeric AND taxa_desconto &lt;= 1::numeric)</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 obrigatória:** <code>public.condicoes_anuais_matriz_core(linha_core_id)</code> → <code>public.linhas_matriz_core(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>CASCADE</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_condicoes_anuais_matriz_core</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_condicoes_anuais_matriz_core ON public.condicoes_anuais_matriz_core USING btree (linha_core_id, ano_contrato)</code> |

#### Segurança por linha e privilégios

| Política | Modo | Operação | Papéis | USING | WITH CHECK |
|---|---|---|---|---|---|
| <code>politica_condicoes_anuais_matriz_core_insercao_f49848</code> | PERMISSIVE | <code>INSERT</code> | authenticated | — | <code>(EXISTS ( SELECT 1    FROM (linhas_matriz_core r      JOIN versoes_matriz_core v ON ((v.id = r.versao_matriz_id)))   WHERE ((r.id = condicoes_anuais_matriz_core.linha_core_id) AND pode_acessar_oportunidade(v.oportunidade_id))))</code> |
| <code>politica_condicoes_anuais_matriz_core_leitura_436362</code> | PERMISSIVE | <code>SELECT</code> | authenticated | <code>(EXISTS ( SELECT 1    FROM (linhas_matriz_core r      JOIN versoes_matriz_core v ON ((v.id = r.versao_matriz_id)))   WHERE ((r.id = condicoes_anuais_matriz_core.linha_core_id) AND pode_acessar_oportunidade(v.oportunidade_id))))</code> | — |
- **Privilégios de tabela:** anon: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; authenticated: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

| Nome | Estado | Função | Definição |
|---|---|---|---|
| <code>gatilho_condicoes_anuais_matriz_core_auditoria</code> | habilitado | <code>auditoria.registrar_alteracao</code> | <code>CREATE TRIGGER gatilho_condicoes_anuais_matriz_core_auditoria AFTER INSERT OR DELETE OR UPDATE ON condicoes_anuais_matriz_core FOR EACH ROW EXECUTE FUNCTION auditoria.registrar_alteracao()</code> |
| <code>gatilho_condicoes_anuais_matriz_core_impedir_exclusao</code> | habilitado | <code>private.impedir_exclusao_comercial</code> | <code>CREATE TRIGGER gatilho_condicoes_anuais_matriz_core_impedir_exclusao BEFORE DELETE ON condicoes_anuais_matriz_core FOR EACH ROW EXECUTE FUNCTION private.impedir_exclusao_comercial()</code> |

### 7.5 Política comercial e simulador

<a id="tabela-public-versoes_parametros_comerciais"></a>
### <code>public.versoes_parametros_comerciais</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>public.commercial_parameter_versions</code>.
- **Finalidade:** Versões imutáveis da política de preços, custos, taxas e parâmetros comerciais.
- **Colunas:** 15.
- **Linhas na fotografia:** 1.
- **Tamanho:** dados 8 KiB, índices 48 KiB, total 64 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** persistente e controlado por regras, RLS e gatilhos do CRM.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>gen_random_uuid()</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>versao</code> | <code>version</code> | <code>integer</code> | não | <code>—</code> | UNIQUE; NOT NULL | Versao armazenado por public.versoes_parametros_comerciais. | Operacional |
| 3 | <code>ano_campanha</code> | <code>campaign_year</code> | <code>smallint</code> | não | <code>—</code> | NOT NULL | Ano campanha armazenado por public.versoes_parametros_comerciais. | Operacional |
| 4 | <code>taxa_frete_base</code> | <code>freight_base_rate</code> | <code>numeric(9,6)</code> | não | <code>—</code> | NOT NULL | Taxa fracionária de frete base. | Financeiro/comercial |
| 5 | <code>taxa_ecommerce_padrao</code> | <code>default_ecommerce_rate</code> | <code>numeric(9,6)</code> | não | <code>—</code> | NOT NULL | Taxa fracionária de ecommerce padrao. | Financeiro/comercial |
| 6 | <code>taxa_perdas</code> | <code>loss_rate</code> | <code>numeric(9,6)</code> | não | <code>—</code> | NOT NULL | Taxa fracionária de perdas. | Financeiro/comercial |
| 7 | <code>taxa_despesas_gerais_administrativas</code> | <code>ga_rate</code> | <code>numeric(9,6)</code> | não | <code>—</code> | NOT NULL | Taxa fracionária de despesas gerais administrativas. | Financeiro/comercial |
| 8 | <code>taxa_impostos</code> | <code>tax_rate</code> | <code>numeric(9,6)</code> | não | <code>—</code> | NOT NULL | Taxa fracionária de impostos. | Financeiro/comercial |
| 9 | <code>margem_minima</code> | <code>minimum_margin</code> | <code>numeric(9,6)</code> | não | <code>—</code> | NOT NULL | Margem minima armazenado por public.versoes_parametros_comerciais. | Financeiro/comercial |
| 10 | <code>margem_atencao</code> | <code>attention_margin</code> | <code>numeric(9,6)</code> | não | <code>—</code> | NOT NULL | Margem atencao armazenado por public.versoes_parametros_comerciais. | Financeiro/comercial |
| 11 | <code>parametros_aplicados</code> | <code>parameter_snapshot</code> | <code>jsonb</code> | não | <code>'{}'::jsonb</code> | NOT NULL | Snapshot JSONB da política comercial aplicada à revisão, preservado mesmo após novas versões. | Estruturado/possivelmente sensível |
| 12 | <code>inicio_vigencia</code> | <code>valid_from</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Início inclusivo do período de vigência. | Operacional |
| 13 | <code>encerrado_em</code> | <code>retired_at</code> | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Data e hora referente a encerrado. | Operacional |
| 14 | <code>criado_em</code> | <code>created_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC de criação do registro. | Operacional |
| 15 | <code>criado_por</code> | <code>created_by</code> | <code>uuid</code> | sim | <code>auth.uid()</code> | FK → public.perfis_usuarios.id | Referência a public.perfis_usuarios (id). | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_estrangeira_versoes_parametros_comerciais_criado_por</code> | FOREIGN KEY | criado_por | <code>FOREIGN KEY (criado_por) REFERENCES perfis_usuarios(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_primaria_versoes_parametros_comerciais</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>chave_unica_versoes_parametros_comerciais_versao</code> | UNIQUE | versao | <code>UNIQUE (versao)</code> | sim | não |
| <code>validacao_versoes_parametros_comerciais_ano_campanha_5f9ab9</code> | CHECK | ano_campanha | <code>CHECK (ano_campanha &gt;= 2000 AND ano_campanha &lt;= 2200)</code> | sim | não |
| <code>validacao_versoes_parametros_comerciais_encerrado_em_ini_aac647</code> | CHECK | encerrado_em, inicio_vigencia | <code>CHECK (encerrado_em IS NULL OR encerrado_em &gt; inicio_vigencia)</code> | sim | não |
| <code>validacao_versoes_parametros_comerciais_margem_atencao_10e15d</code> | CHECK | margem_atencao | <code>CHECK (margem_atencao &gt;= '-1'::integer::numeric AND margem_atencao &lt;= 1::numeric)</code> | sim | não |
| <code>validacao_versoes_parametros_comerciais_margem_minima_e6edaa</code> | CHECK | margem_minima | <code>CHECK (margem_minima &gt;= '-1'::integer::numeric AND margem_minima &lt;= 1::numeric)</code> | sim | não |
| <code>validacao_versoes_parametros_comerciais_taxa_despesas_ge_f4ccdd</code> | CHECK | taxa_despesas_gerais_administrativas | <code>CHECK (taxa_despesas_gerais_administrativas &gt;= 0::numeric AND taxa_despesas_gerais_administrativas &lt;= 1::numeric)</code> | sim | não |
| <code>validacao_versoes_parametros_comerciais_taxa_ecommerce_p_bc3f85</code> | CHECK | taxa_ecommerce_padrao | <code>CHECK (taxa_ecommerce_padrao &gt;= 0::numeric AND taxa_ecommerce_padrao &lt;= 1::numeric)</code> | sim | não |
| <code>validacao_versoes_parametros_comerciais_taxa_frete_base_d539da</code> | CHECK | taxa_frete_base | <code>CHECK (taxa_frete_base &gt;= 0::numeric AND taxa_frete_base &lt;= 1::numeric)</code> | sim | não |
| <code>validacao_versoes_parametros_comerciais_taxa_impostos_e33872</code> | CHECK | taxa_impostos | <code>CHECK (taxa_impostos &gt;= 0::numeric AND taxa_impostos &lt;= 1::numeric)</code> | sim | não |
| <code>validacao_versoes_parametros_comerciais_taxa_perdas_4e0ea1</code> | CHECK | taxa_perdas | <code>CHECK (taxa_perdas &gt;= 0::numeric AND taxa_perdas &lt;= 1::numeric)</code> | sim | não |
| <code>validacao_versoes_parametros_comerciais_versao_e2acd6</code> | CHECK | versao | <code>CHECK (versao &gt; 0)</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 opcional:** <code>public.versoes_parametros_comerciais(criado_por)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Entrada:** <code>public.alcadas_aprovacao(versao_parametros_id)</code> referencia <code>public.versoes_parametros_comerciais(id)</code> pela constraint <code>chave_estrangeira_alcadas_aprovacao_versao_parametros_id</code>.
- **Entrada:** <code>public.condicoes_comerciais_produtos(versao_parametros_id)</code> referencia <code>public.versoes_parametros_comerciais(id)</code> pela constraint <code>chave_estrangeira_condicoes_comerciais_produtos_versao_p_b7cd37</code>.
- **Entrada:** <code>public.revisoes_simulacoes(versao_parametros_id)</code> referencia <code>public.versoes_parametros_comerciais(id)</code> pela constraint <code>chave_estrangeira_revisoes_simulacoes_versao_parametros_id</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_versoes_parametros_comerciais</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_versoes_parametros_comerciais ON public.versoes_parametros_comerciais USING btree (id)</code> |
| <code>chave_unica_versoes_parametros_comerciais_versao</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX chave_unica_versoes_parametros_comerciais_versao ON public.versoes_parametros_comerciais USING btree (versao)</code> |
| <code>indice_unico_versoes_parametros_comerciais_expressao_ea8400</code> | <code>btree</code> | único | <code>(encerrado_em IS NULL)</code> | <code>CREATE UNIQUE INDEX indice_unico_versoes_parametros_comerciais_expressao_ea8400 ON public.versoes_parametros_comerciais USING btree ((true)) WHERE (encerrado_em IS NULL)</code> |

#### Segurança por linha e privilégios

| Política | Modo | Operação | Papéis | USING | WITH CHECK |
|---|---|---|---|---|---|
| <code>politica_versoes_parametros_comerciais_atualizacao_29af43</code> | PERMISSIVE | <code>UPDATE</code> | authenticated | <code>pode_gerenciar_dados_mestres()</code> | <code>pode_gerenciar_dados_mestres()</code> |
| <code>politica_versoes_parametros_comerciais_insercao_d17636</code> | PERMISSIVE | <code>INSERT</code> | authenticated | — | <code>pode_gerenciar_dados_mestres()</code> |
| <code>politica_versoes_parametros_comerciais_leitura_7eca3e</code> | PERMISSIVE | <code>SELECT</code> | authenticated | <code>true</code> | — |
- **Privilégios de tabela:** anon: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; authenticated: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

| Nome | Estado | Função | Definição |
|---|---|---|---|
| <code>gatilho_versoes_parametros_comerciais_impedir_exclusao</code> | habilitado | <code>private.impedir_exclusao_comercial</code> | <code>CREATE TRIGGER gatilho_versoes_parametros_comerciais_impedir_exclusao BEFORE DELETE ON versoes_parametros_comerciais FOR EACH ROW EXECUTE FUNCTION private.impedir_exclusao_comercial()</code> |

<a id="tabela-public-condicoes_comerciais_produtos"></a>
### <code>public.condicoes_comerciais_produtos</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>public.parameter_product_values</code>.
- **Finalidade:** Preço, custo e curva de uso de cada produto em uma versão da política comercial.
- **Colunas:** 6.
- **Linhas na fotografia:** 16.
- **Tamanho:** dados 8 KiB, índices 16 KiB, total 24 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** persistente e controlado por regras, RLS e gatilhos do CRM.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>versao_parametros_id</code> | <code>parameter_version_id</code> | <code>uuid</code> | não | <code>—</code> | PK; FK → public.versoes_parametros_comerciais.id; NOT NULL | Referência a public.versoes_parametros_comerciais (id). | Identificador técnico |
| 2 | <code>produto_id</code> | <code>product_id</code> | <code>uuid</code> | não | <code>—</code> | PK; FK → public.produtos.id; NOT NULL | Referência a public.produtos (id). | Identificador técnico |
| 3 | <code>preco</code> | <code>price</code> | <code>numeric(14,2)</code> | não | <code>—</code> | NOT NULL | Preco armazenado por public.condicoes_comerciais_produtos. | Financeiro/comercial |
| 4 | <code>custo_unitario</code> | <code>unit_cost</code> | <code>numeric(14,2)</code> | não | <code>—</code> | NOT NULL | Custo unitario armazenado por public.condicoes_comerciais_produtos. | Financeiro/comercial |
| 5 | <code>curva_utilizacao</code> | <code>usage_curve</code> | <code>numeric(12,6)</code> | não | <code>1</code> | NOT NULL | Curva utilizacao armazenado por public.condicoes_comerciais_produtos. | Operacional |
| 6 | <code>ativo</code> | <code>is_active</code> | <code>boolean</code> | não | <code>true</code> | NOT NULL | Indica se o registro permanece ativo para uso operacional. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_estrangeira_condicoes_comerciais_produtos_produto_id</code> | FOREIGN KEY | produto_id | <code>FOREIGN KEY (produto_id) REFERENCES produtos(id)</code> | sim | não |
| <code>chave_estrangeira_condicoes_comerciais_produtos_versao_p_b7cd37</code> | FOREIGN KEY | versao_parametros_id | <code>FOREIGN KEY (versao_parametros_id) REFERENCES versoes_parametros_comerciais(id)</code> | sim | não |
| <code>chave_primaria_condicoes_comerciais_produtos</code> | PRIMARY KEY | versao_parametros_id, produto_id | <code>PRIMARY KEY (versao_parametros_id, produto_id)</code> | sim | não |
| <code>validacao_condicoes_comerciais_produtos_curva_utilizacao_8ac9d8</code> | CHECK | curva_utilizacao | <code>CHECK (curva_utilizacao &gt;= 0::numeric)</code> | sim | não |
| <code>validacao_condicoes_comerciais_produtos_custo_unitario_9afc63</code> | CHECK | custo_unitario | <code>CHECK (custo_unitario &gt;= 0::numeric)</code> | sim | não |
| <code>validacao_condicoes_comerciais_produtos_preco_ba8112</code> | CHECK | preco | <code>CHECK (preco &gt;= 0::numeric)</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 obrigatória:** <code>public.condicoes_comerciais_produtos(produto_id)</code> → <code>public.produtos(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.
- **Saída — N:1 obrigatória:** <code>public.condicoes_comerciais_produtos(versao_parametros_id)</code> → <code>public.versoes_parametros_comerciais(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_condicoes_comerciais_produtos</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_condicoes_comerciais_produtos ON public.condicoes_comerciais_produtos USING btree (versao_parametros_id, produto_id)</code> |

#### Segurança por linha e privilégios

| Política | Modo | Operação | Papéis | USING | WITH CHECK |
|---|---|---|---|---|---|
| <code>politica_condicoes_comerciais_produtos_atualizacao_86ff74</code> | PERMISSIVE | <code>UPDATE</code> | authenticated | <code>pode_gerenciar_dados_mestres()</code> | <code>pode_gerenciar_dados_mestres()</code> |
| <code>politica_condicoes_comerciais_produtos_insercao_fd0d4f</code> | PERMISSIVE | <code>INSERT</code> | authenticated | — | <code>pode_gerenciar_dados_mestres()</code> |
| <code>politica_condicoes_comerciais_produtos_leitura_011aea</code> | PERMISSIVE | <code>SELECT</code> | authenticated | <code>true</code> | — |
- **Privilégios de tabela:** anon: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; authenticated: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

| Nome | Estado | Função | Definição |
|---|---|---|---|
| <code>gatilho_condicoes_comerciais_produtos_impedir_alteracao</code> | habilitado | <code>private.impedir_alteracao</code> | <code>CREATE TRIGGER gatilho_condicoes_comerciais_produtos_impedir_alteracao BEFORE DELETE OR UPDATE ON condicoes_comerciais_produtos FOR EACH ROW EXECUTE FUNCTION private.impedir_alteracao()</code> |
| <code>gatilho_condicoes_comerciais_produtos_impedir_exclusao</code> | habilitado | <code>private.impedir_exclusao_comercial</code> | <code>CREATE TRIGGER gatilho_condicoes_comerciais_produtos_impedir_exclusao BEFORE DELETE ON condicoes_comerciais_produtos FOR EACH ROW EXECUTE FUNCTION private.impedir_exclusao_comercial()</code> |

<a id="tabela-public-alcadas_aprovacao"></a>
### <code>public.alcadas_aprovacao</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>public.approval_tiers</code>.
- **Finalidade:** Limites de desconto e margem que determinam a alçada necessária para aprovação.
- **Colunas:** 4.
- **Linhas na fotografia:** 5.
- **Tamanho:** dados 8 KiB, índices 16 KiB, total 32 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** persistente e controlado por regras, RLS e gatilhos do CRM.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>versao_parametros_id</code> | <code>parameter_version_id</code> | <code>uuid</code> | não | <code>—</code> | PK; FK → public.versoes_parametros_comerciais.id; NOT NULL | Referência a public.versoes_parametros_comerciais (id). | Identificador técnico |
| 2 | <code>codigo_papel_acesso</code> | <code>role_code</code> | <code>text; collation default</code> | não | <code>—</code> | PK; FK → public.papeis_acesso.codigo; NOT NULL | Referência a public.papeis_acesso (codigo). | Operacional |
| 3 | <code>desconto_maximo</code> | <code>max_discount</code> | <code>numeric(9,6)</code> | sim | <code>—</code> | — | Desconto maximo armazenado por public.alcadas_aprovacao. | Financeiro/comercial |
| 4 | <code>habilitado</code> | <code>is_enabled</code> | <code>boolean</code> | não | <code>true</code> | NOT NULL | Habilitado armazenado por public.alcadas_aprovacao. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_estrangeira_alcadas_aprovacao_codigo_papel_acesso</code> | FOREIGN KEY | codigo_papel_acesso | <code>FOREIGN KEY (codigo_papel_acesso) REFERENCES papeis_acesso(codigo)</code> | sim | não |
| <code>chave_estrangeira_alcadas_aprovacao_versao_parametros_id</code> | FOREIGN KEY | versao_parametros_id | <code>FOREIGN KEY (versao_parametros_id) REFERENCES versoes_parametros_comerciais(id)</code> | sim | não |
| <code>chave_primaria_alcadas_aprovacao</code> | PRIMARY KEY | versao_parametros_id, codigo_papel_acesso | <code>PRIMARY KEY (versao_parametros_id, codigo_papel_acesso)</code> | sim | não |
| <code>validacao_alcadas_aprovacao_desconto_maximo_bdd72e</code> | CHECK | desconto_maximo | <code>CHECK (desconto_maximo IS NULL OR desconto_maximo &gt;= 0::numeric AND desconto_maximo &lt;= 1::numeric)</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 obrigatória:** <code>public.alcadas_aprovacao(codigo_papel_acesso)</code> → <code>public.papeis_acesso(codigo)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.
- **Saída — N:1 obrigatória:** <code>public.alcadas_aprovacao(versao_parametros_id)</code> → <code>public.versoes_parametros_comerciais(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_alcadas_aprovacao</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_alcadas_aprovacao ON public.alcadas_aprovacao USING btree (versao_parametros_id, codigo_papel_acesso)</code> |

#### Segurança por linha e privilégios

| Política | Modo | Operação | Papéis | USING | WITH CHECK |
|---|---|---|---|---|---|
| <code>politica_alcadas_aprovacao_atualizacao_597446</code> | PERMISSIVE | <code>UPDATE</code> | authenticated | <code>pode_gerenciar_dados_mestres()</code> | <code>pode_gerenciar_dados_mestres()</code> |
| <code>politica_alcadas_aprovacao_insercao_8e3198</code> | PERMISSIVE | <code>INSERT</code> | authenticated | — | <code>pode_gerenciar_dados_mestres()</code> |
| <code>politica_alcadas_aprovacao_leitura_c9eb2a</code> | PERMISSIVE | <code>SELECT</code> | authenticated | <code>true</code> | — |
- **Privilégios de tabela:** anon: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; authenticated: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

| Nome | Estado | Função | Definição |
|---|---|---|---|
| <code>gatilho_alcadas_aprovacao_impedir_alteracao</code> | habilitado | <code>private.impedir_alteracao</code> | <code>CREATE TRIGGER gatilho_alcadas_aprovacao_impedir_alteracao BEFORE DELETE OR UPDATE ON alcadas_aprovacao FOR EACH ROW EXECUTE FUNCTION private.impedir_alteracao()</code> |
| <code>gatilho_alcadas_aprovacao_impedir_exclusao</code> | habilitado | <code>private.impedir_exclusao_comercial</code> | <code>CREATE TRIGGER gatilho_alcadas_aprovacao_impedir_exclusao BEFORE DELETE ON alcadas_aprovacao FOR EACH ROW EXECUTE FUNCTION private.impedir_exclusao_comercial()</code> |

<a id="tabela-public-simulacoes"></a>
### <code>public.simulacoes</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>public.simulations</code>.
- **Finalidade:** Identidade e estado de cada cenário de simulação financeira da oportunidade.
- **Colunas:** 12.
- **Linhas na fotografia:** 0.
- **Tamanho:** dados 0 B, índices 16 KiB, total 24 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** persistente e controlado por regras, RLS e gatilhos do CRM.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>gen_random_uuid()</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>oportunidade_id</code> | <code>opportunity_id</code> | <code>uuid</code> | não | <code>—</code> | FK → public.oportunidades.id; NOT NULL | Referência a public.oportunidades (id). | Identificador técnico |
| 3 | <code>nome</code> | <code>name</code> | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Nome legível apresentado aos usuários. | Operacional |
| 4 | <code>situacao</code> | <code>status</code> | <code>text; collation default</code> | não | <code>'draft'::text</code> | NOT NULL | Situação atual do registro dentro de seu ciclo de vida. | Operacional |
| 5 | <code>revisao_atual</code> | <code>current_revision</code> | <code>integer</code> | não | <code>0</code> | NOT NULL | Revisao atual armazenado por public.simulacoes. | Operacional |
| 6 | <code>copiado_de_id</code> | <code>copied_from_id</code> | <code>uuid</code> | sim | <code>—</code> | FK → public.simulacoes.id | Referência a public.simulacoes (id). | Identificador técnico |
| 7 | <code>arquivado_em</code> | <code>archived_at</code> | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Data e hora em que o registro foi arquivado logicamente. | Operacional |
| 8 | <code>criado_em</code> | <code>created_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC de criação do registro. | Operacional |
| 9 | <code>atualizado_em</code> | <code>updated_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC da última alteração do registro. | Operacional |
| 10 | <code>criado_por</code> | <code>created_by</code> | <code>uuid</code> | sim | <code>auth.uid()</code> | FK → public.perfis_usuarios.id | Referência a public.perfis_usuarios (id). | Operacional |
| 11 | <code>atualizado_por</code> | <code>updated_by</code> | <code>uuid</code> | sim | <code>auth.uid()</code> | FK → public.perfis_usuarios.id | Referência a public.perfis_usuarios (id). | Operacional |
| 12 | <code>versao_registro</code> | <code>row_version</code> | <code>bigint</code> | não | <code>1</code> | NOT NULL | Contador usado para controle de concorrência e versionamento otimista. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_estrangeira_simulacoes_atualizado_por</code> | FOREIGN KEY | atualizado_por | <code>FOREIGN KEY (atualizado_por) REFERENCES perfis_usuarios(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_simulacoes_copiado_de_id</code> | FOREIGN KEY | copiado_de_id | <code>FOREIGN KEY (copiado_de_id) REFERENCES simulacoes(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_simulacoes_criado_por</code> | FOREIGN KEY | criado_por | <code>FOREIGN KEY (criado_por) REFERENCES perfis_usuarios(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_simulacoes_oportunidade_id</code> | FOREIGN KEY | oportunidade_id | <code>FOREIGN KEY (oportunidade_id) REFERENCES oportunidades(id)</code> | sim | não |
| <code>chave_primaria_simulacoes</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>validacao_simulacoes_revisao_atual_755f60</code> | CHECK | revisao_atual | <code>CHECK (revisao_atual &gt;= 0)</code> | sim | não |
| <code>validacao_simulacoes_situacao_8ab953</code> | CHECK | situacao | <code>CHECK (situacao = ANY (ARRAY['draft'::text, 'saved'::text, 'awaiting_approval'::text, 'approved'::text, 'proposal_generated'::text, 'rejected'::text]))</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 opcional:** <code>public.simulacoes(atualizado_por)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — N:1 opcional:** <code>public.simulacoes(copiado_de_id)</code> → <code>public.simulacoes(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — N:1 opcional:** <code>public.simulacoes(criado_por)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — N:1 obrigatória:** <code>public.simulacoes(oportunidade_id)</code> → <code>public.oportunidades(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.
- **Entrada:** <code>public.revisoes_simulacoes(simulacao_id)</code> referencia <code>public.simulacoes(id)</code> pela constraint <code>chave_estrangeira_revisoes_simulacoes_simulacao_id</code>.
- **Entrada:** <code>public.simulacoes(copiado_de_id)</code> referencia <code>public.simulacoes(id)</code> pela constraint <code>chave_estrangeira_simulacoes_copiado_de_id</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_simulacoes</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_simulacoes ON public.simulacoes USING btree (id)</code> |
| <code>indice_simulacoes_oportunidade_id_atualizado_em_8bfc5a</code> | <code>btree</code> | normal | <code>(arquivado_em IS NULL)</code> | <code>CREATE INDEX indice_simulacoes_oportunidade_id_atualizado_em_8bfc5a ON public.simulacoes USING btree (oportunidade_id, atualizado_em DESC) WHERE (arquivado_em IS NULL)</code> |

#### Segurança por linha e privilégios

| Política | Modo | Operação | Papéis | USING | WITH CHECK |
|---|---|---|---|---|---|
| <code>politica_simulacoes_atualizacao_8119fa</code> | PERMISSIVE | <code>UPDATE</code> | authenticated | <code>pode_acessar_oportunidade(oportunidade_id)</code> | <code>pode_acessar_oportunidade(oportunidade_id)</code> |
| <code>politica_simulacoes_insercao_1ed6bd</code> | PERMISSIVE | <code>INSERT</code> | authenticated | — | <code>pode_acessar_oportunidade(oportunidade_id)</code> |
| <code>politica_simulacoes_leitura_4df0c0</code> | PERMISSIVE | <code>SELECT</code> | authenticated | <code>pode_acessar_oportunidade(oportunidade_id)</code> | — |
- **Privilégios de tabela:** anon: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; authenticated: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

| Nome | Estado | Função | Definição |
|---|---|---|---|
| <code>gatilho_simulacoes_atualizar_metadados</code> | habilitado | <code>private.atualizar_registro</code> | <code>CREATE TRIGGER gatilho_simulacoes_atualizar_metadados BEFORE UPDATE ON simulacoes FOR EACH ROW EXECUTE FUNCTION private.atualizar_registro()</code> |
| <code>gatilho_simulacoes_auditoria</code> | habilitado | <code>auditoria.registrar_alteracao</code> | <code>CREATE TRIGGER gatilho_simulacoes_auditoria AFTER INSERT OR DELETE OR UPDATE ON simulacoes FOR EACH ROW EXECUTE FUNCTION auditoria.registrar_alteracao()</code> |
| <code>gatilho_simulacoes_impedir_exclusao</code> | habilitado | <code>private.impedir_exclusao_comercial</code> | <code>CREATE TRIGGER gatilho_simulacoes_impedir_exclusao BEFORE DELETE ON simulacoes FOR EACH ROW EXECUTE FUNCTION private.impedir_exclusao_comercial()</code> |

<a id="tabela-public-revisoes_simulacoes"></a>
### <code>public.revisoes_simulacoes</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>public.simulation_revisions</code>.
- **Finalidade:** Revisões imutáveis da simulação, com snapshots de entrada, parâmetros e resultados.
- **Colunas:** 28.
- **Linhas na fotografia:** 0.
- **Tamanho:** dados 0 B, índices 24 KiB, total 32 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** histórico/append-only ou protegido contra mutação.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>gen_random_uuid()</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>simulacao_id</code> | <code>simulation_id</code> | <code>uuid</code> | não | <code>—</code> | FK → public.simulacoes.id; UNIQUE; NOT NULL | Referência a public.simulacoes (id). | Identificador técnico |
| 3 | <code>numero_revisao</code> | <code>revision_number</code> | <code>integer</code> | não | <code>—</code> | UNIQUE; NOT NULL | Numero revisao armazenado por public.revisoes_simulacoes. | Operacional |
| 4 | <code>versao_parametros_id</code> | <code>parameter_version_id</code> | <code>uuid</code> | não | <code>—</code> | FK → public.versoes_parametros_comerciais.id; NOT NULL | Referência a public.versoes_parametros_comerciais (id). | Identificador técnico |
| 5 | <code>escola_id</code> | <code>school_id</code> | <code>uuid</code> | não | <code>—</code> | FK → public.escolas.id; NOT NULL | Referência a public.escolas (id). | Identificador técnico |
| 6 | <code>modelo_venda</code> | <code>sale_model</code> | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Modelo comercial usado no cálculo e na contratação. | Operacional |
| 7 | <code>anos_contrato</code> | <code>contract_years</code> | <code>smallint</code> | não | <code>—</code> | NOT NULL | Prazo total do contrato em anos. | Operacional |
| 8 | <code>quantidade_parcelas</code> | <code>installments</code> | <code>smallint</code> | não | <code>—</code> | NOT NULL | Quantidade de parcelas. | Operacional |
| 9 | <code>concorrente</code> | <code>competitor</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Concorrente armazenado por public.revisoes_simulacoes. | Operacional |
| 10 | <code>tipo_negociacao</code> | <code>deal_type</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Tipo negociacao armazenado por public.revisoes_simulacoes. | Operacional |
| 11 | <code>janela_saida</code> | <code>exit_window</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Janela saida armazenado por public.revisoes_simulacoes. | Operacional |
| 12 | <code>observacoes</code> | <code>observations</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Observacoes armazenado por public.revisoes_simulacoes. | Operacional |
| 13 | <code>receita_bruta</code> | <code>gross_revenue</code> | <code>numeric(14,2)</code> | não | <code>0</code> | NOT NULL | Receita bruta armazenado por public.revisoes_simulacoes. | Financeiro/comercial |
| 14 | <code>receita_negociada</code> | <code>negotiated_revenue</code> | <code>numeric(14,2)</code> | não | <code>0</code> | NOT NULL | Receita negociada armazenado por public.revisoes_simulacoes. | Financeiro/comercial |
| 15 | <code>receita_liquida</code> | <code>net_revenue</code> | <code>numeric(14,2)</code> | não | <code>0</code> | NOT NULL | Receita liquida armazenado por public.revisoes_simulacoes. | Financeiro/comercial |
| 16 | <code>contribuicao</code> | <code>contribution</code> | <code>numeric(14,2)</code> | não | <code>0</code> | NOT NULL | Contribuicao armazenado por public.revisoes_simulacoes. | Operacional |
| 17 | <code>margem</code> | <code>margin</code> | <code>numeric(9,6)</code> | não | <code>0</code> | NOT NULL | Margem armazenado por public.revisoes_simulacoes. | Financeiro/comercial |
| 18 | <code>desconto_ponderado</code> | <code>weighted_discount</code> | <code>numeric(9,6)</code> | não | <code>0</code> | NOT NULL | Desconto ponderado armazenado por public.revisoes_simulacoes. | Financeiro/comercial |
| 19 | <code>codigo_papel_necessario</code> | <code>required_role_code</code> | <code>text; collation default</code> | sim | <code>—</code> | FK → public.papeis_acesso.codigo | Referência a public.papeis_acesso (codigo). | Operacional |
| 20 | <code>aprovacao_necessaria</code> | <code>approval_required</code> | <code>boolean</code> | não | <code>false</code> | NOT NULL | Aprovacao necessaria armazenado por public.revisoes_simulacoes. | Operacional |
| 21 | <code>situacao_politica</code> | <code>policy_health</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Situacao politica armazenado por public.revisoes_simulacoes. | Operacional |
| 22 | <code>dados_entrada</code> | <code>input_snapshot</code> | <code>jsonb</code> | não | <code>—</code> | NOT NULL | Snapshot JSONB imutável das entradas usadas no cálculo; o banco preserva o objeto, mas não impõe JSON Schema interno. | Estruturado/possivelmente sensível |
| 23 | <code>dados_resultado</code> | <code>result_snapshot</code> | <code>jsonb</code> | não | <code>—</code> | NOT NULL | Snapshot JSONB imutável dos resultados calculados para reprodução e auditoria. | Estruturado/possivelmente sensível |
| 24 | <code>parametros_aplicados</code> | <code>parameter_snapshot</code> | <code>jsonb</code> | não | <code>—</code> | NOT NULL | Snapshot JSONB da política comercial aplicada à revisão, preservado mesmo após novas versões. | Estruturado/possivelmente sensível |
| 25 | <code>situacao_auditoria</code> | <code>audit_status</code> | <code>text; collation default</code> | não | <code>'complete'::text</code> | NOT NULL | Situacao auditoria armazenado por public.revisoes_simulacoes. | Operacional |
| 26 | <code>copiado_de_id</code> | <code>copied_from_id</code> | <code>uuid</code> | sim | <code>—</code> | FK → public.revisoes_simulacoes.id | Referência a public.revisoes_simulacoes (id). | Identificador técnico |
| 27 | <code>criado_em</code> | <code>created_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC de criação do registro. | Operacional |
| 28 | <code>criado_por</code> | <code>created_by</code> | <code>uuid</code> | sim | <code>auth.uid()</code> | FK → public.perfis_usuarios.id | Referência a public.perfis_usuarios (id). | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_estrangeira_revisoes_simulacoes_codigo_papel_necessario</code> | FOREIGN KEY | codigo_papel_necessario | <code>FOREIGN KEY (codigo_papel_necessario) REFERENCES papeis_acesso(codigo)</code> | sim | não |
| <code>chave_estrangeira_revisoes_simulacoes_copiado_de_id</code> | FOREIGN KEY | copiado_de_id | <code>FOREIGN KEY (copiado_de_id) REFERENCES revisoes_simulacoes(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_revisoes_simulacoes_criado_por</code> | FOREIGN KEY | criado_por | <code>FOREIGN KEY (criado_por) REFERENCES perfis_usuarios(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_revisoes_simulacoes_escola_id</code> | FOREIGN KEY | escola_id | <code>FOREIGN KEY (escola_id) REFERENCES escolas(id)</code> | sim | não |
| <code>chave_estrangeira_revisoes_simulacoes_simulacao_id</code> | FOREIGN KEY | simulacao_id | <code>FOREIGN KEY (simulacao_id) REFERENCES simulacoes(id)</code> | sim | não |
| <code>chave_estrangeira_revisoes_simulacoes_versao_parametros_id</code> | FOREIGN KEY | versao_parametros_id | <code>FOREIGN KEY (versao_parametros_id) REFERENCES versoes_parametros_comerciais(id)</code> | sim | não |
| <code>chave_primaria_revisoes_simulacoes</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>chave_unica_revisoes_simulacoes_simulacao_id_numero_revisao</code> | UNIQUE | simulacao_id, numero_revisao | <code>UNIQUE (simulacao_id, numero_revisao)</code> | sim | não |
| <code>validacao_revisoes_simulacoes_anos_contrato_1d51d0</code> | CHECK | anos_contrato | <code>CHECK (anos_contrato &gt;= 1 AND anos_contrato &lt;= 10)</code> | sim | não |
| <code>validacao_revisoes_simulacoes_modelo_venda_517879</code> | CHECK | modelo_venda | <code>CHECK (modelo_venda = ANY (ARRAY['B2B'::text, 'B2B2C'::text]))</code> | sim | não |
| <code>validacao_revisoes_simulacoes_numero_revisao_746909</code> | CHECK | numero_revisao | <code>CHECK (numero_revisao &gt; 0)</code> | sim | não |
| <code>validacao_revisoes_simulacoes_quantidade_parcelas_5a901f</code> | CHECK | quantidade_parcelas | <code>CHECK (quantidade_parcelas &gt; 0)</code> | sim | não |
| <code>validacao_revisoes_simulacoes_situacao_auditoria_3fad1b</code> | CHECK | situacao_auditoria | <code>CHECK (situacao_auditoria = ANY (ARRAY['complete'::text, 'historical_parameters_unavailable'::text]))</code> | sim | não |
| <code>validacao_revisoes_simulacoes_situacao_politica_fd2eef</code> | CHECK | situacao_politica | <code>CHECK (situacao_politica IS NULL OR (situacao_politica = ANY (ARRAY['healthy'::text, 'attention'::text, 'out_of_policy'::text])))</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 opcional:** <code>public.revisoes_simulacoes(codigo_papel_necessario)</code> → <code>public.papeis_acesso(codigo)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.
- **Saída — N:1 opcional:** <code>public.revisoes_simulacoes(copiado_de_id)</code> → <code>public.revisoes_simulacoes(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — N:1 opcional:** <code>public.revisoes_simulacoes(criado_por)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — N:1 obrigatória:** <code>public.revisoes_simulacoes(escola_id)</code> → <code>public.escolas(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.
- **Saída — N:1 obrigatória:** <code>public.revisoes_simulacoes(simulacao_id)</code> → <code>public.simulacoes(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.
- **Saída — N:1 obrigatória:** <code>public.revisoes_simulacoes(versao_parametros_id)</code> → <code>public.versoes_parametros_comerciais(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.
- **Entrada:** <code>public.propostas(revisao_simulacao_id)</code> referencia <code>public.revisoes_simulacoes(id)</code> pela constraint <code>chave_estrangeira_propostas_revisao_simulacao_id</code>.
- **Entrada:** <code>public.resultados_anuais_simulacoes(revisao_simulacao_id)</code> referencia <code>public.revisoes_simulacoes(id)</code> pela constraint <code>chave_estrangeira_resultados_anuais_simulacoes_revisao_s_b8ab24</code>.
- **Entrada:** <code>public.revisoes_simulacoes(copiado_de_id)</code> referencia <code>public.revisoes_simulacoes(id)</code> pela constraint <code>chave_estrangeira_revisoes_simulacoes_copiado_de_id</code>.
- **Entrada:** <code>public.series_ensino_simulacoes(revisao_simulacao_id)</code> referencia <code>public.revisoes_simulacoes(id)</code> pela constraint <code>chave_estrangeira_series_ensino_simulacoes_revisao_simulacao_id</code>.
- **Entrada:** <code>public.solicitacoes_aprovacao(revisao_simulacao_id)</code> referencia <code>public.revisoes_simulacoes(id)</code> pela constraint <code>chave_estrangeira_solicitacoes_aprovacao_revisao_simulacao_id</code>.
- **Entrada:** <code>public.versoes_matriz_core(revisao_simulacao_origem_id)</code> referencia <code>public.revisoes_simulacoes(id)</code> pela constraint <code>chave_estrangeira_versoes_matriz_core_revisao_simulacao__63cf88</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_revisoes_simulacoes</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_revisoes_simulacoes ON public.revisoes_simulacoes USING btree (id)</code> |
| <code>chave_unica_revisoes_simulacoes_simulacao_id_numero_revisao</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX chave_unica_revisoes_simulacoes_simulacao_id_numero_revisao ON public.revisoes_simulacoes USING btree (simulacao_id, numero_revisao)</code> |
| <code>indice_revisoes_simulacoes_simulacao_id_numero_revisao_d719a8</code> | <code>btree</code> | normal | — | <code>CREATE INDEX indice_revisoes_simulacoes_simulacao_id_numero_revisao_d719a8 ON public.revisoes_simulacoes USING btree (simulacao_id, numero_revisao DESC)</code> |

#### Segurança por linha e privilégios

| Política | Modo | Operação | Papéis | USING | WITH CHECK |
|---|---|---|---|---|---|
| <code>politica_revisoes_simulacoes_insercao_830c34</code> | PERMISSIVE | <code>INSERT</code> | authenticated | — | <code>(EXISTS ( SELECT 1    FROM simulacoes s   WHERE ((s.id = revisoes_simulacoes.simulacao_id) AND pode_acessar_oportunidade(s.oportunidade_id))))</code> |
| <code>politica_revisoes_simulacoes_leitura_5fb34e</code> | PERMISSIVE | <code>SELECT</code> | authenticated | <code>(EXISTS ( SELECT 1    FROM simulacoes s   WHERE ((s.id = revisoes_simulacoes.simulacao_id) AND pode_acessar_oportunidade(s.oportunidade_id))))</code> | — |
- **Privilégios de tabela:** anon: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; authenticated: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

| Nome | Estado | Função | Definição |
|---|---|---|---|
| <code>gatilho_revisoes_simulacoes_impedir_alteracao</code> | habilitado | <code>private.impedir_alteracao</code> | <code>CREATE TRIGGER gatilho_revisoes_simulacoes_impedir_alteracao BEFORE DELETE OR UPDATE ON revisoes_simulacoes FOR EACH ROW EXECUTE FUNCTION private.impedir_alteracao()</code> |
| <code>gatilho_revisoes_simulacoes_impedir_exclusao</code> | habilitado | <code>private.impedir_exclusao_comercial</code> | <code>CREATE TRIGGER gatilho_revisoes_simulacoes_impedir_exclusao BEFORE DELETE ON revisoes_simulacoes FOR EACH ROW EXECUTE FUNCTION private.impedir_exclusao_comercial()</code> |

<a id="tabela-public-series_ensino_simulacoes"></a>
### <code>public.series_ensino_simulacoes</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>public.simulation_series</code>.
- **Finalidade:** Séries escolares que compõem uma revisão de simulação.
- **Colunas:** 8.
- **Linhas na fotografia:** 0.
- **Tamanho:** dados 0 B, índices 24 KiB, total 32 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** persistente e controlado por regras, RLS e gatilhos do CRM.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>gen_random_uuid()</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>revisao_simulacao_id</code> | <code>simulation_revision_id</code> | <code>uuid</code> | não | <code>—</code> | FK → public.revisoes_simulacoes.id; UNIQUE; NOT NULL | Referência a public.revisoes_simulacoes (id). | Identificador técnico |
| 3 | <code>segmento_ensino_id</code> | <code>segment_id</code> | <code>uuid</code> | não | <code>—</code> | FK → public.segmentos_ensino.id; UNIQUE; NOT NULL | Referência a public.segmentos_ensino (id). | Identificador técnico |
| 4 | <code>serie</code> | <code>grade</code> | <code>text; collation default</code> | não | <code>—</code> | UNIQUE; NOT NULL | Serie armazenado por public.series_ensino_simulacoes. | Operacional |
| 5 | <code>quantidade_alunos</code> | <code>student_count</code> | <code>integer</code> | não | <code>—</code> | NOT NULL | Quantidade de alunos. | Operacional |
| 6 | <code>quantidade_disciplinas</code> | <code>discipline_count</code> | <code>smallint</code> | não | <code>1</code> | NOT NULL | Quantidade de disciplinas. | Operacional |
| 7 | <code>ordem_exibicao</code> | <code>display_order</code> | <code>smallint</code> | não | <code>—</code> | UNIQUE; NOT NULL | Ordem exibicao armazenado por public.series_ensino_simulacoes. | Operacional |
| 8 | <code>copiado_de_id</code> | <code>copied_from_id</code> | <code>uuid</code> | sim | <code>—</code> | FK → public.series_ensino_simulacoes.id | Referência a public.series_ensino_simulacoes (id). | Identificador técnico |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_estrangeira_series_ensino_simulacoes_copiado_de_id</code> | FOREIGN KEY | copiado_de_id | <code>FOREIGN KEY (copiado_de_id) REFERENCES series_ensino_simulacoes(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_series_ensino_simulacoes_revisao_simulacao_id</code> | FOREIGN KEY | revisao_simulacao_id | <code>FOREIGN KEY (revisao_simulacao_id) REFERENCES revisoes_simulacoes(id) ON DELETE CASCADE</code> | sim | não |
| <code>chave_estrangeira_series_ensino_simulacoes_segmento_ensino_id</code> | FOREIGN KEY | segmento_ensino_id | <code>FOREIGN KEY (segmento_ensino_id) REFERENCES segmentos_ensino(id)</code> | sim | não |
| <code>chave_primaria_series_ensino_simulacoes</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>chave_unica_series_ensino_simulacoes_revisao_simulacao_i_85c5f4</code> | UNIQUE | revisao_simulacao_id, ordem_exibicao | <code>UNIQUE (revisao_simulacao_id, ordem_exibicao)</code> | sim | não |
| <code>chave_unica_series_ensino_simulacoes_revisao_simulacao_i_fa21e5</code> | UNIQUE | revisao_simulacao_id, segmento_ensino_id, serie | <code>UNIQUE (revisao_simulacao_id, segmento_ensino_id, serie)</code> | sim | não |
| <code>validacao_series_ensino_simulacoes_quantidade_alunos_2f5708</code> | CHECK | quantidade_alunos | <code>CHECK (quantidade_alunos &gt;= 0)</code> | sim | não |
| <code>validacao_series_ensino_simulacoes_quantidade_disciplina_fc84f0</code> | CHECK | quantidade_disciplinas | <code>CHECK (quantidade_disciplinas &gt; 0)</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 opcional:** <code>public.series_ensino_simulacoes(copiado_de_id)</code> → <code>public.series_ensino_simulacoes(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — N:1 obrigatória:** <code>public.series_ensino_simulacoes(revisao_simulacao_id)</code> → <code>public.revisoes_simulacoes(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>CASCADE</code>.
- **Saída — N:1 obrigatória:** <code>public.series_ensino_simulacoes(segmento_ensino_id)</code> → <code>public.segmentos_ensino(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.
- **Entrada:** <code>public.configuracoes_ecommerce_simulacoes(serie_simulacao_id)</code> referencia <code>public.series_ensino_simulacoes(id)</code> pela constraint <code>chave_estrangeira_configuracoes_ecommerce_simulacoes_ser_fd6c32</code>.
- **Entrada:** <code>public.itens_bonificacao_simulacoes(serie_simulacao_id)</code> referencia <code>public.series_ensino_simulacoes(id)</code> pela constraint <code>chave_estrangeira_itens_bonificacao_simulacoes_serie_sim_073c37</code>.
- **Entrada:** <code>public.produtos_series_simulacoes(serie_simulacao_id)</code> referencia <code>public.series_ensino_simulacoes(id)</code> pela constraint <code>chave_estrangeira_produtos_series_simulacoes_serie_simulacao_id</code>.
- **Entrada:** <code>public.series_ensino_simulacoes(copiado_de_id)</code> referencia <code>public.series_ensino_simulacoes(id)</code> pela constraint <code>chave_estrangeira_series_ensino_simulacoes_copiado_de_id</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_series_ensino_simulacoes</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_series_ensino_simulacoes ON public.series_ensino_simulacoes USING btree (id)</code> |
| <code>chave_unica_series_ensino_simulacoes_revisao_simulacao_i_85c5f4</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX chave_unica_series_ensino_simulacoes_revisao_simulacao_i_85c5f4 ON public.series_ensino_simulacoes USING btree (revisao_simulacao_id, ordem_exibicao)</code> |
| <code>chave_unica_series_ensino_simulacoes_revisao_simulacao_i_fa21e5</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX chave_unica_series_ensino_simulacoes_revisao_simulacao_i_fa21e5 ON public.series_ensino_simulacoes USING btree (revisao_simulacao_id, segmento_ensino_id, serie)</code> |

#### Segurança por linha e privilégios

| Política | Modo | Operação | Papéis | USING | WITH CHECK |
|---|---|---|---|---|---|
| <code>politica_series_ensino_simulacoes_insercao_ecf174</code> | PERMISSIVE | <code>INSERT</code> | authenticated | — | <code>(EXISTS ( SELECT 1    FROM (revisoes_simulacoes r      JOIN simulacoes s ON ((s.id = r.simulacao_id)))   WHERE ((r.id = series_ensino_simulacoes.revisao_simulacao_id) AND pode_acessar_oportunidade(s.oportunidade_id))))</code> |
| <code>politica_series_ensino_simulacoes_leitura_9a5402</code> | PERMISSIVE | <code>SELECT</code> | authenticated | <code>(EXISTS ( SELECT 1    FROM (revisoes_simulacoes r      JOIN simulacoes s ON ((s.id = r.simulacao_id)))   WHERE ((r.id = series_ensino_simulacoes.revisao_simulacao_id) AND pode_acessar_oportunidade(s.oportunidade_id))))</code> | — |
- **Privilégios de tabela:** anon: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; authenticated: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

| Nome | Estado | Função | Definição |
|---|---|---|---|
| <code>gatilho_series_ensino_simulacoes_impedir_exclusao</code> | habilitado | <code>private.impedir_exclusao_comercial</code> | <code>CREATE TRIGGER gatilho_series_ensino_simulacoes_impedir_exclusao BEFORE DELETE ON series_ensino_simulacoes FOR EACH ROW EXECUTE FUNCTION private.impedir_exclusao_comercial()</code> |

<a id="tabela-public-produtos_series_simulacoes"></a>
### <code>public.produtos_series_simulacoes</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>public.simulation_series_products</code>.
- **Finalidade:** Produtos atribuídos às séries de uma revisão de simulação.
- **Colunas:** 7.
- **Linhas na fotografia:** 0.
- **Tamanho:** dados 0 B, índices 24 KiB, total 32 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** persistente e controlado por regras, RLS e gatilhos do CRM.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>gen_random_uuid()</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>serie_simulacao_id</code> | <code>simulation_series_id</code> | <code>uuid</code> | não | <code>—</code> | FK → public.series_ensino_simulacoes.id; UNIQUE; NOT NULL | Referência a public.series_ensino_simulacoes (id). | Identificador técnico |
| 3 | <code>produto_id</code> | <code>product_id</code> | <code>uuid</code> | não | <code>—</code> | FK → public.produtos.id; UNIQUE; NOT NULL | Referência a public.produtos (id). | Identificador técnico |
| 4 | <code>tipo_produto</code> | <code>product_kind</code> | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Tipo produto armazenado por public.produtos_series_simulacoes. | Operacional |
| 5 | <code>origem_desconto</code> | <code>discount_origin</code> | <code>text; collation default</code> | não | <code>'manual'::text</code> | NOT NULL | Origem desconto armazenado por public.produtos_series_simulacoes. | Financeiro/comercial |
| 6 | <code>taxa_desconto_base</code> | <code>base_discount_rate</code> | <code>numeric(9,6)</code> | não | <code>0</code> | NOT NULL | Taxa fracionária de desconto base. | Financeiro/comercial |
| 7 | <code>copiado_de_id</code> | <code>copied_from_id</code> | <code>uuid</code> | sim | <code>—</code> | FK → public.produtos_series_simulacoes.id | Referência a public.produtos_series_simulacoes (id). | Identificador técnico |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_estrangeira_produtos_series_simulacoes_copiado_de_id</code> | FOREIGN KEY | copiado_de_id | <code>FOREIGN KEY (copiado_de_id) REFERENCES produtos_series_simulacoes(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_produtos_series_simulacoes_produto_id</code> | FOREIGN KEY | produto_id | <code>FOREIGN KEY (produto_id) REFERENCES produtos(id)</code> | sim | não |
| <code>chave_estrangeira_produtos_series_simulacoes_serie_simulacao_id</code> | FOREIGN KEY | serie_simulacao_id | <code>FOREIGN KEY (serie_simulacao_id) REFERENCES series_ensino_simulacoes(id) ON DELETE CASCADE</code> | sim | não |
| <code>chave_primaria_produtos_series_simulacoes</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>chave_unica_produtos_series_simulacoes_serie_simulacao_i_8de037</code> | UNIQUE | serie_simulacao_id, produto_id | <code>UNIQUE (serie_simulacao_id, produto_id)</code> | sim | não |
| <code>validacao_produtos_series_simulacoes_origem_desconto_dda03b</code> | CHECK | origem_desconto | <code>CHECK (origem_desconto = ANY (ARRAY['inherited'::text, 'manual'::text]))</code> | sim | não |
| <code>validacao_produtos_series_simulacoes_taxa_desconto_base_0a8940</code> | CHECK | taxa_desconto_base | <code>CHECK (taxa_desconto_base &gt;= 0::numeric AND taxa_desconto_base &lt;= 1::numeric)</code> | sim | não |
| <code>validacao_produtos_series_simulacoes_tipo_produto_89bea6</code> | CHECK | tipo_produto | <code>CHECK (tipo_produto = ANY (ARRAY['core'::text, 'complementary'::text]))</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 opcional:** <code>public.produtos_series_simulacoes(copiado_de_id)</code> → <code>public.produtos_series_simulacoes(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — N:1 obrigatória:** <code>public.produtos_series_simulacoes(produto_id)</code> → <code>public.produtos(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.
- **Saída — N:1 obrigatória:** <code>public.produtos_series_simulacoes(serie_simulacao_id)</code> → <code>public.series_ensino_simulacoes(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>CASCADE</code>.
- **Entrada:** <code>public.condicoes_anuais_produtos_simulacoes(produto_serie_id)</code> referencia <code>public.produtos_series_simulacoes(id)</code> pela constraint <code>chave_estrangeira_condicoes_anuais_produtos_simulacoes_p_10777a</code>.
- **Entrada:** <code>public.produtos_series_simulacoes(copiado_de_id)</code> referencia <code>public.produtos_series_simulacoes(id)</code> pela constraint <code>chave_estrangeira_produtos_series_simulacoes_copiado_de_id</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_produtos_series_simulacoes</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_produtos_series_simulacoes ON public.produtos_series_simulacoes USING btree (id)</code> |
| <code>chave_unica_produtos_series_simulacoes_serie_simulacao_i_8de037</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX chave_unica_produtos_series_simulacoes_serie_simulacao_i_8de037 ON public.produtos_series_simulacoes USING btree (serie_simulacao_id, produto_id)</code> |
| <code>indice_unico_produtos_series_simulacoes_serie_simulacao__d1ba24</code> | <code>btree</code> | único | <code>(tipo_produto = 'core'::text)</code> | <code>CREATE UNIQUE INDEX indice_unico_produtos_series_simulacoes_serie_simulacao__d1ba24 ON public.produtos_series_simulacoes USING btree (serie_simulacao_id) WHERE (tipo_produto = 'core'::text)</code> |

#### Segurança por linha e privilégios

| Política | Modo | Operação | Papéis | USING | WITH CHECK |
|---|---|---|---|---|---|
| <code>politica_produtos_series_simulacoes_insercao_491022</code> | PERMISSIVE | <code>INSERT</code> | authenticated | — | <code>(EXISTS ( SELECT 1    FROM ((series_ensino_simulacoes ss      JOIN revisoes_simulacoes r ON ((r.id = ss.revisao_simulacao_id)))      JOIN simulacoes s ON ((s.id = r.simulacao_id)))   WHERE ((ss.id = produtos_series_simulacoes.serie_simulacao_id) AND pode_acessar_oportunidade(s.oportunidade_id))))</code> |
| <code>politica_produtos_series_simulacoes_leitura_a33e5b</code> | PERMISSIVE | <code>SELECT</code> | authenticated | <code>(EXISTS ( SELECT 1    FROM ((series_ensino_simulacoes ss      JOIN revisoes_simulacoes r ON ((r.id = ss.revisao_simulacao_id)))      JOIN simulacoes s ON ((s.id = r.simulacao_id)))   WHERE ((ss.id = produtos_series_simulacoes.serie_simulacao_id) AND pode_acessar_oportunidade(s.oportunidade_id))))</code> | — |
- **Privilégios de tabela:** anon: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; authenticated: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

| Nome | Estado | Função | Definição |
|---|---|---|---|
| <code>gatilho_produtos_series_simulacoes_impedir_exclusao</code> | habilitado | <code>private.impedir_exclusao_comercial</code> | <code>CREATE TRIGGER gatilho_produtos_series_simulacoes_impedir_exclusao BEFORE DELETE ON produtos_series_simulacoes FOR EACH ROW EXECUTE FUNCTION private.impedir_exclusao_comercial()</code> |

<a id="tabela-public-condicoes_anuais_produtos_simulacoes"></a>
### <code>public.condicoes_anuais_produtos_simulacoes</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>public.simulation_product_years</code>.
- **Finalidade:** Preço, desconto, quantidade e condições anuais de um produto simulado.
- **Colunas:** 3.
- **Linhas na fotografia:** 0.
- **Tamanho:** dados 0 B, índices 8 KiB, total 8 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** persistente e controlado por regras, RLS e gatilhos do CRM.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>produto_serie_id</code> | <code>series_product_id</code> | <code>uuid</code> | não | <code>—</code> | PK; FK → public.produtos_series_simulacoes.id; NOT NULL | Referência a public.produtos_series_simulacoes (id). | Identificador técnico |
| 2 | <code>ano_contrato</code> | <code>contract_year</code> | <code>smallint</code> | não | <code>—</code> | PK; NOT NULL | Ano contrato armazenado por public.condicoes_anuais_produtos_simulacoes. | Operacional |
| 3 | <code>taxa_desconto</code> | <code>discount_rate</code> | <code>numeric(9,6)</code> | não | <code>0</code> | NOT NULL | Taxa fracionária de desconto. | Financeiro/comercial |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_estrangeira_condicoes_anuais_produtos_simulacoes_p_10777a</code> | FOREIGN KEY | produto_serie_id | <code>FOREIGN KEY (produto_serie_id) REFERENCES produtos_series_simulacoes(id) ON DELETE CASCADE</code> | sim | não |
| <code>chave_primaria_condicoes_anuais_produtos_simulacoes</code> | PRIMARY KEY | produto_serie_id, ano_contrato | <code>PRIMARY KEY (produto_serie_id, ano_contrato)</code> | sim | não |
| <code>validacao_condicoes_anuais_produtos_simulacoes_ano_contr_236a0a</code> | CHECK | ano_contrato | <code>CHECK (ano_contrato &gt;= 1 AND ano_contrato &lt;= 10)</code> | sim | não |
| <code>validacao_condicoes_anuais_produtos_simulacoes_taxa_desc_aaf1b7</code> | CHECK | taxa_desconto | <code>CHECK (taxa_desconto &gt;= 0::numeric AND taxa_desconto &lt;= 1::numeric)</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 obrigatória:** <code>public.condicoes_anuais_produtos_simulacoes(produto_serie_id)</code> → <code>public.produtos_series_simulacoes(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>CASCADE</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_condicoes_anuais_produtos_simulacoes</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_condicoes_anuais_produtos_simulacoes ON public.condicoes_anuais_produtos_simulacoes USING btree (produto_serie_id, ano_contrato)</code> |

#### Segurança por linha e privilégios

| Política | Modo | Operação | Papéis | USING | WITH CHECK |
|---|---|---|---|---|---|
| <code>politica_condicoes_anuais_produtos_simulacoes_insercao_5c1adf</code> | PERMISSIVE | <code>INSERT</code> | authenticated | — | <code>(EXISTS ( SELECT 1    FROM (((produtos_series_simulacoes sp      JOIN series_ensino_simulacoes ss ON ((ss.id = sp.serie_simulacao_id)))      JOIN revisoes_simulacoes r ON ((r.id = ss.revisao_simulacao_id)))      JOIN simulacoes s ON ((s.id = r.simulacao_id)))   WHERE ((sp.id = condicoes_anuais_produtos_simulacoes.produto_serie_id) AND pode_acessar_oportunidade(s.oportunidade_id))))</code> |
| <code>politica_condicoes_anuais_produtos_simulacoes_leitura_de9305</code> | PERMISSIVE | <code>SELECT</code> | authenticated | <code>(EXISTS ( SELECT 1    FROM (((produtos_series_simulacoes sp      JOIN series_ensino_simulacoes ss ON ((ss.id = sp.serie_simulacao_id)))      JOIN revisoes_simulacoes r ON ((r.id = ss.revisao_simulacao_id)))      JOIN simulacoes s ON ((s.id = r.simulacao_id)))   WHERE ((sp.id = condicoes_anuais_produtos_simulacoes.produto_serie_id) AND pode_acessar_oportunidade(s.oportunidade_id))))</code> | — |
- **Privilégios de tabela:** anon: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; authenticated: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

| Nome | Estado | Função | Definição |
|---|---|---|---|
| <code>gatilho_condicoes_anuais_produtos_simulacoes_impedir_exclusao</code> | habilitado | <code>private.impedir_exclusao_comercial</code> | <code>CREATE TRIGGER gatilho_condicoes_anuais_produtos_simulacoes_impedir_exclusao BEFORE DELETE ON condicoes_anuais_produtos_simulacoes FOR EACH ROW EXECUTE FUNCTION private.impedir_exclusao_comercial()</code> |

<a id="tabela-public-resultados_anuais_simulacoes"></a>
### <code>public.resultados_anuais_simulacoes</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>public.simulation_years</code>.
- **Finalidade:** Resultado financeiro anual consolidado da simulação, incluindo receita, custo, margem e EBITDA.
- **Colunas:** 20.
- **Linhas na fotografia:** 0.
- **Tamanho:** dados 0 B, índices 8 KiB, total 8 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** persistente e controlado por regras, RLS e gatilhos do CRM.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>revisao_simulacao_id</code> | <code>simulation_revision_id</code> | <code>uuid</code> | não | <code>—</code> | PK; FK → public.revisoes_simulacoes.id; NOT NULL | Referência a public.revisoes_simulacoes (id). | Identificador técnico |
| 2 | <code>ano_contrato</code> | <code>contract_year</code> | <code>smallint</code> | não | <code>—</code> | PK; NOT NULL | Ano contrato armazenado por public.resultados_anuais_simulacoes. | Operacional |
| 3 | <code>patrocinio</code> | <code>sponsorship</code> | <code>numeric(14,2)</code> | não | <code>0</code> | NOT NULL | Patrocinio armazenado por public.resultados_anuais_simulacoes. | Financeiro/comercial |
| 4 | <code>data_pagamento_patrocinio</code> | <code>sponsorship_payment_date</code> | <code>date</code> | sim | <code>—</code> | — | Data referente a pagamento patrocinio. | Financeiro/comercial |
| 5 | <code>taxa_desconto_frete</code> | <code>freight_discount_rate</code> | <code>numeric(9,6)</code> | não | <code>0</code> | NOT NULL | Taxa fracionária de desconto frete. | Financeiro/comercial |
| 6 | <code>receita_bruta</code> | <code>gross_revenue</code> | <code>numeric(14,2)</code> | não | <code>0</code> | NOT NULL | Receita bruta armazenado por public.resultados_anuais_simulacoes. | Financeiro/comercial |
| 7 | <code>descontos</code> | <code>discounts</code> | <code>numeric(14,2)</code> | não | <code>0</code> | NOT NULL | Descontos armazenado por public.resultados_anuais_simulacoes. | Financeiro/comercial |
| 8 | <code>receita_negociada</code> | <code>negotiated_revenue</code> | <code>numeric(14,2)</code> | não | <code>0</code> | NOT NULL | Receita negociada armazenado por public.resultados_anuais_simulacoes. | Financeiro/comercial |
| 9 | <code>bonificacao</code> | <code>bonus</code> | <code>numeric(14,2)</code> | não | <code>0</code> | NOT NULL | Bonificacao armazenado por public.resultados_anuais_simulacoes. | Operacional |
| 10 | <code>frete</code> | <code>freight</code> | <code>numeric(14,2)</code> | não | <code>0</code> | NOT NULL | Frete armazenado por public.resultados_anuais_simulacoes. | Financeiro/comercial |
| 11 | <code>receita_ecommerce</code> | <code>ecommerce_revenue</code> | <code>numeric(14,2)</code> | não | <code>0</code> | NOT NULL | Receita ecommerce armazenado por public.resultados_anuais_simulacoes. | Financeiro/comercial |
| 12 | <code>custo_ecommerce</code> | <code>ecommerce_cost</code> | <code>numeric(14,2)</code> | não | <code>0</code> | NOT NULL | Custo ecommerce armazenado por public.resultados_anuais_simulacoes. | Financeiro/comercial |
| 13 | <code>custo_grafico</code> | <code>graphic_cost</code> | <code>numeric(14,2)</code> | não | <code>0</code> | NOT NULL | Custo grafico armazenado por public.resultados_anuais_simulacoes. | Financeiro/comercial |
| 14 | <code>perdas</code> | <code>losses</code> | <code>numeric(14,2)</code> | não | <code>0</code> | NOT NULL | Perdas armazenado por public.resultados_anuais_simulacoes. | Operacional |
| 15 | <code>despesas_gerais_administrativas</code> | <code>ga</code> | <code>numeric(14,2)</code> | não | <code>0</code> | NOT NULL | Despesas gerais administrativas armazenado por public.resultados_anuais_simulacoes. | Operacional |
| 16 | <code>receita_liquida</code> | <code>net_revenue</code> | <code>numeric(14,2)</code> | não | <code>0</code> | NOT NULL | Receita liquida armazenado por public.resultados_anuais_simulacoes. | Financeiro/comercial |
| 17 | <code>ebitda</code> | — | <code>numeric(14,2)</code> | não | <code>0</code> | NOT NULL | Ebitda armazenado por public.resultados_anuais_simulacoes. | Financeiro/comercial |
| 18 | <code>impostos</code> | <code>taxes</code> | <code>numeric(14,2)</code> | não | <code>0</code> | NOT NULL | Impostos armazenado por public.resultados_anuais_simulacoes. | Operacional |
| 19 | <code>contribuicao</code> | <code>contribution</code> | <code>numeric(14,2)</code> | não | <code>0</code> | NOT NULL | Contribuicao armazenado por public.resultados_anuais_simulacoes. | Operacional |
| 20 | <code>margem</code> | <code>margin</code> | <code>numeric(9,6)</code> | não | <code>0</code> | NOT NULL | Margem armazenado por public.resultados_anuais_simulacoes. | Financeiro/comercial |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_estrangeira_resultados_anuais_simulacoes_revisao_s_b8ab24</code> | FOREIGN KEY | revisao_simulacao_id | <code>FOREIGN KEY (revisao_simulacao_id) REFERENCES revisoes_simulacoes(id) ON DELETE CASCADE</code> | sim | não |
| <code>chave_primaria_resultados_anuais_simulacoes</code> | PRIMARY KEY | revisao_simulacao_id, ano_contrato | <code>PRIMARY KEY (revisao_simulacao_id, ano_contrato)</code> | sim | não |
| <code>validacao_resultados_anuais_simulacoes_ano_contrato_37dd06</code> | CHECK | ano_contrato | <code>CHECK (ano_contrato &gt;= 1 AND ano_contrato &lt;= 10)</code> | sim | não |
| <code>validacao_resultados_anuais_simulacoes_taxa_desconto_fre_971781</code> | CHECK | taxa_desconto_frete | <code>CHECK (taxa_desconto_frete &gt;= 0::numeric AND taxa_desconto_frete &lt;= 1::numeric)</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 obrigatória:** <code>public.resultados_anuais_simulacoes(revisao_simulacao_id)</code> → <code>public.revisoes_simulacoes(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>CASCADE</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_resultados_anuais_simulacoes</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_resultados_anuais_simulacoes ON public.resultados_anuais_simulacoes USING btree (revisao_simulacao_id, ano_contrato)</code> |

#### Segurança por linha e privilégios

| Política | Modo | Operação | Papéis | USING | WITH CHECK |
|---|---|---|---|---|---|
| <code>politica_resultados_anuais_simulacoes_insercao_945670</code> | PERMISSIVE | <code>INSERT</code> | authenticated | — | <code>(EXISTS ( SELECT 1    FROM (revisoes_simulacoes r      JOIN simulacoes s ON ((s.id = r.simulacao_id)))   WHERE ((r.id = resultados_anuais_simulacoes.revisao_simulacao_id) AND pode_acessar_oportunidade(s.oportunidade_id))))</code> |
| <code>politica_resultados_anuais_simulacoes_leitura_2fc6a1</code> | PERMISSIVE | <code>SELECT</code> | authenticated | <code>(EXISTS ( SELECT 1    FROM (revisoes_simulacoes r      JOIN simulacoes s ON ((s.id = r.simulacao_id)))   WHERE ((r.id = resultados_anuais_simulacoes.revisao_simulacao_id) AND pode_acessar_oportunidade(s.oportunidade_id))))</code> | — |
- **Privilégios de tabela:** anon: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; authenticated: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

| Nome | Estado | Função | Definição |
|---|---|---|---|
| <code>gatilho_resultados_anuais_simulacoes_impedir_exclusao</code> | habilitado | <code>private.impedir_exclusao_comercial</code> | <code>CREATE TRIGGER gatilho_resultados_anuais_simulacoes_impedir_exclusao BEFORE DELETE ON resultados_anuais_simulacoes FOR EACH ROW EXECUTE FUNCTION private.impedir_exclusao_comercial()</code> |

<a id="tabela-public-configuracoes_ecommerce_simulacoes"></a>
### <code>public.configuracoes_ecommerce_simulacoes</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>public.simulation_ecommerce_settings</code>.
- **Finalidade:** Parâmetros de e-commerce aplicados a uma série da simulação.
- **Colunas:** 5.
- **Linhas na fotografia:** 0.
- **Tamanho:** dados 0 B, índices 8 KiB, total 16 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** persistente e controlado por regras, RLS e gatilhos do CRM.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>serie_simulacao_id</code> | <code>simulation_series_id</code> | <code>uuid</code> | não | <code>—</code> | PK; FK → public.series_ensino_simulacoes.id; NOT NULL | Referência a public.series_ensino_simulacoes (id). | Identificador técnico |
| 2 | <code>preco_venda</code> | <code>selling_price</code> | <code>numeric(14,2)</code> | não | <code>0</code> | NOT NULL | Preco venda armazenado por public.configuracoes_ecommerce_simulacoes. | Financeiro/comercial |
| 3 | <code>taxa_markup</code> | <code>markup_rate</code> | <code>numeric(9,6)</code> | não | <code>0</code> | NOT NULL | Taxa fracionária de markup. | Financeiro/comercial |
| 4 | <code>taxa_ecommerce</code> | <code>ecommerce_rate</code> | <code>numeric(9,6)</code> | não | <code>0</code> | NOT NULL | Taxa fracionária de ecommerce. | Financeiro/comercial |
| 5 | <code>ultimo_campo_editado</code> | <code>last_edited</code> | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Ultimo campo editado armazenado por public.configuracoes_ecommerce_simulacoes. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_estrangeira_configuracoes_ecommerce_simulacoes_ser_fd6c32</code> | FOREIGN KEY | serie_simulacao_id | <code>FOREIGN KEY (serie_simulacao_id) REFERENCES series_ensino_simulacoes(id) ON DELETE CASCADE</code> | sim | não |
| <code>chave_primaria_configuracoes_ecommerce_simulacoes</code> | PRIMARY KEY | serie_simulacao_id | <code>PRIMARY KEY (serie_simulacao_id)</code> | sim | não |
| <code>validacao_configuracoes_ecommerce_simulacoes_preco_venda_7a4457</code> | CHECK | preco_venda | <code>CHECK (preco_venda &gt;= 0::numeric)</code> | sim | não |
| <code>validacao_configuracoes_ecommerce_simulacoes_taxa_ecomme_009ca6</code> | CHECK | taxa_ecommerce | <code>CHECK (taxa_ecommerce &gt;= 0::numeric AND taxa_ecommerce &lt;= 1::numeric)</code> | sim | não |
| <code>validacao_configuracoes_ecommerce_simulacoes_ultimo_camp_6bd094</code> | CHECK | ultimo_campo_editado | <code>CHECK (ultimo_campo_editado = ANY (ARRAY['price'::text, 'markup'::text]))</code> | sim | não |

#### Relacionamentos

- **Saída — 1:1 obrigatória:** <code>public.configuracoes_ecommerce_simulacoes(serie_simulacao_id)</code> → <code>public.series_ensino_simulacoes(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>CASCADE</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_configuracoes_ecommerce_simulacoes</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_configuracoes_ecommerce_simulacoes ON public.configuracoes_ecommerce_simulacoes USING btree (serie_simulacao_id)</code> |

#### Segurança por linha e privilégios

| Política | Modo | Operação | Papéis | USING | WITH CHECK |
|---|---|---|---|---|---|
| <code>politica_configuracoes_ecommerce_simulacoes_insercao_dbdd34</code> | PERMISSIVE | <code>INSERT</code> | authenticated | — | <code>(EXISTS ( SELECT 1    FROM ((series_ensino_simulacoes ss      JOIN revisoes_simulacoes r ON ((r.id = ss.revisao_simulacao_id)))      JOIN simulacoes s ON ((s.id = r.simulacao_id)))   WHERE ((ss.id = configuracoes_ecommerce_simulacoes.serie_simulacao_id) AND pode_acessar_oportunidade(s.oportunidade_id))))</code> |
| <code>politica_configuracoes_ecommerce_simulacoes_leitura_71f804</code> | PERMISSIVE | <code>SELECT</code> | authenticated | <code>(EXISTS ( SELECT 1    FROM ((series_ensino_simulacoes ss      JOIN revisoes_simulacoes r ON ((r.id = ss.revisao_simulacao_id)))      JOIN simulacoes s ON ((s.id = r.simulacao_id)))   WHERE ((ss.id = configuracoes_ecommerce_simulacoes.serie_simulacao_id) AND pode_acessar_oportunidade(s.oportunidade_id))))</code> | — |
- **Privilégios de tabela:** anon: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; authenticated: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

| Nome | Estado | Função | Definição |
|---|---|---|---|
| <code>gatilho_configuracoes_ecommerce_simulacoes_impedir_exclusao</code> | habilitado | <code>private.impedir_exclusao_comercial</code> | <code>CREATE TRIGGER gatilho_configuracoes_ecommerce_simulacoes_impedir_exclusao BEFORE DELETE ON configuracoes_ecommerce_simulacoes FOR EACH ROW EXECUTE FUNCTION private.impedir_exclusao_comercial()</code> |

<a id="tabela-public-itens_bonificacao_simulacoes"></a>
### <code>public.itens_bonificacao_simulacoes</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>public.simulation_bonus_items</code>.
- **Finalidade:** Bonificações e itens sem cobrança considerados na simulação.
- **Colunas:** 2.
- **Linhas na fotografia:** 0.
- **Tamanho:** dados 0 B, índices 8 KiB, total 8 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** persistente e controlado por regras, RLS e gatilhos do CRM.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>serie_simulacao_id</code> | <code>simulation_series_id</code> | <code>uuid</code> | não | <code>—</code> | PK; FK → public.series_ensino_simulacoes.id; NOT NULL | Referência a public.series_ensino_simulacoes (id). | Identificador técnico |
| 2 | <code>quantidade</code> | <code>quantity</code> | <code>integer</code> | não | <code>0</code> | NOT NULL | Quantidade armazenado por public.itens_bonificacao_simulacoes. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_estrangeira_itens_bonificacao_simulacoes_serie_sim_073c37</code> | FOREIGN KEY | serie_simulacao_id | <code>FOREIGN KEY (serie_simulacao_id) REFERENCES series_ensino_simulacoes(id) ON DELETE CASCADE</code> | sim | não |
| <code>chave_primaria_itens_bonificacao_simulacoes</code> | PRIMARY KEY | serie_simulacao_id | <code>PRIMARY KEY (serie_simulacao_id)</code> | sim | não |
| <code>validacao_itens_bonificacao_simulacoes_quantidade_11e93c</code> | CHECK | quantidade | <code>CHECK (quantidade &gt;= 0)</code> | sim | não |

#### Relacionamentos

- **Saída — 1:1 obrigatória:** <code>public.itens_bonificacao_simulacoes(serie_simulacao_id)</code> → <code>public.series_ensino_simulacoes(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>CASCADE</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_itens_bonificacao_simulacoes</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_itens_bonificacao_simulacoes ON public.itens_bonificacao_simulacoes USING btree (serie_simulacao_id)</code> |

#### Segurança por linha e privilégios

| Política | Modo | Operação | Papéis | USING | WITH CHECK |
|---|---|---|---|---|---|
| <code>politica_itens_bonificacao_simulacoes_insercao_094a31</code> | PERMISSIVE | <code>INSERT</code> | authenticated | — | <code>(EXISTS ( SELECT 1    FROM ((series_ensino_simulacoes ss      JOIN revisoes_simulacoes r ON ((r.id = ss.revisao_simulacao_id)))      JOIN simulacoes s ON ((s.id = r.simulacao_id)))   WHERE ((ss.id = itens_bonificacao_simulacoes.serie_simulacao_id) AND pode_acessar_oportunidade(s.oportunidade_id))))</code> |
| <code>politica_itens_bonificacao_simulacoes_leitura_3c5563</code> | PERMISSIVE | <code>SELECT</code> | authenticated | <code>(EXISTS ( SELECT 1    FROM ((series_ensino_simulacoes ss      JOIN revisoes_simulacoes r ON ((r.id = ss.revisao_simulacao_id)))      JOIN simulacoes s ON ((s.id = r.simulacao_id)))   WHERE ((ss.id = itens_bonificacao_simulacoes.serie_simulacao_id) AND pode_acessar_oportunidade(s.oportunidade_id))))</code> | — |
- **Privilégios de tabela:** anon: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; authenticated: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

| Nome | Estado | Função | Definição |
|---|---|---|---|
| <code>gatilho_itens_bonificacao_simulacoes_impedir_exclusao</code> | habilitado | <code>private.impedir_exclusao_comercial</code> | <code>CREATE TRIGGER gatilho_itens_bonificacao_simulacoes_impedir_exclusao BEFORE DELETE ON itens_bonificacao_simulacoes FOR EACH ROW EXECUTE FUNCTION private.impedir_exclusao_comercial()</code> |

### 7.6 Aprovações, propostas, contratos e documentos

<a id="tabela-public-solicitacoes_aprovacao"></a>
### <code>public.solicitacoes_aprovacao</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>public.approval_requests</code>.
- **Finalidade:** Solicitações de aprovação associadas a uma revisão de simulação e à alçada requerida.
- **Colunas:** 15.
- **Linhas na fotografia:** 0.
- **Tamanho:** dados 0 B, índices 24 KiB, total 32 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** persistente e controlado por regras, RLS e gatilhos do CRM.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>gen_random_uuid()</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>revisao_simulacao_id</code> | <code>simulation_revision_id</code> | <code>uuid</code> | não | <code>—</code> | FK → public.revisoes_simulacoes.id; NOT NULL | Referência a public.revisoes_simulacoes (id). | Identificador técnico |
| 3 | <code>oportunidade_id</code> | <code>opportunity_id</code> | <code>uuid</code> | não | <code>—</code> | FK → public.oportunidades.id; NOT NULL | Referência a public.oportunidades (id). | Identificador técnico |
| 4 | <code>solicitado_por</code> | <code>requested_by</code> | <code>uuid</code> | sim | <code>—</code> | FK → public.perfis_usuarios.id | Referência a public.perfis_usuarios (id). | Operacional |
| 5 | <code>codigo_papel_solicitante</code> | <code>requested_role_code</code> | <code>text; collation default</code> | não | <code>—</code> | FK → public.papeis_acesso.codigo; NOT NULL | Referência a public.papeis_acesso (codigo). | Operacional |
| 6 | <code>codigo_papel_necessario</code> | <code>required_role_code</code> | <code>text; collation default</code> | não | <code>—</code> | FK → public.papeis_acesso.codigo; NOT NULL | Referência a public.papeis_acesso (codigo). | Operacional |
| 7 | <code>situacao</code> | <code>status</code> | <code>text; collation default</code> | não | <code>'pending'::text</code> | NOT NULL | Situação atual do registro dentro de seu ciclo de vida. | Operacional |
| 8 | <code>justificativa</code> | <code>justification</code> | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Justificativa armazenado por public.solicitacoes_aprovacao. | Operacional |
| 9 | <code>decidido_por</code> | <code>decided_by</code> | <code>uuid</code> | sim | <code>—</code> | FK → public.perfis_usuarios.id | Referência a public.perfis_usuarios (id). | Operacional |
| 10 | <code>decidido_em</code> | <code>decided_at</code> | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Data e hora referente a decidido. | Operacional |
| 11 | <code>copiado_de_id</code> | <code>copied_from_id</code> | <code>uuid</code> | sim | <code>—</code> | FK → public.solicitacoes_aprovacao.id | Referência a public.solicitacoes_aprovacao (id). | Identificador técnico |
| 12 | <code>criado_em</code> | <code>created_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC de criação do registro. | Operacional |
| 13 | <code>atualizado_em</code> | <code>updated_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC da última alteração do registro. | Operacional |
| 14 | <code>atualizado_por</code> | <code>updated_by</code> | <code>uuid</code> | sim | <code>auth.uid()</code> | FK → public.perfis_usuarios.id | Referência a public.perfis_usuarios (id). | Operacional |
| 15 | <code>versao_registro</code> | <code>row_version</code> | <code>bigint</code> | não | <code>1</code> | NOT NULL | Contador usado para controle de concorrência e versionamento otimista. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_estrangeira_solicitacoes_aprovacao_atualizado_por</code> | FOREIGN KEY | atualizado_por | <code>FOREIGN KEY (atualizado_por) REFERENCES perfis_usuarios(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_solicitacoes_aprovacao_codigo_papel_ne_8d3aaa</code> | FOREIGN KEY | codigo_papel_necessario | <code>FOREIGN KEY (codigo_papel_necessario) REFERENCES papeis_acesso(codigo)</code> | sim | não |
| <code>chave_estrangeira_solicitacoes_aprovacao_codigo_papel_so_464ead</code> | FOREIGN KEY | codigo_papel_solicitante | <code>FOREIGN KEY (codigo_papel_solicitante) REFERENCES papeis_acesso(codigo)</code> | sim | não |
| <code>chave_estrangeira_solicitacoes_aprovacao_copiado_de_id</code> | FOREIGN KEY | copiado_de_id | <code>FOREIGN KEY (copiado_de_id) REFERENCES solicitacoes_aprovacao(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_solicitacoes_aprovacao_decidido_por</code> | FOREIGN KEY | decidido_por | <code>FOREIGN KEY (decidido_por) REFERENCES perfis_usuarios(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_solicitacoes_aprovacao_oportunidade_id</code> | FOREIGN KEY | oportunidade_id | <code>FOREIGN KEY (oportunidade_id) REFERENCES oportunidades(id)</code> | sim | não |
| <code>chave_estrangeira_solicitacoes_aprovacao_revisao_simulacao_id</code> | FOREIGN KEY | revisao_simulacao_id | <code>FOREIGN KEY (revisao_simulacao_id) REFERENCES revisoes_simulacoes(id)</code> | sim | não |
| <code>chave_estrangeira_solicitacoes_aprovacao_solicitado_por</code> | FOREIGN KEY | solicitado_por | <code>FOREIGN KEY (solicitado_por) REFERENCES perfis_usuarios(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_primaria_solicitacoes_aprovacao</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>validacao_solicitacoes_aprovacao_situacao_301c7b</code> | CHECK | situacao | <code>CHECK (situacao = ANY (ARRAY['pending'::text, 'approved'::text, 'rejected'::text, 'cancelled'::text]))</code> | sim | não |
| <code>validacao_solicitacoes_aprovacao_situacao_decidido_em_dab2ee</code> | CHECK | situacao, decidido_em | <code>CHECK (situacao = 'pending'::text AND decidido_em IS NULL OR situacao &lt;&gt; 'pending'::text)</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 opcional:** <code>public.solicitacoes_aprovacao(atualizado_por)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — N:1 obrigatória:** <code>public.solicitacoes_aprovacao(codigo_papel_necessario)</code> → <code>public.papeis_acesso(codigo)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.
- **Saída — N:1 obrigatória:** <code>public.solicitacoes_aprovacao(codigo_papel_solicitante)</code> → <code>public.papeis_acesso(codigo)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.
- **Saída — N:1 opcional:** <code>public.solicitacoes_aprovacao(copiado_de_id)</code> → <code>public.solicitacoes_aprovacao(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — N:1 opcional:** <code>public.solicitacoes_aprovacao(decidido_por)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — N:1 obrigatória:** <code>public.solicitacoes_aprovacao(oportunidade_id)</code> → <code>public.oportunidades(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.
- **Saída — N:1 obrigatória:** <code>public.solicitacoes_aprovacao(revisao_simulacao_id)</code> → <code>public.revisoes_simulacoes(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.
- **Saída — N:1 opcional:** <code>public.solicitacoes_aprovacao(solicitado_por)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Entrada:** <code>public.historico_aprovacoes(solicitacao_aprovacao_id)</code> referencia <code>public.solicitacoes_aprovacao(id)</code> pela constraint <code>chave_estrangeira_historico_aprovacoes_solicitacao_aprovacao_id</code>.
- **Entrada:** <code>public.solicitacoes_aprovacao(copiado_de_id)</code> referencia <code>public.solicitacoes_aprovacao(id)</code> pela constraint <code>chave_estrangeira_solicitacoes_aprovacao_copiado_de_id</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_solicitacoes_aprovacao</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_solicitacoes_aprovacao ON public.solicitacoes_aprovacao USING btree (id)</code> |
| <code>indice_solicitacoes_aprovacao_codigo_papel_necessario_si_93fceb</code> | <code>btree</code> | normal | — | <code>CREATE INDEX indice_solicitacoes_aprovacao_codigo_papel_necessario_si_93fceb ON public.solicitacoes_aprovacao USING btree (codigo_papel_necessario, situacao, criado_em)</code> |
| <code>indice_unico_solicitacoes_aprovacao_revisao_simulacao_id_cb876d</code> | <code>btree</code> | único | <code>(situacao = 'pending'::text)</code> | <code>CREATE UNIQUE INDEX indice_unico_solicitacoes_aprovacao_revisao_simulacao_id_cb876d ON public.solicitacoes_aprovacao USING btree (revisao_simulacao_id) WHERE (situacao = 'pending'::text)</code> |

#### Segurança por linha e privilégios

| Política | Modo | Operação | Papéis | USING | WITH CHECK |
|---|---|---|---|---|---|
| <code>politica_solicitacoes_aprovacao_atualizacao_10b553</code> | PERMISSIVE | <code>UPDATE</code> | authenticated | <code>pode_acessar_oportunidade(oportunidade_id)</code> | <code>pode_acessar_oportunidade(oportunidade_id)</code> |
| <code>politica_solicitacoes_aprovacao_insercao_286728</code> | PERMISSIVE | <code>INSERT</code> | authenticated | — | <code>pode_acessar_oportunidade(oportunidade_id)</code> |
| <code>politica_solicitacoes_aprovacao_leitura_05d030</code> | PERMISSIVE | <code>SELECT</code> | authenticated | <code>pode_acessar_oportunidade(oportunidade_id)</code> | — |
- **Privilégios de tabela:** anon: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; authenticated: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

| Nome | Estado | Função | Definição |
|---|---|---|---|
| <code>gatilho_solicitacoes_aprovacao_atualizar_metadados</code> | habilitado | <code>private.atualizar_registro</code> | <code>CREATE TRIGGER gatilho_solicitacoes_aprovacao_atualizar_metadados BEFORE UPDATE ON solicitacoes_aprovacao FOR EACH ROW EXECUTE FUNCTION private.atualizar_registro()</code> |
| <code>gatilho_solicitacoes_aprovacao_auditoria</code> | habilitado | <code>auditoria.registrar_alteracao</code> | <code>CREATE TRIGGER gatilho_solicitacoes_aprovacao_auditoria AFTER INSERT OR DELETE OR UPDATE ON solicitacoes_aprovacao FOR EACH ROW EXECUTE FUNCTION auditoria.registrar_alteracao()</code> |
| <code>gatilho_solicitacoes_aprovacao_impedir_exclusao</code> | habilitado | <code>private.impedir_exclusao_comercial</code> | <code>CREATE TRIGGER gatilho_solicitacoes_aprovacao_impedir_exclusao BEFORE DELETE ON solicitacoes_aprovacao FOR EACH ROW EXECUTE FUNCTION private.impedir_exclusao_comercial()</code> |

<a id="tabela-public-historico_aprovacoes"></a>
### <code>public.historico_aprovacoes</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>public.approval_events</code>.
- **Finalidade:** Eventos append-only do processo de aprovação, decisão e comentários.
- **Colunas:** 7.
- **Linhas na fotografia:** 0.
- **Tamanho:** dados 0 B, índices 16 KiB, total 24 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** histórico/append-only ou protegido contra mutação.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>gen_random_uuid()</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>solicitacao_aprovacao_id</code> | <code>approval_request_id</code> | <code>uuid</code> | não | <code>—</code> | FK → public.solicitacoes_aprovacao.id; NOT NULL | Referência a public.solicitacoes_aprovacao (id). | Identificador técnico |
| 3 | <code>tipo_evento</code> | <code>event_type</code> | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Tipo evento armazenado por public.historico_aprovacoes. | Operacional |
| 4 | <code>perfil_autor_id</code> | <code>author_profile_id</code> | <code>uuid</code> | sim | <code>—</code> | FK → public.perfis_usuarios.id | Referência a public.perfis_usuarios (id). | Identificador técnico |
| 5 | <code>codigo_papel_autor</code> | <code>author_role_code</code> | <code>text; collation default</code> | sim | <code>—</code> | FK → public.papeis_acesso.codigo | Referência a public.papeis_acesso (codigo). | Operacional |
| 6 | <code>texto_evento</code> | <code>event_text</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Texto evento armazenado por public.historico_aprovacoes. | Operacional |
| 7 | <code>criado_em</code> | <code>created_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC de criação do registro. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_estrangeira_historico_aprovacoes_codigo_papel_autor</code> | FOREIGN KEY | codigo_papel_autor | <code>FOREIGN KEY (codigo_papel_autor) REFERENCES papeis_acesso(codigo)</code> | sim | não |
| <code>chave_estrangeira_historico_aprovacoes_perfil_autor_id</code> | FOREIGN KEY | perfil_autor_id | <code>FOREIGN KEY (perfil_autor_id) REFERENCES perfis_usuarios(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_historico_aprovacoes_solicitacao_aprovacao_id</code> | FOREIGN KEY | solicitacao_aprovacao_id | <code>FOREIGN KEY (solicitacao_aprovacao_id) REFERENCES solicitacoes_aprovacao(id)</code> | sim | não |
| <code>chave_primaria_historico_aprovacoes</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>validacao_historico_aprovacoes_tipo_evento_bb2641</code> | CHECK | tipo_evento | <code>CHECK (tipo_evento = ANY (ARRAY['requested'::text, 'commented'::text, 'approved'::text, 'rejected'::text, 'cancelled'::text, 'core_synchronized'::text]))</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 opcional:** <code>public.historico_aprovacoes(codigo_papel_autor)</code> → <code>public.papeis_acesso(codigo)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.
- **Saída — N:1 opcional:** <code>public.historico_aprovacoes(perfil_autor_id)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — N:1 obrigatória:** <code>public.historico_aprovacoes(solicitacao_aprovacao_id)</code> → <code>public.solicitacoes_aprovacao(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_historico_aprovacoes</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_historico_aprovacoes ON public.historico_aprovacoes USING btree (id)</code> |
| <code>indice_historico_aprovacoes_solicitacao_aprovacao_id_cri_7641d9</code> | <code>btree</code> | normal | — | <code>CREATE INDEX indice_historico_aprovacoes_solicitacao_aprovacao_id_cri_7641d9 ON public.historico_aprovacoes USING btree (solicitacao_aprovacao_id, criado_em)</code> |

#### Segurança por linha e privilégios

| Política | Modo | Operação | Papéis | USING | WITH CHECK |
|---|---|---|---|---|---|
| <code>politica_historico_aprovacoes_insercao_fa94c7</code> | PERMISSIVE | <code>INSERT</code> | authenticated | — | <code>(EXISTS ( SELECT 1    FROM solicitacoes_aprovacao a   WHERE ((a.id = historico_aprovacoes.solicitacao_aprovacao_id) AND pode_acessar_oportunidade(a.oportunidade_id))))</code> |
| <code>politica_historico_aprovacoes_leitura_637325</code> | PERMISSIVE | <code>SELECT</code> | authenticated | <code>(EXISTS ( SELECT 1    FROM solicitacoes_aprovacao a   WHERE ((a.id = historico_aprovacoes.solicitacao_aprovacao_id) AND pode_acessar_oportunidade(a.oportunidade_id))))</code> | — |
- **Privilégios de tabela:** anon: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; authenticated: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

| Nome | Estado | Função | Definição |
|---|---|---|---|
| <code>gatilho_historico_aprovacoes_impedir_alteracao</code> | habilitado | <code>private.impedir_alteracao</code> | <code>CREATE TRIGGER gatilho_historico_aprovacoes_impedir_alteracao BEFORE DELETE OR UPDATE ON historico_aprovacoes FOR EACH ROW EXECUTE FUNCTION private.impedir_alteracao()</code> |
| <code>gatilho_historico_aprovacoes_impedir_exclusao</code> | habilitado | <code>private.impedir_exclusao_comercial</code> | <code>CREATE TRIGGER gatilho_historico_aprovacoes_impedir_exclusao BEFORE DELETE ON historico_aprovacoes FOR EACH ROW EXECUTE FUNCTION private.impedir_exclusao_comercial()</code> |

<a id="tabela-public-propostas"></a>
### <code>public.propostas</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>public.proposals</code>.
- **Finalidade:** Versões de propostas comerciais produzidas para uma oportunidade.
- **Colunas:** 20.
- **Linhas na fotografia:** 0.
- **Tamanho:** dados 0 B, índices 32 KiB, total 40 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** persistente e controlado por regras, RLS e gatilhos do CRM.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>gen_random_uuid()</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>oportunidade_id</code> | <code>opportunity_id</code> | <code>uuid</code> | não | <code>—</code> | FK → public.oportunidades.id; UNIQUE; NOT NULL | Referência a public.oportunidades (id). | Identificador técnico |
| 3 | <code>revisao_simulacao_id</code> | <code>simulation_revision_id</code> | <code>uuid</code> | sim | <code>—</code> | FK → public.revisoes_simulacoes.id | Referência a public.revisoes_simulacoes (id). | Identificador técnico |
| 4 | <code>versao</code> | <code>version</code> | <code>integer</code> | não | <code>—</code> | UNIQUE; NOT NULL | Versao armazenado por public.propostas. | Operacional |
| 5 | <code>titulo</code> | <code>title</code> | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Título curto apresentado nas telas e relatórios. | Operacional |
| 6 | <code>situacao</code> | <code>status</code> | <code>text; collation default</code> | não | <code>'draft'::text</code> | NOT NULL | Situação atual do registro dentro de seu ciclo de vida. | Operacional |
| 7 | <code>valido_ate</code> | <code>valid_until</code> | <code>date</code> | sim | <code>—</code> | — | Valido ate armazenado por public.propostas. | Operacional |
| 8 | <code>valor_total</code> | <code>total_value</code> | <code>numeric(14,2)</code> | não | <code>0</code> | NOT NULL | Valor monetário de total. | Financeiro/comercial |
| 9 | <code>termos_pagamento</code> | <code>payment_terms</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Termos pagamento armazenado por public.propostas. | Operacional |
| 10 | <code>condicoes_pagamento</code> | <code>payment_conditions</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Condicoes pagamento armazenado por public.propostas. | Operacional |
| 11 | <code>observacoes</code> | <code>observations</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Observacoes armazenado por public.propostas. | Operacional |
| 12 | <code>token_publico</code> | <code>public_token</code> | <code>uuid</code> | não | <code>gen_random_uuid()</code> | UNIQUE; NOT NULL | Token publico armazenado por public.propostas. | Credencial/segredo |
| 13 | <code>dados_cliente_geracao</code> | <code>customer_snapshot</code> | <code>jsonb</code> | não | <code>'{}'::jsonb</code> | NOT NULL | Objeto JSONB para dados cliente geracao; não há JSON Schema imposto pelo PostgreSQL. | Estruturado/possivelmente sensível |
| 14 | <code>conteudo_publico</code> | <code>public_content</code> | <code>jsonb</code> | não | <code>'{}'::jsonb</code> | NOT NULL | Objeto JSONB para conteudo publico; não há JSON Schema imposto pelo PostgreSQL. | Estruturado/possivelmente sensível |
| 15 | <code>copiado_de_id</code> | <code>copied_from_id</code> | <code>uuid</code> | sim | <code>—</code> | FK → public.propostas.id | Referência a public.propostas (id). | Identificador técnico |
| 16 | <code>criado_em</code> | <code>created_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC de criação do registro. | Operacional |
| 17 | <code>atualizado_em</code> | <code>updated_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC da última alteração do registro. | Operacional |
| 18 | <code>criado_por</code> | <code>created_by</code> | <code>uuid</code> | sim | <code>auth.uid()</code> | FK → public.perfis_usuarios.id | Referência a public.perfis_usuarios (id). | Operacional |
| 19 | <code>atualizado_por</code> | <code>updated_by</code> | <code>uuid</code> | sim | <code>auth.uid()</code> | FK → public.perfis_usuarios.id | Referência a public.perfis_usuarios (id). | Operacional |
| 20 | <code>versao_registro</code> | <code>row_version</code> | <code>bigint</code> | não | <code>1</code> | NOT NULL | Contador usado para controle de concorrência e versionamento otimista. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_estrangeira_propostas_atualizado_por</code> | FOREIGN KEY | atualizado_por | <code>FOREIGN KEY (atualizado_por) REFERENCES perfis_usuarios(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_propostas_copiado_de_id</code> | FOREIGN KEY | copiado_de_id | <code>FOREIGN KEY (copiado_de_id) REFERENCES propostas(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_propostas_criado_por</code> | FOREIGN KEY | criado_por | <code>FOREIGN KEY (criado_por) REFERENCES perfis_usuarios(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_propostas_oportunidade_id</code> | FOREIGN KEY | oportunidade_id | <code>FOREIGN KEY (oportunidade_id) REFERENCES oportunidades(id)</code> | sim | não |
| <code>chave_estrangeira_propostas_revisao_simulacao_id</code> | FOREIGN KEY | revisao_simulacao_id | <code>FOREIGN KEY (revisao_simulacao_id) REFERENCES revisoes_simulacoes(id)</code> | sim | não |
| <code>chave_primaria_propostas</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>chave_unica_propostas_oportunidade_id_versao</code> | UNIQUE | oportunidade_id, versao | <code>UNIQUE (oportunidade_id, versao)</code> | sim | não |
| <code>chave_unica_propostas_token_publico</code> | UNIQUE | token_publico | <code>UNIQUE (token_publico)</code> | sim | não |
| <code>validacao_propostas_situacao_fc65b2</code> | CHECK | situacao | <code>CHECK (situacao = ANY (ARRAY['draft'::text, 'sent'::text, 'accepted'::text, 'adjustment_requested'::text, 'rejected'::text]))</code> | sim | não |
| <code>validacao_propostas_valor_total_50adaa</code> | CHECK | valor_total | <code>CHECK (valor_total &gt;= 0::numeric)</code> | sim | não |
| <code>validacao_propostas_versao_b4a813</code> | CHECK | versao | <code>CHECK (versao &gt; 0)</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 opcional:** <code>public.propostas(atualizado_por)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — N:1 opcional:** <code>public.propostas(copiado_de_id)</code> → <code>public.propostas(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — N:1 opcional:** <code>public.propostas(criado_por)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — N:1 obrigatória:** <code>public.propostas(oportunidade_id)</code> → <code>public.oportunidades(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.
- **Saída — N:1 opcional:** <code>public.propostas(revisao_simulacao_id)</code> → <code>public.revisoes_simulacoes(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.
- **Entrada:** <code>public.documentos_propostas(proposta_id)</code> referencia <code>public.propostas(id)</code> pela constraint <code>chave_estrangeira_documentos_propostas_proposta_id</code>.
- **Entrada:** <code>public.historico_situacoes_propostas(proposta_id)</code> referencia <code>public.propostas(id)</code> pela constraint <code>chave_estrangeira_historico_situacoes_propostas_proposta_id</code>.
- **Entrada:** <code>public.itens_propostas(proposta_id)</code> referencia <code>public.propostas(id)</code> pela constraint <code>chave_estrangeira_itens_propostas_proposta_id</code>.
- **Entrada:** <code>public.propostas(copiado_de_id)</code> referencia <code>public.propostas(id)</code> pela constraint <code>chave_estrangeira_propostas_copiado_de_id</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_propostas</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_propostas ON public.propostas USING btree (id)</code> |
| <code>chave_unica_propostas_oportunidade_id_versao</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX chave_unica_propostas_oportunidade_id_versao ON public.propostas USING btree (oportunidade_id, versao)</code> |
| <code>chave_unica_propostas_token_publico</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX chave_unica_propostas_token_publico ON public.propostas USING btree (token_publico)</code> |
| <code>indice_propostas_oportunidade_id_versao_d10325</code> | <code>btree</code> | normal | — | <code>CREATE INDEX indice_propostas_oportunidade_id_versao_d10325 ON public.propostas USING btree (oportunidade_id, versao DESC)</code> |

#### Segurança por linha e privilégios

| Política | Modo | Operação | Papéis | USING | WITH CHECK |
|---|---|---|---|---|---|
| <code>politica_propostas_atualizacao_02c9dc</code> | PERMISSIVE | <code>UPDATE</code> | authenticated | <code>pode_acessar_oportunidade(oportunidade_id)</code> | <code>pode_acessar_oportunidade(oportunidade_id)</code> |
| <code>politica_propostas_insercao_ad5dc6</code> | PERMISSIVE | <code>INSERT</code> | authenticated | — | <code>pode_acessar_oportunidade(oportunidade_id)</code> |
| <code>politica_propostas_leitura_046543</code> | PERMISSIVE | <code>SELECT</code> | authenticated | <code>pode_acessar_oportunidade(oportunidade_id)</code> | — |
- **Privilégios de tabela:** anon: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; authenticated: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

| Nome | Estado | Função | Definição |
|---|---|---|---|
| <code>gatilho_propostas_atualizar_metadados</code> | habilitado | <code>private.atualizar_registro</code> | <code>CREATE TRIGGER gatilho_propostas_atualizar_metadados BEFORE UPDATE ON propostas FOR EACH ROW EXECUTE FUNCTION private.atualizar_registro()</code> |
| <code>gatilho_propostas_auditoria</code> | habilitado | <code>auditoria.registrar_alteracao</code> | <code>CREATE TRIGGER gatilho_propostas_auditoria AFTER INSERT OR DELETE OR UPDATE ON propostas FOR EACH ROW EXECUTE FUNCTION auditoria.registrar_alteracao()</code> |
| <code>gatilho_propostas_impedir_exclusao</code> | habilitado | <code>private.impedir_exclusao_comercial</code> | <code>CREATE TRIGGER gatilho_propostas_impedir_exclusao BEFORE DELETE ON propostas FOR EACH ROW EXECUTE FUNCTION private.impedir_exclusao_comercial()</code> |

<a id="tabela-public-itens_propostas"></a>
### <code>public.itens_propostas</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>public.proposal_items</code>.
- **Finalidade:** Produtos, quantidades, preços e condições que compõem uma proposta.
- **Colunas:** 11.
- **Linhas na fotografia:** 0.
- **Tamanho:** dados 0 B, índices 16 KiB, total 24 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** persistente e controlado por regras, RLS e gatilhos do CRM.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>gen_random_uuid()</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>proposta_id</code> | <code>proposal_id</code> | <code>uuid</code> | não | <code>—</code> | FK → public.propostas.id; UNIQUE; NOT NULL | Referência a public.propostas (id). | Identificador técnico |
| 3 | <code>produto_id</code> | <code>product_id</code> | <code>uuid</code> | sim | <code>—</code> | FK → public.produtos.id | Referência a public.produtos (id). | Identificador técnico |
| 4 | <code>nome_produto_geracao</code> | <code>product_name_snapshot</code> | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Nome produto geracao armazenado por public.itens_propostas. | Operacional |
| 5 | <code>segmento</code> | <code>segment</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Segmento armazenado por public.itens_propostas. | Operacional |
| 6 | <code>quantidade</code> | <code>quantity</code> | <code>integer</code> | não | <code>0</code> | NOT NULL | Quantidade armazenado por public.itens_propostas. | Operacional |
| 7 | <code>valor_unitario</code> | <code>unit_value</code> | <code>numeric(14,2)</code> | não | <code>0</code> | NOT NULL | Valor monetário de unitario. | Financeiro/comercial |
| 8 | <code>valor_total</code> | <code>total_value</code> | <code>numeric(14,2)</code> | não | <code>0</code> | NOT NULL | Valor monetário de total. | Financeiro/comercial |
| 9 | <code>taxa_desconto</code> | <code>discount_rate</code> | <code>numeric(9,6)</code> | não | <code>0</code> | NOT NULL | Taxa fracionária de desconto. | Financeiro/comercial |
| 10 | <code>descricao</code> | <code>description</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Descrição textual complementar. | Operacional |
| 11 | <code>ordem_exibicao</code> | <code>display_order</code> | <code>smallint</code> | não | <code>—</code> | UNIQUE; NOT NULL | Ordem exibicao armazenado por public.itens_propostas. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_estrangeira_itens_propostas_produto_id</code> | FOREIGN KEY | produto_id | <code>FOREIGN KEY (produto_id) REFERENCES produtos(id)</code> | sim | não |
| <code>chave_estrangeira_itens_propostas_proposta_id</code> | FOREIGN KEY | proposta_id | <code>FOREIGN KEY (proposta_id) REFERENCES propostas(id) ON DELETE CASCADE</code> | sim | não |
| <code>chave_primaria_itens_propostas</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>chave_unica_itens_propostas_proposta_id_ordem_exibicao</code> | UNIQUE | proposta_id, ordem_exibicao | <code>UNIQUE (proposta_id, ordem_exibicao)</code> | sim | não |
| <code>validacao_itens_propostas_quantidade_9c4dc8</code> | CHECK | quantidade | <code>CHECK (quantidade &gt;= 0)</code> | sim | não |
| <code>validacao_itens_propostas_taxa_desconto_efa728</code> | CHECK | taxa_desconto | <code>CHECK (taxa_desconto &gt;= 0::numeric AND taxa_desconto &lt;= 1::numeric)</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 opcional:** <code>public.itens_propostas(produto_id)</code> → <code>public.produtos(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.
- **Saída — N:1 obrigatória:** <code>public.itens_propostas(proposta_id)</code> → <code>public.propostas(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>CASCADE</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_itens_propostas</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_itens_propostas ON public.itens_propostas USING btree (id)</code> |
| <code>chave_unica_itens_propostas_proposta_id_ordem_exibicao</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX chave_unica_itens_propostas_proposta_id_ordem_exibicao ON public.itens_propostas USING btree (proposta_id, ordem_exibicao)</code> |

#### Segurança por linha e privilégios

| Política | Modo | Operação | Papéis | USING | WITH CHECK |
|---|---|---|---|---|---|
| <code>politica_itens_propostas_insercao_34ef22</code> | PERMISSIVE | <code>INSERT</code> | authenticated | — | <code>(EXISTS ( SELECT 1    FROM propostas p   WHERE ((p.id = itens_propostas.proposta_id) AND pode_acessar_oportunidade(p.oportunidade_id))))</code> |
| <code>politica_itens_propostas_leitura_7f8076</code> | PERMISSIVE | <code>SELECT</code> | authenticated | <code>(EXISTS ( SELECT 1    FROM propostas p   WHERE ((p.id = itens_propostas.proposta_id) AND pode_acessar_oportunidade(p.oportunidade_id))))</code> | — |
- **Privilégios de tabela:** anon: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; authenticated: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

| Nome | Estado | Função | Definição |
|---|---|---|---|
| <code>gatilho_itens_propostas_auditoria</code> | habilitado | <code>auditoria.registrar_alteracao</code> | <code>CREATE TRIGGER gatilho_itens_propostas_auditoria AFTER INSERT OR DELETE OR UPDATE ON itens_propostas FOR EACH ROW EXECUTE FUNCTION auditoria.registrar_alteracao()</code> |
| <code>gatilho_itens_propostas_impedir_exclusao</code> | habilitado | <code>private.impedir_exclusao_comercial</code> | <code>CREATE TRIGGER gatilho_itens_propostas_impedir_exclusao BEFORE DELETE ON itens_propostas FOR EACH ROW EXECUTE FUNCTION private.impedir_exclusao_comercial()</code> |

<a id="tabela-public-historico_situacoes_propostas"></a>
### <code>public.historico_situacoes_propostas</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>public.proposal_status_events</code>.
- **Finalidade:** Linha do tempo das mudanças de situação das propostas.
- **Colunas:** 7.
- **Linhas na fotografia:** 0.
- **Tamanho:** dados 0 B, índices 16 KiB, total 24 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** histórico/append-only ou protegido contra mutação.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>gen_random_uuid()</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>proposta_id</code> | <code>proposal_id</code> | <code>uuid</code> | não | <code>—</code> | FK → public.propostas.id; NOT NULL | Referência a public.propostas (id). | Identificador técnico |
| 3 | <code>situacao_anterior</code> | <code>from_status</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Situacao anterior armazenado por public.historico_situacoes_propostas. | Operacional |
| 4 | <code>situacao_nova</code> | <code>to_status</code> | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Situacao nova armazenado por public.historico_situacoes_propostas. | Operacional |
| 5 | <code>motivo</code> | <code>reason</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Motivo armazenado por public.historico_situacoes_propostas. | Operacional |
| 6 | <code>alterado_por</code> | <code>changed_by</code> | <code>uuid</code> | sim | <code>—</code> | FK → public.perfis_usuarios.id | Referência a public.perfis_usuarios (id). | Operacional |
| 7 | <code>alterado_em</code> | <code>changed_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora referente a alterado. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_estrangeira_historico_situacoes_propostas_alterado_por</code> | FOREIGN KEY | alterado_por | <code>FOREIGN KEY (alterado_por) REFERENCES perfis_usuarios(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_historico_situacoes_propostas_proposta_id</code> | FOREIGN KEY | proposta_id | <code>FOREIGN KEY (proposta_id) REFERENCES propostas(id)</code> | sim | não |
| <code>chave_primaria_historico_situacoes_propostas</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 opcional:** <code>public.historico_situacoes_propostas(alterado_por)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — N:1 obrigatória:** <code>public.historico_situacoes_propostas(proposta_id)</code> → <code>public.propostas(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_historico_situacoes_propostas</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_historico_situacoes_propostas ON public.historico_situacoes_propostas USING btree (id)</code> |
| <code>indice_historico_situacoes_propostas_proposta_id_alterad_0d5e30</code> | <code>btree</code> | normal | — | <code>CREATE INDEX indice_historico_situacoes_propostas_proposta_id_alterad_0d5e30 ON public.historico_situacoes_propostas USING btree (proposta_id, alterado_em)</code> |

#### Segurança por linha e privilégios

| Política | Modo | Operação | Papéis | USING | WITH CHECK |
|---|---|---|---|---|---|
| <code>politica_historico_situacoes_propostas_insercao_32fdc7</code> | PERMISSIVE | <code>INSERT</code> | authenticated | — | <code>(EXISTS ( SELECT 1    FROM propostas p   WHERE ((p.id = historico_situacoes_propostas.proposta_id) AND pode_acessar_oportunidade(p.oportunidade_id))))</code> |
| <code>politica_historico_situacoes_propostas_leitura_23656a</code> | PERMISSIVE | <code>SELECT</code> | authenticated | <code>(EXISTS ( SELECT 1    FROM propostas p   WHERE ((p.id = historico_situacoes_propostas.proposta_id) AND pode_acessar_oportunidade(p.oportunidade_id))))</code> | — |
- **Privilégios de tabela:** anon: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; authenticated: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

| Nome | Estado | Função | Definição |
|---|---|---|---|
| <code>gatilho_historico_situacoes_propostas_impedir_alteracao</code> | habilitado | <code>private.impedir_alteracao</code> | <code>CREATE TRIGGER gatilho_historico_situacoes_propostas_impedir_alteracao BEFORE DELETE OR UPDATE ON historico_situacoes_propostas FOR EACH ROW EXECUTE FUNCTION private.impedir_alteracao()</code> |
| <code>gatilho_historico_situacoes_propostas_impedir_exclusao</code> | habilitado | <code>private.impedir_exclusao_comercial</code> | <code>CREATE TRIGGER gatilho_historico_situacoes_propostas_impedir_exclusao BEFORE DELETE ON historico_situacoes_propostas FOR EACH ROW EXECUTE FUNCTION private.impedir_exclusao_comercial()</code> |

<a id="tabela-public-contratos"></a>
### <code>public.contratos</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>public.contracts</code>.
- **Finalidade:** Contratos firmados com escolas e rastreados até a oportunidade de origem.
- **Colunas:** 17.
- **Linhas na fotografia:** 2.
- **Tamanho:** dados 8 KiB, índices 64 KiB, total 80 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** persistente e controlado por regras, RLS e gatilhos do CRM.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>gen_random_uuid()</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>numero_contrato</code> | <code>contract_number</code> | <code>text; collation default</code> | não | <code>—</code> | UNIQUE; NOT NULL | Numero contrato armazenado por public.contratos. | Operacional |
| 3 | <code>escola_id</code> | <code>school_id</code> | <code>uuid</code> | não | <code>—</code> | FK → public.escolas.id; NOT NULL | Referência a public.escolas (id). | Identificador técnico |
| 4 | <code>oportunidade_id</code> | <code>opportunity_id</code> | <code>uuid</code> | sim | <code>—</code> | FK → public.oportunidades.id | Referência a public.oportunidades (id). | Identificador técnico |
| 5 | <code>contato_signatario_id</code> | <code>signatory_contact_id</code> | <code>uuid</code> | sim | <code>—</code> | FK → public.contatos.id | Referência a public.contatos (id). | Identificador técnico |
| 6 | <code>titulo</code> | <code>title</code> | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Título curto apresentado nas telas e relatórios. | Operacional |
| 7 | <code>situacao</code> | <code>status</code> | <code>text; collation default</code> | não | <code>'active'::text</code> | NOT NULL | Situação atual do registro dentro de seu ciclo de vida. | Operacional |
| 8 | <code>data_inicio</code> | <code>start_date</code> | <code>date</code> | sim | <code>—</code> | — | Data referente a inicio. | Operacional |
| 9 | <code>data_fim</code> | <code>end_date</code> | <code>date</code> | sim | <code>—</code> | — | Data referente a fim. | Operacional |
| 10 | <code>assinado_em</code> | <code>signed_at</code> | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Data e hora referente a assinado. | Operacional |
| 11 | <code>valor_total</code> | <code>total_value</code> | <code>numeric(14,2)</code> | não | <code>0</code> | NOT NULL | Valor monetário de total. | Financeiro/comercial |
| 12 | <code>arquivado_em</code> | <code>archived_at</code> | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Data e hora em que o registro foi arquivado logicamente. | Operacional |
| 13 | <code>criado_em</code> | <code>created_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC de criação do registro. | Operacional |
| 14 | <code>atualizado_em</code> | <code>updated_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC da última alteração do registro. | Operacional |
| 15 | <code>criado_por</code> | <code>created_by</code> | <code>uuid</code> | sim | <code>auth.uid()</code> | FK → public.perfis_usuarios.id | Referência a public.perfis_usuarios (id). | Operacional |
| 16 | <code>atualizado_por</code> | <code>updated_by</code> | <code>uuid</code> | sim | <code>auth.uid()</code> | FK → public.perfis_usuarios.id | Referência a public.perfis_usuarios (id). | Operacional |
| 17 | <code>versao_registro</code> | <code>row_version</code> | <code>bigint</code> | não | <code>1</code> | NOT NULL | Contador usado para controle de concorrência e versionamento otimista. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_estrangeira_contratos_atualizado_por</code> | FOREIGN KEY | atualizado_por | <code>FOREIGN KEY (atualizado_por) REFERENCES perfis_usuarios(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_contratos_contato_signatario_id</code> | FOREIGN KEY | contato_signatario_id | <code>FOREIGN KEY (contato_signatario_id) REFERENCES contatos(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_contratos_criado_por</code> | FOREIGN KEY | criado_por | <code>FOREIGN KEY (criado_por) REFERENCES perfis_usuarios(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_contratos_escola_id</code> | FOREIGN KEY | escola_id | <code>FOREIGN KEY (escola_id) REFERENCES escolas(id)</code> | sim | não |
| <code>chave_estrangeira_contratos_oportunidade_id</code> | FOREIGN KEY | oportunidade_id | <code>FOREIGN KEY (oportunidade_id) REFERENCES oportunidades(id)</code> | sim | não |
| <code>chave_primaria_contratos</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>chave_unica_contratos_numero_contrato</code> | UNIQUE | numero_contrato | <code>UNIQUE (numero_contrato)</code> | sim | não |
| <code>validacao_contratos_data_fim_data_inicio_61cb62</code> | CHECK | data_fim, data_inicio | <code>CHECK (data_fim IS NULL OR data_inicio IS NULL OR data_fim &gt;= data_inicio)</code> | sim | não |
| <code>validacao_contratos_situacao_c2a27c</code> | CHECK | situacao | <code>CHECK (situacao = ANY (ARRAY['draft'::text, 'awaiting_signature'::text, 'active'::text, 'closed'::text, 'renewal'::text]))</code> | sim | não |
| <code>validacao_contratos_valor_total_0bcdb8</code> | CHECK | valor_total | <code>CHECK (valor_total &gt;= 0::numeric)</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 opcional:** <code>public.contratos(atualizado_por)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — N:1 opcional:** <code>public.contratos(contato_signatario_id)</code> → <code>public.contatos(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — N:1 opcional:** <code>public.contratos(criado_por)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — N:1 obrigatória:** <code>public.contratos(escola_id)</code> → <code>public.escolas(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.
- **Saída — N:1 opcional:** <code>public.contratos(oportunidade_id)</code> → <code>public.oportunidades(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.
- **Entrada:** <code>public.documentos_contratos(contrato_id)</code> referencia <code>public.contratos(id)</code> pela constraint <code>chave_estrangeira_documentos_contratos_contrato_id</code>.
- **Entrada:** <code>public.historico_situacoes_contratos(contrato_id)</code> referencia <code>public.contratos(id)</code> pela constraint <code>chave_estrangeira_historico_situacoes_contratos_contrato_id</code>.
- **Entrada:** <code>public.itens_contratos(contrato_id)</code> referencia <code>public.contratos(id)</code> pela constraint <code>chave_estrangeira_itens_contratos_contrato_id</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_contratos</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_contratos ON public.contratos USING btree (id)</code> |
| <code>chave_unica_contratos_numero_contrato</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX chave_unica_contratos_numero_contrato ON public.contratos USING btree (numero_contrato)</code> |
| <code>indice_contratos_escola_id_data_inicio_ff5754</code> | <code>btree</code> | normal | — | <code>CREATE INDEX indice_contratos_escola_id_data_inicio_ff5754 ON public.contratos USING btree (escola_id, data_inicio DESC)</code> |
| <code>indice_contratos_oportunidade_id_01c7d8</code> | <code>btree</code> | normal | <code>(oportunidade_id IS NOT NULL)</code> | <code>CREATE INDEX indice_contratos_oportunidade_id_01c7d8 ON public.contratos USING btree (oportunidade_id) WHERE (oportunidade_id IS NOT NULL)</code> |

#### Segurança por linha e privilégios

| Política | Modo | Operação | Papéis | USING | WITH CHECK |
|---|---|---|---|---|---|
| <code>politica_contratos_atualizacao_ba18b6</code> | PERMISSIVE | <code>UPDATE</code> | authenticated | <code>pode_acessar_escola(escola_id)</code> | <code>pode_acessar_escola(escola_id)</code> |
| <code>politica_contratos_insercao_662489</code> | PERMISSIVE | <code>INSERT</code> | authenticated | — | <code>(pode_acessar_escola(escola_id) AND ((oportunidade_id IS NULL) OR pode_acessar_oportunidade(oportunidade_id)))</code> |
| <code>politica_contratos_leitura_4ab694</code> | PERMISSIVE | <code>SELECT</code> | authenticated | <code>(pode_acessar_escola(escola_id) OR ((oportunidade_id IS NOT NULL) AND pode_acessar_oportunidade(oportunidade_id)))</code> | — |
- **Privilégios de tabela:** anon: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; authenticated: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

| Nome | Estado | Função | Definição |
|---|---|---|---|
| <code>gatilho_contratos_atualizar_metadados</code> | habilitado | <code>private.atualizar_registro</code> | <code>CREATE TRIGGER gatilho_contratos_atualizar_metadados BEFORE UPDATE ON contratos FOR EACH ROW EXECUTE FUNCTION private.atualizar_registro()</code> |
| <code>gatilho_contratos_auditoria</code> | habilitado | <code>auditoria.registrar_alteracao</code> | <code>CREATE TRIGGER gatilho_contratos_auditoria AFTER INSERT OR DELETE OR UPDATE ON contratos FOR EACH ROW EXECUTE FUNCTION auditoria.registrar_alteracao()</code> |
| <code>gatilho_contratos_impedir_exclusao</code> | habilitado | <code>private.impedir_exclusao_comercial</code> | <code>CREATE TRIGGER gatilho_contratos_impedir_exclusao BEFORE DELETE ON contratos FOR EACH ROW EXECUTE FUNCTION private.impedir_exclusao_comercial()</code> |

<a id="tabela-public-itens_contratos"></a>
### <code>public.itens_contratos</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>public.contract_items</code>.
- **Finalidade:** Produtos e valores formalizados em um contrato.
- **Colunas:** 9.
- **Linhas na fotografia:** 0.
- **Tamanho:** dados 0 B, índices 16 KiB, total 24 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** persistente e controlado por regras, RLS e gatilhos do CRM.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>gen_random_uuid()</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>contrato_id</code> | <code>contract_id</code> | <code>uuid</code> | não | <code>—</code> | FK → public.contratos.id; UNIQUE; NOT NULL | Referência a public.contratos (id). | Identificador técnico |
| 3 | <code>produto_id</code> | <code>product_id</code> | <code>uuid</code> | sim | <code>—</code> | FK → public.produtos.id | Referência a public.produtos (id). | Identificador técnico |
| 4 | <code>nome_produto_geracao</code> | <code>product_name_snapshot</code> | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Nome produto geracao armazenado por public.itens_contratos. | Operacional |
| 5 | <code>quantidade</code> | <code>quantity</code> | <code>integer</code> | não | <code>0</code> | NOT NULL | Quantidade armazenado por public.itens_contratos. | Operacional |
| 6 | <code>valor_unitario</code> | <code>unit_value</code> | <code>numeric(14,2)</code> | não | <code>0</code> | NOT NULL | Valor monetário de unitario. | Financeiro/comercial |
| 7 | <code>valor_total</code> | <code>total_value</code> | <code>numeric(14,2)</code> | não | <code>0</code> | NOT NULL | Valor monetário de total. | Financeiro/comercial |
| 8 | <code>descricao</code> | <code>description</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Descrição textual complementar. | Operacional |
| 9 | <code>ordem_exibicao</code> | <code>display_order</code> | <code>smallint</code> | não | <code>—</code> | UNIQUE; NOT NULL | Ordem exibicao armazenado por public.itens_contratos. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_estrangeira_itens_contratos_contrato_id</code> | FOREIGN KEY | contrato_id | <code>FOREIGN KEY (contrato_id) REFERENCES contratos(id) ON DELETE CASCADE</code> | sim | não |
| <code>chave_estrangeira_itens_contratos_produto_id</code> | FOREIGN KEY | produto_id | <code>FOREIGN KEY (produto_id) REFERENCES produtos(id)</code> | sim | não |
| <code>chave_primaria_itens_contratos</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>chave_unica_itens_contratos_contrato_id_ordem_exibicao</code> | UNIQUE | contrato_id, ordem_exibicao | <code>UNIQUE (contrato_id, ordem_exibicao)</code> | sim | não |
| <code>validacao_itens_contratos_quantidade_22c16e</code> | CHECK | quantidade | <code>CHECK (quantidade &gt;= 0)</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 obrigatória:** <code>public.itens_contratos(contrato_id)</code> → <code>public.contratos(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>CASCADE</code>.
- **Saída — N:1 opcional:** <code>public.itens_contratos(produto_id)</code> → <code>public.produtos(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_itens_contratos</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_itens_contratos ON public.itens_contratos USING btree (id)</code> |
| <code>chave_unica_itens_contratos_contrato_id_ordem_exibicao</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX chave_unica_itens_contratos_contrato_id_ordem_exibicao ON public.itens_contratos USING btree (contrato_id, ordem_exibicao)</code> |

#### Segurança por linha e privilégios

| Política | Modo | Operação | Papéis | USING | WITH CHECK |
|---|---|---|---|---|---|
| <code>politica_itens_contratos_insercao_1a299a</code> | PERMISSIVE | <code>INSERT</code> | authenticated | — | <code>(EXISTS ( SELECT 1    FROM contratos c   WHERE ((c.id = itens_contratos.contrato_id) AND pode_acessar_escola(c.escola_id))))</code> |
| <code>politica_itens_contratos_leitura_912785</code> | PERMISSIVE | <code>SELECT</code> | authenticated | <code>(EXISTS ( SELECT 1    FROM contratos c   WHERE ((c.id = itens_contratos.contrato_id) AND pode_acessar_escola(c.escola_id))))</code> | — |
- **Privilégios de tabela:** anon: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; authenticated: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

| Nome | Estado | Função | Definição |
|---|---|---|---|
| <code>gatilho_itens_contratos_auditoria</code> | habilitado | <code>auditoria.registrar_alteracao</code> | <code>CREATE TRIGGER gatilho_itens_contratos_auditoria AFTER INSERT OR DELETE OR UPDATE ON itens_contratos FOR EACH ROW EXECUTE FUNCTION auditoria.registrar_alteracao()</code> |
| <code>gatilho_itens_contratos_impedir_exclusao</code> | habilitado | <code>private.impedir_exclusao_comercial</code> | <code>CREATE TRIGGER gatilho_itens_contratos_impedir_exclusao BEFORE DELETE ON itens_contratos FOR EACH ROW EXECUTE FUNCTION private.impedir_exclusao_comercial()</code> |

<a id="tabela-public-historico_situacoes_contratos"></a>
### <code>public.historico_situacoes_contratos</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>public.contract_status_events</code>.
- **Finalidade:** Linha do tempo das mudanças de situação dos contratos.
- **Colunas:** 7.
- **Linhas na fotografia:** 0.
- **Tamanho:** dados 0 B, índices 16 KiB, total 24 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** histórico/append-only ou protegido contra mutação.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>gen_random_uuid()</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>contrato_id</code> | <code>contract_id</code> | <code>uuid</code> | não | <code>—</code> | FK → public.contratos.id; NOT NULL | Referência a public.contratos (id). | Identificador técnico |
| 3 | <code>situacao_anterior</code> | <code>from_status</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Situacao anterior armazenado por public.historico_situacoes_contratos. | Operacional |
| 4 | <code>situacao_nova</code> | <code>to_status</code> | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Situacao nova armazenado por public.historico_situacoes_contratos. | Operacional |
| 5 | <code>motivo</code> | <code>reason</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Motivo armazenado por public.historico_situacoes_contratos. | Operacional |
| 6 | <code>alterado_por</code> | <code>changed_by</code> | <code>uuid</code> | sim | <code>—</code> | FK → public.perfis_usuarios.id | Referência a public.perfis_usuarios (id). | Operacional |
| 7 | <code>alterado_em</code> | <code>changed_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora referente a alterado. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_estrangeira_historico_situacoes_contratos_alterado_por</code> | FOREIGN KEY | alterado_por | <code>FOREIGN KEY (alterado_por) REFERENCES perfis_usuarios(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_estrangeira_historico_situacoes_contratos_contrato_id</code> | FOREIGN KEY | contrato_id | <code>FOREIGN KEY (contrato_id) REFERENCES contratos(id)</code> | sim | não |
| <code>chave_primaria_historico_situacoes_contratos</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 opcional:** <code>public.historico_situacoes_contratos(alterado_por)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Saída — N:1 obrigatória:** <code>public.historico_situacoes_contratos(contrato_id)</code> → <code>public.contratos(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_historico_situacoes_contratos</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_historico_situacoes_contratos ON public.historico_situacoes_contratos USING btree (id)</code> |
| <code>indice_historico_situacoes_contratos_contrato_id_alterad_4c4ff8</code> | <code>btree</code> | normal | — | <code>CREATE INDEX indice_historico_situacoes_contratos_contrato_id_alterad_4c4ff8 ON public.historico_situacoes_contratos USING btree (contrato_id, alterado_em)</code> |

#### Segurança por linha e privilégios

| Política | Modo | Operação | Papéis | USING | WITH CHECK |
|---|---|---|---|---|---|
| <code>politica_historico_situacoes_contratos_insercao_93bb56</code> | PERMISSIVE | <code>INSERT</code> | authenticated | — | <code>(EXISTS ( SELECT 1    FROM contratos c   WHERE ((c.id = historico_situacoes_contratos.contrato_id) AND pode_acessar_escola(c.escola_id))))</code> |
| <code>politica_historico_situacoes_contratos_leitura_098e3c</code> | PERMISSIVE | <code>SELECT</code> | authenticated | <code>(EXISTS ( SELECT 1    FROM contratos c   WHERE ((c.id = historico_situacoes_contratos.contrato_id) AND pode_acessar_escola(c.escola_id))))</code> | — |
- **Privilégios de tabela:** anon: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; authenticated: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

| Nome | Estado | Função | Definição |
|---|---|---|---|
| <code>gatilho_historico_situacoes_contratos_impedir_alteracao</code> | habilitado | <code>private.impedir_alteracao</code> | <code>CREATE TRIGGER gatilho_historico_situacoes_contratos_impedir_alteracao BEFORE DELETE OR UPDATE ON historico_situacoes_contratos FOR EACH ROW EXECUTE FUNCTION private.impedir_alteracao()</code> |
| <code>gatilho_historico_situacoes_contratos_impedir_exclusao</code> | habilitado | <code>private.impedir_exclusao_comercial</code> | <code>CREATE TRIGGER gatilho_historico_situacoes_contratos_impedir_exclusao BEFORE DELETE ON historico_situacoes_contratos FOR EACH ROW EXECUTE FUNCTION private.impedir_exclusao_comercial()</code> |

<a id="tabela-public-documentos"></a>
### <code>public.documentos</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>public.documents</code>.
- **Finalidade:** Metadados dos arquivos mantidos em bucket privado do Supabase Storage.
- **Colunas:** 9.
- **Linhas na fotografia:** 0.
- **Tamanho:** dados 0 B, índices 16 KiB, total 24 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** persistente e controlado por regras, RLS e gatilhos do CRM.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>gen_random_uuid()</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>bucket_armazenamento</code> | <code>storage_bucket</code> | <code>text; collation default</code> | não | <code>—</code> | UNIQUE; NOT NULL | Bucket armazenamento armazenado por public.documentos. | Operacional |
| 3 | <code>caminho_armazenamento</code> | <code>storage_path</code> | <code>text; collation default</code> | não | <code>—</code> | UNIQUE; NOT NULL | Caminho armazenamento armazenado por public.documentos. | Operacional |
| 4 | <code>nome_original</code> | <code>original_name</code> | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Nome original armazenado por public.documentos. | Operacional |
| 5 | <code>tipo_mime</code> | <code>mime_type</code> | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Tipo mime armazenado por public.documentos. | Operacional |
| 6 | <code>tamanho_bytes</code> | <code>size_bytes</code> | <code>bigint</code> | não | <code>—</code> | NOT NULL | Tamanho bytes armazenado por public.documentos. | Operacional |
| 7 | <code>sha256</code> | — | <code>text; collation default</code> | sim | <code>—</code> | — | Sha256 armazenado por public.documentos. | Operacional |
| 8 | <code>criado_em</code> | <code>created_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC de criação do registro. | Operacional |
| 9 | <code>criado_por</code> | <code>created_by</code> | <code>uuid</code> | sim | <code>auth.uid()</code> | FK → public.perfis_usuarios.id | Referência a public.perfis_usuarios (id). | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_estrangeira_documentos_criado_por</code> | FOREIGN KEY | criado_por | <code>FOREIGN KEY (criado_por) REFERENCES perfis_usuarios(id) ON DELETE SET NULL</code> | sim | não |
| <code>chave_primaria_documentos</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>chave_unica_documentos_bucket_armazenamento_caminho_arma_df219f</code> | UNIQUE | bucket_armazenamento, caminho_armazenamento | <code>UNIQUE (bucket_armazenamento, caminho_armazenamento)</code> | sim | não |
| <code>validacao_documentos_sha256_30bf0b</code> | CHECK | sha256 | <code>CHECK (sha256 IS NULL OR sha256 ~ '^[0-9a-f]{64}$'::text)</code> | sim | não |
| <code>validacao_documentos_tamanho_bytes_c721cb</code> | CHECK | tamanho_bytes | <code>CHECK (tamanho_bytes &gt;= 0)</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 opcional:** <code>public.documentos(criado_por)</code> → <code>public.perfis_usuarios(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>SET NULL</code>.
- **Entrada:** <code>public.documentos_contratos(documento_id)</code> referencia <code>public.documentos(id)</code> pela constraint <code>chave_estrangeira_documentos_contratos_documento_id</code>.
- **Entrada:** <code>public.documentos_propostas(documento_id)</code> referencia <code>public.documentos(id)</code> pela constraint <code>chave_estrangeira_documentos_propostas_documento_id</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_documentos</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_documentos ON public.documentos USING btree (id)</code> |
| <code>chave_unica_documentos_bucket_armazenamento_caminho_arma_df219f</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX chave_unica_documentos_bucket_armazenamento_caminho_arma_df219f ON public.documentos USING btree (bucket_armazenamento, caminho_armazenamento)</code> |

#### Segurança por linha e privilégios

| Política | Modo | Operação | Papéis | USING | WITH CHECK |
|---|---|---|---|---|---|
| <code>politica_documentos_insercao_39b480</code> | PERMISSIVE | <code>INSERT</code> | authenticated | — | <code>((criado_por = auth.uid()) OR (criado_por IS NULL))</code> |
| <code>politica_documentos_leitura_a818d6</code> | PERMISSIVE | <code>SELECT</code> | authenticated | <code>((criado_por = auth.uid()) OR possui_papel_acesso(ARRAY['national_manager'::text, 'director'::text, 'admin'::text]) OR (EXISTS ( SELECT 1    FROM (documentos_propostas pd      JOIN propostas p ON ((p.id = pd.proposta_id)))   WHERE ((pd.documento_id = documentos.id) AND pode_acessar_oportunidade(p.oportunidade_id)))) OR (EXISTS ( SELECT 1    FROM (documentos_contratos cd      JOIN contratos c ON ((c.id = cd.contrato_id)))   WHERE ((cd.documento_id = documentos.id) AND pode_acessar_escola(c.escola_id)))))</code> | — |
- **Privilégios de tabela:** anon: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; authenticated: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

| Nome | Estado | Função | Definição |
|---|---|---|---|
| <code>gatilho_documentos_auditoria</code> | habilitado | <code>auditoria.registrar_alteracao</code> | <code>CREATE TRIGGER gatilho_documentos_auditoria AFTER INSERT OR DELETE OR UPDATE ON documentos FOR EACH ROW EXECUTE FUNCTION auditoria.registrar_alteracao()</code> |
| <code>gatilho_documentos_impedir_exclusao</code> | habilitado | <code>private.impedir_exclusao_comercial</code> | <code>CREATE TRIGGER gatilho_documentos_impedir_exclusao BEFORE DELETE ON documentos FOR EACH ROW EXECUTE FUNCTION private.impedir_exclusao_comercial()</code> |

<a id="tabela-public-documentos_propostas"></a>
### <code>public.documentos_propostas</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>public.proposal_documents</code>.
- **Finalidade:** Associação muitos-para-muitos entre propostas e documentos.
- **Colunas:** 3.
- **Linhas na fotografia:** 0.
- **Tamanho:** dados 0 B, índices 8 KiB, total 16 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** persistente e controlado por regras, RLS e gatilhos do CRM.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>proposta_id</code> | <code>proposal_id</code> | <code>uuid</code> | não | <code>—</code> | PK; FK → public.propostas.id; NOT NULL | Referência a public.propostas (id). | Identificador técnico |
| 2 | <code>documento_id</code> | <code>document_id</code> | <code>uuid</code> | não | <code>—</code> | PK; FK → public.documentos.id; NOT NULL | Referência a public.documentos (id). | Identificador técnico |
| 3 | <code>finalidade_documento</code> | <code>document_role</code> | <code>text; collation default</code> | não | <code>'proposal'::text</code> | NOT NULL | Finalidade documento armazenado por public.documentos_propostas. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_estrangeira_documentos_propostas_documento_id</code> | FOREIGN KEY | documento_id | <code>FOREIGN KEY (documento_id) REFERENCES documentos(id)</code> | sim | não |
| <code>chave_estrangeira_documentos_propostas_proposta_id</code> | FOREIGN KEY | proposta_id | <code>FOREIGN KEY (proposta_id) REFERENCES propostas(id) ON DELETE CASCADE</code> | sim | não |
| <code>chave_primaria_documentos_propostas</code> | PRIMARY KEY | proposta_id, documento_id | <code>PRIMARY KEY (proposta_id, documento_id)</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 obrigatória:** <code>public.documentos_propostas(documento_id)</code> → <code>public.documentos(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.
- **Saída — N:1 obrigatória:** <code>public.documentos_propostas(proposta_id)</code> → <code>public.propostas(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>CASCADE</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_documentos_propostas</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_documentos_propostas ON public.documentos_propostas USING btree (proposta_id, documento_id)</code> |

#### Segurança por linha e privilégios

| Política | Modo | Operação | Papéis | USING | WITH CHECK |
|---|---|---|---|---|---|
| <code>politica_documentos_propostas_insercao_7d647d</code> | PERMISSIVE | <code>INSERT</code> | authenticated | — | <code>(EXISTS ( SELECT 1    FROM propostas p   WHERE ((p.id = documentos_propostas.proposta_id) AND pode_acessar_oportunidade(p.oportunidade_id))))</code> |
| <code>politica_documentos_propostas_leitura_3fa859</code> | PERMISSIVE | <code>SELECT</code> | authenticated | <code>(EXISTS ( SELECT 1    FROM propostas p   WHERE ((p.id = documentos_propostas.proposta_id) AND pode_acessar_oportunidade(p.oportunidade_id))))</code> | — |
- **Privilégios de tabela:** anon: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; authenticated: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

| Nome | Estado | Função | Definição |
|---|---|---|---|
| <code>gatilho_documentos_propostas_impedir_exclusao</code> | habilitado | <code>private.impedir_exclusao_comercial</code> | <code>CREATE TRIGGER gatilho_documentos_propostas_impedir_exclusao BEFORE DELETE ON documentos_propostas FOR EACH ROW EXECUTE FUNCTION private.impedir_exclusao_comercial()</code> |

<a id="tabela-public-documentos_contratos"></a>
### <code>public.documentos_contratos</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>public.contract_documents</code>.
- **Finalidade:** Associação muitos-para-muitos entre contratos e documentos.
- **Colunas:** 3.
- **Linhas na fotografia:** 0.
- **Tamanho:** dados 0 B, índices 8 KiB, total 16 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** persistente e controlado por regras, RLS e gatilhos do CRM.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>contrato_id</code> | <code>contract_id</code> | <code>uuid</code> | não | <code>—</code> | PK; FK → public.contratos.id; NOT NULL | Referência a public.contratos (id). | Identificador técnico |
| 2 | <code>documento_id</code> | <code>document_id</code> | <code>uuid</code> | não | <code>—</code> | PK; FK → public.documentos.id; NOT NULL | Referência a public.documentos (id). | Identificador técnico |
| 3 | <code>finalidade_documento</code> | <code>document_role</code> | <code>text; collation default</code> | não | <code>'contract'::text</code> | NOT NULL | Finalidade documento armazenado por public.documentos_contratos. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_estrangeira_documentos_contratos_contrato_id</code> | FOREIGN KEY | contrato_id | <code>FOREIGN KEY (contrato_id) REFERENCES contratos(id) ON DELETE CASCADE</code> | sim | não |
| <code>chave_estrangeira_documentos_contratos_documento_id</code> | FOREIGN KEY | documento_id | <code>FOREIGN KEY (documento_id) REFERENCES documentos(id)</code> | sim | não |
| <code>chave_primaria_documentos_contratos</code> | PRIMARY KEY | contrato_id, documento_id | <code>PRIMARY KEY (contrato_id, documento_id)</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 obrigatória:** <code>public.documentos_contratos(contrato_id)</code> → <code>public.contratos(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>CASCADE</code>.
- **Saída — N:1 obrigatória:** <code>public.documentos_contratos(documento_id)</code> → <code>public.documentos(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_documentos_contratos</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_documentos_contratos ON public.documentos_contratos USING btree (contrato_id, documento_id)</code> |

#### Segurança por linha e privilégios

| Política | Modo | Operação | Papéis | USING | WITH CHECK |
|---|---|---|---|---|---|
| <code>politica_documentos_contratos_insercao_91dca7</code> | PERMISSIVE | <code>INSERT</code> | authenticated | — | <code>(EXISTS ( SELECT 1    FROM contratos c   WHERE ((c.id = documentos_contratos.contrato_id) AND pode_acessar_escola(c.escola_id))))</code> |
| <code>politica_documentos_contratos_leitura_99a0e7</code> | PERMISSIVE | <code>SELECT</code> | authenticated | <code>(EXISTS ( SELECT 1    FROM contratos c   WHERE ((c.id = documentos_contratos.contrato_id) AND pode_acessar_escola(c.escola_id))))</code> | — |
- **Privilégios de tabela:** anon: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; authenticated: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

| Nome | Estado | Função | Definição |
|---|---|---|---|
| <code>gatilho_documentos_contratos_impedir_exclusao</code> | habilitado | <code>private.impedir_exclusao_comercial</code> | <code>CREATE TRIGGER gatilho_documentos_contratos_impedir_exclusao BEFORE DELETE ON documentos_contratos FOR EACH ROW EXECUTE FUNCTION private.impedir_exclusao_comercial()</code> |

### 7.7 Auditoria

<a id="tabela-auditoria-alteracoes_registros"></a>
### <code>auditoria.alteracoes_registros</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>audit.change_log</code>.
- **Finalidade:** Log técnico de alterações em registros, com autor, operação, origem e valores anterior/novo.
- **Colunas:** 11.
- **Linhas na fotografia:** 280.
- **Tamanho:** dados 192 KiB, índices 128 KiB, total 368 KiB.
- **RLS:** desabilitada.
- **Ciclo de vida:** histórico/append-only ou protegido contra mutação.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>bigint</code> | não | <code>identity</code> | PK; NOT NULL; IDENTITY ALWAYS | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>nome_schema</code> | <code>schema_name</code> | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Nome schema armazenado por auditoria.alteracoes_registros. | Operacional |
| 3 | <code>nome_tabela</code> | <code>table_name</code> | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Nome tabela armazenado por auditoria.alteracoes_registros. | Operacional |
| 4 | <code>registro_id</code> | <code>record_id</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Registro identificador armazenado por auditoria.alteracoes_registros. | Identificador técnico |
| 5 | <code>operacao</code> | <code>operation</code> | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Operacao armazenado por auditoria.alteracoes_registros. | Operacional |
| 6 | <code>perfil_responsavel_id</code> | <code>actor_profile_id</code> | <code>uuid</code> | sim | <code>—</code> | — | Perfil responsavel identificador armazenado por auditoria.alteracoes_registros. | Identificador técnico |
| 7 | <code>origem_requisicao</code> | <code>request_source</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Origem requisicao armazenado por auditoria.alteracoes_registros. | Identificador corporativo |
| 8 | <code>correlacao_id</code> | <code>correlation_id</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Correlacao identificador armazenado por auditoria.alteracoes_registros. | Identificador técnico |
| 9 | <code>valores_anteriores</code> | <code>old_values</code> | <code>jsonb</code> | sim | <code>—</code> | — | Imagem JSONB do estado anterior do registro auditado. | Financeiro/comercial |
| 10 | <code>valores_novos</code> | <code>new_values</code> | <code>jsonb</code> | sim | <code>—</code> | — | Imagem JSONB do novo estado do registro auditado. | Financeiro/comercial |
| 11 | <code>alterado_em</code> | <code>changed_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora referente a alterado. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_primaria_alteracoes_registros</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>validacao_alteracoes_registros_operacao_c185a2</code> | CHECK | operacao | <code>CHECK (operacao = ANY (ARRAY['INSERT'::text, 'UPDATE'::text, 'DELETE'::text]))</code> | sim | não |

#### Relacionamentos

- **Sem FK física de entrada ou saída.** A associação ocorre por regras do serviço, identificadores ou payloads; o PostgreSQL não impõe FK física.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_alteracoes_registros</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_alteracoes_registros ON auditoria.alteracoes_registros USING btree (id)</code> |
| <code>indice_alteracoes_registros_alterado_em_c760eb</code> | <code>brin</code> | normal | — | <code>CREATE INDEX indice_alteracoes_registros_alterado_em_c760eb ON auditoria.alteracoes_registros USING brin (alterado_em)</code> |
| <code>indice_alteracoes_registros_nome_schema_nome_tabela_regi_bb70ca</code> | <code>btree</code> | normal | — | <code>CREATE INDEX indice_alteracoes_registros_nome_schema_nome_tabela_regi_bb70ca ON auditoria.alteracoes_registros USING btree (nome_schema, nome_tabela, registro_id, alterado_em DESC)</code> |
| <code>indice_alteracoes_registros_perfil_responsavel_id_altera_6af661</code> | <code>btree</code> | normal | — | <code>CREATE INDEX indice_alteracoes_registros_perfil_responsavel_id_altera_6af661 ON auditoria.alteracoes_registros USING btree (perfil_responsavel_id, alterado_em DESC)</code> |

#### Segurança por linha e privilégios

- Políticas RLS: nenhuma.
- **Privilégios de tabela:** postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

Nenhum gatilho não interno.

### 7.8 Integrações

<a id="tabela-integracao-erros_sincronizacao"></a>
### <code>integracao.erros_sincronizacao</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>integration.sync_errors</code>.
- **Finalidade:** Erros detalhados associados a execuções e eventos de sincronização.
- **Colunas:** 10.
- **Linhas na fotografia:** 0.
- **Tamanho:** dados 0 B, índices 8 KiB, total 16 KiB.
- **RLS:** desabilitada.
- **Ciclo de vida:** persistente e controlado por regras, RLS e gatilhos do CRM.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>gen_random_uuid()</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>execucao_sincronizacao_id</code> | <code>sync_run_id</code> | <code>uuid</code> | não | <code>—</code> | FK → integracao.execucoes_sincronizacao.id; NOT NULL | Referência a integracao.execucoes_sincronizacao (id). | Identificador técnico |
| 3 | <code>evento_recebido_id</code> | <code>inbox_event_id</code> | <code>uuid</code> | sim | <code>—</code> | FK → integracao.eventos_recebidos.id | Referência a integracao.eventos_recebidos (id). | Identificador técnico |
| 4 | <code>evento_publicacao_id</code> | <code>outbox_event_id</code> | <code>uuid</code> | sim | <code>—</code> | FK → integracao.eventos_a_publicar.id | Referência a integracao.eventos_a_publicar (id). | Identificador técnico |
| 5 | <code>tipo_entidade</code> | <code>entity_type</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Tipo entidade armazenado por integracao.erros_sincronizacao. | Operacional |
| 6 | <code>id_externo_entidade</code> | <code>entity_external_id</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Identificador externo entidade armazenado por integracao.erros_sincronizacao. | Identificador corporativo |
| 7 | <code>codigo_erro</code> | <code>error_code</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Codigo erro armazenado por integracao.erros_sincronizacao. | Operacional |
| 8 | <code>mensagem_erro</code> | <code>error_message</code> | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Mensagem erro armazenado por integracao.erros_sincronizacao. | Operacional |
| 9 | <code>detalhe_erro</code> | <code>error_detail</code> | <code>jsonb</code> | não | <code>'{}'::jsonb</code> | NOT NULL | Objeto JSONB para detalhe erro; não há JSON Schema imposto pelo PostgreSQL. | Estruturado/possivelmente sensível |
| 10 | <code>criado_em</code> | <code>created_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC de criação do registro. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_estrangeira_erros_sincronizacao_evento_publicacao_id</code> | FOREIGN KEY | evento_publicacao_id | <code>FOREIGN KEY (evento_publicacao_id) REFERENCES integracao.eventos_a_publicar(id)</code> | sim | não |
| <code>chave_estrangeira_erros_sincronizacao_evento_recebido_id</code> | FOREIGN KEY | evento_recebido_id | <code>FOREIGN KEY (evento_recebido_id) REFERENCES integracao.eventos_recebidos(id)</code> | sim | não |
| <code>chave_estrangeira_erros_sincronizacao_execucao_sincronizacao_id</code> | FOREIGN KEY | execucao_sincronizacao_id | <code>FOREIGN KEY (execucao_sincronizacao_id) REFERENCES integracao.execucoes_sincronizacao(id)</code> | sim | não |
| <code>chave_primaria_erros_sincronizacao</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 opcional:** <code>integracao.erros_sincronizacao(evento_publicacao_id)</code> → <code>integracao.eventos_a_publicar(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.
- **Saída — N:1 opcional:** <code>integracao.erros_sincronizacao(evento_recebido_id)</code> → <code>integracao.eventos_recebidos(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.
- **Saída — N:1 obrigatória:** <code>integracao.erros_sincronizacao(execucao_sincronizacao_id)</code> → <code>integracao.execucoes_sincronizacao(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_erros_sincronizacao</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_erros_sincronizacao ON integracao.erros_sincronizacao USING btree (id)</code> |

#### Segurança por linha e privilégios

- Políticas RLS: nenhuma.
- **Privilégios de tabela:** postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

Nenhum gatilho não interno.

<a id="tabela-integracao-eventos_a_publicar"></a>
### <code>integracao.eventos_a_publicar</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>integration.outbox_events</code>.
- **Finalidade:** Outbox transacional dos eventos que devem ser publicados para sistemas externos.
- **Colunas:** 12.
- **Linhas na fotografia:** 0.
- **Tamanho:** dados 0 B, índices 16 KiB, total 24 KiB.
- **RLS:** desabilitada.
- **Ciclo de vida:** histórico/append-only ou protegido contra mutação.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>gen_random_uuid()</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>tipo_agregado</code> | <code>aggregate_type</code> | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Tipo agregado armazenado por integracao.eventos_a_publicar. | Operacional |
| 3 | <code>agregado_id</code> | <code>aggregate_id</code> | <code>uuid</code> | não | <code>—</code> | NOT NULL | Agregado identificador armazenado por integracao.eventos_a_publicar. | Identificador técnico |
| 4 | <code>tipo_evento</code> | <code>event_type</code> | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Tipo evento armazenado por integracao.eventos_a_publicar. | Operacional |
| 5 | <code>dados_evento</code> | <code>payload</code> | <code>jsonb</code> | não | <code>—</code> | NOT NULL | Objeto JSONB para dados evento; não há JSON Schema imposto pelo PostgreSQL. | Estruturado/possivelmente sensível |
| 6 | <code>correlacao_id</code> | <code>correlation_id</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Correlacao identificador armazenado por integracao.eventos_a_publicar. | Identificador técnico |
| 7 | <code>situacao</code> | <code>status</code> | <code>text; collation default</code> | não | <code>'pending'::text</code> | NOT NULL | Situação atual do registro dentro de seu ciclo de vida. | Operacional |
| 8 | <code>tentativas</code> | <code>attempts</code> | <code>integer</code> | não | <code>0</code> | NOT NULL | Tentativas armazenado por integracao.eventos_a_publicar. | Operacional |
| 9 | <code>disponivel_em</code> | <code>available_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora referente a disponivel. | Operacional |
| 10 | <code>criado_em</code> | <code>created_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC de criação do registro. | Operacional |
| 11 | <code>publicado_em</code> | <code>published_at</code> | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Data e hora referente a publicado. | Operacional |
| 12 | <code>ultimo_erro</code> | <code>last_error</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Ultimo erro armazenado por integracao.eventos_a_publicar. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_primaria_eventos_a_publicar</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>validacao_eventos_a_publicar_situacao_e9dc7d</code> | CHECK | situacao | <code>CHECK (situacao = ANY (ARRAY['pending'::text, 'publishing'::text, 'published'::text, 'failed'::text]))</code> | sim | não |
| <code>validacao_eventos_a_publicar_tentativas_7a8b3f</code> | CHECK | tentativas | <code>CHECK (tentativas &gt;= 0)</code> | sim | não |

#### Relacionamentos

- **Entrada:** <code>integracao.erros_sincronizacao(evento_publicacao_id)</code> referencia <code>integracao.eventos_a_publicar(id)</code> pela constraint <code>chave_estrangeira_erros_sincronizacao_evento_publicacao_id</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_eventos_a_publicar</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_eventos_a_publicar ON integracao.eventos_a_publicar USING btree (id)</code> |
| <code>indice_eventos_a_publicar_disponivel_em_criado_em_5a7210</code> | <code>btree</code> | normal | <code>(situacao = ANY (ARRAY['pending'::text, 'failed'::text]))</code> | <code>CREATE INDEX indice_eventos_a_publicar_disponivel_em_criado_em_5a7210 ON integracao.eventos_a_publicar USING btree (disponivel_em, criado_em) WHERE (situacao = ANY (ARRAY['pending'::text, 'failed'::text]))</code> |

#### Segurança por linha e privilégios

- Políticas RLS: nenhuma.
- **Privilégios de tabela:** postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

Nenhum gatilho não interno.

<a id="tabela-integracao-eventos_recebidos"></a>
### <code>integracao.eventos_recebidos</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>integration.inbox_events</code>.
- **Finalidade:** Inbox idempotente dos eventos recebidos de sistemas externos.
- **Colunas:** 9.
- **Linhas na fotografia:** 0.
- **Tamanho:** dados 0 B, índices 24 KiB, total 32 KiB.
- **RLS:** desabilitada.
- **Ciclo de vida:** histórico/append-only ou protegido contra mutação.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>gen_random_uuid()</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>sistema_origem_id</code> | <code>source_system_id</code> | <code>uuid</code> | não | <code>—</code> | FK → integracao.sistemas_origem.id; UNIQUE; NOT NULL | Referência a integracao.sistemas_origem (id). | Identificador técnico |
| 3 | <code>tipo_evento</code> | <code>event_type</code> | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Tipo evento armazenado por integracao.eventos_recebidos. | Operacional |
| 4 | <code>chave_idempotencia</code> | <code>idempotency_key</code> | <code>text; collation default</code> | não | <code>—</code> | UNIQUE; NOT NULL | Chave idempotencia armazenado por integracao.eventos_recebidos. | Operacional |
| 5 | <code>dados_evento</code> | <code>payload</code> | <code>jsonb</code> | não | <code>—</code> | NOT NULL | Objeto JSONB para dados evento; não há JSON Schema imposto pelo PostgreSQL. | Estruturado/possivelmente sensível |
| 6 | <code>situacao</code> | <code>status</code> | <code>text; collation default</code> | não | <code>'received'::text</code> | NOT NULL | Situação atual do registro dentro de seu ciclo de vida. | Operacional |
| 7 | <code>recebido_em</code> | <code>received_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora referente a recebido. | Operacional |
| 8 | <code>processado_em</code> | <code>processed_at</code> | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Data e hora referente a processado. | Operacional |
| 9 | <code>mensagem_erro</code> | <code>error_message</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Mensagem erro armazenado por integracao.eventos_recebidos. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_estrangeira_eventos_recebidos_sistema_origem_id</code> | FOREIGN KEY | sistema_origem_id | <code>FOREIGN KEY (sistema_origem_id) REFERENCES integracao.sistemas_origem(id)</code> | sim | não |
| <code>chave_primaria_eventos_recebidos</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>chave_unica_eventos_recebidos_sistema_origem_id_chave_id_61cab1</code> | UNIQUE | sistema_origem_id, chave_idempotencia | <code>UNIQUE (sistema_origem_id, chave_idempotencia)</code> | sim | não |
| <code>validacao_eventos_recebidos_situacao_904192</code> | CHECK | situacao | <code>CHECK (situacao = ANY (ARRAY['received'::text, 'processing'::text, 'processed'::text, 'failed'::text, 'ignored'::text]))</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 obrigatória:** <code>integracao.eventos_recebidos(sistema_origem_id)</code> → <code>integracao.sistemas_origem(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.
- **Entrada:** <code>integracao.erros_sincronizacao(evento_recebido_id)</code> referencia <code>integracao.eventos_recebidos(id)</code> pela constraint <code>chave_estrangeira_erros_sincronizacao_evento_recebido_id</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_eventos_recebidos</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_eventos_recebidos ON integracao.eventos_recebidos USING btree (id)</code> |
| <code>chave_unica_eventos_recebidos_sistema_origem_id_chave_id_61cab1</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX chave_unica_eventos_recebidos_sistema_origem_id_chave_id_61cab1 ON integracao.eventos_recebidos USING btree (sistema_origem_id, chave_idempotencia)</code> |
| <code>indice_eventos_recebidos_situacao_recebido_em_4b7071</code> | <code>btree</code> | normal | <code>(situacao = ANY (ARRAY['received'::text, 'failed'::text]))</code> | <code>CREATE INDEX indice_eventos_recebidos_situacao_recebido_em_4b7071 ON integracao.eventos_recebidos USING btree (situacao, recebido_em) WHERE (situacao = ANY (ARRAY['received'::text, 'failed'::text]))</code> |

#### Segurança por linha e privilégios

- Políticas RLS: nenhuma.
- **Privilégios de tabela:** postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

Nenhum gatilho não interno.

<a id="tabela-integracao-execucoes_sincronizacao"></a>
### <code>integracao.execucoes_sincronizacao</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>integration.sync_runs</code>.
- **Finalidade:** Controle operacional de cada execução de sincronização.
- **Colunas:** 10.
- **Linhas na fotografia:** 0.
- **Tamanho:** dados 0 B, índices 8 KiB, total 16 KiB.
- **RLS:** desabilitada.
- **Ciclo de vida:** persistente e controlado por regras, RLS e gatilhos do CRM.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>gen_random_uuid()</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>sistema_origem_id</code> | <code>source_system_id</code> | <code>uuid</code> | não | <code>—</code> | FK → integracao.sistemas_origem.id; NOT NULL | Referência a integracao.sistemas_origem (id). | Identificador técnico |
| 3 | <code>direcao</code> | <code>direction</code> | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Direcao armazenado por integracao.execucoes_sincronizacao. | Operacional |
| 4 | <code>situacao</code> | <code>status</code> | <code>text; collation default</code> | não | <code>'running'::text</code> | NOT NULL | Situação atual do registro dentro de seu ciclo de vida. | Operacional |
| 5 | <code>iniciado_em</code> | <code>started_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora referente a iniciado. | Operacional |
| 6 | <code>finalizado_em</code> | <code>finished_at</code> | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Data e hora referente a finalizado. | Operacional |
| 7 | <code>quantidade_recebida</code> | <code>received_count</code> | <code>integer</code> | não | <code>0</code> | NOT NULL | Quantidade de recebida. | Operacional |
| 8 | <code>quantidade_processada</code> | <code>processed_count</code> | <code>integer</code> | não | <code>0</code> | NOT NULL | Quantidade de processada. | Operacional |
| 9 | <code>quantidade_falhas</code> | <code>failed_count</code> | <code>integer</code> | não | <code>0</code> | NOT NULL | Quantidade de falhas. | Operacional |
| 10 | <code>metadados</code> | <code>metadata</code> | <code>jsonb</code> | não | <code>'{}'::jsonb</code> | NOT NULL | Objeto JSONB para metadados; não há JSON Schema imposto pelo PostgreSQL. | Estruturado/possivelmente sensível |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_estrangeira_execucoes_sincronizacao_sistema_origem_id</code> | FOREIGN KEY | sistema_origem_id | <code>FOREIGN KEY (sistema_origem_id) REFERENCES integracao.sistemas_origem(id)</code> | sim | não |
| <code>chave_primaria_execucoes_sincronizacao</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>validacao_execucoes_sincronizacao_direcao_d35640</code> | CHECK | direcao | <code>CHECK (direcao = ANY (ARRAY['inbound'::text, 'outbound'::text]))</code> | sim | não |
| <code>validacao_execucoes_sincronizacao_situacao_19f8b5</code> | CHECK | situacao | <code>CHECK (situacao = ANY (ARRAY['running'::text, 'completed'::text, 'failed'::text, 'cancelled'::text]))</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 obrigatória:** <code>integracao.execucoes_sincronizacao(sistema_origem_id)</code> → <code>integracao.sistemas_origem(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.
- **Entrada:** <code>integracao.erros_sincronizacao(execucao_sincronizacao_id)</code> referencia <code>integracao.execucoes_sincronizacao(id)</code> pela constraint <code>chave_estrangeira_erros_sincronizacao_execucao_sincronizacao_id</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_execucoes_sincronizacao</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_execucoes_sincronizacao ON integracao.execucoes_sincronizacao USING btree (id)</code> |

#### Segurança por linha e privilégios

- Políticas RLS: nenhuma.
- **Privilégios de tabela:** postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

Nenhum gatilho não interno.

<a id="tabela-integracao-mapeamentos_entidades"></a>
### <code>integracao.mapeamentos_entidades</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>integration.entity_mappings</code>.
- **Finalidade:** Correspondência entre IDs internos e externos por sistema e tipo de entidade.
- **Colunas:** 10.
- **Linhas na fotografia:** 0.
- **Tamanho:** dados 0 B, índices 24 KiB, total 32 KiB.
- **RLS:** desabilitada.
- **Ciclo de vida:** persistente e controlado por regras, RLS e gatilhos do CRM.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>gen_random_uuid()</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>sistema_origem_id</code> | <code>source_system_id</code> | <code>uuid</code> | não | <code>—</code> | FK → integracao.sistemas_origem.id; UNIQUE; NOT NULL | Referência a integracao.sistemas_origem (id). | Identificador técnico |
| 3 | <code>tipo_entidade</code> | <code>entity_type</code> | <code>text; collation default</code> | não | <code>—</code> | UNIQUE; NOT NULL | Tipo entidade armazenado por integracao.mapeamentos_entidades. | Operacional |
| 4 | <code>id_externo</code> | <code>external_id</code> | <code>text; collation default</code> | não | <code>—</code> | UNIQUE; NOT NULL | Identificador externo armazenado por integracao.mapeamentos_entidades. | Identificador corporativo |
| 5 | <code>id_interno</code> | <code>internal_id</code> | <code>uuid</code> | não | <code>—</code> | UNIQUE; NOT NULL | Identificador interno armazenado por integracao.mapeamentos_entidades. | Operacional |
| 6 | <code>versao_externa</code> | <code>external_version</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Versao externa armazenado por integracao.mapeamentos_entidades. | Operacional |
| 7 | <code>hash_ultimo_conteudo</code> | <code>last_payload_hash</code> | <code>text; collation default</code> | sim | <code>—</code> | — | Hash ultimo conteudo armazenado por integracao.mapeamentos_entidades. | Operacional |
| 8 | <code>sincronizado_em</code> | <code>last_synced_at</code> | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Data e hora referente a sincronizado. | Operacional |
| 9 | <code>criado_em</code> | <code>created_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC de criação do registro. | Operacional |
| 10 | <code>atualizado_em</code> | <code>updated_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC da última alteração do registro. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_estrangeira_mapeamentos_entidades_sistema_origem_id</code> | FOREIGN KEY | sistema_origem_id | <code>FOREIGN KEY (sistema_origem_id) REFERENCES integracao.sistemas_origem(id)</code> | sim | não |
| <code>chave_primaria_mapeamentos_entidades</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>chave_unica_mapeamentos_entidades_sistema_origem_id_tipo_22ddd7</code> | UNIQUE | sistema_origem_id, tipo_entidade, id_interno | <code>UNIQUE (sistema_origem_id, tipo_entidade, id_interno)</code> | sim | não |
| <code>chave_unica_mapeamentos_entidades_sistema_origem_id_tipo_f1e436</code> | UNIQUE | sistema_origem_id, tipo_entidade, id_externo | <code>UNIQUE (sistema_origem_id, tipo_entidade, id_externo)</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 obrigatória:** <code>integracao.mapeamentos_entidades(sistema_origem_id)</code> → <code>integracao.sistemas_origem(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_mapeamentos_entidades</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_mapeamentos_entidades ON integracao.mapeamentos_entidades USING btree (id)</code> |
| <code>chave_unica_mapeamentos_entidades_sistema_origem_id_tipo_22ddd7</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX chave_unica_mapeamentos_entidades_sistema_origem_id_tipo_22ddd7 ON integracao.mapeamentos_entidades USING btree (sistema_origem_id, tipo_entidade, id_interno)</code> |
| <code>chave_unica_mapeamentos_entidades_sistema_origem_id_tipo_f1e436</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX chave_unica_mapeamentos_entidades_sistema_origem_id_tipo_f1e436 ON integracao.mapeamentos_entidades USING btree (sistema_origem_id, tipo_entidade, id_externo)</code> |

#### Segurança por linha e privilégios

- Políticas RLS: nenhuma.
- **Privilégios de tabela:** postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

Nenhum gatilho não interno.

<a id="tabela-integracao-sistemas_origem"></a>
### <code>integracao.sistemas_origem</code>

- **Classificação:** mantida pelo CRM.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** <code>integration.source_systems</code>.
- **Finalidade:** Catálogo dos sistemas externos que trocam dados com o CRM.
- **Colunas:** 8.
- **Linhas na fotografia:** 0.
- **Tamanho:** dados 0 B, índices 16 KiB, total 24 KiB.
- **RLS:** desabilitada.
- **Ciclo de vida:** persistente e controlado por regras, RLS e gatilhos do CRM.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>gen_random_uuid()</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>codigo</code> | <code>code</code> | <code>text; collation default</code> | não | <code>—</code> | UNIQUE; NOT NULL | Código estável usado por regras, integrações e filtros. | Operacional |
| 3 | <code>nome</code> | <code>name</code> | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Nome legível apresentado aos usuários. | Operacional |
| 4 | <code>direcao</code> | <code>direction</code> | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Direcao armazenado por integracao.sistemas_origem. | Operacional |
| 5 | <code>ativo</code> | <code>is_active</code> | <code>boolean</code> | não | <code>true</code> | NOT NULL | Indica se o registro permanece ativo para uso operacional. | Operacional |
| 6 | <code>configuracao</code> | <code>configuration</code> | <code>jsonb</code> | não | <code>'{}'::jsonb</code> | NOT NULL | Objeto JSONB para configuracao; não há JSON Schema imposto pelo PostgreSQL. | Estruturado/possivelmente sensível |
| 7 | <code>criado_em</code> | <code>created_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC de criação do registro. | Operacional |
| 8 | <code>atualizado_em</code> | <code>updated_at</code> | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora UTC da última alteração do registro. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>chave_primaria_sistemas_origem</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>chave_unica_sistemas_origem_codigo</code> | UNIQUE | codigo | <code>UNIQUE (codigo)</code> | sim | não |
| <code>validacao_sistemas_origem_direcao_b9234b</code> | CHECK | direcao | <code>CHECK (direcao = ANY (ARRAY['inbound'::text, 'outbound'::text, 'bidirectional'::text]))</code> | sim | não |

#### Relacionamentos

- **Entrada:** <code>integracao.eventos_recebidos(sistema_origem_id)</code> referencia <code>integracao.sistemas_origem(id)</code> pela constraint <code>chave_estrangeira_eventos_recebidos_sistema_origem_id</code>.
- **Entrada:** <code>integracao.execucoes_sincronizacao(sistema_origem_id)</code> referencia <code>integracao.sistemas_origem(id)</code> pela constraint <code>chave_estrangeira_execucoes_sincronizacao_sistema_origem_id</code>.
- **Entrada:** <code>integracao.mapeamentos_entidades(sistema_origem_id)</code> referencia <code>integracao.sistemas_origem(id)</code> pela constraint <code>chave_estrangeira_mapeamentos_entidades_sistema_origem_id</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>chave_primaria_sistemas_origem</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX chave_primaria_sistemas_origem ON integracao.sistemas_origem USING btree (id)</code> |
| <code>chave_unica_sistemas_origem_codigo</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX chave_unica_sistemas_origem_codigo ON integracao.sistemas_origem USING btree (codigo)</code> |

#### Segurança por linha e privilégios

- Políticas RLS: nenhuma.
- **Privilégios de tabela:** postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

Nenhum gatilho não interno.

### 7.9 Supabase auth

<a id="tabela-auth-audit_log_entries"></a>
### <code>auth.audit_log_entries</code>

- **Classificação:** gerenciada pelo Supabase/plataforma.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>supabase_auth_admin</code>.
- **Nome anterior:** não se aplica.
- **Finalidade:** Eventos de auditoria produzidos pelo serviço Supabase Auth.
- **Colunas:** 5.
- **Linhas na fotografia:** 0.
- **Tamanho:** dados 0 B, índices 16 KiB, total 24 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** controlado pelo serviço proprietário; não alterar diretamente.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>instance_id</code> | — | <code>uuid</code> | sim | <code>—</code> | — | Instance identificador armazenado por auth.audit_log_entries. | Identificador técnico |
| 2 | <code>id</code> | — | <code>uuid</code> | não | <code>—</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 3 | <code>payload</code> | — | <code>json</code> | sim | <code>—</code> | — | Payload JSONB do evento ou integração; sua estrutura depende do tipo do evento. | Estruturado/possivelmente sensível |
| 4 | <code>created_at</code> | — | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Data e hora de criação segundo o serviço gerenciado. | Operacional |
| 5 | <code>ip_address</code> | — | <code>character varying(64); collation default</code> | não | <code>''::character varying</code> | NOT NULL | Ip address armazenado por auth.audit_log_entries. | Dado pessoal |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>audit_log_entries_pkey</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |

#### Relacionamentos

- **Sem FK física de entrada ou saída.** Eventos são correlacionados por payload e identificadores registrados pelo Auth, sem FK física.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>audit_log_entries_pkey</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX audit_log_entries_pkey ON auth.audit_log_entries USING btree (id)</code> |
| <code>audit_logs_instance_id_idx</code> | <code>btree</code> | normal | — | <code>CREATE INDEX audit_logs_instance_id_idx ON auth.audit_log_entries USING btree (instance_id)</code> |

#### Segurança por linha e privilégios

- Políticas RLS: nenhuma; com RLS habilitada isso impede acesso por papéis sem bypass/privilégio apropriado.
- **Privilégios de tabela:** dashboard_user: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT*, TRIGGER, TRUNCATE, UPDATE; supabase_auth_admin: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

Nenhum gatilho não interno.

<a id="tabela-auth-custom_oauth_providers"></a>
### <code>auth.custom_oauth_providers</code>

- **Classificação:** gerenciada pelo Supabase/plataforma.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>supabase_auth_admin</code>.
- **Nome anterior:** não se aplica.
- **Finalidade:** Configuração de provedores OAuth personalizados do projeto.
- **Colunas:** 25.
- **Linhas na fotografia:** 0.
- **Tamanho:** dados 0 B, índices 48 KiB, total 56 KiB.
- **RLS:** desabilitada.
- **Ciclo de vida:** controlado pelo serviço proprietário; não alterar diretamente.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>gen_random_uuid()</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>provider_type</code> | — | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Provider type armazenado por auth.custom_oauth_providers. | Operacional |
| 3 | <code>identifier</code> | — | <code>text; collation default</code> | não | <code>—</code> | UNIQUE; NOT NULL | Identifier armazenado por auth.custom_oauth_providers. | Operacional |
| 4 | <code>name</code> | — | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Name armazenado por auth.custom_oauth_providers. | Operacional |
| 5 | <code>client_id</code> | — | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Client identificador armazenado por auth.custom_oauth_providers. | Identificador técnico |
| 6 | <code>client_secret</code> | — | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Client secret armazenado por auth.custom_oauth_providers. | Credencial/segredo |
| 7 | <code>acceptable_client_ids</code> | — | <code>text[]; collation default</code> | não | <code>'{}'::text[]</code> | NOT NULL | Acceptable client ids armazenado por auth.custom_oauth_providers. | Operacional |
| 8 | <code>scopes</code> | — | <code>text[]; collation default</code> | não | <code>'{}'::text[]</code> | NOT NULL | Scopes armazenado por auth.custom_oauth_providers. | Operacional |
| 9 | <code>pkce_enabled</code> | — | <code>boolean</code> | não | <code>true</code> | NOT NULL | Pkce enabled armazenado por auth.custom_oauth_providers. | Operacional |
| 10 | <code>attribute_mapping</code> | — | <code>jsonb</code> | não | <code>'{}'::jsonb</code> | NOT NULL | Objeto JSONB para attribute mapping; não há JSON Schema imposto pelo PostgreSQL. | Estruturado/possivelmente sensível |
| 11 | <code>authorization_params</code> | — | <code>jsonb</code> | não | <code>'{}'::jsonb</code> | NOT NULL | Objeto JSONB para authorization params; não há JSON Schema imposto pelo PostgreSQL. | Estruturado/possivelmente sensível |
| 12 | <code>enabled</code> | — | <code>boolean</code> | não | <code>true</code> | NOT NULL | Enabled armazenado por auth.custom_oauth_providers. | Operacional |
| 13 | <code>email_optional</code> | — | <code>boolean</code> | não | <code>false</code> | NOT NULL | Email optional armazenado por auth.custom_oauth_providers. | Dado pessoal |
| 14 | <code>issuer</code> | — | <code>text; collation default</code> | sim | <code>—</code> | — | Issuer armazenado por auth.custom_oauth_providers. | Operacional |
| 15 | <code>discovery_url</code> | — | <code>text; collation default</code> | sim | <code>—</code> | — | Discovery URL armazenado por auth.custom_oauth_providers. | Operacional |
| 16 | <code>skip_nonce_check</code> | — | <code>boolean</code> | não | <code>false</code> | NOT NULL | Skip nonce check armazenado por auth.custom_oauth_providers. | Operacional |
| 17 | <code>cached_discovery</code> | — | <code>jsonb</code> | sim | <code>—</code> | — | Objeto JSONB para cached discovery; não há JSON Schema imposto pelo PostgreSQL. | Estruturado/possivelmente sensível |
| 18 | <code>discovery_cached_at</code> | — | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Data e hora referente a discovery cached. | Operacional |
| 19 | <code>authorization_url</code> | — | <code>text; collation default</code> | sim | <code>—</code> | — | Authorization URL armazenado por auth.custom_oauth_providers. | Operacional |
| 20 | <code>token_url</code> | — | <code>text; collation default</code> | sim | <code>—</code> | — | Token URL armazenado por auth.custom_oauth_providers. | Credencial/segredo |
| 21 | <code>userinfo_url</code> | — | <code>text; collation default</code> | sim | <code>—</code> | — | Userinfo URL armazenado por auth.custom_oauth_providers. | Operacional |
| 22 | <code>jwks_uri</code> | — | <code>text; collation default</code> | sim | <code>—</code> | — | Jwks uri armazenado por auth.custom_oauth_providers. | Operacional |
| 23 | <code>created_at</code> | — | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora de criação segundo o serviço gerenciado. | Operacional |
| 24 | <code>updated_at</code> | — | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora da última atualização segundo o serviço gerenciado. | Operacional |
| 25 | <code>custom_claims_allowlist</code> | — | <code>text[]; collation default</code> | não | <code>'{}'::text[]</code> | NOT NULL | Custom claims allowlist armazenado por auth.custom_oauth_providers. | Financeiro/comercial |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>custom_oauth_providers_authorization_url_https</code> | CHECK | authorization_url | <code>CHECK (authorization_url IS NULL OR authorization_url ~~ 'https://%'::text)</code> | sim | não |
| <code>custom_oauth_providers_authorization_url_length</code> | CHECK | authorization_url | <code>CHECK (authorization_url IS NULL OR char_length(authorization_url) &lt;= 2048)</code> | sim | não |
| <code>custom_oauth_providers_client_id_length</code> | CHECK | client_id | <code>CHECK (char_length(client_id) &gt;= 1 AND char_length(client_id) &lt;= 512)</code> | sim | não |
| <code>custom_oauth_providers_discovery_url_length</code> | CHECK | discovery_url | <code>CHECK (discovery_url IS NULL OR char_length(discovery_url) &lt;= 2048)</code> | sim | não |
| <code>custom_oauth_providers_identifier_format</code> | CHECK | identifier | <code>CHECK (identifier ~ '^[a-z0-9][a-z0-9:-]{0,48}[a-z0-9]$'::text)</code> | sim | não |
| <code>custom_oauth_providers_identifier_key</code> | UNIQUE | identifier | <code>UNIQUE (identifier)</code> | sim | não |
| <code>custom_oauth_providers_issuer_length</code> | CHECK | issuer | <code>CHECK (issuer IS NULL OR char_length(issuer) &gt;= 1 AND char_length(issuer) &lt;= 2048)</code> | sim | não |
| <code>custom_oauth_providers_jwks_uri_https</code> | CHECK | jwks_uri | <code>CHECK (jwks_uri IS NULL OR jwks_uri ~~ 'https://%'::text)</code> | sim | não |
| <code>custom_oauth_providers_jwks_uri_length</code> | CHECK | jwks_uri | <code>CHECK (jwks_uri IS NULL OR char_length(jwks_uri) &lt;= 2048)</code> | sim | não |
| <code>custom_oauth_providers_name_length</code> | CHECK | name | <code>CHECK (char_length(name) &gt;= 1 AND char_length(name) &lt;= 100)</code> | sim | não |
| <code>custom_oauth_providers_oauth2_requires_endpoints</code> | CHECK | provider_type, authorization_url, token_url, userinfo_url | <code>CHECK (provider_type &lt;&gt; 'oauth2'::text OR authorization_url IS NOT NULL AND token_url IS NOT NULL AND userinfo_url IS NOT NULL)</code> | sim | não |
| <code>custom_oauth_providers_oidc_discovery_url_https</code> | CHECK | provider_type, discovery_url | <code>CHECK (provider_type &lt;&gt; 'oidc'::text OR discovery_url IS NULL OR discovery_url ~~ 'https://%'::text)</code> | sim | não |
| <code>custom_oauth_providers_oidc_issuer_https</code> | CHECK | provider_type, issuer | <code>CHECK (provider_type &lt;&gt; 'oidc'::text OR issuer IS NULL OR issuer ~~ 'https://%'::text)</code> | sim | não |
| <code>custom_oauth_providers_oidc_requires_issuer</code> | CHECK | provider_type, issuer | <code>CHECK (provider_type &lt;&gt; 'oidc'::text OR issuer IS NOT NULL)</code> | sim | não |
| <code>custom_oauth_providers_pkey</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>custom_oauth_providers_provider_type_check</code> | CHECK | provider_type | <code>CHECK (provider_type = ANY (ARRAY['oauth2'::text, 'oidc'::text]))</code> | sim | não |
| <code>custom_oauth_providers_token_url_https</code> | CHECK | token_url | <code>CHECK (token_url IS NULL OR token_url ~~ 'https://%'::text)</code> | sim | não |
| <code>custom_oauth_providers_token_url_length</code> | CHECK | token_url | <code>CHECK (token_url IS NULL OR char_length(token_url) &lt;= 2048)</code> | sim | não |
| <code>custom_oauth_providers_userinfo_url_https</code> | CHECK | userinfo_url | <code>CHECK (userinfo_url IS NULL OR userinfo_url ~~ 'https://%'::text)</code> | sim | não |
| <code>custom_oauth_providers_userinfo_url_length</code> | CHECK | userinfo_url | <code>CHECK (userinfo_url IS NULL OR char_length(userinfo_url) &lt;= 2048)</code> | sim | não |

#### Relacionamentos

- **Sem FK física de entrada ou saída.** A associação ocorre por regras do serviço, identificadores ou payloads; o PostgreSQL não impõe FK física.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>custom_oauth_providers_created_at_idx</code> | <code>btree</code> | normal | — | <code>CREATE INDEX custom_oauth_providers_created_at_idx ON auth.custom_oauth_providers USING btree (created_at)</code> |
| <code>custom_oauth_providers_enabled_idx</code> | <code>btree</code> | normal | — | <code>CREATE INDEX custom_oauth_providers_enabled_idx ON auth.custom_oauth_providers USING btree (enabled)</code> |
| <code>custom_oauth_providers_identifier_idx</code> | <code>btree</code> | normal | — | <code>CREATE INDEX custom_oauth_providers_identifier_idx ON auth.custom_oauth_providers USING btree (identifier)</code> |
| <code>custom_oauth_providers_identifier_key</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX custom_oauth_providers_identifier_key ON auth.custom_oauth_providers USING btree (identifier)</code> |
| <code>custom_oauth_providers_pkey</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX custom_oauth_providers_pkey ON auth.custom_oauth_providers USING btree (id)</code> |
| <code>custom_oauth_providers_provider_type_idx</code> | <code>btree</code> | normal | — | <code>CREATE INDEX custom_oauth_providers_provider_type_idx ON auth.custom_oauth_providers USING btree (provider_type)</code> |

#### Segurança por linha e privilégios

- Políticas RLS: nenhuma.
- **Privilégios de tabela:** dashboard_user: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; supabase_auth_admin: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

Nenhum gatilho não interno.

<a id="tabela-auth-flow_state"></a>
### <code>auth.flow_state</code>

- **Classificação:** gerenciada pelo Supabase/plataforma.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>supabase_auth_admin</code>.
- **Nome anterior:** não se aplica.
- **Finalidade:** Estado transitório de fluxos OAuth, PKCE e autenticação externa.
- **Colunas:** 17.
- **Linhas na fotografia:** 0.
- **Tamanho:** dados 0 B, índices 32 KiB, total 40 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** controlado pelo serviço proprietário; não alterar diretamente.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>—</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>user_id</code> | — | <code>uuid</code> | sim | <code>—</code> | — | User identificador armazenado por auth.flow_state. | Identificador técnico |
| 3 | <code>auth_code</code> | — | <code>text; collation default</code> | sim | <code>—</code> | — | Auth code armazenado por auth.flow_state. | Operacional |
| 4 | <code>code_challenge_method</code> | — | <code>auth.code_challenge_method</code> | sim | <code>—</code> | — | Code challenge method armazenado por auth.flow_state. | Credencial/segredo |
| 5 | <code>code_challenge</code> | — | <code>text; collation default</code> | sim | <code>—</code> | — | Code challenge armazenado por auth.flow_state. | Credencial/segredo |
| 6 | <code>provider_type</code> | — | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Provider type armazenado por auth.flow_state. | Operacional |
| 7 | <code>provider_access_token</code> | — | <code>text; collation default</code> | sim | <code>—</code> | — | Provider access token armazenado por auth.flow_state. | Credencial/segredo |
| 8 | <code>provider_refresh_token</code> | — | <code>text; collation default</code> | sim | <code>—</code> | — | Provider refresh token armazenado por auth.flow_state. | Credencial/segredo |
| 9 | <code>created_at</code> | — | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Data e hora de criação segundo o serviço gerenciado. | Operacional |
| 10 | <code>updated_at</code> | — | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Data e hora da última atualização segundo o serviço gerenciado. | Operacional |
| 11 | <code>authentication_method</code> | — | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Authentication method armazenado por auth.flow_state. | Operacional |
| 12 | <code>auth_code_issued_at</code> | — | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Data e hora referente a auth code issued. | Operacional |
| 13 | <code>invite_token</code> | — | <code>text; collation default</code> | sim | <code>—</code> | — | Invite token armazenado por auth.flow_state. | Credencial/segredo |
| 14 | <code>referrer</code> | — | <code>text; collation default</code> | sim | <code>—</code> | — | Referrer armazenado por auth.flow_state. | Operacional |
| 15 | <code>oauth_client_state_id</code> | — | <code>uuid</code> | sim | <code>—</code> | — | OAuth client state identificador armazenado por auth.flow_state. | Identificador técnico |
| 16 | <code>linking_target_id</code> | — | <code>uuid</code> | sim | <code>—</code> | — | Linking target identificador armazenado por auth.flow_state. | Identificador técnico |
| 17 | <code>email_optional</code> | — | <code>boolean</code> | não | <code>false</code> | NOT NULL | Email optional armazenado por auth.flow_state. | Dado pessoal |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>flow_state_pkey</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |

#### Relacionamentos

- **Entrada:** <code>auth.saml_relay_states(flow_state_id)</code> referencia <code>auth.flow_state(id)</code> pela constraint <code>saml_relay_states_flow_state_id_fkey</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>flow_state_created_at_idx</code> | <code>btree</code> | normal | — | <code>CREATE INDEX flow_state_created_at_idx ON auth.flow_state USING btree (created_at DESC)</code> |
| <code>flow_state_pkey</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX flow_state_pkey ON auth.flow_state USING btree (id)</code> |
| <code>idx_auth_code</code> | <code>btree</code> | normal | — | <code>CREATE INDEX idx_auth_code ON auth.flow_state USING btree (auth_code)</code> |
| <code>idx_user_id_auth_method</code> | <code>btree</code> | normal | — | <code>CREATE INDEX idx_user_id_auth_method ON auth.flow_state USING btree (user_id, authentication_method)</code> |

#### Segurança por linha e privilégios

- Políticas RLS: nenhuma; com RLS habilitada isso impede acesso por papéis sem bypass/privilégio apropriado.
- **Privilégios de tabela:** dashboard_user: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT*, TRIGGER, TRUNCATE, UPDATE; supabase_auth_admin: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

Nenhum gatilho não interno.

<a id="tabela-auth-identities"></a>
### <code>auth.identities</code>

- **Classificação:** gerenciada pelo Supabase/plataforma.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>supabase_auth_admin</code>.
- **Nome anterior:** não se aplica.
- **Finalidade:** Identidades externas ou por senha associadas aos usuários do Auth.
- **Colunas:** 9.
- **Linhas na fotografia:** 5.
- **Tamanho:** dados 8 KiB, índices 64 KiB, total 80 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** controlado pelo serviço proprietário; não alterar diretamente.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>provider_id</code> | — | <code>text; collation default</code> | não | <code>—</code> | UNIQUE; NOT NULL | Provider identificador armazenado por auth.identities. | Identificador técnico |
| 2 | <code>user_id</code> | — | <code>uuid</code> | não | <code>—</code> | FK → auth.users.id; NOT NULL | Referência a auth.users (id). | Identificador técnico |
| 3 | <code>identity_data</code> | — | <code>jsonb</code> | não | <code>—</code> | NOT NULL | Objeto JSONB para identity data; não há JSON Schema imposto pelo PostgreSQL. | Dado pessoal |
| 4 | <code>provider</code> | — | <code>text; collation default</code> | não | <code>—</code> | UNIQUE; NOT NULL | Provider armazenado por auth.identities. | Operacional |
| 5 | <code>last_sign_in_at</code> | — | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Data e hora referente a last sign in. | Operacional |
| 6 | <code>created_at</code> | — | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Data e hora de criação segundo o serviço gerenciado. | Operacional |
| 7 | <code>updated_at</code> | — | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Data e hora da última atualização segundo o serviço gerenciado. | Operacional |
| 8 | <code>email</code> | — | <code>text; collation default</code> | sim | <code>lower((identity_data -&gt;&gt; 'email'::text))</code> | GENERATED | E-mail gerado a partir da propriedade opcional email de identity_data. | Dado pessoal |
| 9 | <code>id</code> | — | <code>uuid</code> | não | <code>gen_random_uuid()</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>identities_pkey</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>identities_provider_id_provider_unique</code> | UNIQUE | provider_id, provider | <code>UNIQUE (provider_id, provider)</code> | sim | não |
| <code>identities_user_id_fkey</code> | FOREIGN KEY | user_id | <code>FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 obrigatória:** <code>auth.identities(user_id)</code> → <code>auth.users(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>CASCADE</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>identities_email_idx</code> | <code>btree</code> | normal | — | <code>CREATE INDEX identities_email_idx ON auth.identities USING btree (email text_pattern_ops)</code> |
| <code>identities_pkey</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX identities_pkey ON auth.identities USING btree (id)</code> |
| <code>identities_provider_id_provider_unique</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX identities_provider_id_provider_unique ON auth.identities USING btree (provider_id, provider)</code> |
| <code>identities_user_id_idx</code> | <code>btree</code> | normal | — | <code>CREATE INDEX identities_user_id_idx ON auth.identities USING btree (user_id)</code> |

#### Segurança por linha e privilégios

- Políticas RLS: nenhuma; com RLS habilitada isso impede acesso por papéis sem bypass/privilégio apropriado.
- **Privilégios de tabela:** dashboard_user: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT*, TRIGGER, TRUNCATE, UPDATE; supabase_auth_admin: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

Nenhum gatilho não interno.

<a id="tabela-auth-instances"></a>
### <code>auth.instances</code>

- **Classificação:** gerenciada pelo Supabase/plataforma.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>supabase_auth_admin</code>.
- **Nome anterior:** não se aplica.
- **Finalidade:** Configuração histórica de instâncias do serviço Auth.
- **Colunas:** 5.
- **Linhas na fotografia:** 0.
- **Tamanho:** dados 0 B, índices 8 KiB, total 16 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** controlado pelo serviço proprietário; não alterar diretamente.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>—</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>uuid</code> | — | <code>uuid</code> | sim | <code>—</code> | — | Uuid armazenado por auth.instances. | Operacional |
| 3 | <code>raw_base_config</code> | — | <code>text; collation default</code> | sim | <code>—</code> | — | Raw base config armazenado por auth.instances. | Operacional |
| 4 | <code>created_at</code> | — | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Data e hora de criação segundo o serviço gerenciado. | Operacional |
| 5 | <code>updated_at</code> | — | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Data e hora da última atualização segundo o serviço gerenciado. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>instances_pkey</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |

#### Relacionamentos

- **Sem FK física de entrada ou saída.** Contextualiza a instância do Auth, mas o serviço não exige FK física nas versões atuais.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>instances_pkey</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX instances_pkey ON auth.instances USING btree (id)</code> |

#### Segurança por linha e privilégios

- Políticas RLS: nenhuma; com RLS habilitada isso impede acesso por papéis sem bypass/privilégio apropriado.
- **Privilégios de tabela:** dashboard_user: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT*, TRIGGER, TRUNCATE, UPDATE; supabase_auth_admin: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

Nenhum gatilho não interno.

<a id="tabela-auth-mfa_amr_claims"></a>
### <code>auth.mfa_amr_claims</code>

- **Classificação:** gerenciada pelo Supabase/plataforma.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>supabase_auth_admin</code>.
- **Nome anterior:** não se aplica.
- **Finalidade:** Métodos de autenticação registrados em sessões com MFA.
- **Colunas:** 5.
- **Linhas na fotografia:** 0.
- **Tamanho:** dados 8 KiB, índices 32 KiB, total 48 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** controlado pelo serviço proprietário; não alterar diretamente.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>session_id</code> | — | <code>uuid</code> | não | <code>—</code> | FK → auth.sessions.id; UNIQUE; NOT NULL | Referência a auth.sessions (id). | Identificador técnico |
| 2 | <code>created_at</code> | — | <code>timestamp with time zone</code> | não | <code>—</code> | NOT NULL | Data e hora de criação segundo o serviço gerenciado. | Operacional |
| 3 | <code>updated_at</code> | — | <code>timestamp with time zone</code> | não | <code>—</code> | NOT NULL | Data e hora da última atualização segundo o serviço gerenciado. | Operacional |
| 4 | <code>authentication_method</code> | — | <code>text; collation default</code> | não | <code>—</code> | UNIQUE; NOT NULL | Authentication method armazenado por auth.mfa_amr_claims. | Operacional |
| 5 | <code>id</code> | — | <code>uuid</code> | não | <code>—</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>amr_id_pk</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>mfa_amr_claims_session_id_authentication_method_pkey</code> | UNIQUE | session_id, authentication_method | <code>UNIQUE (session_id, authentication_method)</code> | sim | não |
| <code>mfa_amr_claims_session_id_fkey</code> | FOREIGN KEY | session_id | <code>FOREIGN KEY (session_id) REFERENCES auth.sessions(id) ON DELETE CASCADE</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 obrigatória:** <code>auth.mfa_amr_claims(session_id)</code> → <code>auth.sessions(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>CASCADE</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>amr_id_pk</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX amr_id_pk ON auth.mfa_amr_claims USING btree (id)</code> |
| <code>mfa_amr_claims_session_id_authentication_method_pkey</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX mfa_amr_claims_session_id_authentication_method_pkey ON auth.mfa_amr_claims USING btree (session_id, authentication_method)</code> |

#### Segurança por linha e privilégios

- Políticas RLS: nenhuma; com RLS habilitada isso impede acesso por papéis sem bypass/privilégio apropriado.
- **Privilégios de tabela:** dashboard_user: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT*, TRIGGER, TRUNCATE, UPDATE; supabase_auth_admin: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

Nenhum gatilho não interno.

<a id="tabela-auth-mfa_challenges"></a>
### <code>auth.mfa_challenges</code>

- **Classificação:** gerenciada pelo Supabase/plataforma.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>supabase_auth_admin</code>.
- **Nome anterior:** não se aplica.
- **Finalidade:** Desafios temporários de autenticação multifator.
- **Colunas:** 7.
- **Linhas na fotografia:** 0.
- **Tamanho:** dados 0 B, índices 16 KiB, total 24 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** controlado pelo serviço proprietário; não alterar diretamente.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>—</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>factor_id</code> | — | <code>uuid</code> | não | <code>—</code> | FK → auth.mfa_factors.id; NOT NULL | Referência a auth.mfa_factors (id). | Identificador técnico |
| 3 | <code>created_at</code> | — | <code>timestamp with time zone</code> | não | <code>—</code> | NOT NULL | Data e hora de criação segundo o serviço gerenciado. | Operacional |
| 4 | <code>verified_at</code> | — | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Data e hora referente a verified. | Operacional |
| 5 | <code>ip_address</code> | — | <code>inet</code> | não | <code>—</code> | NOT NULL | Ip address armazenado por auth.mfa_challenges. | Dado pessoal |
| 6 | <code>otp_code</code> | — | <code>text; collation default</code> | sim | <code>—</code> | — | Otp code armazenado por auth.mfa_challenges. | Operacional |
| 7 | <code>web_authn_session_data</code> | — | <code>jsonb</code> | sim | <code>—</code> | — | Objeto JSONB para web authn session data; não há JSON Schema imposto pelo PostgreSQL. | Estruturado/possivelmente sensível |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>mfa_challenges_auth_factor_id_fkey</code> | FOREIGN KEY | factor_id | <code>FOREIGN KEY (factor_id) REFERENCES auth.mfa_factors(id) ON DELETE CASCADE</code> | sim | não |
| <code>mfa_challenges_pkey</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 obrigatória:** <code>auth.mfa_challenges(factor_id)</code> → <code>auth.mfa_factors(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>CASCADE</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>mfa_challenge_created_at_idx</code> | <code>btree</code> | normal | — | <code>CREATE INDEX mfa_challenge_created_at_idx ON auth.mfa_challenges USING btree (created_at DESC)</code> |
| <code>mfa_challenges_pkey</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX mfa_challenges_pkey ON auth.mfa_challenges USING btree (id)</code> |

#### Segurança por linha e privilégios

- Políticas RLS: nenhuma; com RLS habilitada isso impede acesso por papéis sem bypass/privilégio apropriado.
- **Privilégios de tabela:** dashboard_user: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT*, TRIGGER, TRUNCATE, UPDATE; supabase_auth_admin: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

Nenhum gatilho não interno.

<a id="tabela-auth-mfa_factors"></a>
### <code>auth.mfa_factors</code>

- **Classificação:** gerenciada pelo Supabase/plataforma.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>supabase_auth_admin</code>.
- **Nome anterior:** não se aplica.
- **Finalidade:** Fatores MFA cadastrados para usuários.
- **Colunas:** 13.
- **Linhas na fotografia:** 0.
- **Tamanho:** dados 0 B, índices 48 KiB, total 56 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** controlado pelo serviço proprietário; não alterar diretamente.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>—</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>user_id</code> | — | <code>uuid</code> | não | <code>—</code> | FK → auth.users.id; NOT NULL | Referência a auth.users (id). | Identificador técnico |
| 3 | <code>friendly_name</code> | — | <code>text; collation default</code> | sim | <code>—</code> | — | Friendly name armazenado por auth.mfa_factors. | Operacional |
| 4 | <code>factor_type</code> | — | <code>auth.factor_type</code> | não | <code>—</code> | NOT NULL | Factor type armazenado por auth.mfa_factors. | Operacional |
| 5 | <code>status</code> | — | <code>auth.factor_status</code> | não | <code>—</code> | NOT NULL | Estado interno usado pelo serviço responsável. | Operacional |
| 6 | <code>created_at</code> | — | <code>timestamp with time zone</code> | não | <code>—</code> | NOT NULL | Data e hora de criação segundo o serviço gerenciado. | Operacional |
| 7 | <code>updated_at</code> | — | <code>timestamp with time zone</code> | não | <code>—</code> | NOT NULL | Data e hora da última atualização segundo o serviço gerenciado. | Operacional |
| 8 | <code>secret</code> | — | <code>text; collation default</code> | sim | <code>—</code> | — | Secret armazenado por auth.mfa_factors. | Credencial/segredo |
| 9 | <code>phone</code> | — | <code>text; collation default</code> | sim | <code>—</code> | — | Phone armazenado por auth.mfa_factors. | Dado pessoal |
| 10 | <code>last_challenged_at</code> | — | <code>timestamp with time zone</code> | sim | <code>—</code> | UNIQUE | Data e hora referente a last challenged. | Credencial/segredo |
| 11 | <code>web_authn_credential</code> | — | <code>jsonb</code> | sim | <code>—</code> | — | Objeto JSONB para web authn credential; não há JSON Schema imposto pelo PostgreSQL. | Credencial/segredo |
| 12 | <code>web_authn_aaguid</code> | — | <code>uuid</code> | sim | <code>—</code> | — | Web authn aaguid armazenado por auth.mfa_factors. | Operacional |
| 13 | <code>last_webauthn_challenge_data</code> | — | <code>jsonb</code> | sim | <code>—</code> | — | Armazena os dados do desafio WebAuthn mais recente, incluindo atestação/asserção para verificação. | Credencial/segredo |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>mfa_factors_last_challenged_at_key</code> | UNIQUE | last_challenged_at | <code>UNIQUE (last_challenged_at)</code> | sim | não |
| <code>mfa_factors_pkey</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>mfa_factors_user_id_fkey</code> | FOREIGN KEY | user_id | <code>FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 obrigatória:** <code>auth.mfa_factors(user_id)</code> → <code>auth.users(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>CASCADE</code>.
- **Entrada:** <code>auth.mfa_challenges(factor_id)</code> referencia <code>auth.mfa_factors(id)</code> pela constraint <code>mfa_challenges_auth_factor_id_fkey</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>factor_id_created_at_idx</code> | <code>btree</code> | normal | — | <code>CREATE INDEX factor_id_created_at_idx ON auth.mfa_factors USING btree (user_id, created_at)</code> |
| <code>mfa_factors_last_challenged_at_key</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX mfa_factors_last_challenged_at_key ON auth.mfa_factors USING btree (last_challenged_at)</code> |
| <code>mfa_factors_pkey</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX mfa_factors_pkey ON auth.mfa_factors USING btree (id)</code> |
| <code>mfa_factors_user_friendly_name_unique</code> | <code>btree</code> | único | <code>(TRIM(BOTH FROM friendly_name) &lt;&gt; ''::text)</code> | <code>CREATE UNIQUE INDEX mfa_factors_user_friendly_name_unique ON auth.mfa_factors USING btree (friendly_name, user_id) WHERE (TRIM(BOTH FROM friendly_name) &lt;&gt; ''::text)</code> |
| <code>mfa_factors_user_id_idx</code> | <code>btree</code> | normal | — | <code>CREATE INDEX mfa_factors_user_id_idx ON auth.mfa_factors USING btree (user_id)</code> |
| <code>unique_phone_factor_per_user</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX unique_phone_factor_per_user ON auth.mfa_factors USING btree (user_id, phone)</code> |

#### Segurança por linha e privilégios

- Políticas RLS: nenhuma; com RLS habilitada isso impede acesso por papéis sem bypass/privilégio apropriado.
- **Privilégios de tabela:** dashboard_user: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT*, TRIGGER, TRUNCATE, UPDATE; supabase_auth_admin: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

Nenhum gatilho não interno.

<a id="tabela-auth-oauth_authorizations"></a>
### <code>auth.oauth_authorizations</code>

- **Classificação:** gerenciada pelo Supabase/plataforma.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>supabase_auth_admin</code>.
- **Nome anterior:** não se aplica.
- **Finalidade:** Autorizações temporárias do servidor OAuth.
- **Colunas:** 17.
- **Linhas na fotografia:** 0.
- **Tamanho:** dados 0 B, índices 32 KiB, total 40 KiB.
- **RLS:** desabilitada.
- **Ciclo de vida:** controlado pelo serviço proprietário; não alterar diretamente.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>—</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>authorization_id</code> | — | <code>text; collation default</code> | não | <code>—</code> | UNIQUE; NOT NULL | Authorization identificador armazenado por auth.oauth_authorizations. | Identificador técnico |
| 3 | <code>client_id</code> | — | <code>uuid</code> | não | <code>—</code> | FK → auth.oauth_clients.id; NOT NULL | Referência a auth.oauth_clients (id). | Identificador técnico |
| 4 | <code>user_id</code> | — | <code>uuid</code> | sim | <code>—</code> | FK → auth.users.id | Referência a auth.users (id). | Identificador técnico |
| 5 | <code>redirect_uri</code> | — | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Redirect uri armazenado por auth.oauth_authorizations. | Operacional |
| 6 | <code>scope</code> | — | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Scope armazenado por auth.oauth_authorizations. | Operacional |
| 7 | <code>state</code> | — | <code>text; collation default</code> | sim | <code>—</code> | — | State armazenado por auth.oauth_authorizations. | Operacional |
| 8 | <code>resource</code> | — | <code>text; collation default</code> | sim | <code>—</code> | — | Resource armazenado por auth.oauth_authorizations. | Operacional |
| 9 | <code>code_challenge</code> | — | <code>text; collation default</code> | sim | <code>—</code> | — | Code challenge armazenado por auth.oauth_authorizations. | Credencial/segredo |
| 10 | <code>code_challenge_method</code> | — | <code>auth.code_challenge_method</code> | sim | <code>—</code> | — | Code challenge method armazenado por auth.oauth_authorizations. | Credencial/segredo |
| 11 | <code>response_type</code> | — | <code>auth.oauth_response_type</code> | não | <code>'code'::auth.oauth_response_type</code> | NOT NULL | Response type armazenado por auth.oauth_authorizations. | Operacional |
| 12 | <code>status</code> | — | <code>auth.oauth_authorization_status</code> | não | <code>'pending'::auth.oauth_authorization_status</code> | NOT NULL | Estado interno usado pelo serviço responsável. | Operacional |
| 13 | <code>authorization_code</code> | — | <code>text; collation default</code> | sim | <code>—</code> | UNIQUE | Authorization code armazenado por auth.oauth_authorizations. | Operacional |
| 14 | <code>created_at</code> | — | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora de criação segundo o serviço gerenciado. | Operacional |
| 15 | <code>expires_at</code> | — | <code>timestamp with time zone</code> | não | <code>(now() + '00:03:00'::interval)</code> | NOT NULL | Data e hora referente a expires. | Operacional |
| 16 | <code>approved_at</code> | — | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Data e hora referente a approved. | Operacional |
| 17 | <code>nonce</code> | — | <code>text; collation default</code> | sim | <code>—</code> | — | Nonce armazenado por auth.oauth_authorizations. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>oauth_authorizations_authorization_code_key</code> | UNIQUE | authorization_code | <code>UNIQUE (authorization_code)</code> | sim | não |
| <code>oauth_authorizations_authorization_code_length</code> | CHECK | authorization_code | <code>CHECK (char_length(authorization_code) &lt;= 255)</code> | sim | não |
| <code>oauth_authorizations_authorization_id_key</code> | UNIQUE | authorization_id | <code>UNIQUE (authorization_id)</code> | sim | não |
| <code>oauth_authorizations_client_id_fkey</code> | FOREIGN KEY | client_id | <code>FOREIGN KEY (client_id) REFERENCES auth.oauth_clients(id) ON DELETE CASCADE</code> | sim | não |
| <code>oauth_authorizations_code_challenge_length</code> | CHECK | code_challenge | <code>CHECK (char_length(code_challenge) &lt;= 128)</code> | sim | não |
| <code>oauth_authorizations_expires_at_future</code> | CHECK | expires_at, created_at | <code>CHECK (expires_at &gt; created_at)</code> | sim | não |
| <code>oauth_authorizations_nonce_length</code> | CHECK | nonce | <code>CHECK (char_length(nonce) &lt;= 255)</code> | sim | não |
| <code>oauth_authorizations_pkey</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>oauth_authorizations_redirect_uri_length</code> | CHECK | redirect_uri | <code>CHECK (char_length(redirect_uri) &lt;= 2048)</code> | sim | não |
| <code>oauth_authorizations_resource_length</code> | CHECK | resource | <code>CHECK (char_length(resource) &lt;= 2048)</code> | sim | não |
| <code>oauth_authorizations_scope_length</code> | CHECK | scope | <code>CHECK (char_length(scope) &lt;= 4096)</code> | sim | não |
| <code>oauth_authorizations_state_length</code> | CHECK | state | <code>CHECK (char_length(state) &lt;= 4096)</code> | sim | não |
| <code>oauth_authorizations_user_id_fkey</code> | FOREIGN KEY | user_id | <code>FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 obrigatória:** <code>auth.oauth_authorizations(client_id)</code> → <code>auth.oauth_clients(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>CASCADE</code>.
- **Saída — N:1 opcional:** <code>auth.oauth_authorizations(user_id)</code> → <code>auth.users(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>CASCADE</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>oauth_auth_pending_exp_idx</code> | <code>btree</code> | normal | <code>(status = 'pending'::auth.oauth_authorization_status)</code> | <code>CREATE INDEX oauth_auth_pending_exp_idx ON auth.oauth_authorizations USING btree (expires_at) WHERE (status = 'pending'::auth.oauth_authorization_status)</code> |
| <code>oauth_authorizations_authorization_code_key</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX oauth_authorizations_authorization_code_key ON auth.oauth_authorizations USING btree (authorization_code)</code> |
| <code>oauth_authorizations_authorization_id_key</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX oauth_authorizations_authorization_id_key ON auth.oauth_authorizations USING btree (authorization_id)</code> |
| <code>oauth_authorizations_pkey</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX oauth_authorizations_pkey ON auth.oauth_authorizations USING btree (id)</code> |

#### Segurança por linha e privilégios

- Políticas RLS: nenhuma.
- **Privilégios de tabela:** dashboard_user: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; supabase_auth_admin: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

Nenhum gatilho não interno.

<a id="tabela-auth-oauth_client_states"></a>
### <code>auth.oauth_client_states</code>

- **Classificação:** gerenciada pelo Supabase/plataforma.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>supabase_auth_admin</code>.
- **Nome anterior:** não se aplica.
- **Finalidade:** Estado transitório de clientes durante fluxos OAuth.
- **Colunas:** 4.
- **Linhas na fotografia:** 0.
- **Tamanho:** dados 0 B, índices 16 KiB, total 24 KiB.
- **RLS:** desabilitada.
- **Ciclo de vida:** controlado pelo serviço proprietário; não alterar diretamente.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>—</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>provider_type</code> | — | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Provider type armazenado por auth.oauth_client_states. | Operacional |
| 3 | <code>code_verifier</code> | — | <code>text; collation default</code> | sim | <code>—</code> | — | Code verifier armazenado por auth.oauth_client_states. | Credencial/segredo |
| 4 | <code>created_at</code> | — | <code>timestamp with time zone</code> | não | <code>—</code> | NOT NULL | Data e hora de criação segundo o serviço gerenciado. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>oauth_client_states_pkey</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |

#### Relacionamentos

- **Sem FK física de entrada ou saída.** A associação ocorre por regras do serviço, identificadores ou payloads; o PostgreSQL não impõe FK física.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>idx_oauth_client_states_created_at</code> | <code>btree</code> | normal | — | <code>CREATE INDEX idx_oauth_client_states_created_at ON auth.oauth_client_states USING btree (created_at)</code> |
| <code>oauth_client_states_pkey</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX oauth_client_states_pkey ON auth.oauth_client_states USING btree (id)</code> |

#### Segurança por linha e privilégios

- Políticas RLS: nenhuma.
- **Privilégios de tabela:** dashboard_user: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; supabase_auth_admin: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

Nenhum gatilho não interno.

<a id="tabela-auth-oauth_clients"></a>
### <code>auth.oauth_clients</code>

- **Classificação:** gerenciada pelo Supabase/plataforma.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>supabase_auth_admin</code>.
- **Nome anterior:** não se aplica.
- **Finalidade:** Clientes OAuth registrados no serviço de autenticação.
- **Colunas:** 13.
- **Linhas na fotografia:** 0.
- **Tamanho:** dados 0 B, índices 16 KiB, total 24 KiB.
- **RLS:** desabilitada.
- **Ciclo de vida:** controlado pelo serviço proprietário; não alterar diretamente.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>—</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 3 | <code>client_secret_hash</code> | — | <code>text; collation default</code> | sim | <code>—</code> | — | Client secret hash armazenado por auth.oauth_clients. | Credencial/segredo |
| 4 | <code>registration_type</code> | — | <code>auth.oauth_registration_type</code> | não | <code>—</code> | NOT NULL | Registration type armazenado por auth.oauth_clients. | Operacional |
| 5 | <code>redirect_uris</code> | — | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Redirect uris armazenado por auth.oauth_clients. | Operacional |
| 6 | <code>grant_types</code> | — | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Grant types armazenado por auth.oauth_clients. | Operacional |
| 7 | <code>client_name</code> | — | <code>text; collation default</code> | sim | <code>—</code> | — | Client name armazenado por auth.oauth_clients. | Operacional |
| 8 | <code>client_uri</code> | — | <code>text; collation default</code> | sim | <code>—</code> | — | Client uri armazenado por auth.oauth_clients. | Operacional |
| 9 | <code>logo_uri</code> | — | <code>text; collation default</code> | sim | <code>—</code> | — | Logo uri armazenado por auth.oauth_clients. | Operacional |
| 10 | <code>created_at</code> | — | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora de criação segundo o serviço gerenciado. | Operacional |
| 11 | <code>updated_at</code> | — | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora da última atualização segundo o serviço gerenciado. | Operacional |
| 12 | <code>deleted_at</code> | — | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Data e hora referente a deleted. | Operacional |
| 13 | <code>client_type</code> | — | <code>auth.oauth_client_type</code> | não | <code>'confidential'::auth.oauth_client_type</code> | NOT NULL | Client type armazenado por auth.oauth_clients. | Operacional |
| 14 | <code>token_endpoint_auth_method</code> | — | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Token endpoint auth method armazenado por auth.oauth_clients. | Credencial/segredo |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>oauth_clients_client_name_length</code> | CHECK | client_name | <code>CHECK (char_length(client_name) &lt;= 1024)</code> | sim | não |
| <code>oauth_clients_client_uri_length</code> | CHECK | client_uri | <code>CHECK (char_length(client_uri) &lt;= 2048)</code> | sim | não |
| <code>oauth_clients_logo_uri_length</code> | CHECK | logo_uri | <code>CHECK (char_length(logo_uri) &lt;= 2048)</code> | sim | não |
| <code>oauth_clients_pkey</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>oauth_clients_token_endpoint_auth_method_check</code> | CHECK | token_endpoint_auth_method | <code>CHECK (token_endpoint_auth_method = ANY (ARRAY['client_secret_basic'::text, 'client_secret_post'::text, 'none'::text]))</code> | sim | não |

#### Relacionamentos

- **Entrada:** <code>auth.oauth_authorizations(client_id)</code> referencia <code>auth.oauth_clients(id)</code> pela constraint <code>oauth_authorizations_client_id_fkey</code>.
- **Entrada:** <code>auth.oauth_consents(client_id)</code> referencia <code>auth.oauth_clients(id)</code> pela constraint <code>oauth_consents_client_id_fkey</code>.
- **Entrada:** <code>auth.sessions(oauth_client_id)</code> referencia <code>auth.oauth_clients(id)</code> pela constraint <code>sessions_oauth_client_id_fkey</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>oauth_clients_deleted_at_idx</code> | <code>btree</code> | normal | — | <code>CREATE INDEX oauth_clients_deleted_at_idx ON auth.oauth_clients USING btree (deleted_at)</code> |
| <code>oauth_clients_pkey</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX oauth_clients_pkey ON auth.oauth_clients USING btree (id)</code> |

#### Segurança por linha e privilégios

- Políticas RLS: nenhuma.
- **Privilégios de tabela:** dashboard_user: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; supabase_auth_admin: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

Nenhum gatilho não interno.

<a id="tabela-auth-oauth_consents"></a>
### <code>auth.oauth_consents</code>

- **Classificação:** gerenciada pelo Supabase/plataforma.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>supabase_auth_admin</code>.
- **Nome anterior:** não se aplica.
- **Finalidade:** Consentimentos concedidos por usuários a clientes OAuth.
- **Colunas:** 6.
- **Linhas na fotografia:** 0.
- **Tamanho:** dados 0 B, índices 40 KiB, total 48 KiB.
- **RLS:** desabilitada.
- **Ciclo de vida:** controlado pelo serviço proprietário; não alterar diretamente.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>—</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>user_id</code> | — | <code>uuid</code> | não | <code>—</code> | FK → auth.users.id; UNIQUE; NOT NULL | Referência a auth.users (id). | Identificador técnico |
| 3 | <code>client_id</code> | — | <code>uuid</code> | não | <code>—</code> | FK → auth.oauth_clients.id; UNIQUE; NOT NULL | Referência a auth.oauth_clients (id). | Identificador técnico |
| 4 | <code>scopes</code> | — | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Scopes armazenado por auth.oauth_consents. | Operacional |
| 5 | <code>granted_at</code> | — | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora referente a granted. | Operacional |
| 6 | <code>revoked_at</code> | — | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Data e hora referente a revoked. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>oauth_consents_client_id_fkey</code> | FOREIGN KEY | client_id | <code>FOREIGN KEY (client_id) REFERENCES auth.oauth_clients(id) ON DELETE CASCADE</code> | sim | não |
| <code>oauth_consents_pkey</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>oauth_consents_revoked_after_granted</code> | CHECK | revoked_at, granted_at | <code>CHECK (revoked_at IS NULL OR revoked_at &gt;= granted_at)</code> | sim | não |
| <code>oauth_consents_scopes_length</code> | CHECK | scopes | <code>CHECK (char_length(scopes) &lt;= 2048)</code> | sim | não |
| <code>oauth_consents_scopes_not_empty</code> | CHECK | scopes | <code>CHECK (char_length(TRIM(BOTH FROM scopes)) &gt; 0)</code> | sim | não |
| <code>oauth_consents_user_client_unique</code> | UNIQUE | user_id, client_id | <code>UNIQUE (user_id, client_id)</code> | sim | não |
| <code>oauth_consents_user_id_fkey</code> | FOREIGN KEY | user_id | <code>FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 obrigatória:** <code>auth.oauth_consents(client_id)</code> → <code>auth.oauth_clients(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>CASCADE</code>.
- **Saída — N:1 obrigatória:** <code>auth.oauth_consents(user_id)</code> → <code>auth.users(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>CASCADE</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>oauth_consents_active_client_idx</code> | <code>btree</code> | normal | <code>(revoked_at IS NULL)</code> | <code>CREATE INDEX oauth_consents_active_client_idx ON auth.oauth_consents USING btree (client_id) WHERE (revoked_at IS NULL)</code> |
| <code>oauth_consents_active_user_client_idx</code> | <code>btree</code> | normal | <code>(revoked_at IS NULL)</code> | <code>CREATE INDEX oauth_consents_active_user_client_idx ON auth.oauth_consents USING btree (user_id, client_id) WHERE (revoked_at IS NULL)</code> |
| <code>oauth_consents_pkey</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX oauth_consents_pkey ON auth.oauth_consents USING btree (id)</code> |
| <code>oauth_consents_user_client_unique</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX oauth_consents_user_client_unique ON auth.oauth_consents USING btree (user_id, client_id)</code> |
| <code>oauth_consents_user_order_idx</code> | <code>btree</code> | normal | — | <code>CREATE INDEX oauth_consents_user_order_idx ON auth.oauth_consents USING btree (user_id, granted_at DESC)</code> |

#### Segurança por linha e privilégios

- Políticas RLS: nenhuma.
- **Privilégios de tabela:** dashboard_user: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; supabase_auth_admin: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

Nenhum gatilho não interno.

<a id="tabela-auth-one_time_tokens"></a>
### <code>auth.one_time_tokens</code>

- **Classificação:** gerenciada pelo Supabase/plataforma.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>supabase_auth_admin</code>.
- **Nome anterior:** não se aplica.
- **Finalidade:** Tokens de uso único para confirmação e recuperação de conta.
- **Colunas:** 7.
- **Linhas na fotografia:** 0.
- **Tamanho:** dados 0 B, índices 80 KiB, total 88 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** controlado pelo serviço proprietário; não alterar diretamente.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>—</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>user_id</code> | — | <code>uuid</code> | não | <code>—</code> | FK → auth.users.id; NOT NULL | Referência a auth.users (id). | Identificador técnico |
| 3 | <code>token_type</code> | — | <code>auth.one_time_token_type</code> | não | <code>—</code> | NOT NULL | Token type armazenado por auth.one_time_tokens. | Credencial/segredo |
| 4 | <code>token_hash</code> | — | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Token hash armazenado por auth.one_time_tokens. | Credencial/segredo |
| 5 | <code>relates_to</code> | — | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Relates to armazenado por auth.one_time_tokens. | Operacional |
| 6 | <code>created_at</code> | — | <code>timestamp without time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora de criação segundo o serviço gerenciado. | Operacional |
| 7 | <code>updated_at</code> | — | <code>timestamp without time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora da última atualização segundo o serviço gerenciado. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>one_time_tokens_pkey</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>one_time_tokens_token_hash_check</code> | CHECK | token_hash | <code>CHECK (char_length(token_hash) &gt; 0)</code> | sim | não |
| <code>one_time_tokens_user_id_fkey</code> | FOREIGN KEY | user_id | <code>FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 obrigatória:** <code>auth.one_time_tokens(user_id)</code> → <code>auth.users(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>CASCADE</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>one_time_tokens_pkey</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX one_time_tokens_pkey ON auth.one_time_tokens USING btree (id)</code> |
| <code>one_time_tokens_relates_to_hash_idx</code> | <code>hash</code> | normal | — | <code>CREATE INDEX one_time_tokens_relates_to_hash_idx ON auth.one_time_tokens USING hash (relates_to)</code> |
| <code>one_time_tokens_token_hash_hash_idx</code> | <code>hash</code> | normal | — | <code>CREATE INDEX one_time_tokens_token_hash_hash_idx ON auth.one_time_tokens USING hash (token_hash)</code> |
| <code>one_time_tokens_user_id_token_type_key</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX one_time_tokens_user_id_token_type_key ON auth.one_time_tokens USING btree (user_id, token_type)</code> |

#### Segurança por linha e privilégios

- Políticas RLS: nenhuma; com RLS habilitada isso impede acesso por papéis sem bypass/privilégio apropriado.
- **Privilégios de tabela:** dashboard_user: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT*, TRIGGER, TRUNCATE, UPDATE; supabase_auth_admin: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

Nenhum gatilho não interno.

<a id="tabela-auth-refresh_tokens"></a>
### <code>auth.refresh_tokens</code>

- **Classificação:** gerenciada pelo Supabase/plataforma.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>supabase_auth_admin</code>.
- **Nome anterior:** não se aplica.
- **Finalidade:** Tokens usados para renovar sessões autenticadas.
- **Colunas:** 9.
- **Linhas na fotografia:** 0.
- **Tamanho:** dados 8 KiB, índices 112 KiB, total 128 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** controlado pelo serviço proprietário; não alterar diretamente.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>instance_id</code> | — | <code>uuid</code> | sim | <code>—</code> | — | Instance identificador armazenado por auth.refresh_tokens. | Identificador técnico |
| 2 | <code>id</code> | — | <code>bigint</code> | não | <code>nextval('auth.refresh_tokens_id_seq'::regclass)</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 3 | <code>token</code> | — | <code>character varying(255); collation default</code> | sim | <code>—</code> | UNIQUE | Token armazenado por auth.refresh_tokens. | Credencial/segredo |
| 4 | <code>user_id</code> | — | <code>character varying(255); collation default</code> | sim | <code>—</code> | — | User identificador armazenado por auth.refresh_tokens. | Identificador técnico |
| 5 | <code>revoked</code> | — | <code>boolean</code> | sim | <code>—</code> | — | Revoked armazenado por auth.refresh_tokens. | Operacional |
| 6 | <code>created_at</code> | — | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Data e hora de criação segundo o serviço gerenciado. | Operacional |
| 7 | <code>updated_at</code> | — | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Data e hora da última atualização segundo o serviço gerenciado. | Operacional |
| 8 | <code>parent</code> | — | <code>character varying(255); collation default</code> | sim | <code>—</code> | — | Parent armazenado por auth.refresh_tokens. | Operacional |
| 9 | <code>session_id</code> | — | <code>uuid</code> | sim | <code>—</code> | FK → auth.sessions.id | Referência a auth.sessions (id). | Identificador técnico |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>refresh_tokens_pkey</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>refresh_tokens_session_id_fkey</code> | FOREIGN KEY | session_id | <code>FOREIGN KEY (session_id) REFERENCES auth.sessions(id) ON DELETE CASCADE</code> | sim | não |
| <code>refresh_tokens_token_unique</code> | UNIQUE | token | <code>UNIQUE (token)</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 opcional:** <code>auth.refresh_tokens(session_id)</code> → <code>auth.sessions(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>CASCADE</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>refresh_tokens_instance_id_idx</code> | <code>btree</code> | normal | — | <code>CREATE INDEX refresh_tokens_instance_id_idx ON auth.refresh_tokens USING btree (instance_id)</code> |
| <code>refresh_tokens_instance_id_user_id_idx</code> | <code>btree</code> | normal | — | <code>CREATE INDEX refresh_tokens_instance_id_user_id_idx ON auth.refresh_tokens USING btree (instance_id, user_id)</code> |
| <code>refresh_tokens_parent_idx</code> | <code>btree</code> | normal | — | <code>CREATE INDEX refresh_tokens_parent_idx ON auth.refresh_tokens USING btree (parent)</code> |
| <code>refresh_tokens_pkey</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX refresh_tokens_pkey ON auth.refresh_tokens USING btree (id)</code> |
| <code>refresh_tokens_session_id_revoked_idx</code> | <code>btree</code> | normal | — | <code>CREATE INDEX refresh_tokens_session_id_revoked_idx ON auth.refresh_tokens USING btree (session_id, revoked)</code> |
| <code>refresh_tokens_token_unique</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX refresh_tokens_token_unique ON auth.refresh_tokens USING btree (token)</code> |
| <code>refresh_tokens_updated_at_idx</code> | <code>btree</code> | normal | — | <code>CREATE INDEX refresh_tokens_updated_at_idx ON auth.refresh_tokens USING btree (updated_at DESC)</code> |

#### Segurança por linha e privilégios

- Políticas RLS: nenhuma; com RLS habilitada isso impede acesso por papéis sem bypass/privilégio apropriado.
- **Privilégios de tabela:** dashboard_user: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT*, TRIGGER, TRUNCATE, UPDATE; supabase_auth_admin: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

Nenhum gatilho não interno.

<a id="tabela-auth-saml_providers"></a>
### <code>auth.saml_providers</code>

- **Classificação:** gerenciada pelo Supabase/plataforma.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>supabase_auth_admin</code>.
- **Nome anterior:** não se aplica.
- **Finalidade:** Provedores SAML associados ao SSO.
- **Colunas:** 9.
- **Linhas na fotografia:** 0.
- **Tamanho:** dados 0 B, índices 24 KiB, total 32 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** controlado pelo serviço proprietário; não alterar diretamente.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>—</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>sso_provider_id</code> | — | <code>uuid</code> | não | <code>—</code> | FK → auth.sso_providers.id; NOT NULL | Referência a auth.sso_providers (id). | Identificador técnico |
| 3 | <code>entity_id</code> | — | <code>text; collation default</code> | não | <code>—</code> | UNIQUE; NOT NULL | Entity identificador armazenado por auth.saml_providers. | Identificador técnico |
| 4 | <code>metadata_xml</code> | — | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Metadata xml armazenado por auth.saml_providers. | Estruturado/possivelmente sensível |
| 5 | <code>metadata_url</code> | — | <code>text; collation default</code> | sim | <code>—</code> | — | Metadata URL armazenado por auth.saml_providers. | Estruturado/possivelmente sensível |
| 6 | <code>attribute_mapping</code> | — | <code>jsonb</code> | sim | <code>—</code> | — | Objeto JSONB para attribute mapping; não há JSON Schema imposto pelo PostgreSQL. | Estruturado/possivelmente sensível |
| 7 | <code>created_at</code> | — | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Data e hora de criação segundo o serviço gerenciado. | Operacional |
| 8 | <code>updated_at</code> | — | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Data e hora da última atualização segundo o serviço gerenciado. | Operacional |
| 9 | <code>name_id_format</code> | — | <code>text; collation default</code> | sim | <code>—</code> | — | Name identificador format armazenado por auth.saml_providers. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>entity_id not empty</code> | CHECK | entity_id | <code>CHECK (char_length(entity_id) &gt; 0)</code> | sim | não |
| <code>metadata_url not empty</code> | CHECK | metadata_url | <code>CHECK (metadata_url = NULL::text OR char_length(metadata_url) &gt; 0)</code> | sim | não |
| <code>metadata_xml not empty</code> | CHECK | metadata_xml | <code>CHECK (char_length(metadata_xml) &gt; 0)</code> | sim | não |
| <code>saml_providers_entity_id_key</code> | UNIQUE | entity_id | <code>UNIQUE (entity_id)</code> | sim | não |
| <code>saml_providers_pkey</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>saml_providers_sso_provider_id_fkey</code> | FOREIGN KEY | sso_provider_id | <code>FOREIGN KEY (sso_provider_id) REFERENCES auth.sso_providers(id) ON DELETE CASCADE</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 obrigatória:** <code>auth.saml_providers(sso_provider_id)</code> → <code>auth.sso_providers(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>CASCADE</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>saml_providers_entity_id_key</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX saml_providers_entity_id_key ON auth.saml_providers USING btree (entity_id)</code> |
| <code>saml_providers_pkey</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX saml_providers_pkey ON auth.saml_providers USING btree (id)</code> |
| <code>saml_providers_sso_provider_id_idx</code> | <code>btree</code> | normal | — | <code>CREATE INDEX saml_providers_sso_provider_id_idx ON auth.saml_providers USING btree (sso_provider_id)</code> |

#### Segurança por linha e privilégios

- Políticas RLS: nenhuma; com RLS habilitada isso impede acesso por papéis sem bypass/privilégio apropriado.
- **Privilégios de tabela:** dashboard_user: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT*, TRIGGER, TRUNCATE, UPDATE; supabase_auth_admin: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

Nenhum gatilho não interno.

<a id="tabela-auth-saml_relay_states"></a>
### <code>auth.saml_relay_states</code>

- **Classificação:** gerenciada pelo Supabase/plataforma.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>supabase_auth_admin</code>.
- **Nome anterior:** não se aplica.
- **Finalidade:** Estados temporários de redirecionamento em autenticação SAML.
- **Colunas:** 8.
- **Linhas na fotografia:** 0.
- **Tamanho:** dados 0 B, índices 32 KiB, total 40 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** controlado pelo serviço proprietário; não alterar diretamente.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>—</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>sso_provider_id</code> | — | <code>uuid</code> | não | <code>—</code> | FK → auth.sso_providers.id; NOT NULL | Referência a auth.sso_providers (id). | Identificador técnico |
| 3 | <code>request_id</code> | — | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Request identificador armazenado por auth.saml_relay_states. | Identificador técnico |
| 4 | <code>for_email</code> | — | <code>text; collation default</code> | sim | <code>—</code> | — | For email armazenado por auth.saml_relay_states. | Dado pessoal |
| 5 | <code>redirect_to</code> | — | <code>text; collation default</code> | sim | <code>—</code> | — | Redirect to armazenado por auth.saml_relay_states. | Operacional |
| 7 | <code>created_at</code> | — | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Data e hora de criação segundo o serviço gerenciado. | Operacional |
| 8 | <code>updated_at</code> | — | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Data e hora da última atualização segundo o serviço gerenciado. | Operacional |
| 9 | <code>flow_state_id</code> | — | <code>uuid</code> | sim | <code>—</code> | FK → auth.flow_state.id | Referência a auth.flow_state (id). | Identificador técnico |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>request_id not empty</code> | CHECK | request_id | <code>CHECK (char_length(request_id) &gt; 0)</code> | sim | não |
| <code>saml_relay_states_flow_state_id_fkey</code> | FOREIGN KEY | flow_state_id | <code>FOREIGN KEY (flow_state_id) REFERENCES auth.flow_state(id) ON DELETE CASCADE</code> | sim | não |
| <code>saml_relay_states_pkey</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>saml_relay_states_sso_provider_id_fkey</code> | FOREIGN KEY | sso_provider_id | <code>FOREIGN KEY (sso_provider_id) REFERENCES auth.sso_providers(id) ON DELETE CASCADE</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 opcional:** <code>auth.saml_relay_states(flow_state_id)</code> → <code>auth.flow_state(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>CASCADE</code>.
- **Saída — N:1 obrigatória:** <code>auth.saml_relay_states(sso_provider_id)</code> → <code>auth.sso_providers(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>CASCADE</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>saml_relay_states_created_at_idx</code> | <code>btree</code> | normal | — | <code>CREATE INDEX saml_relay_states_created_at_idx ON auth.saml_relay_states USING btree (created_at DESC)</code> |
| <code>saml_relay_states_for_email_idx</code> | <code>btree</code> | normal | — | <code>CREATE INDEX saml_relay_states_for_email_idx ON auth.saml_relay_states USING btree (for_email)</code> |
| <code>saml_relay_states_pkey</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX saml_relay_states_pkey ON auth.saml_relay_states USING btree (id)</code> |
| <code>saml_relay_states_sso_provider_id_idx</code> | <code>btree</code> | normal | — | <code>CREATE INDEX saml_relay_states_sso_provider_id_idx ON auth.saml_relay_states USING btree (sso_provider_id)</code> |

#### Segurança por linha e privilégios

- Políticas RLS: nenhuma; com RLS habilitada isso impede acesso por papéis sem bypass/privilégio apropriado.
- **Privilégios de tabela:** dashboard_user: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT*, TRIGGER, TRUNCATE, UPDATE; supabase_auth_admin: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

Nenhum gatilho não interno.

<a id="tabela-auth-schema_migrations"></a>
### <code>auth.schema_migrations</code>

- **Classificação:** gerenciada pelo Supabase/plataforma.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>supabase_auth_admin</code>.
- **Nome anterior:** não se aplica.
- **Finalidade:** Versões internas aplicadas ao schema do Supabase Auth.
- **Colunas:** 1.
- **Linhas na fotografia:** 77.
- **Tamanho:** dados 8 KiB, índices 16 KiB, total 24 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** controlado pelo serviço proprietário; não alterar diretamente.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>version</code> | — | <code>character varying(255); collation default</code> | não | <code>—</code> | PK; NOT NULL | Version armazenado por auth.schema_migrations. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>schema_migrations_pkey</code> | PRIMARY KEY | version | <code>PRIMARY KEY (version)</code> | sim | não |

#### Relacionamentos

- **Sem FK física de entrada ou saída.** Relacionamento lógico pela ordem/versão das migrations; não participa do modelo de negócio.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>schema_migrations_pkey</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX schema_migrations_pkey ON auth.schema_migrations USING btree (version)</code> |

#### Segurança por linha e privilégios

- Políticas RLS: nenhuma; com RLS habilitada isso impede acesso por papéis sem bypass/privilégio apropriado.
- **Privilégios de tabela:** postgres: SELECT*; supabase_auth_admin: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

Nenhum gatilho não interno.

<a id="tabela-auth-sessions"></a>
### <code>auth.sessions</code>

- **Classificação:** gerenciada pelo Supabase/plataforma.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>supabase_auth_admin</code>.
- **Nome anterior:** não se aplica.
- **Finalidade:** Sessões autenticadas e seus metadados de segurança.
- **Colunas:** 15.
- **Linhas na fotografia:** 0.
- **Tamanho:** dados 8 KiB, índices 80 KiB, total 96 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** controlado pelo serviço proprietário; não alterar diretamente.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>—</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>user_id</code> | — | <code>uuid</code> | não | <code>—</code> | FK → auth.users.id; NOT NULL | Referência a auth.users (id). | Identificador técnico |
| 3 | <code>created_at</code> | — | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Data e hora de criação segundo o serviço gerenciado. | Operacional |
| 4 | <code>updated_at</code> | — | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Data e hora da última atualização segundo o serviço gerenciado. | Operacional |
| 5 | <code>factor_id</code> | — | <code>uuid</code> | sim | <code>—</code> | — | Factor identificador armazenado por auth.sessions. | Identificador técnico |
| 6 | <code>aal</code> | — | <code>auth.aal_level</code> | sim | <code>—</code> | — | Aal armazenado por auth.sessions. | Operacional |
| 7 | <code>not_after</code> | — | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Instante opcional após o qual a sessão deve ser considerada expirada. | Operacional |
| 8 | <code>refreshed_at</code> | — | <code>timestamp without time zone</code> | sim | <code>—</code> | — | Data e hora referente a refreshed. | Operacional |
| 9 | <code>user_agent</code> | — | <code>text; collation default</code> | sim | <code>—</code> | — | User agent armazenado por auth.sessions. | Dado pessoal |
| 10 | <code>ip</code> | — | <code>inet</code> | sim | <code>—</code> | — | Ip armazenado por auth.sessions. | Dado pessoal |
| 11 | <code>tag</code> | — | <code>text; collation default</code> | sim | <code>—</code> | — | Tag armazenado por auth.sessions. | Operacional |
| 12 | <code>oauth_client_id</code> | — | <code>uuid</code> | sim | <code>—</code> | FK → auth.oauth_clients.id | Referência a auth.oauth_clients (id). | Identificador técnico |
| 13 | <code>refresh_token_hmac_key</code> | — | <code>text; collation default</code> | sim | <code>—</code> | — | Holds a HMAC-SHA256 key used to sign refresh tokens for this session. | Credencial/segredo |
| 14 | <code>refresh_token_counter</code> | — | <code>bigint</code> | sim | <code>—</code> | — | Holds the ID (counter) of the last issued refresh token. | Credencial/segredo |
| 15 | <code>scopes</code> | — | <code>text; collation default</code> | sim | <code>—</code> | — | Scopes armazenado por auth.sessions. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>sessions_oauth_client_id_fkey</code> | FOREIGN KEY | oauth_client_id | <code>FOREIGN KEY (oauth_client_id) REFERENCES auth.oauth_clients(id) ON DELETE CASCADE</code> | sim | não |
| <code>sessions_pkey</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>sessions_scopes_length</code> | CHECK | scopes | <code>CHECK (char_length(scopes) &lt;= 4096)</code> | sim | não |
| <code>sessions_user_id_fkey</code> | FOREIGN KEY | user_id | <code>FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 opcional:** <code>auth.sessions(oauth_client_id)</code> → <code>auth.oauth_clients(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>CASCADE</code>.
- **Saída — N:1 obrigatória:** <code>auth.sessions(user_id)</code> → <code>auth.users(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>CASCADE</code>.
- **Entrada:** <code>auth.mfa_amr_claims(session_id)</code> referencia <code>auth.sessions(id)</code> pela constraint <code>mfa_amr_claims_session_id_fkey</code>.
- **Entrada:** <code>auth.refresh_tokens(session_id)</code> referencia <code>auth.sessions(id)</code> pela constraint <code>refresh_tokens_session_id_fkey</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>sessions_not_after_idx</code> | <code>btree</code> | normal | — | <code>CREATE INDEX sessions_not_after_idx ON auth.sessions USING btree (not_after DESC)</code> |
| <code>sessions_oauth_client_id_idx</code> | <code>btree</code> | normal | — | <code>CREATE INDEX sessions_oauth_client_id_idx ON auth.sessions USING btree (oauth_client_id)</code> |
| <code>sessions_pkey</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX sessions_pkey ON auth.sessions USING btree (id)</code> |
| <code>sessions_user_id_idx</code> | <code>btree</code> | normal | — | <code>CREATE INDEX sessions_user_id_idx ON auth.sessions USING btree (user_id)</code> |
| <code>user_id_created_at_idx</code> | <code>btree</code> | normal | — | <code>CREATE INDEX user_id_created_at_idx ON auth.sessions USING btree (user_id, created_at)</code> |

#### Segurança por linha e privilégios

- Políticas RLS: nenhuma; com RLS habilitada isso impede acesso por papéis sem bypass/privilégio apropriado.
- **Privilégios de tabela:** dashboard_user: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT*, TRIGGER, TRUNCATE, UPDATE; supabase_auth_admin: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

Nenhum gatilho não interno.

<a id="tabela-auth-sso_domains"></a>
### <code>auth.sso_domains</code>

- **Classificação:** gerenciada pelo Supabase/plataforma.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>supabase_auth_admin</code>.
- **Nome anterior:** não se aplica.
- **Finalidade:** Domínios corporativos associados a provedores SSO.
- **Colunas:** 5.
- **Linhas na fotografia:** 0.
- **Tamanho:** dados 0 B, índices 24 KiB, total 32 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** controlado pelo serviço proprietário; não alterar diretamente.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>—</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>sso_provider_id</code> | — | <code>uuid</code> | não | <code>—</code> | FK → auth.sso_providers.id; NOT NULL | Referência a auth.sso_providers (id). | Identificador técnico |
| 3 | <code>domain</code> | — | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Domain armazenado por auth.sso_domains. | Operacional |
| 4 | <code>created_at</code> | — | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Data e hora de criação segundo o serviço gerenciado. | Operacional |
| 5 | <code>updated_at</code> | — | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Data e hora da última atualização segundo o serviço gerenciado. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>domain not empty</code> | CHECK | domain | <code>CHECK (char_length(domain) &gt; 0)</code> | sim | não |
| <code>sso_domains_pkey</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>sso_domains_sso_provider_id_fkey</code> | FOREIGN KEY | sso_provider_id | <code>FOREIGN KEY (sso_provider_id) REFERENCES auth.sso_providers(id) ON DELETE CASCADE</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 obrigatória:** <code>auth.sso_domains(sso_provider_id)</code> → <code>auth.sso_providers(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>CASCADE</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>sso_domains_domain_idx</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX sso_domains_domain_idx ON auth.sso_domains USING btree (lower(domain))</code> |
| <code>sso_domains_pkey</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX sso_domains_pkey ON auth.sso_domains USING btree (id)</code> |
| <code>sso_domains_sso_provider_id_idx</code> | <code>btree</code> | normal | — | <code>CREATE INDEX sso_domains_sso_provider_id_idx ON auth.sso_domains USING btree (sso_provider_id)</code> |

#### Segurança por linha e privilégios

- Políticas RLS: nenhuma; com RLS habilitada isso impede acesso por papéis sem bypass/privilégio apropriado.
- **Privilégios de tabela:** dashboard_user: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT*, TRIGGER, TRUNCATE, UPDATE; supabase_auth_admin: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

Nenhum gatilho não interno.

<a id="tabela-auth-sso_providers"></a>
### <code>auth.sso_providers</code>

- **Classificação:** gerenciada pelo Supabase/plataforma.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>supabase_auth_admin</code>.
- **Nome anterior:** não se aplica.
- **Finalidade:** Provedores de Single Sign-On configurados.
- **Colunas:** 5.
- **Linhas na fotografia:** 0.
- **Tamanho:** dados 0 B, índices 24 KiB, total 32 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** controlado pelo serviço proprietário; não alterar diretamente.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>—</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>resource_id</code> | — | <code>text; collation default</code> | sim | <code>—</code> | — | Identifica unicamente o provedor SSO por um recurso escolhido pelo usuário, sem diferenciar maiúsculas/minúsculas. | Identificador técnico |
| 3 | <code>created_at</code> | — | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Data e hora de criação segundo o serviço gerenciado. | Operacional |
| 4 | <code>updated_at</code> | — | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Data e hora da última atualização segundo o serviço gerenciado. | Operacional |
| 5 | <code>disabled</code> | — | <code>boolean</code> | sim | <code>—</code> | — | Disabled armazenado por auth.sso_providers. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>resource_id not empty</code> | CHECK | resource_id | <code>CHECK (resource_id = NULL::text OR char_length(resource_id) &gt; 0)</code> | sim | não |
| <code>sso_providers_pkey</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |

#### Relacionamentos

- **Entrada:** <code>auth.saml_providers(sso_provider_id)</code> referencia <code>auth.sso_providers(id)</code> pela constraint <code>saml_providers_sso_provider_id_fkey</code>.
- **Entrada:** <code>auth.saml_relay_states(sso_provider_id)</code> referencia <code>auth.sso_providers(id)</code> pela constraint <code>saml_relay_states_sso_provider_id_fkey</code>.
- **Entrada:** <code>auth.sso_domains(sso_provider_id)</code> referencia <code>auth.sso_providers(id)</code> pela constraint <code>sso_domains_sso_provider_id_fkey</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>sso_providers_pkey</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX sso_providers_pkey ON auth.sso_providers USING btree (id)</code> |
| <code>sso_providers_resource_id_idx</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX sso_providers_resource_id_idx ON auth.sso_providers USING btree (lower(resource_id))</code> |
| <code>sso_providers_resource_id_pattern_idx</code> | <code>btree</code> | normal | — | <code>CREATE INDEX sso_providers_resource_id_pattern_idx ON auth.sso_providers USING btree (resource_id text_pattern_ops)</code> |

#### Segurança por linha e privilégios

- Políticas RLS: nenhuma; com RLS habilitada isso impede acesso por papéis sem bypass/privilégio apropriado.
- **Privilégios de tabela:** dashboard_user: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT*, TRIGGER, TRUNCATE, UPDATE; supabase_auth_admin: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

Nenhum gatilho não interno.

<a id="tabela-auth-users"></a>
### <code>auth.users</code>

- **Classificação:** gerenciada pelo Supabase/plataforma.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>supabase_auth_admin</code>.
- **Nome anterior:** não se aplica.
- **Finalidade:** Identidades autenticáveis do projeto. É a origem dos UUIDs usados por public.perfis_usuarios.
- **Colunas:** 35.
- **Linhas na fotografia:** 5.
- **Tamanho:** dados 8 KiB, índices 192 KiB, total 208 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** controlado pelo serviço proprietário; não alterar diretamente.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>instance_id</code> | — | <code>uuid</code> | sim | <code>—</code> | — | Instance identificador armazenado por auth.users. | Identificador técnico |
| 2 | <code>id</code> | — | <code>uuid</code> | não | <code>—</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 3 | <code>aud</code> | — | <code>character varying(255); collation default</code> | sim | <code>—</code> | — | Aud armazenado por auth.users. | Operacional |
| 4 | <code>role</code> | — | <code>character varying(255); collation default</code> | sim | <code>—</code> | — | Role armazenado por auth.users. | Operacional |
| 5 | <code>email</code> | — | <code>character varying(255); collation default</code> | sim | <code>—</code> | — | Email armazenado por auth.users. | Dado pessoal |
| 6 | <code>encrypted_password</code> | — | <code>character varying(255); collation default</code> | sim | <code>—</code> | — | Encrypted password armazenado por auth.users. | Credencial/segredo |
| 7 | <code>email_confirmed_at</code> | — | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Data e hora referente a email confirmed. | Dado pessoal |
| 8 | <code>invited_at</code> | — | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Data e hora referente a invited. | Operacional |
| 9 | <code>confirmation_token</code> | — | <code>character varying(255); collation default</code> | sim | <code>—</code> | — | Confirmation token armazenado por auth.users. | Credencial/segredo |
| 10 | <code>confirmation_sent_at</code> | — | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Data e hora referente a confirmation sent. | Operacional |
| 11 | <code>recovery_token</code> | — | <code>character varying(255); collation default</code> | sim | <code>—</code> | — | Recovery token armazenado por auth.users. | Credencial/segredo |
| 12 | <code>recovery_sent_at</code> | — | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Data e hora referente a recovery sent. | Operacional |
| 13 | <code>email_change_token_new</code> | — | <code>character varying(255); collation default</code> | sim | <code>—</code> | — | Email change token new armazenado por auth.users. | Credencial/segredo |
| 14 | <code>email_change</code> | — | <code>character varying(255); collation default</code> | sim | <code>—</code> | — | Email change armazenado por auth.users. | Dado pessoal |
| 15 | <code>email_change_sent_at</code> | — | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Data e hora referente a email change sent. | Dado pessoal |
| 16 | <code>last_sign_in_at</code> | — | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Data e hora referente a last sign in. | Operacional |
| 17 | <code>raw_app_meta_data</code> | — | <code>jsonb</code> | sim | <code>—</code> | — | Objeto JSONB para raw app meta data; não há JSON Schema imposto pelo PostgreSQL. | Estruturado/possivelmente sensível |
| 18 | <code>raw_user_meta_data</code> | — | <code>jsonb</code> | sim | <code>—</code> | — | Objeto JSONB para raw user meta data; não há JSON Schema imposto pelo PostgreSQL. | Dado pessoal |
| 19 | <code>is_super_admin</code> | — | <code>boolean</code> | sim | <code>—</code> | — | Indicador booleano de is super admin. | Operacional |
| 20 | <code>created_at</code> | — | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Data e hora de criação segundo o serviço gerenciado. | Operacional |
| 21 | <code>updated_at</code> | — | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Data e hora da última atualização segundo o serviço gerenciado. | Operacional |
| 22 | <code>phone</code> | — | <code>text; collation default</code> | sim | <code>NULL::character varying</code> | UNIQUE | Phone armazenado por auth.users. | Dado pessoal |
| 23 | <code>phone_confirmed_at</code> | — | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Data e hora referente a phone confirmed. | Dado pessoal |
| 24 | <code>phone_change</code> | — | <code>text; collation default</code> | sim | <code>''::character varying</code> | — | Phone change armazenado por auth.users. | Dado pessoal |
| 25 | <code>phone_change_token</code> | — | <code>character varying(255); collation default</code> | sim | <code>''::character varying</code> | — | Phone change token armazenado por auth.users. | Credencial/segredo |
| 26 | <code>phone_change_sent_at</code> | — | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Data e hora referente a phone change sent. | Dado pessoal |
| 27 | <code>confirmed_at</code> | — | <code>timestamp with time zone</code> | sim | <code>LEAST(email_confirmed_at, phone_confirmed_at)</code> | GENERATED | Data e hora referente a confirmed. | Operacional |
| 28 | <code>email_change_token_current</code> | — | <code>character varying(255); collation default</code> | sim | <code>''::character varying</code> | — | Email change token current armazenado por auth.users. | Credencial/segredo |
| 29 | <code>email_change_confirm_status</code> | — | <code>smallint</code> | sim | <code>0</code> | — | Email change confirm status armazenado por auth.users. | Dado pessoal |
| 30 | <code>banned_until</code> | — | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Banned until armazenado por auth.users. | Operacional |
| 31 | <code>reauthentication_token</code> | — | <code>character varying(255); collation default</code> | sim | <code>''::character varying</code> | — | Reauthentication token armazenado por auth.users. | Credencial/segredo |
| 32 | <code>reauthentication_sent_at</code> | — | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Data e hora referente a reauthentication sent. | Operacional |
| 33 | <code>is_sso_user</code> | — | <code>boolean</code> | não | <code>false</code> | NOT NULL | Indica que a conta veio de SSO; contas SSO podem possuir e-mails duplicados. | Operacional |
| 34 | <code>deleted_at</code> | — | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Data e hora referente a deleted. | Operacional |
| 35 | <code>is_anonymous</code> | — | <code>boolean</code> | não | <code>false</code> | NOT NULL | Indicador booleano de is anonymous. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>users_email_change_confirm_status_check</code> | CHECK | email_change_confirm_status | <code>CHECK (email_change_confirm_status &gt;= 0 AND email_change_confirm_status &lt;= 2)</code> | sim | não |
| <code>users_phone_key</code> | UNIQUE | phone | <code>UNIQUE (phone)</code> | sim | não |
| <code>users_pkey</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |

#### Relacionamentos

- **Entrada:** <code>auth.identities(user_id)</code> referencia <code>auth.users(id)</code> pela constraint <code>identities_user_id_fkey</code>.
- **Entrada:** <code>auth.mfa_factors(user_id)</code> referencia <code>auth.users(id)</code> pela constraint <code>mfa_factors_user_id_fkey</code>.
- **Entrada:** <code>auth.oauth_authorizations(user_id)</code> referencia <code>auth.users(id)</code> pela constraint <code>oauth_authorizations_user_id_fkey</code>.
- **Entrada:** <code>auth.oauth_consents(user_id)</code> referencia <code>auth.users(id)</code> pela constraint <code>oauth_consents_user_id_fkey</code>.
- **Entrada:** <code>auth.one_time_tokens(user_id)</code> referencia <code>auth.users(id)</code> pela constraint <code>one_time_tokens_user_id_fkey</code>.
- **Entrada:** <code>auth.sessions(user_id)</code> referencia <code>auth.users(id)</code> pela constraint <code>sessions_user_id_fkey</code>.
- **Entrada:** <code>auth.webauthn_challenges(user_id)</code> referencia <code>auth.users(id)</code> pela constraint <code>webauthn_challenges_user_id_fkey</code>.
- **Entrada:** <code>auth.webauthn_credentials(user_id)</code> referencia <code>auth.users(id)</code> pela constraint <code>webauthn_credentials_user_id_fkey</code>.
- **Entrada:** <code>public.perfis_usuarios(id)</code> referencia <code>auth.users(id)</code> pela constraint <code>chave_estrangeira_perfis_usuarios_id</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>confirmation_token_idx</code> | <code>btree</code> | único | <code>((confirmation_token)::text !~ '^[0-9 ]*$'::text)</code> | <code>CREATE UNIQUE INDEX confirmation_token_idx ON auth.users USING btree (confirmation_token) WHERE ((confirmation_token)::text !~ '^[0-9 ]*$'::text)</code> |
| <code>email_change_token_current_idx</code> | <code>btree</code> | único | <code>((email_change_token_current)::text !~ '^[0-9 ]*$'::text)</code> | <code>CREATE UNIQUE INDEX email_change_token_current_idx ON auth.users USING btree (email_change_token_current) WHERE ((email_change_token_current)::text !~ '^[0-9 ]*$'::text)</code> |
| <code>email_change_token_new_idx</code> | <code>btree</code> | único | <code>((email_change_token_new)::text !~ '^[0-9 ]*$'::text)</code> | <code>CREATE UNIQUE INDEX email_change_token_new_idx ON auth.users USING btree (email_change_token_new) WHERE ((email_change_token_new)::text !~ '^[0-9 ]*$'::text)</code> |
| <code>idx_users_created_at_desc</code> | <code>btree</code> | normal | — | <code>CREATE INDEX idx_users_created_at_desc ON auth.users USING btree (created_at DESC)</code> |
| <code>idx_users_email</code> | <code>btree</code> | normal | — | <code>CREATE INDEX idx_users_email ON auth.users USING btree (email)</code> |
| <code>idx_users_last_sign_in_at_desc</code> | <code>btree</code> | normal | — | <code>CREATE INDEX idx_users_last_sign_in_at_desc ON auth.users USING btree (last_sign_in_at DESC)</code> |
| <code>idx_users_name</code> | <code>btree</code> | normal | <code>((raw_user_meta_data -&gt;&gt; 'name'::text) IS NOT NULL)</code> | <code>CREATE INDEX idx_users_name ON auth.users USING btree (((raw_user_meta_data -&gt;&gt; 'name'::text))) WHERE ((raw_user_meta_data -&gt;&gt; 'name'::text) IS NOT NULL)</code> |
| <code>reauthentication_token_idx</code> | <code>btree</code> | único | <code>((reauthentication_token)::text !~ '^[0-9 ]*$'::text)</code> | <code>CREATE UNIQUE INDEX reauthentication_token_idx ON auth.users USING btree (reauthentication_token) WHERE ((reauthentication_token)::text !~ '^[0-9 ]*$'::text)</code> |
| <code>recovery_token_idx</code> | <code>btree</code> | único | <code>((recovery_token)::text !~ '^[0-9 ]*$'::text)</code> | <code>CREATE UNIQUE INDEX recovery_token_idx ON auth.users USING btree (recovery_token) WHERE ((recovery_token)::text !~ '^[0-9 ]*$'::text)</code> |
| <code>users_email_partial_key</code> | <code>btree</code> | único | <code>(is_sso_user = false)</code> | <code>CREATE UNIQUE INDEX users_email_partial_key ON auth.users USING btree (email) WHERE (is_sso_user = false)</code> |
| <code>users_instance_id_email_idx</code> | <code>btree</code> | normal | — | <code>CREATE INDEX users_instance_id_email_idx ON auth.users USING btree (instance_id, lower((email)::text))</code> |
| <code>users_instance_id_idx</code> | <code>btree</code> | normal | — | <code>CREATE INDEX users_instance_id_idx ON auth.users USING btree (instance_id)</code> |
| <code>users_is_anonymous_idx</code> | <code>btree</code> | normal | — | <code>CREATE INDEX users_is_anonymous_idx ON auth.users USING btree (is_anonymous)</code> |
| <code>users_phone_key</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX users_phone_key ON auth.users USING btree (phone)</code> |
| <code>users_pkey</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX users_pkey ON auth.users USING btree (id)</code> |

#### Segurança por linha e privilégios

- Políticas RLS: nenhuma; com RLS habilitada isso impede acesso por papéis sem bypass/privilégio apropriado.
- **Privilégios de tabela:** dashboard_user: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT*, TRIGGER, TRUNCATE, UPDATE; supabase_auth_admin: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

| Nome | Estado | Função | Definição |
|---|---|---|---|
| <code>on_auth_user_created</code> | habilitado | <code>public.criar_perfil_usuario_autenticado</code> | <code>CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION criar_perfil_usuario_autenticado()</code> |

<a id="tabela-auth-webauthn_challenges"></a>
### <code>auth.webauthn_challenges</code>

- **Classificação:** gerenciada pelo Supabase/plataforma.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>supabase_auth_admin</code>.
- **Nome anterior:** não se aplica.
- **Finalidade:** Desafios temporários para autenticação WebAuthn/passkeys.
- **Colunas:** 6.
- **Linhas na fotografia:** 0.
- **Tamanho:** dados 0 B, índices 24 KiB, total 32 KiB.
- **RLS:** desabilitada.
- **Ciclo de vida:** controlado pelo serviço proprietário; não alterar diretamente.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>gen_random_uuid()</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>user_id</code> | — | <code>uuid</code> | sim | <code>—</code> | FK → auth.users.id | Referência a auth.users (id). | Identificador técnico |
| 3 | <code>challenge_type</code> | — | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Challenge type armazenado por auth.webauthn_challenges. | Credencial/segredo |
| 4 | <code>session_data</code> | — | <code>jsonb</code> | não | <code>—</code> | NOT NULL | Objeto JSONB para session data; não há JSON Schema imposto pelo PostgreSQL. | Estruturado/possivelmente sensível |
| 5 | <code>created_at</code> | — | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora de criação segundo o serviço gerenciado. | Operacional |
| 6 | <code>expires_at</code> | — | <code>timestamp with time zone</code> | não | <code>—</code> | NOT NULL | Data e hora referente a expires. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>webauthn_challenges_challenge_type_check</code> | CHECK | challenge_type | <code>CHECK (challenge_type = ANY (ARRAY['signup'::text, 'registration'::text, 'authentication'::text]))</code> | sim | não |
| <code>webauthn_challenges_pkey</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>webauthn_challenges_user_id_fkey</code> | FOREIGN KEY | user_id | <code>FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 opcional:** <code>auth.webauthn_challenges(user_id)</code> → <code>auth.users(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>CASCADE</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>webauthn_challenges_expires_at_idx</code> | <code>btree</code> | normal | — | <code>CREATE INDEX webauthn_challenges_expires_at_idx ON auth.webauthn_challenges USING btree (expires_at)</code> |
| <code>webauthn_challenges_pkey</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX webauthn_challenges_pkey ON auth.webauthn_challenges USING btree (id)</code> |
| <code>webauthn_challenges_user_id_idx</code> | <code>btree</code> | normal | — | <code>CREATE INDEX webauthn_challenges_user_id_idx ON auth.webauthn_challenges USING btree (user_id)</code> |

#### Segurança por linha e privilégios

- Políticas RLS: nenhuma.
- **Privilégios de tabela:** dashboard_user: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; supabase_auth_admin: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

Nenhum gatilho não interno.

<a id="tabela-auth-webauthn_credentials"></a>
### <code>auth.webauthn_credentials</code>

- **Classificação:** gerenciada pelo Supabase/plataforma.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>supabase_auth_admin</code>.
- **Nome anterior:** não se aplica.
- **Finalidade:** Credenciais WebAuthn registradas por usuário.
- **Colunas:** 14.
- **Linhas na fotografia:** 0.
- **Tamanho:** dados 0 B, índices 24 KiB, total 32 KiB.
- **RLS:** desabilitada.
- **Ciclo de vida:** controlado pelo serviço proprietário; não alterar diretamente.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>gen_random_uuid()</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>user_id</code> | — | <code>uuid</code> | não | <code>—</code> | FK → auth.users.id; NOT NULL | Referência a auth.users (id). | Identificador técnico |
| 3 | <code>credential_id</code> | — | <code>bytea</code> | não | <code>—</code> | NOT NULL | Credential identificador armazenado por auth.webauthn_credentials. | Credencial/segredo |
| 4 | <code>public_key</code> | — | <code>bytea</code> | não | <code>—</code> | NOT NULL | Public key armazenado por auth.webauthn_credentials. | Operacional |
| 5 | <code>attestation_type</code> | — | <code>text; collation default</code> | não | <code>''::text</code> | NOT NULL | Attestation type armazenado por auth.webauthn_credentials. | Operacional |
| 6 | <code>aaguid</code> | — | <code>uuid</code> | sim | <code>—</code> | — | Aaguid armazenado por auth.webauthn_credentials. | Operacional |
| 7 | <code>sign_count</code> | — | <code>bigint</code> | não | <code>0</code> | NOT NULL | Sign count armazenado por auth.webauthn_credentials. | Operacional |
| 8 | <code>transports</code> | — | <code>jsonb</code> | não | <code>'[]'::jsonb</code> | NOT NULL | Objeto JSONB para transports; não há JSON Schema imposto pelo PostgreSQL. | Estruturado/possivelmente sensível |
| 9 | <code>backup_eligible</code> | — | <code>boolean</code> | não | <code>false</code> | NOT NULL | Backup eligible armazenado por auth.webauthn_credentials. | Operacional |
| 10 | <code>backed_up</code> | — | <code>boolean</code> | não | <code>false</code> | NOT NULL | Backed up armazenado por auth.webauthn_credentials. | Operacional |
| 11 | <code>friendly_name</code> | — | <code>text; collation default</code> | não | <code>''::text</code> | NOT NULL | Friendly name armazenado por auth.webauthn_credentials. | Operacional |
| 12 | <code>created_at</code> | — | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora de criação segundo o serviço gerenciado. | Operacional |
| 13 | <code>updated_at</code> | — | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora da última atualização segundo o serviço gerenciado. | Operacional |
| 14 | <code>last_used_at</code> | — | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Data e hora referente a last used. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>webauthn_credentials_pkey</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>webauthn_credentials_user_id_fkey</code> | FOREIGN KEY | user_id | <code>FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 obrigatória:** <code>auth.webauthn_credentials(user_id)</code> → <code>auth.users(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>CASCADE</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>webauthn_credentials_credential_id_key</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX webauthn_credentials_credential_id_key ON auth.webauthn_credentials USING btree (credential_id)</code> |
| <code>webauthn_credentials_pkey</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX webauthn_credentials_pkey ON auth.webauthn_credentials USING btree (id)</code> |
| <code>webauthn_credentials_user_id_idx</code> | <code>btree</code> | normal | — | <code>CREATE INDEX webauthn_credentials_user_id_idx ON auth.webauthn_credentials USING btree (user_id)</code> |

#### Segurança por linha e privilégios

- Políticas RLS: nenhuma.
- **Privilégios de tabela:** dashboard_user: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; supabase_auth_admin: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

Nenhum gatilho não interno.

### 7.10 Supabase storage

<a id="tabela-storage-buckets"></a>
### <code>storage.buckets</code>

- **Classificação:** gerenciada pelo Supabase/plataforma.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>supabase_storage_admin</code>.
- **Nome anterior:** não se aplica.
- **Finalidade:** Buckets lógicos e suas configurações de acesso e limites.
- **Colunas:** 12.
- **Linhas na fotografia:** 1.
- **Tamanho:** dados 8 KiB, índices 32 KiB, total 48 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** controlado pelo serviço proprietário; não alterar diretamente.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>text; collation default</code> | não | <code>—</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>name</code> | — | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Name armazenado por storage.buckets. | Operacional |
| 3 | <code>owner</code> | — | <code>uuid</code> | sim | <code>—</code> | — | Campo obsoleto; utilizar owner_id. | Operacional |
| 4 | <code>created_at</code> | — | <code>timestamp with time zone</code> | sim | <code>now()</code> | — | Data e hora de criação segundo o serviço gerenciado. | Operacional |
| 5 | <code>updated_at</code> | — | <code>timestamp with time zone</code> | sim | <code>now()</code> | — | Data e hora da última atualização segundo o serviço gerenciado. | Operacional |
| 6 | <code>public</code> | — | <code>boolean</code> | sim | <code>false</code> | — | Public armazenado por storage.buckets. | Operacional |
| 7 | <code>avif_autodetection</code> | — | <code>boolean</code> | sim | <code>false</code> | — | Avif autodetection armazenado por storage.buckets. | Operacional |
| 8 | <code>file_size_limit</code> | — | <code>bigint</code> | sim | <code>—</code> | — | File size limit armazenado por storage.buckets. | Operacional |
| 9 | <code>allowed_mime_types</code> | — | <code>text[]; collation default</code> | sim | <code>—</code> | — | Allowed mime types armazenado por storage.buckets. | Operacional |
| 10 | <code>owner_id</code> | — | <code>text; collation default</code> | sim | <code>—</code> | — | Owner identificador armazenado por storage.buckets. | Identificador técnico |
| 11 | <code>type</code> | — | <code>storage.buckettype</code> | não | <code>'STANDARD'::storage.buckettype</code> | NOT NULL | Type armazenado por storage.buckets. | Operacional |
| 12 | <code>versioning_status</code> | — | <code>text; collation default</code> | não | <code>'DISABLED'::text</code> | NOT NULL | Versioning status armazenado por storage.buckets. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>buckets_pkey</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>buckets_versioning_dark_check</code> | CHECK | versioning_status | <code>CHECK (versioning_status = 'DISABLED'::text)</code> | sim | não |
| <code>buckets_versioning_standard_only_check</code> | CHECK | type, versioning_status | <code>CHECK (type = 'STANDARD'::storage.buckettype OR versioning_status = 'DISABLED'::text)</code> | sim | não |
| <code>buckets_versioning_status_check</code> | CHECK | versioning_status | <code>CHECK (versioning_status = ANY (ARRAY['DISABLED'::text, 'ENABLED'::text, 'SUSPENDED'::text]))</code> | sim | não |

#### Relacionamentos

- **Entrada:** <code>storage.objects(bucket_id)</code> referencia <code>storage.buckets(id)</code> pela constraint <code>objects_bucketId_fkey</code>.
- **Entrada:** <code>storage.s3_multipart_uploads(bucket_id)</code> referencia <code>storage.buckets(id)</code> pela constraint <code>s3_multipart_uploads_bucket_id_fkey</code>.
- **Entrada:** <code>storage.s3_multipart_uploads_parts(bucket_id)</code> referencia <code>storage.buckets(id)</code> pela constraint <code>s3_multipart_uploads_parts_bucket_id_fkey</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>bname</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX bname ON storage.buckets USING btree (name)</code> |
| <code>buckets_pkey</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX buckets_pkey ON storage.buckets USING btree (id)</code> |

#### Segurança por linha e privilégios

- Políticas RLS: nenhuma; com RLS habilitada isso impede acesso por papéis sem bypass/privilégio apropriado.
- **Privilégios de tabela:** anon: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; authenticated: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE*, INSERT*, MAINTAIN*, REFERENCES*, SELECT*, TRIGGER*, TRUNCATE*, UPDATE*; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; supabase_storage_admin: DELETE*, INSERT*, MAINTAIN*, REFERENCES*, SELECT*, TRIGGER*, TRUNCATE*, UPDATE*. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

| Nome | Estado | Função | Definição |
|---|---|---|---|
| <code>enforce_bucket_name_length_trigger</code> | habilitado | <code>storage.enforce_bucket_name_length</code> | <code>CREATE TRIGGER enforce_bucket_name_length_trigger BEFORE INSERT OR UPDATE OF name ON storage.buckets FOR EACH ROW EXECUTE FUNCTION storage.enforce_bucket_name_length()</code> |
| <code>protect_buckets_delete</code> | habilitado | <code>storage.protect_delete</code> | <code>CREATE TRIGGER protect_buckets_delete BEFORE DELETE ON storage.buckets FOR EACH STATEMENT EXECUTE FUNCTION storage.protect_delete()</code> |

<a id="tabela-storage-buckets_analytics"></a>
### <code>storage.buckets_analytics</code>

- **Classificação:** gerenciada pelo Supabase/plataforma.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>supabase_storage_admin</code>.
- **Nome anterior:** não se aplica.
- **Finalidade:** Configurações de análise associadas a buckets do Storage.
- **Colunas:** 7.
- **Linhas na fotografia:** 0.
- **Tamanho:** dados 0 B, índices 16 KiB, total 24 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** controlado pelo serviço proprietário; não alterar diretamente.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>name</code> | — | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Name armazenado por storage.buckets_analytics. | Operacional |
| 2 | <code>type</code> | — | <code>storage.buckettype</code> | não | <code>'ANALYTICS'::storage.buckettype</code> | NOT NULL | Type armazenado por storage.buckets_analytics. | Operacional |
| 3 | <code>format</code> | — | <code>text; collation default</code> | não | <code>'ICEBERG'::text</code> | NOT NULL | Format armazenado por storage.buckets_analytics. | Operacional |
| 4 | <code>created_at</code> | — | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora de criação segundo o serviço gerenciado. | Operacional |
| 5 | <code>updated_at</code> | — | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora da última atualização segundo o serviço gerenciado. | Operacional |
| 6 | <code>id</code> | — | <code>uuid</code> | não | <code>gen_random_uuid()</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 7 | <code>deleted_at</code> | — | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Data e hora referente a deleted. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>buckets_analytics_pkey</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |

#### Relacionamentos

- **Sem FK física de entrada ou saída.** A associação ocorre por regras do serviço, identificadores ou payloads; o PostgreSQL não impõe FK física.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>buckets_analytics_pkey</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX buckets_analytics_pkey ON storage.buckets_analytics USING btree (id)</code> |
| <code>buckets_analytics_unique_name_idx</code> | <code>btree</code> | único | <code>(deleted_at IS NULL)</code> | <code>CREATE UNIQUE INDEX buckets_analytics_unique_name_idx ON storage.buckets_analytics USING btree (name) WHERE (deleted_at IS NULL)</code> |

#### Segurança por linha e privilégios

- Políticas RLS: nenhuma; com RLS habilitada isso impede acesso por papéis sem bypass/privilégio apropriado.
- **Privilégios de tabela:** anon: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; authenticated: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; supabase_storage_admin: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

Nenhum gatilho não interno.

<a id="tabela-storage-buckets_vectors"></a>
### <code>storage.buckets_vectors</code>

- **Classificação:** gerenciada pelo Supabase/plataforma.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>supabase_storage_admin</code>.
- **Nome anterior:** não se aplica.
- **Finalidade:** Buckets destinados a objetos vetoriais.
- **Colunas:** 4.
- **Linhas na fotografia:** 0.
- **Tamanho:** dados 0 B, índices 8 KiB, total 16 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** controlado pelo serviço proprietário; não alterar diretamente.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>text; collation default</code> | não | <code>—</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>type</code> | — | <code>storage.buckettype</code> | não | <code>'VECTOR'::storage.buckettype</code> | NOT NULL | Type armazenado por storage.buckets_vectors. | Operacional |
| 3 | <code>created_at</code> | — | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora de criação segundo o serviço gerenciado. | Operacional |
| 4 | <code>updated_at</code> | — | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora da última atualização segundo o serviço gerenciado. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>buckets_vectors_pkey</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |

#### Relacionamentos

- **Entrada:** <code>storage.vector_indexes(bucket_id)</code> referencia <code>storage.buckets_vectors(id)</code> pela constraint <code>vector_indexes_bucket_id_fkey</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>buckets_vectors_pkey</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX buckets_vectors_pkey ON storage.buckets_vectors USING btree (id)</code> |

#### Segurança por linha e privilégios

- Políticas RLS: nenhuma; com RLS habilitada isso impede acesso por papéis sem bypass/privilégio apropriado.
- **Privilégios de tabela:** anon: SELECT; authenticated: SELECT; service_role: SELECT; supabase_storage_admin: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

Nenhum gatilho não interno.

<a id="tabela-storage-migrations"></a>
### <code>storage.migrations</code>

- **Classificação:** gerenciada pelo Supabase/plataforma.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>supabase_storage_admin</code>.
- **Nome anterior:** não se aplica.
- **Finalidade:** Versões internas aplicadas ao schema do Supabase Storage.
- **Colunas:** 4.
- **Linhas na fotografia:** 63.
- **Tamanho:** dados 8 KiB, índices 32 KiB, total 40 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** controlado pelo serviço proprietário; não alterar diretamente.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>integer</code> | não | <code>—</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>name</code> | — | <code>character varying(100); collation default</code> | não | <code>—</code> | UNIQUE; NOT NULL | Name armazenado por storage.migrations. | Operacional |
| 3 | <code>hash</code> | — | <code>character varying(40); collation default</code> | não | <code>—</code> | NOT NULL | Hash armazenado por storage.migrations. | Operacional |
| 4 | <code>executed_at</code> | — | <code>timestamp without time zone</code> | sim | <code>CURRENT_TIMESTAMP</code> | — | Data e hora referente a executed. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>migrations_name_key</code> | UNIQUE | name | <code>UNIQUE (name)</code> | sim | não |
| <code>migrations_pkey</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |

#### Relacionamentos

- **Sem FK física de entrada ou saída.** Relacionamento lógico pela ordem/versão das migrations; não participa do modelo de negócio.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>migrations_name_key</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX migrations_name_key ON storage.migrations USING btree (name)</code> |
| <code>migrations_pkey</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX migrations_pkey ON storage.migrations USING btree (id)</code> |

#### Segurança por linha e privilégios

- Políticas RLS: nenhuma; com RLS habilitada isso impede acesso por papéis sem bypass/privilégio apropriado.
- **Privilégios de tabela:** supabase_storage_admin: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

Nenhum gatilho não interno.

<a id="tabela-storage-objects"></a>
### <code>storage.objects</code>

- **Classificação:** gerenciada pelo Supabase/plataforma.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>supabase_storage_admin</code>.
- **Nome anterior:** não se aplica.
- **Finalidade:** Metadados dos arquivos armazenados; o conteúdo binário permanece no backend de objetos.
- **Colunas:** 15.
- **Linhas na fotografia:** 0.
- **Tamanho:** dados 0 B, índices 40 KiB, total 48 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** controlado pelo serviço proprietário; não alterar diretamente.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>gen_random_uuid()</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>bucket_id</code> | — | <code>text; collation default</code> | sim | <code>—</code> | FK → storage.buckets.id | Referência a storage.buckets (id). | Identificador técnico |
| 3 | <code>name</code> | — | <code>text; collation default</code> | sim | <code>—</code> | — | Name armazenado por storage.objects. | Operacional |
| 4 | <code>owner</code> | — | <code>uuid</code> | sim | <code>—</code> | — | Campo obsoleto; utilizar owner_id. | Operacional |
| 5 | <code>created_at</code> | — | <code>timestamp with time zone</code> | sim | <code>now()</code> | — | Data e hora de criação segundo o serviço gerenciado. | Operacional |
| 6 | <code>updated_at</code> | — | <code>timestamp with time zone</code> | sim | <code>now()</code> | — | Data e hora da última atualização segundo o serviço gerenciado. | Operacional |
| 7 | <code>last_accessed_at</code> | — | <code>timestamp with time zone</code> | sim | <code>now()</code> | — | Data e hora referente a last accessed. | Operacional |
| 8 | <code>metadata</code> | — | <code>jsonb</code> | sim | <code>—</code> | — | Objeto JSONB para metadata; não há JSON Schema imposto pelo PostgreSQL. | Estruturado/possivelmente sensível |
| 9 | <code>path_tokens</code> | — | <code>text[]; collation default</code> | sim | <code>string_to_array(name, '/'::text)</code> | GENERATED | Path tokens armazenado por storage.objects. | Operacional |
| 10 | <code>version</code> | — | <code>text; collation default</code> | sim | <code>—</code> | — | Version armazenado por storage.objects. | Operacional |
| 11 | <code>owner_id</code> | — | <code>text; collation default</code> | sim | <code>—</code> | — | Owner identificador armazenado por storage.objects. | Identificador técnico |
| 12 | <code>user_metadata</code> | — | <code>jsonb</code> | sim | <code>—</code> | — | Objeto JSONB para user metadata; não há JSON Schema imposto pelo PostgreSQL. | Estruturado/possivelmente sensível |
| 13 | <code>archived_at</code> | — | <code>timestamp with time zone</code> | sim | <code>—</code> | — | Data e hora referente a archived. | Operacional |
| 14 | <code>is_delete_marker</code> | — | <code>boolean</code> | não | <code>false</code> | NOT NULL | Indicador booleano de is delete marker. | Operacional |
| 15 | <code>is_versioned</code> | — | <code>boolean</code> | não | <code>false</code> | NOT NULL | Indicador booleano de is versioned. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>objects_bucketId_fkey</code> | FOREIGN KEY | bucket_id | <code>FOREIGN KEY (bucket_id) REFERENCES storage.buckets(id)</code> | sim | não |
| <code>objects_pkey</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 opcional:** <code>storage.objects(bucket_id)</code> → <code>storage.buckets(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>bucketid_objname</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX bucketid_objname ON storage.objects USING btree (bucket_id, name)</code> |
| <code>idx_objects_bucket_id_name</code> | <code>btree</code> | normal | — | <code>CREATE INDEX idx_objects_bucket_id_name ON storage.objects USING btree (bucket_id, name COLLATE "C")</code> |
| <code>idx_objects_bucket_id_name_lower</code> | <code>btree</code> | normal | — | <code>CREATE INDEX idx_objects_bucket_id_name_lower ON storage.objects USING btree (bucket_id, lower(name) COLLATE "C")</code> |
| <code>name_prefix_search</code> | <code>btree</code> | normal | — | <code>CREATE INDEX name_prefix_search ON storage.objects USING btree (name text_pattern_ops)</code> |
| <code>objects_pkey</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX objects_pkey ON storage.objects USING btree (id)</code> |

#### Segurança por linha e privilégios

| Política | Modo | Operação | Papéis | USING | WITH CHECK |
|---|---|---|---|---|---|
| <code>commercial_documents_delete</code> | PERMISSIVE | <code>DELETE</code> | authenticated | <code>((bucket_id = 'commercial-documents'::text) AND ((owner_id = (auth.uid())::text) OR pode_gerenciar_dados_mestres()))</code> | — |
| <code>commercial_documents_insert</code> | PERMISSIVE | <code>INSERT</code> | authenticated | — | <code>((bucket_id = 'commercial-documents'::text) AND (owner_id = (auth.uid())::text))</code> |
| <code>commercial_documents_read</code> | PERMISSIVE | <code>SELECT</code> | authenticated | <code>((bucket_id = 'commercial-documents'::text) AND ((owner_id = (auth.uid())::text) OR possui_papel_acesso(ARRAY['national_manager'::text, 'director'::text, 'admin'::text]) OR (EXISTS ( SELECT 1    FROM ((((documentos document      LEFT JOIN documentos_propostas proposal_document ON ((proposal_document.documento_id = document.id)))      LEFT JOIN propostas proposal ON ((proposal.id = proposal_document.proposta_id)))      LEFT JOIN documentos_contratos contract_document ON ((contract_document.documento_id = document.id)))      LEFT JOIN contratos contract ON ((contract.id = contract_document.contrato_id)))   WHERE ((document.bucket_armazenamento = objects.bucket_id) AND (document.caminho_armazenamento = objects.name) AND (((proposal.id IS NOT NULL) AND pode_acessar_oportunidade(proposal.oportunidade_id)) OR ((contract.id IS NOT NULL) AND pode_acessar_escola(contract.escola_id))))))))</code> | — |
| <code>commercial_documents_update</code> | PERMISSIVE | <code>UPDATE</code> | authenticated | <code>((bucket_id = 'commercial-documents'::text) AND ((owner_id = (auth.uid())::text) OR pode_gerenciar_dados_mestres()))</code> | <code>((bucket_id = 'commercial-documents'::text) AND ((owner_id = (auth.uid())::text) OR pode_gerenciar_dados_mestres()))</code> |
- **Privilégios de tabela:** anon: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; authenticated: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE*, INSERT*, MAINTAIN*, REFERENCES*, SELECT*, TRIGGER*, TRUNCATE*, UPDATE*; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; supabase_storage_admin: DELETE*, INSERT*, MAINTAIN*, REFERENCES*, SELECT*, TRIGGER*, TRUNCATE*, UPDATE*. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

| Nome | Estado | Função | Definição |
|---|---|---|---|
| <code>protect_objects_delete</code> | habilitado | <code>storage.protect_delete</code> | <code>CREATE TRIGGER protect_objects_delete BEFORE DELETE ON storage.objects FOR EACH STATEMENT EXECUTE FUNCTION storage.protect_delete()</code> |
| <code>update_objects_updated_at</code> | habilitado | <code>storage.update_updated_at_column</code> | <code>CREATE TRIGGER update_objects_updated_at BEFORE UPDATE ON storage.objects FOR EACH ROW EXECUTE FUNCTION storage.update_updated_at_column()</code> |

<a id="tabela-storage-s3_multipart_uploads"></a>
### <code>storage.s3_multipart_uploads</code>

- **Classificação:** gerenciada pelo Supabase/plataforma.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>supabase_storage_admin</code>.
- **Nome anterior:** não se aplica.
- **Finalidade:** Uploads S3 multipartes ainda em processamento ou concluídos.
- **Colunas:** 10.
- **Linhas na fotografia:** 0.
- **Tamanho:** dados 0 B, índices 16 KiB, total 24 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** controlado pelo serviço proprietário; não alterar diretamente.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>text; collation default</code> | não | <code>—</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>in_progress_size</code> | — | <code>bigint</code> | não | <code>0</code> | NOT NULL | In progress size armazenado por storage.s3_multipart_uploads. | Operacional |
| 3 | <code>upload_signature</code> | — | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Upload signature armazenado por storage.s3_multipart_uploads. | Operacional |
| 4 | <code>bucket_id</code> | — | <code>text; collation default</code> | não | <code>—</code> | FK → storage.buckets.id; NOT NULL | Referência a storage.buckets (id). | Identificador técnico |
| 5 | <code>key</code> | — | <code>text; collation C</code> | não | <code>—</code> | NOT NULL | Key armazenado por storage.s3_multipart_uploads. | Operacional |
| 6 | <code>version</code> | — | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Version armazenado por storage.s3_multipart_uploads. | Operacional |
| 7 | <code>owner_id</code> | — | <code>text; collation default</code> | sim | <code>—</code> | — | Owner identificador armazenado por storage.s3_multipart_uploads. | Identificador técnico |
| 8 | <code>created_at</code> | — | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora de criação segundo o serviço gerenciado. | Operacional |
| 9 | <code>user_metadata</code> | — | <code>jsonb</code> | sim | <code>—</code> | — | Objeto JSONB para user metadata; não há JSON Schema imposto pelo PostgreSQL. | Estruturado/possivelmente sensível |
| 10 | <code>metadata</code> | — | <code>jsonb</code> | sim | <code>—</code> | — | Objeto JSONB para metadata; não há JSON Schema imposto pelo PostgreSQL. | Estruturado/possivelmente sensível |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>s3_multipart_uploads_bucket_id_fkey</code> | FOREIGN KEY | bucket_id | <code>FOREIGN KEY (bucket_id) REFERENCES storage.buckets(id)</code> | sim | não |
| <code>s3_multipart_uploads_pkey</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 obrigatória:** <code>storage.s3_multipart_uploads(bucket_id)</code> → <code>storage.buckets(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.
- **Entrada:** <code>storage.s3_multipart_uploads_parts(upload_id)</code> referencia <code>storage.s3_multipart_uploads(id)</code> pela constraint <code>s3_multipart_uploads_parts_upload_id_fkey</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>idx_multipart_uploads_list</code> | <code>btree</code> | normal | — | <code>CREATE INDEX idx_multipart_uploads_list ON storage.s3_multipart_uploads USING btree (bucket_id, key, created_at)</code> |
| <code>s3_multipart_uploads_pkey</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX s3_multipart_uploads_pkey ON storage.s3_multipart_uploads USING btree (id)</code> |

#### Segurança por linha e privilégios

- Políticas RLS: nenhuma; com RLS habilitada isso impede acesso por papéis sem bypass/privilégio apropriado.
- **Privilégios de tabela:** anon: SELECT; authenticated: SELECT; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; supabase_storage_admin: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

Nenhum gatilho não interno.

<a id="tabela-storage-s3_multipart_uploads_parts"></a>
### <code>storage.s3_multipart_uploads_parts</code>

- **Classificação:** gerenciada pelo Supabase/plataforma.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>supabase_storage_admin</code>.
- **Nome anterior:** não se aplica.
- **Finalidade:** Partes individuais pertencentes a uploads S3 multipartes.
- **Colunas:** 10.
- **Linhas na fotografia:** 0.
- **Tamanho:** dados 0 B, índices 8 KiB, total 16 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** controlado pelo serviço proprietário; não alterar diretamente.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>gen_random_uuid()</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>upload_id</code> | — | <code>text; collation default</code> | não | <code>—</code> | FK → storage.s3_multipart_uploads.id; NOT NULL | Referência a storage.s3_multipart_uploads (id). | Identificador técnico |
| 3 | <code>size</code> | — | <code>bigint</code> | não | <code>0</code> | NOT NULL | Size armazenado por storage.s3_multipart_uploads_parts. | Operacional |
| 4 | <code>part_number</code> | — | <code>integer</code> | não | <code>—</code> | NOT NULL | Part number armazenado por storage.s3_multipart_uploads_parts. | Operacional |
| 5 | <code>bucket_id</code> | — | <code>text; collation default</code> | não | <code>—</code> | FK → storage.buckets.id; NOT NULL | Referência a storage.buckets (id). | Identificador técnico |
| 6 | <code>key</code> | — | <code>text; collation C</code> | não | <code>—</code> | NOT NULL | Key armazenado por storage.s3_multipart_uploads_parts. | Operacional |
| 7 | <code>etag</code> | — | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Etag armazenado por storage.s3_multipart_uploads_parts. | Operacional |
| 8 | <code>owner_id</code> | — | <code>text; collation default</code> | sim | <code>—</code> | — | Owner identificador armazenado por storage.s3_multipart_uploads_parts. | Identificador técnico |
| 9 | <code>version</code> | — | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Version armazenado por storage.s3_multipart_uploads_parts. | Operacional |
| 10 | <code>created_at</code> | — | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora de criação segundo o serviço gerenciado. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>s3_multipart_uploads_parts_bucket_id_fkey</code> | FOREIGN KEY | bucket_id | <code>FOREIGN KEY (bucket_id) REFERENCES storage.buckets(id)</code> | sim | não |
| <code>s3_multipart_uploads_parts_pkey</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>s3_multipart_uploads_parts_upload_id_fkey</code> | FOREIGN KEY | upload_id | <code>FOREIGN KEY (upload_id) REFERENCES storage.s3_multipart_uploads(id) ON DELETE CASCADE</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 obrigatória:** <code>storage.s3_multipart_uploads_parts(bucket_id)</code> → <code>storage.buckets(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.
- **Saída — N:1 obrigatória:** <code>storage.s3_multipart_uploads_parts(upload_id)</code> → <code>storage.s3_multipart_uploads(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>CASCADE</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>s3_multipart_uploads_parts_pkey</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX s3_multipart_uploads_parts_pkey ON storage.s3_multipart_uploads_parts USING btree (id)</code> |

#### Segurança por linha e privilégios

- Políticas RLS: nenhuma; com RLS habilitada isso impede acesso por papéis sem bypass/privilégio apropriado.
- **Privilégios de tabela:** anon: SELECT; authenticated: SELECT; service_role: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; supabase_storage_admin: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

Nenhum gatilho não interno.

<a id="tabela-storage-vector_indexes"></a>
### <code>storage.vector_indexes</code>

- **Classificação:** gerenciada pelo Supabase/plataforma.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>supabase_storage_admin</code>.
- **Nome anterior:** não se aplica.
- **Finalidade:** Índices vetoriais administrados pelo serviço Storage.
- **Colunas:** 9.
- **Linhas na fotografia:** 0.
- **Tamanho:** dados 0 B, índices 16 KiB, total 24 KiB.
- **RLS:** habilitada.
- **Ciclo de vida:** controlado pelo serviço proprietário; não alterar diretamente.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>text; collation default</code> | não | <code>gen_random_uuid()</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>name</code> | — | <code>text; collation C</code> | não | <code>—</code> | NOT NULL | Name armazenado por storage.vector_indexes. | Operacional |
| 3 | <code>bucket_id</code> | — | <code>text; collation default</code> | não | <code>—</code> | FK → storage.buckets_vectors.id; NOT NULL | Referência a storage.buckets_vectors (id). | Identificador técnico |
| 4 | <code>data_type</code> | — | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Data referente a type. | Operacional |
| 5 | <code>dimension</code> | — | <code>integer</code> | não | <code>—</code> | NOT NULL | Dimension armazenado por storage.vector_indexes. | Operacional |
| 6 | <code>distance_metric</code> | — | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Distance metric armazenado por storage.vector_indexes. | Operacional |
| 7 | <code>metadata_configuration</code> | — | <code>jsonb</code> | sim | <code>—</code> | — | Objeto JSONB para metadata configuration; não há JSON Schema imposto pelo PostgreSQL. | Estruturado/possivelmente sensível |
| 8 | <code>created_at</code> | — | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora de criação segundo o serviço gerenciado. | Operacional |
| 9 | <code>updated_at</code> | — | <code>timestamp with time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora da última atualização segundo o serviço gerenciado. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>vector_indexes_bucket_id_fkey</code> | FOREIGN KEY | bucket_id | <code>FOREIGN KEY (bucket_id) REFERENCES storage.buckets_vectors(id)</code> | sim | não |
| <code>vector_indexes_pkey</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |

#### Relacionamentos

- **Saída — N:1 obrigatória:** <code>storage.vector_indexes(bucket_id)</code> → <code>storage.buckets_vectors(id)</code>; atualização <code>NO ACTION</code>, exclusão <code>NO ACTION</code>.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>vector_indexes_name_bucket_id_idx</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX vector_indexes_name_bucket_id_idx ON storage.vector_indexes USING btree (name, bucket_id)</code> |
| <code>vector_indexes_pkey</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX vector_indexes_pkey ON storage.vector_indexes USING btree (id)</code> |

#### Segurança por linha e privilégios

- Políticas RLS: nenhuma; com RLS habilitada isso impede acesso por papéis sem bypass/privilégio apropriado.
- **Privilégios de tabela:** anon: SELECT; authenticated: SELECT; service_role: SELECT; supabase_storage_admin: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

Nenhum gatilho não interno.

### 7.11 Supabase realtime

<a id="tabela-realtime-messages"></a>
### <code>realtime.messages</code>

- **Classificação:** gerenciada pelo Supabase/plataforma.
- **Tipo físico:** tabela particionada; persistência permanente.
- **Dono PostgreSQL:** <code>supabase_realtime_admin</code>.
- **Nome anterior:** não se aplica.
- **Finalidade:** Mensagens persistidas ou transmitidas pelo Supabase Realtime.
- **Colunas:** 9.
- **Linhas na fotografia:** 0.
- **Tamanho:** dados 0 B, índices 0 B, total 0 B.
- **RLS:** habilitada.
- **Ciclo de vida:** controlado pelo serviço proprietário; não alterar diretamente.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>topic</code> | — | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Topic armazenado por realtime.messages. | Operacional |
| 2 | <code>extension</code> | — | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Extension armazenado por realtime.messages. | Operacional |
| 3 | <code>payload</code> | — | <code>jsonb</code> | sim | <code>—</code> | — | Payload JSONB do evento ou integração; sua estrutura depende do tipo do evento. | Estruturado/possivelmente sensível |
| 4 | <code>event</code> | — | <code>text; collation default</code> | sim | <code>—</code> | — | Event armazenado por realtime.messages. | Operacional |
| 5 | <code>private</code> | — | <code>boolean</code> | sim | <code>false</code> | — | Private armazenado por realtime.messages. | Operacional |
| 6 | <code>updated_at</code> | — | <code>timestamp without time zone</code> | não | <code>now()</code> | NOT NULL | Data e hora da última atualização segundo o serviço gerenciado. | Operacional |
| 7 | <code>inserted_at</code> | — | <code>timestamp without time zone</code> | não | <code>now()</code> | PK; NOT NULL | Data e hora referente a inserted. | Operacional |
| 8 | <code>id</code> | — | <code>uuid</code> | não | <code>gen_random_uuid()</code> | PK; NOT NULL | Identificador único e estável do registro. | Identificador técnico |
| 9 | <code>binary_payload</code> | — | <code>bytea</code> | sim | <code>—</code> | — | Binary payload armazenado por realtime.messages. | Estruturado/possivelmente sensível |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>messages_payload_exclusive</code> | CHECK | payload, binary_payload | <code>CHECK (payload IS NULL OR binary_payload IS NULL) NOT VALID</code> | não | não |
| <code>messages_pkey</code> | PRIMARY KEY | id, inserted_at | <code>PRIMARY KEY (id, inserted_at)</code> | sim | não |

#### Relacionamentos

- **Sem FK física de entrada ou saída.** Mensagens são roteadas por tópico, extensão e metadados, sem FK para tabelas do CRM.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>messages_inserted_at_topic_index</code> | <code>btree</code> | normal | <code>((extension = 'broadcast'::text) AND (private IS TRUE))</code> | <code>CREATE INDEX messages_inserted_at_topic_index ON ONLY realtime.messages USING btree (inserted_at DESC, topic) WHERE ((extension = 'broadcast'::text) AND (private IS TRUE))</code> |
| <code>messages_pkey</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX messages_pkey ON ONLY realtime.messages USING btree (id, inserted_at)</code> |

#### Segurança por linha e privilégios

- Políticas RLS: nenhuma; com RLS habilitada isso impede acesso por papéis sem bypass/privilégio apropriado.
- **Privilégios de tabela:** anon: INSERT, SELECT, UPDATE; authenticated: INSERT, SELECT, UPDATE; dashboard_user: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: INSERT, SELECT, UPDATE; supabase_realtime_admin: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

Nenhum gatilho não interno.

<a id="tabela-realtime-schema_migrations"></a>
### <code>realtime.schema_migrations</code>

- **Classificação:** gerenciada pelo Supabase/plataforma.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>supabase_admin</code>.
- **Nome anterior:** não se aplica.
- **Finalidade:** Versões internas aplicadas ao schema do Realtime.
- **Colunas:** 2.
- **Linhas na fotografia:** 81.
- **Tamanho:** dados 8 KiB, índices 16 KiB, total 24 KiB.
- **RLS:** desabilitada.
- **Ciclo de vida:** controlado pelo serviço proprietário; não alterar diretamente.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>version</code> | — | <code>bigint</code> | não | <code>—</code> | PK; NOT NULL | Version armazenado por realtime.schema_migrations. | Operacional |
| 2 | <code>inserted_at</code> | — | <code>timestamp(0) without time zone</code> | sim | <code>now()</code> | — | Data e hora referente a inserted. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>schema_migrations_pkey</code> | PRIMARY KEY | version | <code>PRIMARY KEY (version)</code> | sim | não |

#### Relacionamentos

- **Sem FK física de entrada ou saída.** Relacionamento lógico pela ordem/versão das migrations; não participa do modelo de negócio.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>schema_migrations_pkey</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX schema_migrations_pkey ON realtime.schema_migrations USING btree (version)</code> |

#### Segurança por linha e privilégios

- Políticas RLS: nenhuma.
- **Privilégios de tabela:** dashboard_user: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; supabase_admin: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

Nenhum gatilho não interno.

<a id="tabela-realtime-subscription"></a>
### <code>realtime.subscription</code>

- **Classificação:** gerenciada pelo Supabase/plataforma.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>supabase_realtime_admin</code>.
- **Nome anterior:** não se aplica.
- **Finalidade:** Assinaturas mantidas pelo mecanismo de mudanças em tempo real.
- **Colunas:** 9.
- **Linhas na fotografia:** 0.
- **Tamanho:** dados 0 B, índices 24 KiB, total 32 KiB.
- **RLS:** desabilitada.
- **Ciclo de vida:** controlado pelo serviço proprietário; não alterar diretamente.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>bigint</code> | não | <code>identity</code> | PK; NOT NULL; IDENTITY ALWAYS | Identificador único e estável do registro. | Identificador técnico |
| 2 | <code>subscription_id</code> | — | <code>uuid</code> | não | <code>—</code> | NOT NULL | Subscription identificador armazenado por realtime.subscription. | Identificador técnico |
| 3 | <code>entity</code> | — | <code>regclass</code> | não | <code>—</code> | NOT NULL | Entity armazenado por realtime.subscription. | Operacional |
| 4 | <code>filters</code> | — | <code>realtime.user_defined_filter[]</code> | não | <code>'{}'::realtime.user_defined_filter[]</code> | NOT NULL | Filters armazenado por realtime.subscription. | Operacional |
| 5 | <code>claims</code> | — | <code>jsonb</code> | não | <code>—</code> | NOT NULL | Objeto JSONB para claims; não há JSON Schema imposto pelo PostgreSQL. | Estruturado/possivelmente sensível |
| 6 | <code>claims_role</code> | — | <code>regrole</code> | não | <code>realtime.to_regrole((claims -&gt;&gt; 'role'::text))</code> | NOT NULL; GENERATED | Claims role armazenado por realtime.subscription. | Operacional |
| 7 | <code>created_at</code> | — | <code>timestamp without time zone</code> | não | <code>timezone('utc'::text, now())</code> | NOT NULL | Data e hora de criação segundo o serviço gerenciado. | Operacional |
| 8 | <code>action_filter</code> | — | <code>text; collation default</code> | sim | <code>'*'::text</code> | — | Action filter armazenado por realtime.subscription. | Operacional |
| 9 | <code>selected_columns</code> | — | <code>text[]; collation default</code> | sim | <code>—</code> | — | Selected columns armazenado por realtime.subscription. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>pk_subscription</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |
| <code>subscription_action_filter_check</code> | CHECK | action_filter | <code>CHECK (action_filter = ANY (ARRAY['*'::text, 'INSERT'::text, 'UPDATE'::text, 'DELETE'::text]))</code> | sim | não |

#### Relacionamentos

- **Sem FK física de entrada ou saída.** A associação ocorre por regras do serviço, identificadores ou payloads; o PostgreSQL não impõe FK física.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>ix_realtime_subscription_entity</code> | <code>btree</code> | normal | — | <code>CREATE INDEX ix_realtime_subscription_entity ON realtime.subscription USING btree (entity)</code> |
| <code>pk_subscription</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX pk_subscription ON realtime.subscription USING btree (id)</code> |
| <code>subscription_subscription_id_entity_filters_action_filter_selec</code> | <code>btree</code> | único | — | <code>CREATE UNIQUE INDEX subscription_subscription_id_entity_filters_action_filter_selec ON realtime.subscription USING btree (subscription_id, entity, filters, action_filter, COALESCE(selected_columns, '{}'::text[]))</code> |

#### Segurança por linha e privilégios

- Políticas RLS: nenhuma.
- **Privilégios de tabela:** anon: SELECT; authenticated: SELECT; dashboard_user: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role: SELECT; supabase_realtime_admin: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

| Nome | Estado | Função | Definição |
|---|---|---|---|
| <code>tr_check_filters</code> | habilitado | <code>realtime.subscription_check_filters</code> | <code>CREATE TRIGGER tr_check_filters BEFORE INSERT OR UPDATE ON realtime.subscription FOR EACH ROW EXECUTE FUNCTION realtime.subscription_check_filters()</code> |

### 7.12 Supabase vault

<a id="tabela-vault-secrets"></a>
### <code>vault.secrets</code>

- **Classificação:** gerenciada pelo Supabase/plataforma.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>supabase_admin</code>.
- **Nome anterior:** não se aplica.
- **Finalidade:** Segredos criptografados pelo Supabase Vault; valores descriptografados não são documentados.
- **Colunas:** 8.
- **Linhas na fotografia:** 0.
- **Tamanho:** dados 0 B, índices 16 KiB, total 24 KiB.
- **RLS:** desabilitada.
- **Ciclo de vida:** controlado pelo serviço proprietário; não alterar diretamente.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>id</code> | — | <code>uuid</code> | não | <code>gen_random_uuid()</code> | PK; NOT NULL | Identificador único e estável do registro. | Credencial/segredo |
| 2 | <code>name</code> | — | <code>text; collation default</code> | sim | <code>—</code> | — | Name armazenado por vault.secrets. | Credencial/segredo |
| 3 | <code>description</code> | — | <code>text; collation default</code> | não | <code>''::text</code> | NOT NULL | Description armazenado por vault.secrets. | Credencial/segredo |
| 4 | <code>secret</code> | — | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Secret armazenado por vault.secrets. | Credencial/segredo |
| 5 | <code>key_id</code> | — | <code>uuid</code> | sim | <code>—</code> | — | Key identificador armazenado por vault.secrets. | Credencial/segredo |
| 6 | <code>nonce</code> | — | <code>bytea</code> | sim | <code>vault._crypto_aead_det_noncegen()</code> | — | Nonce armazenado por vault.secrets. | Credencial/segredo |
| 7 | <code>created_at</code> | — | <code>timestamp with time zone</code> | não | <code>CURRENT_TIMESTAMP</code> | NOT NULL | Data e hora de criação segundo o serviço gerenciado. | Credencial/segredo |
| 8 | <code>updated_at</code> | — | <code>timestamp with time zone</code> | não | <code>CURRENT_TIMESTAMP</code> | NOT NULL | Data e hora da última atualização segundo o serviço gerenciado. | Credencial/segredo |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>secrets_pkey</code> | PRIMARY KEY | id | <code>PRIMARY KEY (id)</code> | sim | não |

#### Relacionamentos

- **Sem FK física de entrada ou saída.** Consumida pelas funções do Vault e por integrações autorizadas; não deve ter FK para dados do CRM.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>secrets_name_idx</code> | <code>btree</code> | único | <code>(name IS NOT NULL)</code> | <code>CREATE UNIQUE INDEX secrets_name_idx ON vault.secrets USING btree (name) WHERE (name IS NOT NULL)</code> |
| <code>secrets_pkey</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX secrets_pkey ON vault.secrets USING btree (id)</code> |

#### Segurança por linha e privilégios

- Políticas RLS: nenhuma.
- **Privilégios de tabela:** postgres: DELETE*, REFERENCES*, SELECT*, TRUNCATE*; service_role: DELETE, SELECT; supabase_admin: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

Nenhum gatilho não interno.

### 7.13 Supabase supabase_migrations

<a id="tabela-supabase_migrations-schema_migrations"></a>
### <code>supabase_migrations.schema_migrations</code>

- **Classificação:** gerenciada pelo Supabase/plataforma.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** não se aplica.
- **Finalidade:** Histórico das migrations do projeto aplicadas pelo Supabase CLI.
- **Colunas:** 3.
- **Linhas na fotografia:** 7.
- **Tamanho:** dados 8 KiB, índices 16 KiB, total 152 KiB.
- **RLS:** desabilitada.
- **Ciclo de vida:** controlado pelo serviço proprietário; não alterar diretamente.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>version</code> | — | <code>text; collation default</code> | não | <code>—</code> | PK; NOT NULL | Version armazenado por supabase_migrations.schema_migrations. | Operacional |
| 2 | <code>statements</code> | — | <code>text[]; collation default</code> | sim | <code>—</code> | — | Statements armazenado por supabase_migrations.schema_migrations. | Operacional |
| 3 | <code>name</code> | — | <code>text; collation default</code> | sim | <code>—</code> | — | Name armazenado por supabase_migrations.schema_migrations. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>schema_migrations_pkey</code> | PRIMARY KEY | version | <code>PRIMARY KEY (version)</code> | sim | não |

#### Relacionamentos

- **Sem FK física de entrada ou saída.** Relacionamento lógico pela ordem/versão das migrations; não participa do modelo de negócio.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>schema_migrations_pkey</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX schema_migrations_pkey ON supabase_migrations.schema_migrations USING btree (version)</code> |

#### Segurança por linha e privilégios

- Políticas RLS: nenhuma.
- **Privilégios de tabela:** postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

Nenhum gatilho não interno.

<a id="tabela-supabase_migrations-seed_files"></a>
### <code>supabase_migrations.seed_files</code>

- **Classificação:** gerenciada pelo Supabase/plataforma.
- **Tipo físico:** tabela relacional comum; persistência permanente.
- **Dono PostgreSQL:** <code>postgres</code>.
- **Nome anterior:** não se aplica.
- **Finalidade:** Hashes e caminhos dos arquivos de seed controlados pelo CLI.
- **Colunas:** 2.
- **Linhas na fotografia:** 1.
- **Tamanho:** dados 8 KiB, índices 16 KiB, total 32 KiB.
- **RLS:** desabilitada.
- **Ciclo de vida:** controlado pelo serviço proprietário; não alterar diretamente.

#### Colunas

| # | Coluna | Nome anterior | Tipo PostgreSQL | Nulo | Padrão/geração | Chaves e regras | Significado | Sensibilidade |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>path</code> | — | <code>text; collation default</code> | não | <code>—</code> | PK; NOT NULL | Path armazenado por supabase_migrations.seed_files. | Operacional |
| 2 | <code>hash</code> | — | <code>text; collation default</code> | não | <code>—</code> | NOT NULL | Hash armazenado por supabase_migrations.seed_files. | Operacional |

#### Constraints

| Nome | Tipo | Colunas | Definição | Validada | Diferível |
|---|---|---|---|---|---|
| <code>seed_files_pkey</code> | PRIMARY KEY | path | <code>PRIMARY KEY (path)</code> | sim | não |

#### Relacionamentos

- **Sem FK física de entrada ou saída.** Relacionamento lógico com arquivos de seed e histórico de migrations do CLI.

#### Índices

| Nome | Método | Características | Predicado | Definição |
|---|---|---|---|---|
| <code>seed_files_pkey</code> | <code>btree</code> | primário, único | — | <code>CREATE UNIQUE INDEX seed_files_pkey ON supabase_migrations.seed_files USING btree (path)</code> |

#### Segurança por linha e privilégios

- Políticas RLS: nenhuma.
- **Privilégios de tabela:** postgres: DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE. O asterisco indica possibilidade de conceder o privilégio.

#### Gatilhos

Nenhum gatilho não interno.

## 8. Catálogo integral de relacionamentos

As 197 relações físicas abaixo foram obtidas de <code>pg_constraint</code>. A cardinalidade é apresentada do registro de origem para o destino; uma FK coberta por PK/UNIQUE é 1:1, as demais são N:1.

| # | Constraint | Origem | Destino | Cardinalidade | Opcionalidade | ON UPDATE | ON DELETE |
|---:|---|---|---|---|---|---|---|
| 1 | <code>identities_user_id_fkey</code> | <code>auth.identities(user_id)</code> | <code>auth.users(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>CASCADE</code> |
| 2 | <code>mfa_amr_claims_session_id_fkey</code> | <code>auth.mfa_amr_claims(session_id)</code> | <code>auth.sessions(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>CASCADE</code> |
| 3 | <code>mfa_challenges_auth_factor_id_fkey</code> | <code>auth.mfa_challenges(factor_id)</code> | <code>auth.mfa_factors(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>CASCADE</code> |
| 4 | <code>mfa_factors_user_id_fkey</code> | <code>auth.mfa_factors(user_id)</code> | <code>auth.users(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>CASCADE</code> |
| 5 | <code>oauth_authorizations_client_id_fkey</code> | <code>auth.oauth_authorizations(client_id)</code> | <code>auth.oauth_clients(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>CASCADE</code> |
| 6 | <code>oauth_authorizations_user_id_fkey</code> | <code>auth.oauth_authorizations(user_id)</code> | <code>auth.users(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>CASCADE</code> |
| 7 | <code>oauth_consents_client_id_fkey</code> | <code>auth.oauth_consents(client_id)</code> | <code>auth.oauth_clients(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>CASCADE</code> |
| 8 | <code>oauth_consents_user_id_fkey</code> | <code>auth.oauth_consents(user_id)</code> | <code>auth.users(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>CASCADE</code> |
| 9 | <code>one_time_tokens_user_id_fkey</code> | <code>auth.one_time_tokens(user_id)</code> | <code>auth.users(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>CASCADE</code> |
| 10 | <code>refresh_tokens_session_id_fkey</code> | <code>auth.refresh_tokens(session_id)</code> | <code>auth.sessions(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>CASCADE</code> |
| 11 | <code>saml_providers_sso_provider_id_fkey</code> | <code>auth.saml_providers(sso_provider_id)</code> | <code>auth.sso_providers(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>CASCADE</code> |
| 12 | <code>saml_relay_states_flow_state_id_fkey</code> | <code>auth.saml_relay_states(flow_state_id)</code> | <code>auth.flow_state(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>CASCADE</code> |
| 13 | <code>saml_relay_states_sso_provider_id_fkey</code> | <code>auth.saml_relay_states(sso_provider_id)</code> | <code>auth.sso_providers(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>CASCADE</code> |
| 14 | <code>sessions_oauth_client_id_fkey</code> | <code>auth.sessions(oauth_client_id)</code> | <code>auth.oauth_clients(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>CASCADE</code> |
| 15 | <code>sessions_user_id_fkey</code> | <code>auth.sessions(user_id)</code> | <code>auth.users(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>CASCADE</code> |
| 16 | <code>sso_domains_sso_provider_id_fkey</code> | <code>auth.sso_domains(sso_provider_id)</code> | <code>auth.sso_providers(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>CASCADE</code> |
| 17 | <code>webauthn_challenges_user_id_fkey</code> | <code>auth.webauthn_challenges(user_id)</code> | <code>auth.users(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>CASCADE</code> |
| 18 | <code>webauthn_credentials_user_id_fkey</code> | <code>auth.webauthn_credentials(user_id)</code> | <code>auth.users(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>CASCADE</code> |
| 19 | <code>chave_estrangeira_erros_sincronizacao_evento_publicacao_id</code> | <code>integracao.erros_sincronizacao(evento_publicacao_id)</code> | <code>integracao.eventos_a_publicar(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 20 | <code>chave_estrangeira_erros_sincronizacao_evento_recebido_id</code> | <code>integracao.erros_sincronizacao(evento_recebido_id)</code> | <code>integracao.eventos_recebidos(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 21 | <code>chave_estrangeira_erros_sincronizacao_execucao_sincronizacao_id</code> | <code>integracao.erros_sincronizacao(execucao_sincronizacao_id)</code> | <code>integracao.execucoes_sincronizacao(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 22 | <code>chave_estrangeira_eventos_recebidos_sistema_origem_id</code> | <code>integracao.eventos_recebidos(sistema_origem_id)</code> | <code>integracao.sistemas_origem(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 23 | <code>chave_estrangeira_execucoes_sincronizacao_sistema_origem_id</code> | <code>integracao.execucoes_sincronizacao(sistema_origem_id)</code> | <code>integracao.sistemas_origem(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 24 | <code>chave_estrangeira_mapeamentos_entidades_sistema_origem_id</code> | <code>integracao.mapeamentos_entidades(sistema_origem_id)</code> | <code>integracao.sistemas_origem(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 25 | <code>chave_estrangeira_adocoes_produtos_escolas_criado_por</code> | <code>public.adocoes_produtos_escolas(criado_por)</code> | <code>public.perfis_usuarios(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 26 | <code>chave_estrangeira_adocoes_produtos_escolas_escola_id</code> | <code>public.adocoes_produtos_escolas(escola_id)</code> | <code>public.escolas(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 27 | <code>chave_estrangeira_adocoes_produtos_escolas_produto_id</code> | <code>public.adocoes_produtos_escolas(produto_id)</code> | <code>public.produtos(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 28 | <code>chave_estrangeira_alcadas_aprovacao_codigo_papel_acesso</code> | <code>public.alcadas_aprovacao(codigo_papel_acesso)</code> | <code>public.papeis_acesso(codigo)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 29 | <code>chave_estrangeira_alcadas_aprovacao_versao_parametros_id</code> | <code>public.alcadas_aprovacao(versao_parametros_id)</code> | <code>public.versoes_parametros_comerciais(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 30 | <code>chave_estrangeira_atividades_oportunidades_copiado_de_id</code> | <code>public.atividades_oportunidades(copiado_de_id)</code> | <code>public.atividades_oportunidades(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 31 | <code>chave_estrangeira_atividades_oportunidades_criado_por</code> | <code>public.atividades_oportunidades(criado_por)</code> | <code>public.perfis_usuarios(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 32 | <code>chave_estrangeira_atividades_oportunidades_oportunidade_id</code> | <code>public.atividades_oportunidades(oportunidade_id)</code> | <code>public.oportunidades(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 33 | <code>chave_estrangeira_categorias_mover_regras_transicao_regr_96fb61</code> | <code>public.categorias_mover_regras_transicao(regra_transicao_id)</code> | <code>public.regras_transicao_etapas(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>CASCADE</code> |
| 34 | <code>chave_estrangeira_condicoes_anuais_matriz_core_linha_core_id</code> | <code>public.condicoes_anuais_matriz_core(linha_core_id)</code> | <code>public.linhas_matriz_core(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>CASCADE</code> |
| 35 | <code>chave_estrangeira_condicoes_anuais_produtos_simulacoes_p_10777a</code> | <code>public.condicoes_anuais_produtos_simulacoes(produto_serie_id)</code> | <code>public.produtos_series_simulacoes(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>CASCADE</code> |
| 36 | <code>chave_estrangeira_condicoes_comerciais_produtos_produto_id</code> | <code>public.condicoes_comerciais_produtos(produto_id)</code> | <code>public.produtos(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 37 | <code>chave_estrangeira_condicoes_comerciais_produtos_versao_p_b7cd37</code> | <code>public.condicoes_comerciais_produtos(versao_parametros_id)</code> | <code>public.versoes_parametros_comerciais(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 38 | <code>chave_estrangeira_configuracoes_ecommerce_simulacoes_ser_fd6c32</code> | <code>public.configuracoes_ecommerce_simulacoes(serie_simulacao_id)</code> | <code>public.series_ensino_simulacoes(id)</code> | 1:1 | obrigatória | <code>NO ACTION</code> | <code>CASCADE</code> |
| 39 | <code>chave_estrangeira_consultores_atualizado_por</code> | <code>public.consultores(atualizado_por)</code> | <code>public.perfis_usuarios(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 40 | <code>chave_estrangeira_consultores_criado_por</code> | <code>public.consultores(criado_por)</code> | <code>public.perfis_usuarios(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 41 | <code>chave_estrangeira_consultores_diretor_id</code> | <code>public.consultores(diretor_id)</code> | <code>public.consultores(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 42 | <code>chave_estrangeira_consultores_gerente_id</code> | <code>public.consultores(gerente_id)</code> | <code>public.consultores(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 43 | <code>chave_estrangeira_consultores_perfil_usuario_id</code> | <code>public.consultores(perfil_usuario_id)</code> | <code>public.perfis_usuarios(id)</code> | 1:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 44 | <code>chave_estrangeira_contatos_atualizado_por</code> | <code>public.contatos(atualizado_por)</code> | <code>public.perfis_usuarios(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 45 | <code>chave_estrangeira_contatos_criado_por</code> | <code>public.contatos(criado_por)</code> | <code>public.perfis_usuarios(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 46 | <code>chave_estrangeira_contextos_oportunidades_atualizado_por</code> | <code>public.contextos_oportunidades(atualizado_por)</code> | <code>public.perfis_usuarios(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 47 | <code>chave_estrangeira_contextos_oportunidades_criado_por</code> | <code>public.contextos_oportunidades(criado_por)</code> | <code>public.perfis_usuarios(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 48 | <code>chave_estrangeira_contextos_oportunidades_oportunidade_id</code> | <code>public.contextos_oportunidades(oportunidade_id)</code> | <code>public.oportunidades(id)</code> | 1:1 | obrigatória | <code>NO ACTION</code> | <code>CASCADE</code> |
| 49 | <code>chave_estrangeira_contratos_atualizado_por</code> | <code>public.contratos(atualizado_por)</code> | <code>public.perfis_usuarios(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 50 | <code>chave_estrangeira_contratos_contato_signatario_id</code> | <code>public.contratos(contato_signatario_id)</code> | <code>public.contatos(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 51 | <code>chave_estrangeira_contratos_criado_por</code> | <code>public.contratos(criado_por)</code> | <code>public.perfis_usuarios(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 52 | <code>chave_estrangeira_contratos_escola_id</code> | <code>public.contratos(escola_id)</code> | <code>public.escolas(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 53 | <code>chave_estrangeira_contratos_oportunidade_id</code> | <code>public.contratos(oportunidade_id)</code> | <code>public.oportunidades(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 54 | <code>chave_estrangeira_documentos_criado_por</code> | <code>public.documentos(criado_por)</code> | <code>public.perfis_usuarios(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 55 | <code>chave_estrangeira_documentos_contratos_contrato_id</code> | <code>public.documentos_contratos(contrato_id)</code> | <code>public.contratos(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>CASCADE</code> |
| 56 | <code>chave_estrangeira_documentos_contratos_documento_id</code> | <code>public.documentos_contratos(documento_id)</code> | <code>public.documentos(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 57 | <code>chave_estrangeira_documentos_propostas_documento_id</code> | <code>public.documentos_propostas(documento_id)</code> | <code>public.documentos(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 58 | <code>chave_estrangeira_documentos_propostas_proposta_id</code> | <code>public.documentos_propostas(proposta_id)</code> | <code>public.propostas(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>CASCADE</code> |
| 59 | <code>chave_estrangeira_enderecos_escolas_atualizado_por</code> | <code>public.enderecos_escolas(atualizado_por)</code> | <code>public.perfis_usuarios(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 60 | <code>chave_estrangeira_enderecos_escolas_criado_por</code> | <code>public.enderecos_escolas(criado_por)</code> | <code>public.perfis_usuarios(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 61 | <code>chave_estrangeira_enderecos_escolas_escola_id</code> | <code>public.enderecos_escolas(escola_id)</code> | <code>public.escolas(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 62 | <code>chave_estrangeira_escolas_atualizado_por</code> | <code>public.escolas(atualizado_por)</code> | <code>public.perfis_usuarios(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 63 | <code>chave_estrangeira_escolas_criado_por</code> | <code>public.escolas(criado_por)</code> | <code>public.perfis_usuarios(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 64 | <code>chave_estrangeira_etapas_funis_atualizado_por</code> | <code>public.etapas_funis(atualizado_por)</code> | <code>public.perfis_usuarios(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 65 | <code>chave_estrangeira_etapas_funis_criado_por</code> | <code>public.etapas_funis(criado_por)</code> | <code>public.perfis_usuarios(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 66 | <code>chave_estrangeira_etapas_funis_funil_comercial_id</code> | <code>public.etapas_funis(funil_comercial_id)</code> | <code>public.funis_comerciais(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 67 | <code>chave_estrangeira_funis_comerciais_atualizado_por</code> | <code>public.funis_comerciais(atualizado_por)</code> | <code>public.perfis_usuarios(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 68 | <code>chave_estrangeira_funis_comerciais_criado_por</code> | <code>public.funis_comerciais(criado_por)</code> | <code>public.perfis_usuarios(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 69 | <code>chave_estrangeira_historico_aprovacoes_codigo_papel_autor</code> | <code>public.historico_aprovacoes(codigo_papel_autor)</code> | <code>public.papeis_acesso(codigo)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 70 | <code>chave_estrangeira_historico_aprovacoes_perfil_autor_id</code> | <code>public.historico_aprovacoes(perfil_autor_id)</code> | <code>public.perfis_usuarios(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 71 | <code>chave_estrangeira_historico_aprovacoes_solicitacao_aprovacao_id</code> | <code>public.historico_aprovacoes(solicitacao_aprovacao_id)</code> | <code>public.solicitacoes_aprovacao(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 72 | <code>chave_estrangeira_historico_etapas_oportunidades_alterado_por</code> | <code>public.historico_etapas_oportunidades(alterado_por)</code> | <code>public.perfis_usuarios(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 73 | <code>chave_estrangeira_historico_etapas_oportunidades_etapa_d_14d9ce</code> | <code>public.historico_etapas_oportunidades(etapa_destino_id)</code> | <code>public.etapas_funis(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 74 | <code>chave_estrangeira_historico_etapas_oportunidades_etapa_o_f074e2</code> | <code>public.historico_etapas_oportunidades(etapa_origem_id)</code> | <code>public.etapas_funis(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 75 | <code>chave_estrangeira_historico_etapas_oportunidades_oportun_948102</code> | <code>public.historico_etapas_oportunidades(oportunidade_id)</code> | <code>public.oportunidades(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 76 | <code>chave_estrangeira_historico_matriculas_escolas_criado_por</code> | <code>public.historico_matriculas_escolas(criado_por)</code> | <code>public.perfis_usuarios(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 77 | <code>chave_estrangeira_historico_matriculas_escolas_escola_id</code> | <code>public.historico_matriculas_escolas(escola_id)</code> | <code>public.escolas(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 78 | <code>chave_estrangeira_historico_matriculas_escolas_segmento__1c19c7</code> | <code>public.historico_matriculas_escolas(segmento_ensino_id)</code> | <code>public.segmentos_ensino(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 79 | <code>chave_estrangeira_historico_situacoes_contratos_alterado_por</code> | <code>public.historico_situacoes_contratos(alterado_por)</code> | <code>public.perfis_usuarios(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 80 | <code>chave_estrangeira_historico_situacoes_contratos_contrato_id</code> | <code>public.historico_situacoes_contratos(contrato_id)</code> | <code>public.contratos(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 81 | <code>chave_estrangeira_historico_situacoes_propostas_alterado_por</code> | <code>public.historico_situacoes_propostas(alterado_por)</code> | <code>public.perfis_usuarios(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 82 | <code>chave_estrangeira_historico_situacoes_propostas_proposta_id</code> | <code>public.historico_situacoes_propostas(proposta_id)</code> | <code>public.propostas(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 83 | <code>chave_estrangeira_itens_bonificacao_simulacoes_serie_sim_073c37</code> | <code>public.itens_bonificacao_simulacoes(serie_simulacao_id)</code> | <code>public.series_ensino_simulacoes(id)</code> | 1:1 | obrigatória | <code>NO ACTION</code> | <code>CASCADE</code> |
| 84 | <code>chave_estrangeira_itens_contratos_contrato_id</code> | <code>public.itens_contratos(contrato_id)</code> | <code>public.contratos(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>CASCADE</code> |
| 85 | <code>chave_estrangeira_itens_contratos_produto_id</code> | <code>public.itens_contratos(produto_id)</code> | <code>public.produtos(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 86 | <code>chave_estrangeira_itens_propostas_produto_id</code> | <code>public.itens_propostas(produto_id)</code> | <code>public.produtos(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 87 | <code>chave_estrangeira_itens_propostas_proposta_id</code> | <code>public.itens_propostas(proposta_id)</code> | <code>public.propostas(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>CASCADE</code> |
| 88 | <code>chave_estrangeira_linhas_matriz_core_copiado_de_id</code> | <code>public.linhas_matriz_core(copiado_de_id)</code> | <code>public.linhas_matriz_core(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 89 | <code>chave_estrangeira_linhas_matriz_core_produto_core_id</code> | <code>public.linhas_matriz_core(produto_core_id)</code> | <code>public.produtos(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 90 | <code>chave_estrangeira_linhas_matriz_core_segmento_ensino_id</code> | <code>public.linhas_matriz_core(segmento_ensino_id)</code> | <code>public.segmentos_ensino(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 91 | <code>chave_estrangeira_linhas_matriz_core_versao_matriz_id</code> | <code>public.linhas_matriz_core(versao_matriz_id)</code> | <code>public.versoes_matriz_core(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>CASCADE</code> |
| 92 | <code>chave_estrangeira_mantenedoras_atualizado_por</code> | <code>public.mantenedoras(atualizado_por)</code> | <code>public.perfis_usuarios(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 93 | <code>chave_estrangeira_mantenedoras_criado_por</code> | <code>public.mantenedoras(criado_por)</code> | <code>public.perfis_usuarios(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 94 | <code>chave_estrangeira_mantenedoras_rede_ensino_id</code> | <code>public.mantenedoras(rede_ensino_id)</code> | <code>public.redes_ensino(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 95 | <code>chave_estrangeira_notas_oportunidades_atualizado_por</code> | <code>public.notas_oportunidades(atualizado_por)</code> | <code>public.perfis_usuarios(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 96 | <code>chave_estrangeira_notas_oportunidades_copiado_de_id</code> | <code>public.notas_oportunidades(copiado_de_id)</code> | <code>public.notas_oportunidades(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 97 | <code>chave_estrangeira_notas_oportunidades_criado_por</code> | <code>public.notas_oportunidades(criado_por)</code> | <code>public.perfis_usuarios(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 98 | <code>chave_estrangeira_notas_oportunidades_oportunidade_id</code> | <code>public.notas_oportunidades(oportunidade_id)</code> | <code>public.oportunidades(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 99 | <code>chave_estrangeira_oportunidades_atualizado_por</code> | <code>public.oportunidades(atualizado_por)</code> | <code>public.perfis_usuarios(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 100 | <code>chave_estrangeira_oportunidades_consultor_responsavel_id</code> | <code>public.oportunidades(consultor_responsavel_id)</code> | <code>public.consultores(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 101 | <code>chave_estrangeira_oportunidades_copiado_de_id</code> | <code>public.oportunidades(copiado_de_id)</code> | <code>public.oportunidades(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>RESTRICT</code> |
| 102 | <code>chave_estrangeira_oportunidades_criado_por</code> | <code>public.oportunidades(criado_por)</code> | <code>public.perfis_usuarios(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 103 | <code>chave_estrangeira_oportunidades_escola_id</code> | <code>public.oportunidades(escola_id)</code> | <code>public.escolas(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 104 | <code>chave_estrangeira_oportunidades_etapa_funil_id_funil_com_e42668</code> | <code>public.oportunidades(etapa_funil_id, funil_comercial_id)</code> | <code>public.etapas_funis(id, funil_comercial_id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 105 | <code>chave_estrangeira_oportunidades_funil_comercial_id</code> | <code>public.oportunidades(funil_comercial_id)</code> | <code>public.funis_comerciais(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 106 | <code>chave_estrangeira_oportunidades_oportunidade_origem_id</code> | <code>public.oportunidades(oportunidade_origem_id)</code> | <code>public.oportunidades(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>RESTRICT</code> |
| 107 | <code>chave_estrangeira_perfis_comerciais_escolas_atualizado_por</code> | <code>public.perfis_comerciais_escolas(atualizado_por)</code> | <code>public.perfis_usuarios(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 108 | <code>chave_estrangeira_perfis_comerciais_escolas_criado_por</code> | <code>public.perfis_comerciais_escolas(criado_por)</code> | <code>public.perfis_usuarios(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 109 | <code>chave_estrangeira_perfis_comerciais_escolas_escola_id</code> | <code>public.perfis_comerciais_escolas(escola_id)</code> | <code>public.escolas(id)</code> | 1:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 110 | <code>chave_estrangeira_perfis_usuarios_atualizado_por</code> | <code>public.perfis_usuarios(atualizado_por)</code> | <code>public.perfis_usuarios(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 111 | <code>chave_estrangeira_perfis_usuarios_criado_por</code> | <code>public.perfis_usuarios(criado_por)</code> | <code>public.perfis_usuarios(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 112 | <code>chave_estrangeira_perfis_usuarios_id</code> | <code>public.perfis_usuarios(id)</code> | <code>auth.users(id)</code> | 1:1 | obrigatória | <code>NO ACTION</code> | <code>CASCADE</code> |
| 113 | <code>chave_estrangeira_perguntas_mover_versao_questionario_id</code> | <code>public.perguntas_mover(versao_questionario_id)</code> | <code>public.versoes_questionarios_mover(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 114 | <code>chave_estrangeira_produtos_atualizado_por</code> | <code>public.produtos(atualizado_por)</code> | <code>public.perfis_usuarios(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 115 | <code>chave_estrangeira_produtos_criado_por</code> | <code>public.produtos(criado_por)</code> | <code>public.perfis_usuarios(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 116 | <code>chave_estrangeira_produtos_series_simulacoes_copiado_de_id</code> | <code>public.produtos_series_simulacoes(copiado_de_id)</code> | <code>public.produtos_series_simulacoes(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 117 | <code>chave_estrangeira_produtos_series_simulacoes_produto_id</code> | <code>public.produtos_series_simulacoes(produto_id)</code> | <code>public.produtos(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 118 | <code>chave_estrangeira_produtos_series_simulacoes_serie_simulacao_id</code> | <code>public.produtos_series_simulacoes(serie_simulacao_id)</code> | <code>public.series_ensino_simulacoes(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>CASCADE</code> |
| 119 | <code>chave_estrangeira_propostas_atualizado_por</code> | <code>public.propostas(atualizado_por)</code> | <code>public.perfis_usuarios(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 120 | <code>chave_estrangeira_propostas_copiado_de_id</code> | <code>public.propostas(copiado_de_id)</code> | <code>public.propostas(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 121 | <code>chave_estrangeira_propostas_criado_por</code> | <code>public.propostas(criado_por)</code> | <code>public.perfis_usuarios(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 122 | <code>chave_estrangeira_propostas_oportunidade_id</code> | <code>public.propostas(oportunidade_id)</code> | <code>public.oportunidades(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 123 | <code>chave_estrangeira_propostas_revisao_simulacao_id</code> | <code>public.propostas(revisao_simulacao_id)</code> | <code>public.revisoes_simulacoes(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 124 | <code>chave_estrangeira_redes_ensino_atualizado_por</code> | <code>public.redes_ensino(atualizado_por)</code> | <code>public.perfis_usuarios(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 125 | <code>chave_estrangeira_redes_ensino_criado_por</code> | <code>public.redes_ensino(criado_por)</code> | <code>public.perfis_usuarios(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 126 | <code>chave_estrangeira_regioes_comerciais_atualizado_por</code> | <code>public.regioes_comerciais(atualizado_por)</code> | <code>public.perfis_usuarios(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 127 | <code>chave_estrangeira_regioes_comerciais_criado_por</code> | <code>public.regioes_comerciais(criado_por)</code> | <code>public.perfis_usuarios(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 128 | <code>chave_estrangeira_regras_transicao_etapas_criado_por</code> | <code>public.regras_transicao_etapas(criado_por)</code> | <code>public.perfis_usuarios(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 129 | <code>chave_estrangeira_regras_transicao_etapas_etapa_destino__0898d0</code> | <code>public.regras_transicao_etapas(etapa_destino_id, funil_comercial_id)</code> | <code>public.etapas_funis(id, funil_comercial_id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 130 | <code>chave_estrangeira_regras_transicao_etapas_etapa_origem_i_7ddad2</code> | <code>public.regras_transicao_etapas(etapa_origem_id, funil_comercial_id)</code> | <code>public.etapas_funis(id, funil_comercial_id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 131 | <code>chave_estrangeira_regras_transicao_etapas_funil_comercial_id</code> | <code>public.regras_transicao_etapas(funil_comercial_id)</code> | <code>public.funis_comerciais(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 132 | <code>chave_estrangeira_respostas_mover_atualizado_por</code> | <code>public.respostas_mover(atualizado_por)</code> | <code>public.perfis_usuarios(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 133 | <code>chave_estrangeira_respostas_mover_copiado_de_id</code> | <code>public.respostas_mover(copiado_de_id)</code> | <code>public.respostas_mover(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 134 | <code>chave_estrangeira_respostas_mover_criado_por</code> | <code>public.respostas_mover(criado_por)</code> | <code>public.perfis_usuarios(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 135 | <code>chave_estrangeira_respostas_mover_oportunidade_id</code> | <code>public.respostas_mover(oportunidade_id)</code> | <code>public.oportunidades(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 136 | <code>chave_estrangeira_respostas_mover_pergunta_id</code> | <code>public.respostas_mover(pergunta_id)</code> | <code>public.perguntas_mover(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 137 | <code>chave_estrangeira_resultados_anuais_simulacoes_revisao_s_b8ab24</code> | <code>public.resultados_anuais_simulacoes(revisao_simulacao_id)</code> | <code>public.revisoes_simulacoes(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>CASCADE</code> |
| 138 | <code>chave_estrangeira_revisoes_simulacoes_codigo_papel_necessario</code> | <code>public.revisoes_simulacoes(codigo_papel_necessario)</code> | <code>public.papeis_acesso(codigo)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 139 | <code>chave_estrangeira_revisoes_simulacoes_copiado_de_id</code> | <code>public.revisoes_simulacoes(copiado_de_id)</code> | <code>public.revisoes_simulacoes(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 140 | <code>chave_estrangeira_revisoes_simulacoes_criado_por</code> | <code>public.revisoes_simulacoes(criado_por)</code> | <code>public.perfis_usuarios(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 141 | <code>chave_estrangeira_revisoes_simulacoes_escola_id</code> | <code>public.revisoes_simulacoes(escola_id)</code> | <code>public.escolas(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 142 | <code>chave_estrangeira_revisoes_simulacoes_simulacao_id</code> | <code>public.revisoes_simulacoes(simulacao_id)</code> | <code>public.simulacoes(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 143 | <code>chave_estrangeira_revisoes_simulacoes_versao_parametros_id</code> | <code>public.revisoes_simulacoes(versao_parametros_id)</code> | <code>public.versoes_parametros_comerciais(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 144 | <code>chave_estrangeira_segmentos_elegiveis_produtos_criado_por</code> | <code>public.segmentos_elegiveis_produtos(criado_por)</code> | <code>public.perfis_usuarios(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 145 | <code>chave_estrangeira_segmentos_elegiveis_produtos_produto_id</code> | <code>public.segmentos_elegiveis_produtos(produto_id)</code> | <code>public.produtos(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 146 | <code>chave_estrangeira_segmentos_elegiveis_produtos_segmento__44107f</code> | <code>public.segmentos_elegiveis_produtos(segmento_ensino_id)</code> | <code>public.segmentos_ensino(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 147 | <code>chave_estrangeira_series_ensino_simulacoes_copiado_de_id</code> | <code>public.series_ensino_simulacoes(copiado_de_id)</code> | <code>public.series_ensino_simulacoes(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 148 | <code>chave_estrangeira_series_ensino_simulacoes_revisao_simulacao_id</code> | <code>public.series_ensino_simulacoes(revisao_simulacao_id)</code> | <code>public.revisoes_simulacoes(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>CASCADE</code> |
| 149 | <code>chave_estrangeira_series_ensino_simulacoes_segmento_ensino_id</code> | <code>public.series_ensino_simulacoes(segmento_ensino_id)</code> | <code>public.segmentos_ensino(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 150 | <code>chave_estrangeira_simulacoes_atualizado_por</code> | <code>public.simulacoes(atualizado_por)</code> | <code>public.perfis_usuarios(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 151 | <code>chave_estrangeira_simulacoes_copiado_de_id</code> | <code>public.simulacoes(copiado_de_id)</code> | <code>public.simulacoes(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 152 | <code>chave_estrangeira_simulacoes_criado_por</code> | <code>public.simulacoes(criado_por)</code> | <code>public.perfis_usuarios(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 153 | <code>chave_estrangeira_simulacoes_oportunidade_id</code> | <code>public.simulacoes(oportunidade_id)</code> | <code>public.oportunidades(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 154 | <code>chave_estrangeira_solicitacoes_aprovacao_atualizado_por</code> | <code>public.solicitacoes_aprovacao(atualizado_por)</code> | <code>public.perfis_usuarios(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 155 | <code>chave_estrangeira_solicitacoes_aprovacao_codigo_papel_ne_8d3aaa</code> | <code>public.solicitacoes_aprovacao(codigo_papel_necessario)</code> | <code>public.papeis_acesso(codigo)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 156 | <code>chave_estrangeira_solicitacoes_aprovacao_codigo_papel_so_464ead</code> | <code>public.solicitacoes_aprovacao(codigo_papel_solicitante)</code> | <code>public.papeis_acesso(codigo)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 157 | <code>chave_estrangeira_solicitacoes_aprovacao_copiado_de_id</code> | <code>public.solicitacoes_aprovacao(copiado_de_id)</code> | <code>public.solicitacoes_aprovacao(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 158 | <code>chave_estrangeira_solicitacoes_aprovacao_decidido_por</code> | <code>public.solicitacoes_aprovacao(decidido_por)</code> | <code>public.perfis_usuarios(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 159 | <code>chave_estrangeira_solicitacoes_aprovacao_oportunidade_id</code> | <code>public.solicitacoes_aprovacao(oportunidade_id)</code> | <code>public.oportunidades(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 160 | <code>chave_estrangeira_solicitacoes_aprovacao_revisao_simulacao_id</code> | <code>public.solicitacoes_aprovacao(revisao_simulacao_id)</code> | <code>public.revisoes_simulacoes(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 161 | <code>chave_estrangeira_solicitacoes_aprovacao_solicitado_por</code> | <code>public.solicitacoes_aprovacao(solicitado_por)</code> | <code>public.perfis_usuarios(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 162 | <code>chave_estrangeira_territorios_comerciais_atualizado_por</code> | <code>public.territorios_comerciais(atualizado_por)</code> | <code>public.perfis_usuarios(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 163 | <code>chave_estrangeira_territorios_comerciais_criado_por</code> | <code>public.territorios_comerciais(criado_por)</code> | <code>public.perfis_usuarios(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 164 | <code>chave_estrangeira_territorios_comerciais_regiao_comercial_id</code> | <code>public.territorios_comerciais(regiao_comercial_id)</code> | <code>public.regioes_comerciais(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 165 | <code>chave_estrangeira_territorios_comerciais_vertical_negocio_id</code> | <code>public.territorios_comerciais(vertical_negocio_id)</code> | <code>public.verticais_negocio(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 166 | <code>chave_estrangeira_versoes_matriz_core_copiado_de_id</code> | <code>public.versoes_matriz_core(copiado_de_id)</code> | <code>public.versoes_matriz_core(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 167 | <code>chave_estrangeira_versoes_matriz_core_criado_por</code> | <code>public.versoes_matriz_core(criado_por)</code> | <code>public.perfis_usuarios(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 168 | <code>chave_estrangeira_versoes_matriz_core_oportunidade_id</code> | <code>public.versoes_matriz_core(oportunidade_id)</code> | <code>public.oportunidades(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 169 | <code>chave_estrangeira_versoes_matriz_core_revisao_simulacao__63cf88</code> | <code>public.versoes_matriz_core(revisao_simulacao_origem_id)</code> | <code>public.revisoes_simulacoes(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 170 | <code>chave_estrangeira_versoes_parametros_comerciais_criado_por</code> | <code>public.versoes_parametros_comerciais(criado_por)</code> | <code>public.perfis_usuarios(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 171 | <code>chave_estrangeira_versoes_questionarios_mover_criado_por</code> | <code>public.versoes_questionarios_mover(criado_por)</code> | <code>public.perfis_usuarios(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 172 | <code>chave_estrangeira_vinculos_comerciais_escolas_consultor_id</code> | <code>public.vinculos_comerciais_escolas(consultor_id)</code> | <code>public.consultores(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 173 | <code>chave_estrangeira_vinculos_comerciais_escolas_criado_por</code> | <code>public.vinculos_comerciais_escolas(criado_por)</code> | <code>public.perfis_usuarios(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 174 | <code>chave_estrangeira_vinculos_comerciais_escolas_escola_id</code> | <code>public.vinculos_comerciais_escolas(escola_id)</code> | <code>public.escolas(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 175 | <code>chave_estrangeira_vinculos_comerciais_escolas_territorio_e02c7e</code> | <code>public.vinculos_comerciais_escolas(territorio_comercial_id)</code> | <code>public.territorios_comerciais(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 176 | <code>chave_estrangeira_vinculos_consultores_territorios_atrib_0239a5</code> | <code>public.vinculos_consultores_territorios(atribuido_por)</code> | <code>public.perfis_usuarios(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 177 | <code>chave_estrangeira_vinculos_consultores_territorios_consultor_id</code> | <code>public.vinculos_consultores_territorios(consultor_id)</code> | <code>public.consultores(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 178 | <code>chave_estrangeira_vinculos_consultores_territorios_terri_086def</code> | <code>public.vinculos_consultores_territorios(territorio_comercial_id)</code> | <code>public.territorios_comerciais(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 179 | <code>chave_estrangeira_vinculos_escolas_contatos_contato_id</code> | <code>public.vinculos_escolas_contatos(contato_id)</code> | <code>public.contatos(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 180 | <code>chave_estrangeira_vinculos_escolas_contatos_criado_por</code> | <code>public.vinculos_escolas_contatos(criado_por)</code> | <code>public.perfis_usuarios(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 181 | <code>chave_estrangeira_vinculos_escolas_contatos_escola_id</code> | <code>public.vinculos_escolas_contatos(escola_id)</code> | <code>public.escolas(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 182 | <code>chave_estrangeira_vinculos_oportunidades_contatos_contato_id</code> | <code>public.vinculos_oportunidades_contatos(contato_id)</code> | <code>public.contatos(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 183 | <code>chave_estrangeira_vinculos_oportunidades_contatos_copiado_de_id</code> | <code>public.vinculos_oportunidades_contatos(copiado_de_id)</code> | <code>public.vinculos_oportunidades_contatos(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 184 | <code>chave_estrangeira_vinculos_oportunidades_contatos_criado_por</code> | <code>public.vinculos_oportunidades_contatos(criado_por)</code> | <code>public.perfis_usuarios(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 185 | <code>chave_estrangeira_vinculos_oportunidades_contatos_oportu_7e5619</code> | <code>public.vinculos_oportunidades_contatos(oportunidade_id)</code> | <code>public.oportunidades(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>CASCADE</code> |
| 186 | <code>chave_estrangeira_vinculos_organizacionais_escolas_criado_por</code> | <code>public.vinculos_organizacionais_escolas(criado_por)</code> | <code>public.perfis_usuarios(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 187 | <code>chave_estrangeira_vinculos_organizacionais_escolas_escola_id</code> | <code>public.vinculos_organizacionais_escolas(escola_id)</code> | <code>public.escolas(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 188 | <code>chave_estrangeira_vinculos_organizacionais_escolas_mante_ff74ed</code> | <code>public.vinculos_organizacionais_escolas(mantenedora_id)</code> | <code>public.mantenedoras(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 189 | <code>chave_estrangeira_vinculos_organizacionais_escolas_rede__8843a1</code> | <code>public.vinculos_organizacionais_escolas(rede_ensino_id)</code> | <code>public.redes_ensino(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 190 | <code>chave_estrangeira_vinculos_perfis_papeis_atribuido_por</code> | <code>public.vinculos_perfis_papeis(atribuido_por)</code> | <code>public.perfis_usuarios(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>SET NULL</code> |
| 191 | <code>chave_estrangeira_vinculos_perfis_papeis_codigo_papel_acesso</code> | <code>public.vinculos_perfis_papeis(codigo_papel_acesso)</code> | <code>public.papeis_acesso(codigo)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 192 | <code>chave_estrangeira_vinculos_perfis_papeis_perfil_usuario_id</code> | <code>public.vinculos_perfis_papeis(perfil_usuario_id)</code> | <code>public.perfis_usuarios(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>CASCADE</code> |
| 193 | <code>objects_bucketId_fkey</code> | <code>storage.objects(bucket_id)</code> | <code>storage.buckets(id)</code> | N:1 | opcional | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 194 | <code>s3_multipart_uploads_bucket_id_fkey</code> | <code>storage.s3_multipart_uploads(bucket_id)</code> | <code>storage.buckets(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 195 | <code>s3_multipart_uploads_parts_bucket_id_fkey</code> | <code>storage.s3_multipart_uploads_parts(bucket_id)</code> | <code>storage.buckets(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |
| 196 | <code>s3_multipart_uploads_parts_upload_id_fkey</code> | <code>storage.s3_multipart_uploads_parts(upload_id)</code> | <code>storage.s3_multipart_uploads(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>CASCADE</code> |
| 197 | <code>vector_indexes_bucket_id_fkey</code> | <code>storage.vector_indexes(bucket_id)</code> | <code>storage.buckets_vectors(id)</code> | N:1 | obrigatória | <code>NO ACTION</code> | <code>NO ACTION</code> |

### 8.1 Tabelas associativas muitos-para-muitos

- <code>auth.oauth_consents</code>: conecta <code>auth.oauth_clients</code> e <code>auth.users</code> por <code>oauth_consents_user_client_unique</code>.
- <code>public.alcadas_aprovacao</code>: conecta <code>public.papeis_acesso</code> e <code>public.versoes_parametros_comerciais</code> por <code>chave_primaria_alcadas_aprovacao</code>.
- <code>public.condicoes_comerciais_produtos</code>: conecta <code>public.produtos</code> e <code>public.versoes_parametros_comerciais</code> por <code>chave_primaria_condicoes_comerciais_produtos</code>.
- <code>public.documentos_contratos</code>: conecta <code>public.contratos</code> e <code>public.documentos</code> por <code>chave_primaria_documentos_contratos</code>.
- <code>public.documentos_propostas</code>: conecta <code>public.documentos</code> e <code>public.propostas</code> por <code>chave_primaria_documentos_propostas</code>.
- <code>public.linhas_matriz_core</code>: conecta <code>public.segmentos_ensino</code> e <code>public.versoes_matriz_core</code> por <code>chave_unica_linhas_matriz_core_versao_matriz_id_segmento_caff43</code>.
- <code>public.produtos_series_simulacoes</code>: conecta <code>public.produtos</code> e <code>public.series_ensino_simulacoes</code> por <code>chave_unica_produtos_series_simulacoes_serie_simulacao_i_8de037</code>.
- <code>public.regras_transicao_etapas</code>: conecta <code>public.etapas_funis</code> e <code>public.etapas_funis</code> e <code>public.funis_comerciais</code> por <code>chave_unica_regras_transicao_etapas_funil_comercial_id_e_b9bbdc</code>.
- <code>public.respostas_mover</code>: conecta <code>public.oportunidades</code> e <code>public.perguntas_mover</code> por <code>chave_unica_respostas_mover_oportunidade_id_pergunta_id</code>.
- <code>public.segmentos_elegiveis_produtos</code>: conecta <code>public.produtos</code> e <code>public.segmentos_ensino</code> por <code>chave_primaria_segmentos_elegiveis_produtos</code>.
- <code>public.series_ensino_simulacoes</code>: conecta <code>public.revisoes_simulacoes</code> e <code>public.segmentos_ensino</code> por <code>chave_unica_series_ensino_simulacoes_revisao_simulacao_i_fa21e5</code>.
- <code>public.vinculos_oportunidades_contatos</code>: conecta <code>public.contatos</code> e <code>public.oportunidades</code> por <code>chave_unica_vinculos_oportunidades_contatos_oportunidade_df5bcc</code>.

### 8.2 Tabelas sem relacionamento físico

Estas 14 tabelas não possuem FK de entrada nem de saída. Isso não significa ausência de dependência lógica.

- <code>auditoria.alteracoes_registros</code>: A associação ocorre por regras do serviço, identificadores ou payloads; o PostgreSQL não impõe FK física.
- <code>auth.audit_log_entries</code>: Eventos são correlacionados por payload e identificadores registrados pelo Auth, sem FK física.
- <code>auth.custom_oauth_providers</code>: A associação ocorre por regras do serviço, identificadores ou payloads; o PostgreSQL não impõe FK física.
- <code>auth.instances</code>: Contextualiza a instância do Auth, mas o serviço não exige FK física nas versões atuais.
- <code>auth.oauth_client_states</code>: A associação ocorre por regras do serviço, identificadores ou payloads; o PostgreSQL não impõe FK física.
- <code>auth.schema_migrations</code>: Relacionamento lógico pela ordem/versão das migrations; não participa do modelo de negócio.
- <code>realtime.messages</code>: Mensagens são roteadas por tópico, extensão e metadados, sem FK para tabelas do CRM.
- <code>realtime.schema_migrations</code>: Relacionamento lógico pela ordem/versão das migrations; não participa do modelo de negócio.
- <code>realtime.subscription</code>: A associação ocorre por regras do serviço, identificadores ou payloads; o PostgreSQL não impõe FK física.
- <code>storage.buckets_analytics</code>: A associação ocorre por regras do serviço, identificadores ou payloads; o PostgreSQL não impõe FK física.
- <code>storage.migrations</code>: Relacionamento lógico pela ordem/versão das migrations; não participa do modelo de negócio.
- <code>supabase_migrations.schema_migrations</code>: Relacionamento lógico pela ordem/versão das migrations; não participa do modelo de negócio.
- <code>supabase_migrations.seed_files</code>: Relacionamento lógico com arquivos de seed e histórico de migrations do CLI.
- <code>vault.secrets</code>: Consumida pelas funções do Vault e por integrações autorizadas; não deve ter FK para dados do CRM.

## 9. Views

<a id="view-extensions-pg_stat_statements"></a>
### <code>extensions.pg_stat_statements</code>

- **Dono:** <code>postgres</code>.
- **Tipo:** view.
- **Segurança/opções:** <code>padrão do PostgreSQL</code>.
- **Finalidade:** Estatísticas agregadas de execução de SQL mantidas pela extensão pg_stat_statements.
- **Consumidores:** Diagnóstico de desempenho por administradores.
- **Dependências:** nenhuma dependência relacional identificada.

| Coluna | Tipo | Significado |
|---|---|---|
| <code>userid</code> | <code>oid</code> | Userid |
| <code>dbid</code> | <code>oid</code> | Dbid |
| <code>toplevel</code> | <code>boolean</code> | Toplevel |
| <code>queryid</code> | <code>bigint</code> | Queryid |
| <code>query</code> | <code>text</code> | Query |
| <code>plans</code> | <code>bigint</code> | Plans |
| <code>total_plan_time</code> | <code>double precision</code> | Total plan time |
| <code>min_plan_time</code> | <code>double precision</code> | Min plan time |
| <code>max_plan_time</code> | <code>double precision</code> | Max plan time |
| <code>mean_plan_time</code> | <code>double precision</code> | Mean plan time |
| <code>stddev_plan_time</code> | <code>double precision</code> | Stddev plan time |
| <code>calls</code> | <code>bigint</code> | Calls |
| <code>total_exec_time</code> | <code>double precision</code> | Total exec time |
| <code>min_exec_time</code> | <code>double precision</code> | Min exec time |
| <code>max_exec_time</code> | <code>double precision</code> | Max exec time |
| <code>mean_exec_time</code> | <code>double precision</code> | Mean exec time |
| <code>stddev_exec_time</code> | <code>double precision</code> | Stddev exec time |
| <code>rows</code> | <code>bigint</code> | Rows |
| <code>shared_blks_hit</code> | <code>bigint</code> | Shared blks hit |
| <code>shared_blks_read</code> | <code>bigint</code> | Shared blks read |
| <code>shared_blks_dirtied</code> | <code>bigint</code> | Shared blks dirtied |
| <code>shared_blks_written</code> | <code>bigint</code> | Shared blks written |
| <code>local_blks_hit</code> | <code>bigint</code> | Local blks hit |
| <code>local_blks_read</code> | <code>bigint</code> | Local blks read |
| <code>local_blks_dirtied</code> | <code>bigint</code> | Local blks dirtied |
| <code>local_blks_written</code> | <code>bigint</code> | Local blks written |
| <code>temp_blks_read</code> | <code>bigint</code> | Temp blks read |
| <code>temp_blks_written</code> | <code>bigint</code> | Temp blks written |
| <code>shared_blk_read_time</code> | <code>double precision</code> | Shared blk read time |
| <code>shared_blk_write_time</code> | <code>double precision</code> | Shared blk write time |
| <code>local_blk_read_time</code> | <code>double precision</code> | Local blk read time |
| <code>local_blk_write_time</code> | <code>double precision</code> | Local blk write time |
| <code>temp_blk_read_time</code> | <code>double precision</code> | Temp blk read time |
| <code>temp_blk_write_time</code> | <code>double precision</code> | Temp blk write time |
| <code>wal_records</code> | <code>bigint</code> | Wal records |
| <code>wal_fpi</code> | <code>bigint</code> | Wal fpi |
| <code>wal_bytes</code> | <code>numeric</code> | Wal bytes |
| <code>jit_functions</code> | <code>bigint</code> | Jit functions |
| <code>jit_generation_time</code> | <code>double precision</code> | Jit generation time |
| <code>jit_inlining_count</code> | <code>bigint</code> | Jit inlining count |
| <code>jit_inlining_time</code> | <code>double precision</code> | Jit inlining time |
| <code>jit_optimization_count</code> | <code>bigint</code> | Jit optimization count |
| <code>jit_optimization_time</code> | <code>double precision</code> | Jit optimization time |
| <code>jit_emission_count</code> | <code>bigint</code> | Jit emission count |
| <code>jit_emission_time</code> | <code>double precision</code> | Jit emission time |
| <code>jit_deform_count</code> | <code>bigint</code> | Jit deform count |
| <code>jit_deform_time</code> | <code>double precision</code> | Jit deform time |
| <code>stats_since</code> | <code>timestamp with time zone</code> | Stats since |
| <code>minmax_stats_since</code> | <code>timestamp with time zone</code> | Minmax stats since |

**Definição SQL:**

```sql
SELECT userid,
    dbid,
    toplevel,
    queryid,
    query,
    plans,
    total_plan_time,
    min_plan_time,
    max_plan_time,
    mean_plan_time,
    stddev_plan_time,
    calls,
    total_exec_time,
    min_exec_time,
    max_exec_time,
    mean_exec_time,
    stddev_exec_time,
    rows,
    shared_blks_hit,
    shared_blks_read,
    shared_blks_dirtied,
    shared_blks_written,
    local_blks_hit,
    local_blks_read,
    local_blks_dirtied,
    local_blks_written,
    temp_blks_read,
    temp_blks_written,
    shared_blk_read_time,
    shared_blk_write_time,
    local_blk_read_time,
    local_blk_write_time,
    temp_blk_read_time,
    temp_blk_write_time,
    wal_records,
    wal_fpi,
    wal_bytes,
    jit_functions,
    jit_generation_time,
    jit_inlining_count,
    jit_inlining_time,
    jit_optimization_count,
    jit_optimization_time,
    jit_emission_count,
    jit_emission_time,
    jit_deform_count,
    jit_deform_time,
    stats_since,
    minmax_stats_since
   FROM extensions.pg_stat_statements(true) pg_stat_statements(userid, dbid, toplevel, queryid, query, plans, total_plan_time, min_plan_time, max_plan_time, mean_plan_time, stddev_plan_time, calls, total_exec_time, min_exec_time, max_exec_time, mean_exec_time, stddev_exec_time, rows, shared_blks_hit, shared_blks_read, shared_blks_dirtied, shared_blks_written, local_blks_hit, local_blks_read, local_blks_dirtied, local_blks_written, temp_blks_read, temp_blks_written, shared_blk_read_time, shared_blk_write_time, local_blk_read_time, local_blk_write_time, temp_blk_read_time, temp_blk_write_time, wal_records, wal_fpi, wal_bytes, jit_functions, jit_generation_time, jit_inlining_count, jit_inlining_time, jit_optimization_count, jit_optimization_time, jit_emission_count, jit_emission_time, jit_deform_count, jit_deform_time, stats_since, minmax_stats_since);;
```

<a id="view-extensions-pg_stat_statements_info"></a>
### <code>extensions.pg_stat_statements_info</code>

- **Dono:** <code>postgres</code>.
- **Tipo:** view.
- **Segurança/opções:** <code>padrão do PostgreSQL</code>.
- **Finalidade:** Estado e metadados da coleta de pg_stat_statements.
- **Consumidores:** Diagnóstico administrativo da extensão.
- **Dependências:** nenhuma dependência relacional identificada.

| Coluna | Tipo | Significado |
|---|---|---|
| <code>dealloc</code> | <code>bigint</code> | Dealloc |
| <code>stats_reset</code> | <code>timestamp with time zone</code> | Stats reset |

**Definição SQL:**

```sql
SELECT dealloc,
    stats_reset
   FROM extensions.pg_stat_statements_info() pg_stat_statements_info(dealloc, stats_reset);;
```

<a id="view-public-v_cartoes_funil"></a>
### <code>public.v_cartoes_funil</code>

- **Dono:** <code>postgres</code>.
- **Tipo:** view.
- **Segurança/opções:** <code>security_invoker=true</code>.
- **Finalidade:** Cartões consolidados dos funis Prospecção e Base.
- **Consumidores:** Telas de kanban e listagem comercial.
- **Dependências:** <code>public.consultores</code>, <code>public.escolas</code>, <code>public.etapas_funis</code>, <code>public.funis_comerciais</code>, <code>public.mantenedoras</code>, <code>public.oportunidades</code>, <code>public.redes_ensino</code>, <code>public.territorios_comerciais</code>, <code>public.vinculos_comerciais_escolas</code>, <code>public.vinculos_organizacionais_escolas</code>.

| Coluna | Tipo | Significado |
|---|---|---|
| <code>id</code> | <code>uuid</code> | Identificador |
| <code>numero</code> | <code>text</code> | Numero |
| <code>titulo</code> | <code>text</code> | Titulo |
| <code>descricao</code> | <code>text</code> | Descricao |
| <code>valor</code> | <code>numeric(14,2)</code> | Valor |
| <code>probabilidade</code> | <code>numeric(9,6)</code> | Probabilidade |
| <code>proxima_reuniao_em</code> | <code>timestamp with time zone</code> | Proxima reuniao em |
| <code>previsao_fechamento_em</code> | <code>timestamp with time zone</code> | Previsao fechamento em |
| <code>fechado_em</code> | <code>timestamp with time zone</code> | Fechado em |
| <code>convertido_em</code> | <code>timestamp with time zone</code> | Convertido em |
| <code>criado_em</code> | <code>timestamp with time zone</code> | Criado em |
| <code>atualizado_em</code> | <code>timestamp with time zone</code> | Atualizado em |
| <code>tipo_oportunidade</code> | <code>text</code> | Tipo oportunidade |
| <code>oportunidade_origem_id</code> | <code>uuid</code> | Oportunidade origem identificador |
| <code>codigo_funil</code> | <code>text</code> | Codigo funil |
| <code>nome_funil</code> | <code>text</code> | Nome funil |
| <code>codigo_etapa</code> | <code>text</code> | Codigo etapa |
| <code>nome_etapa</code> | <code>text</code> | Nome etapa |
| <code>cor_etapa</code> | <code>text</code> | Cor etapa |
| <code>ordem_etapa</code> | <code>smallint</code> | Ordem etapa |
| <code>escola_id</code> | <code>uuid</code> | Escola identificador |
| <code>codigo_escola</code> | <code>text</code> | Codigo escola |
| <code>nome_escola</code> | <code>text</code> | Nome escola |
| <code>cnpj</code> | <code>text</code> | Cnpj |
| <code>site</code> | <code>text</code> | Site |
| <code>consultor_id</code> | <code>uuid</code> | Consultor identificador |
| <code>nome_consultor</code> | <code>text</code> | Nome consultor |
| <code>email_consultor</code> | <code>text</code> | Email consultor |
| <code>territorio_comercial_id</code> | <code>uuid</code> | Territorio comercial identificador |
| <code>codigo_territorio</code> | <code>text</code> | Codigo territorio |
| <code>nome_territorio</code> | <code>text</code> | Nome territorio |
| <code>rede_ensino_id</code> | <code>uuid</code> | Rede ensino identificador |
| <code>codigo_rede</code> | <code>text</code> | Codigo rede |
| <code>nome_rede</code> | <code>text</code> | Nome rede |
| <code>mantenedora_id</code> | <code>uuid</code> | Mantenedora identificador |
| <code>codigo_mantenedora</code> | <code>text</code> | Codigo mantenedora |
| <code>nome_mantenedora</code> | <code>text</code> | Nome mantenedora |

**Definição SQL:**

```sql
SELECT o.id,
    o.numero,
    o.titulo,
    o.descricao,
    o.valor,
    o.probabilidade,
    o.proxima_reuniao_em,
    o.previsao_fechamento_em,
    o.fechado_em,
    o.convertido_em,
    o.criado_em,
    o.atualizado_em,
    o.tipo_oportunidade,
    o.oportunidade_origem_id,
    p.codigo AS codigo_funil,
    p.nome AS nome_funil,
    ps.codigo AS codigo_etapa,
    ps.nome AS nome_etapa,
    ps.cor AS cor_etapa,
    ps.ordem_exibicao AS ordem_etapa,
    s.id AS escola_id,
    s.codigo_escola,
    s.nome_escola,
    s.cnpj,
    s.site,
    c.id AS consultor_id,
    c.nome_completo AS nome_consultor,
    c.email AS email_consultor,
    t.id AS territorio_comercial_id,
    t.codigo AS codigo_territorio,
    t.nome AS nome_territorio,
    n.id AS rede_ensino_id,
    n.codigo AS codigo_rede,
    n.nome AS nome_rede,
    m.id AS mantenedora_id,
    m.codigo AS codigo_mantenedora,
    m.nome AS nome_mantenedora
   FROM oportunidades o
     JOIN funis_comerciais p ON p.id = o.funil_comercial_id
     JOIN etapas_funis ps ON ps.id = o.etapa_funil_id
     JOIN escolas s ON s.id = o.escola_id
     JOIN consultores c ON c.id = o.consultor_responsavel_id
     LEFT JOIN vinculos_comerciais_escolas sales ON sales.escola_id = s.id AND sales.inicio_vigencia <= now() AND (sales.fim_vigencia IS NULL OR sales.fim_vigencia > now())
     LEFT JOIN territorios_comerciais t ON t.id = sales.territorio_comercial_id
     LEFT JOIN vinculos_organizacionais_escolas org ON org.escola_id = s.id AND org.inicio_vigencia <= now() AND (org.fim_vigencia IS NULL OR org.fim_vigencia > now())
     LEFT JOIN redes_ensino n ON n.id = org.rede_ensino_id
     LEFT JOIN mantenedoras m ON m.id = org.mantenedora_id
  WHERE o.arquivado_em IS NULL;;
```

<a id="view-public-v_detalhes_oportunidades"></a>
### <code>public.v_detalhes_oportunidades</code>

- **Dono:** <code>postgres</code>.
- **Tipo:** view.
- **Segurança/opções:** <code>security_invoker=true</code>.
- **Finalidade:** Projeção ampliada da oportunidade com escola, funil, responsável, contexto e artefatos.
- **Consumidores:** Tela de detalhe de Prospecção/Base.
- **Dependências:** <code>public.contextos_oportunidades</code>, <code>public.perguntas_mover</code>, <code>public.propostas</code>, <code>public.respostas_mover</code>, <code>public.simulacoes</code>, <code>public.v_cartoes_funil</code>, <code>public.v_produtos_oportunidades</code>.

| Coluna | Tipo | Significado |
|---|---|---|
| <code>id</code> | <code>uuid</code> | Identificador |
| <code>numero</code> | <code>text</code> | Numero |
| <code>titulo</code> | <code>text</code> | Titulo |
| <code>descricao</code> | <code>text</code> | Descricao |
| <code>valor</code> | <code>numeric(14,2)</code> | Valor |
| <code>probabilidade</code> | <code>numeric(9,6)</code> | Probabilidade |
| <code>proxima_reuniao_em</code> | <code>timestamp with time zone</code> | Proxima reuniao em |
| <code>previsao_fechamento_em</code> | <code>timestamp with time zone</code> | Previsao fechamento em |
| <code>fechado_em</code> | <code>timestamp with time zone</code> | Fechado em |
| <code>convertido_em</code> | <code>timestamp with time zone</code> | Convertido em |
| <code>criado_em</code> | <code>timestamp with time zone</code> | Criado em |
| <code>atualizado_em</code> | <code>timestamp with time zone</code> | Atualizado em |
| <code>tipo_oportunidade</code> | <code>text</code> | Tipo oportunidade |
| <code>oportunidade_origem_id</code> | <code>uuid</code> | Oportunidade origem identificador |
| <code>codigo_funil</code> | <code>text</code> | Codigo funil |
| <code>nome_funil</code> | <code>text</code> | Nome funil |
| <code>codigo_etapa</code> | <code>text</code> | Codigo etapa |
| <code>nome_etapa</code> | <code>text</code> | Nome etapa |
| <code>cor_etapa</code> | <code>text</code> | Cor etapa |
| <code>ordem_etapa</code> | <code>smallint</code> | Ordem etapa |
| <code>escola_id</code> | <code>uuid</code> | Escola identificador |
| <code>codigo_escola</code> | <code>text</code> | Codigo escola |
| <code>nome_escola</code> | <code>text</code> | Nome escola |
| <code>cnpj</code> | <code>text</code> | Cnpj |
| <code>site</code> | <code>text</code> | Site |
| <code>consultor_id</code> | <code>uuid</code> | Consultor identificador |
| <code>nome_consultor</code> | <code>text</code> | Nome consultor |
| <code>email_consultor</code> | <code>text</code> | Email consultor |
| <code>territorio_comercial_id</code> | <code>uuid</code> | Territorio comercial identificador |
| <code>codigo_territorio</code> | <code>text</code> | Codigo territorio |
| <code>nome_territorio</code> | <code>text</code> | Nome territorio |
| <code>rede_ensino_id</code> | <code>uuid</code> | Rede ensino identificador |
| <code>codigo_rede</code> | <code>text</code> | Codigo rede |
| <code>nome_rede</code> | <code>text</code> | Nome rede |
| <code>mantenedora_id</code> | <code>uuid</code> | Mantenedora identificador |
| <code>codigo_mantenedora</code> | <code>text</code> | Codigo mantenedora |
| <code>nome_mantenedora</code> | <code>text</code> | Nome mantenedora |
| <code>contexto</code> | <code>jsonb</code> | Contexto |
| <code>respostas_mover</code> | <code>jsonb</code> | Respostas mover |
| <code>produtos_core</code> | <code>jsonb</code> | Produtos core |
| <code>quantidade_simulacoes</code> | <code>integer</code> | Quantidade simulacoes |
| <code>quantidade_propostas</code> | <code>integer</code> | Quantidade propostas |

**Definição SQL:**

```sql
SELECT card.id,
    card.numero,
    card.titulo,
    card.descricao,
    card.valor,
    card.probabilidade,
    card.proxima_reuniao_em,
    card.previsao_fechamento_em,
    card.fechado_em,
    card.convertido_em,
    card.criado_em,
    card.atualizado_em,
    card.tipo_oportunidade,
    card.oportunidade_origem_id,
    card.codigo_funil,
    card.nome_funil,
    card.codigo_etapa,
    card.nome_etapa,
    card.cor_etapa,
    card.ordem_etapa,
    card.escola_id,
    card.codigo_escola,
    card.nome_escola,
    card.cnpj,
    card.site,
    card.consultor_id,
    card.nome_consultor,
    card.email_consultor,
    card.territorio_comercial_id,
    card.codigo_territorio,
    card.nome_territorio,
    card.rede_ensino_id,
    card.codigo_rede,
    card.nome_rede,
    card.mantenedora_id,
    card.codigo_mantenedora,
    card.nome_mantenedora,
    to_jsonb(contexto.*) - 'oportunidade_id'::text AS contexto,
    COALESCE(( SELECT jsonb_agg(jsonb_build_object('question_code', question.codigo, 'category', question.categoria, 'question', question.texto_pergunta, 'answer', answer.texto_resposta, 'answer_version', answer.versao_resposta, 'updated_at', answer.atualizado_em) ORDER BY question.categoria, question.ordem_exibicao) AS jsonb_agg
           FROM respostas_mover answer
             JOIN perguntas_mover question ON question.id = answer.pergunta_id
          WHERE answer.oportunidade_id = card.id), '[]'::jsonb) AS respostas_mover,
    COALESCE(( SELECT jsonb_agg(to_jsonb(product.*) ORDER BY product.nome_segmento, product.serie) AS jsonb_agg
           FROM v_produtos_oportunidades product
          WHERE product.oportunidade_id = card.id), '[]'::jsonb) AS produtos_core,
    ( SELECT count(*)::integer AS count
           FROM simulacoes simulation
          WHERE simulation.oportunidade_id = card.id AND simulation.arquivado_em IS NULL) AS quantidade_simulacoes,
    ( SELECT count(*)::integer AS count
           FROM propostas proposal
          WHERE proposal.oportunidade_id = card.id) AS quantidade_propostas
   FROM v_cartoes_funil card
     LEFT JOIN contextos_oportunidades contexto ON contexto.oportunidade_id = card.id;;
```

<a id="view-public-v_fila_aprovacoes"></a>
### <code>public.v_fila_aprovacoes</code>

- **Dono:** <code>postgres</code>.
- **Tipo:** view.
- **Segurança/opções:** <code>security_invoker=true</code>.
- **Finalidade:** Fila de solicitações com alçada, oportunidade, escola e revisão financeira.
- **Consumidores:** Gestores, Diretoria e fluxo de aprovação.
- **Dependências:** <code>public.escolas</code>, <code>public.oportunidades</code>, <code>public.perfis_usuarios</code>, <code>public.revisoes_simulacoes</code>, <code>public.simulacoes</code>, <code>public.solicitacoes_aprovacao</code>.

| Coluna | Tipo | Significado |
|---|---|---|
| <code>id</code> | <code>uuid</code> | Identificador |
| <code>situacao</code> | <code>text</code> | Situacao |
| <code>justificativa</code> | <code>text</code> | Justificativa |
| <code>codigo_papel_solicitante</code> | <code>text</code> | Codigo papel solicitante |
| <code>codigo_papel_necessario</code> | <code>text</code> | Codigo papel necessario |
| <code>solicitado_por</code> | <code>uuid</code> | Solicitado por |
| <code>nome_solicitante</code> | <code>text</code> | Nome solicitante |
| <code>criado_em</code> | <code>timestamp with time zone</code> | Criado em |
| <code>decidido_por</code> | <code>uuid</code> | Decidido por |
| <code>nome_decisor</code> | <code>text</code> | Nome decisor |
| <code>decidido_em</code> | <code>timestamp with time zone</code> | Decidido em |
| <code>revisao_simulacao_id</code> | <code>uuid</code> | Revisao simulacao identificador |
| <code>numero_revisao</code> | <code>integer</code> | Numero revisao |
| <code>receita_negociada</code> | <code>numeric(14,2)</code> | Receita negociada |
| <code>margem</code> | <code>numeric(9,6)</code> | Margem |
| <code>desconto_ponderado</code> | <code>numeric(9,6)</code> | Desconto ponderado |
| <code>situacao_politica</code> | <code>text</code> | Situacao politica |
| <code>simulacao_id</code> | <code>uuid</code> | Simulacao identificador |
| <code>nome_simulacao</code> | <code>text</code> | Nome simulacao |
| <code>oportunidade_id</code> | <code>uuid</code> | Oportunidade identificador |
| <code>numero_oportunidade</code> | <code>text</code> | Numero oportunidade |
| <code>titulo_oportunidade</code> | <code>text</code> | Titulo oportunidade |
| <code>escola_id</code> | <code>uuid</code> | Escola identificador |
| <code>nome_escola</code> | <code>text</code> | Nome escola |

**Definição SQL:**

```sql
SELECT request.id,
    request.situacao,
    request.justificativa,
    request.codigo_papel_solicitante,
    request.codigo_papel_necessario,
    request.solicitado_por,
    requester.nome_completo AS nome_solicitante,
    request.criado_em,
    request.decidido_por,
    decider.nome_completo AS nome_decisor,
    request.decidido_em,
    revision.id AS revisao_simulacao_id,
    revision.numero_revisao,
    revision.receita_negociada,
    revision.margem,
    revision.desconto_ponderado,
    revision.situacao_politica,
    simulation.id AS simulacao_id,
    simulation.nome AS nome_simulacao,
    opportunity.id AS oportunidade_id,
    opportunity.numero AS numero_oportunidade,
    opportunity.titulo AS titulo_oportunidade,
    school.id AS escola_id,
    school.nome_escola
   FROM solicitacoes_aprovacao request
     JOIN revisoes_simulacoes revision ON revision.id = request.revisao_simulacao_id
     JOIN simulacoes simulation ON simulation.id = revision.simulacao_id
     JOIN oportunidades opportunity ON opportunity.id = request.oportunidade_id
     JOIN escolas school ON school.id = opportunity.escola_id
     LEFT JOIN perfis_usuarios requester ON requester.id = request.solicitado_por
     LEFT JOIN perfis_usuarios decider ON decider.id = request.decidido_por;;
```

<a id="view-public-v_produtos_oportunidades"></a>
### <code>public.v_produtos_oportunidades</code>

- **Dono:** <code>postgres</code>.
- **Tipo:** view.
- **Segurança/opções:** <code>security_invoker=true</code>.
- **Finalidade:** Resumo da Matriz de Core atual e suas condições anuais por oportunidade.
- **Consumidores:** Detalhe da oportunidade, proposta e simulador.
- **Dependências:** <code>public.condicoes_anuais_matriz_core</code>, <code>public.linhas_matriz_core</code>, <code>public.produtos</code>, <code>public.segmentos_ensino</code>, <code>public.versoes_matriz_core</code>.

| Coluna | Tipo | Significado |
|---|---|---|
| <code>oportunidade_id</code> | <code>uuid</code> | Oportunidade identificador |
| <code>versao_matriz_id</code> | <code>uuid</code> | Versao matriz identificador |
| <code>versao</code> | <code>integer</code> | Versao |
| <code>origem</code> | <code>text</code> | Origem |
| <code>linha_core_id</code> | <code>uuid</code> | Linha core identificador |
| <code>codigo_segmento</code> | <code>text</code> | Codigo segmento |
| <code>nome_segmento</code> | <code>text</code> | Nome segmento |
| <code>serie</code> | <code>text</code> | Serie |
| <code>quantidade_alunos</code> | <code>integer</code> | Quantidade alunos |
| <code>quantidade_disciplinas</code> | <code>smallint</code> | Quantidade disciplinas |
| <code>produto_id</code> | <code>uuid</code> | Produto identificador |
| <code>codigo_produto</code> | <code>text</code> | Codigo produto |
| <code>nome_produto</code> | <code>text</code> | Nome produto |
| <code>condicoes_anuais</code> | <code>jsonb</code> | Condicoes anuais |

**Definição SQL:**

```sql
SELECT v.oportunidade_id,
    v.id AS versao_matriz_id,
    v.versao,
    v.origem,
    "row".id AS linha_core_id,
    segmento.codigo AS codigo_segmento,
    segmento.nome AS nome_segmento,
    "row".serie,
    "row".quantidade_alunos,
    "row".quantidade_disciplinas,
    product.id AS produto_id,
    product.codigo AS codigo_produto,
    product.nome AS nome_produto,
    COALESCE(( SELECT jsonb_agg(jsonb_build_object('contract_year', year.ano_contrato, 'discount_rate', year.taxa_desconto) ORDER BY year.ano_contrato) AS jsonb_agg
           FROM condicoes_anuais_matriz_core year
          WHERE year.linha_core_id = "row".id), '[]'::jsonb) AS condicoes_anuais
   FROM versoes_matriz_core v
     JOIN linhas_matriz_core "row" ON "row".versao_matriz_id = v.id
     JOIN segmentos_ensino segmento ON segmento.id = "row".segmento_ensino_id
     LEFT JOIN produtos product ON product.id = "row".produto_core_id
  WHERE v.atual;;
```

<a id="view-public-v_visao_360_escolas"></a>
### <code>public.v_visao_360_escolas</code>

- **Dono:** <code>postgres</code>.
- **Tipo:** view.
- **Segurança/opções:** <code>security_invoker=true</code>.
- **Finalidade:** Visão consolidada de cadastro, organização, carteira e perfil comercial da escola.
- **Consumidores:** Tela Contas/Escolas e contexto 360°.
- **Dependências:** <code>public.consultores</code>, <code>public.contatos</code>, <code>public.enderecos_escolas</code>, <code>public.escolas</code>, <code>public.historico_matriculas_escolas</code>, <code>public.mantenedoras</code>, <code>public.oportunidades</code>, <code>public.perfis_comerciais_escolas</code>, <code>public.redes_ensino</code>, <code>public.segmentos_ensino</code>, <code>public.territorios_comerciais</code>, <code>public.vinculos_comerciais_escolas</code>, <code>public.vinculos_escolas_contatos</code>, <code>public.vinculos_organizacionais_escolas</code>.

| Coluna | Tipo | Significado |
|---|---|---|
| <code>id</code> | <code>uuid</code> | Identificador |
| <code>codigo_escola</code> | <code>text</code> | Codigo escola |
| <code>nome_escola</code> | <code>text</code> | Nome escola |
| <code>razao_social</code> | <code>text</code> | Razao social |
| <code>nome_fantasia</code> | <code>text</code> | Nome fantasia |
| <code>cnpj</code> | <code>text</code> | Cnpj |
| <code>codigo_sic</code> | <code>text</code> | Codigo sic |
| <code>codigo_mec</code> | <code>text</code> | Codigo mec |
| <code>segmento</code> | <code>text</code> | Segmento |
| <code>porte</code> | <code>text</code> | Porte |
| <code>site</code> | <code>text</code> | Site |
| <code>situacao_cadastro</code> | <code>text</code> | Situacao cadastro |
| <code>perfil_comercial</code> | <code>jsonb</code> | Perfil comercial |
| <code>endereco_principal</code> | <code>jsonb</code> | Endereco principal |
| <code>organizacao</code> | <code>jsonb</code> | Organizacao |
| <code>vinculo_comercial</code> | <code>jsonb</code> | Vinculo comercial |
| <code>matriculas</code> | <code>jsonb</code> | Matriculas |
| <code>contatos</code> | <code>jsonb</code> | Contatos |
| <code>quantidade_oportunidades</code> | <code>integer</code> | Quantidade oportunidades |
| <code>criado_em</code> | <code>timestamp with time zone</code> | Criado em |
| <code>atualizado_em</code> | <code>timestamp with time zone</code> | Atualizado em |

**Definição SQL:**

```sql
SELECT s.id,
    s.codigo_escola,
    s.nome_escola,
    s.razao_social,
    s.nome_fantasia,
    s.cnpj,
    s.codigo_sic,
    s.codigo_mec,
    s.segmento,
    s.porte,
    s.site,
    s.situacao_cadastro,
    to_jsonb(cp.*) - 'escola_id'::text AS perfil_comercial,
    ( SELECT to_jsonb(a.*) - 'escola_id'::text
           FROM enderecos_escolas a
          WHERE a.escola_id = s.id AND a.tipo_endereco = 'primary'::text
          ORDER BY a.criado_em DESC
         LIMIT 1) AS endereco_principal,
    ( SELECT jsonb_build_object('network', to_jsonb(n.*), 'maintainer', to_jsonb(m.*), 'valid_from', org.inicio_vigencia) AS jsonb_build_object
           FROM vinculos_organizacionais_escolas org
             LEFT JOIN redes_ensino n ON n.id = org.rede_ensino_id
             LEFT JOIN mantenedoras m ON m.id = org.mantenedora_id
          WHERE org.escola_id = s.id AND org.inicio_vigencia <= now() AND (org.fim_vigencia IS NULL OR org.fim_vigencia > now())
          ORDER BY org.inicio_vigencia DESC
         LIMIT 1) AS organizacao,
    ( SELECT jsonb_build_object('consultant', to_jsonb(c.*), 'territory', to_jsonb(t.*), 'valid_from', sales.inicio_vigencia) AS jsonb_build_object
           FROM vinculos_comerciais_escolas sales
             JOIN consultores c ON c.id = sales.consultor_id
             JOIN territorios_comerciais t ON t.id = sales.territorio_comercial_id
          WHERE sales.escola_id = s.id AND sales.inicio_vigencia <= now() AND (sales.fim_vigencia IS NULL OR sales.fim_vigencia > now())
          ORDER BY sales.inicio_vigencia DESC
         LIMIT 1) AS vinculo_comercial,
    COALESCE(( SELECT jsonb_agg(jsonb_build_object('academic_year', enrollment.ano_letivo, 'segment_code', segmento.codigo, 'segment_name', segmento.nome, 'grade', enrollment.serie, 'student_count', enrollment.quantidade_alunos, 'measured_at', enrollment.medido_em) ORDER BY enrollment.ano_letivo DESC, segmento.ordem_exibicao, enrollment.serie) AS jsonb_agg
           FROM historico_matriculas_escolas enrollment
             JOIN segmentos_ensino segmento ON segmento.id = enrollment.segmento_ensino_id
          WHERE enrollment.escola_id = s.id), '[]'::jsonb) AS matriculas,
    COALESCE(( SELECT jsonb_agg(jsonb_build_object('contact', to_jsonb(contact.*), 'relationship_role', relation.papel_relacionamento, 'is_primary', relation.principal) ORDER BY relation.principal DESC, contact.nome_completo) AS jsonb_agg
           FROM vinculos_escolas_contatos relation
             JOIN contatos contact ON contact.id = relation.contato_id
          WHERE relation.escola_id = s.id AND relation.inicio_vigencia <= now() AND (relation.fim_vigencia IS NULL OR relation.fim_vigencia > now())), '[]'::jsonb) AS contatos,
    ( SELECT count(*)::integer AS count
           FROM oportunidades o
          WHERE o.escola_id = s.id AND o.arquivado_em IS NULL) AS quantidade_oportunidades,
    s.criado_em,
    s.atualizado_em
   FROM escolas s
     LEFT JOIN perfis_comerciais_escolas cp ON cp.escola_id = s.id
  WHERE s.arquivado_em IS NULL;;
```

<a id="view-vault-decrypted_secrets"></a>
### <code>vault.decrypted_secrets</code>

- **Dono:** <code>supabase_admin</code>.
- **Tipo:** view.
- **Segurança/opções:** <code>padrão do PostgreSQL</code>.
- **Finalidade:** Projeção controlada de segredos descriptografados pelo Vault.
- **Consumidores:** Uso exclusivo de servidor e administração; nunca expor ao cliente.
- **Dependências:** <code>vault.secrets</code>.

| Coluna | Tipo | Significado |
|---|---|---|
| <code>id</code> | <code>uuid</code> | Identificador |
| <code>name</code> | <code>text</code> | Name |
| <code>description</code> | <code>text</code> | Description |
| <code>secret</code> | <code>text</code> | Secret |
| <code>decrypted_secret</code> | <code>text</code> | Decrypted secret |
| <code>key_id</code> | <code>uuid</code> | Key identificador |
| <code>nonce</code> | <code>bytea</code> | Nonce |
| <code>created_at</code> | <code>timestamp with time zone</code> | Created at |
| <code>updated_at</code> | <code>timestamp with time zone</code> | Updated at |

**Definição SQL:**

```sql
SELECT id,
    name,
    description,
    secret,
    convert_from(vault._crypto_aead_det_decrypt(message => decode(secret, 'base64'::text), additional => convert_to(id::text, 'utf8'::name), key_id => 0::bigint, context => '\x7067736f6469756d'::bytea, nonce => nonce), 'utf8'::name) AS decrypted_secret,
    key_id,
    nonce,
    created_at,
    updated_at
   FROM vault.secrets s;;
```

## 10. Funções do CRM

As 23 rotinas abaixo pertencem ao projeto. A assinatura vem do banco; a finalidade descreve o contrato funcional. Os corpos SQL permanecem nas migrations e não são duplicados aqui.

### <code>auditoria.registrar_alteracao()</code>

- **Finalidade:** Captura mudanças técnicas e grava valores anterior/novo no log de auditoria.
- **Objetos afetados/consultados:** auditoria.alteracoes_registros.
- **Validações, efeitos e falhas:** Registra INSERT, UPDATE ou DELETE com autor e imagens JSONB; não substitui os históricos funcionais.
- **Retorno:** <code>trigger</code>.
- **Linguagem/dono:** <code>plpgsql</code> / <code>postgres</code>.
- **Tipo:** função; volatilidade <code>VOLATILE</code>; paralelismo <code>UNSAFE</code>.
- **Segurança:** SECURITY DEFINER — executa com privilégios do dono.
- **Configuração local:** <code>search_path=auditoria, public, pg_temp</code>.

### <code>private.atualizar_registro()</code>

- **Finalidade:** Atualiza timestamp e versão otimista de registros mutáveis.
- **Objetos afetados/consultados:** A própria linha submetida ao gatilho.
- **Validações, efeitos e falhas:** Define atualizado_em e incrementa versao_registro antes do UPDATE.
- **Retorno:** <code>trigger</code>.
- **Linguagem/dono:** <code>plpgsql</code> / <code>postgres</code>.
- **Tipo:** função; volatilidade <code>VOLATILE</code>; paralelismo <code>UNSAFE</code>.
- **Segurança:** SECURITY INVOKER — executa com privilégios do chamador.
- **Configuração local:** <code>search_path=public, pg_temp</code>.

### <code>private.impedir_alteracao()</code>

- **Finalidade:** Bloqueia alterações em registros tratados como imutáveis.
- **Objetos afetados/consultados:** Tabela protegida pelo gatilho chamador.
- **Validações, efeitos e falhas:** Sempre lança exceção quando uma operação proibida tenta modificar registro imutável.
- **Retorno:** <code>trigger</code>.
- **Linguagem/dono:** <code>plpgsql</code> / <code>postgres</code>.
- **Tipo:** função; volatilidade <code>VOLATILE</code>; paralelismo <code>UNSAFE</code>.
- **Segurança:** SECURITY INVOKER — executa com privilégios do chamador.
- **Configuração local:** <code>search_path=public, pg_temp</code>.

### <code>private.impedir_exclusao_comercial()</code>

- **Finalidade:** Impede exclusão física de dados comerciais protegidos.
- **Objetos afetados/consultados:** Tabela comercial protegida pelo gatilho chamador.
- **Validações, efeitos e falhas:** Sempre lança exceção no DELETE físico e orienta o uso de arquivamento/situação.
- **Retorno:** <code>trigger</code>.
- **Linguagem/dono:** <code>plpgsql</code> / <code>postgres</code>.
- **Tipo:** função; volatilidade <code>VOLATILE</code>; paralelismo <code>UNSAFE</code>.
- **Segurança:** SECURITY INVOKER — executa com privilégios do chamador.
- **Configuração local:** <code>search_path=public, pg_temp</code>.

### <code>private.proteger_alteracao_etapa_oportunidade()</code>

- **Finalidade:** Impede mudança direta de etapa fora da RPC transacional.
- **Objetos afetados/consultados:** oportunidades.
- **Validações, efeitos e falhas:** Bloqueia UPDATE direto da etapa quando não foi autorizado pela RPC de transição.
- **Retorno:** <code>trigger</code>.
- **Linguagem/dono:** <code>plpgsql</code> / <code>postgres</code>.
- **Tipo:** função; volatilidade <code>VOLATILE</code>; paralelismo <code>UNSAFE</code>.
- **Segurança:** SECURITY INVOKER — executa com privilégios do chamador.
- **Configuração local:** <code>search_path=public, pg_temp</code>.

### <code>private.validar_vinculo_organizacional_escola()</code>

- **Finalidade:** Valida coerência entre rede, mantenedora e escola antes da persistência.
- **Objetos afetados/consultados:** vinculos_organizacionais_escolas, mantenedoras.
- **Validações, efeitos e falhas:** Rejeita mantenedora incompatível com a rede e combinações organizacionais incoerentes.
- **Retorno:** <code>trigger</code>.
- **Linguagem/dono:** <code>plpgsql</code> / <code>postgres</code>.
- **Tipo:** função; volatilidade <code>VOLATILE</code>; paralelismo <code>UNSAFE</code>.
- **Segurança:** SECURITY INVOKER — executa com privilégios do chamador.
- **Configuração local:** <code>search_path=public, pg_temp</code>.

### <code>public.atualizar_situacao_proposta(p_proposal_id uuid, p_status text, p_reason text)</code>

- **Finalidade:** Altera a situação da proposta e acrescenta o respectivo evento histórico.
- **Objetos afetados/consultados:** propostas e historico_situacoes_propostas.
- **Validações, efeitos e falhas:** Valida a transição de situação e registra o evento correspondente na mesma transação.
- **Retorno:** <code>propostas</code>.
- **Linguagem/dono:** <code>plpgsql</code> / <code>postgres</code>.
- **Tipo:** função; volatilidade <code>VOLATILE</code>; paralelismo <code>UNSAFE</code>.
- **Segurança:** SECURITY DEFINER — executa com privilégios do dono.
- **Configuração local:** <code>search_path=public, integracao, pg_temp</code>.

### <code>public.comentar_aprovacao(p_approval_request_id uuid, p_comment text, p_author_role_code text)</code>

- **Finalidade:** Acrescenta comentário append-only ao histórico de uma aprovação.
- **Objetos afetados/consultados:** solicitacoes_aprovacao e historico_aprovacoes.
- **Validações, efeitos e falhas:** Exige acesso à solicitação e acrescenta comentário sem editar eventos anteriores.
- **Retorno:** <code>historico_aprovacoes</code>.
- **Linguagem/dono:** <code>plpgsql</code> / <code>postgres</code>.
- **Tipo:** função; volatilidade <code>VOLATILE</code>; paralelismo <code>UNSAFE</code>.
- **Segurança:** SECURITY DEFINER — executa com privilégios do dono.
- **Configuração local:** <code>search_path=public, pg_temp</code>.

### <code>public.converter_prospeccao_para_base(p_source_opportunity_id uuid)</code>

- **Finalidade:** Cria oportunidade Base a partir da Prospecção, preservando origem e cópias rastreáveis.
- **Objetos afetados/consultados:** oportunidades, contextos_oportunidades, vinculos_oportunidades_contatos e artefatos copiados.
- **Validações, efeitos e falhas:** Exige oportunidade de Prospecção elegível; cria nova Base e preserva origem/copiado_de sem alterar destrutivamente a original.
- **Retorno:** <code>oportunidades</code>.
- **Linguagem/dono:** <code>plpgsql</code> / <code>postgres</code>.
- **Tipo:** função; volatilidade <code>VOLATILE</code>; paralelismo <code>UNSAFE</code>.
- **Segurança:** SECURITY DEFINER — executa com privilégios do dono.
- **Configuração local:** <code>search_path=public, integracao, pg_temp</code>.

### <code>public.criar_perfil_usuario_autenticado()</code>

- **Finalidade:** Cria o perfil corporativo correspondente após a inclusão em auth.users.
- **Objetos afetados/consultados:** auth.users, perfis_usuarios.
- **Validações, efeitos e falhas:** Usa o UUID, e-mail e metadados do novo usuário; conflitos de integridade abortam a criação.
- **Retorno:** <code>trigger</code>.
- **Linguagem/dono:** <code>plpgsql</code> / <code>postgres</code>.
- **Tipo:** função; volatilidade <code>VOLATILE</code>; paralelismo <code>UNSAFE</code>.
- **Segurança:** SECURITY DEFINER — executa com privilégios do dono.
- **Configuração local:** <code>search_path=public, auth, pg_temp</code>.

### <code>public.decidir_aprovacao(p_approval_request_id uuid, p_decision text, p_comment text)</code>

- **Finalidade:** Registra decisão autorizada e atualiza a solicitação de aprovação.
- **Objetos afetados/consultados:** solicitacoes_aprovacao e historico_aprovacoes.
- **Validações, efeitos e falhas:** Exige solicitação pendente e papel/alçada suficiente; decisões concorrentes inválidas são rejeitadas.
- **Retorno:** <code>solicitacoes_aprovacao</code>.
- **Linguagem/dono:** <code>plpgsql</code> / <code>postgres</code>.
- **Tipo:** função; volatilidade <code>VOLATILE</code>; paralelismo <code>UNSAFE</code>.
- **Segurança:** SECURITY DEFINER — executa com privilégios do dono.
- **Configuração local:** <code>search_path=public, integracao, pg_temp</code>.

### <code>public.gerar_versao_proposta(p_opportunity_id uuid, p_simulation_revision_id uuid, p_title text, p_valid_until date, p_payment_terms text, p_payment_conditions text, p_observations text, p_public_content jsonb)</code>

- **Finalidade:** Gera atomicamente uma nova versão de proposta para a oportunidade.
- **Objetos afetados/consultados:** propostas, itens_propostas e historico_situacoes_propostas.
- **Validações, efeitos e falhas:** Exige acesso à oportunidade e numera a nova versão sem sobrescrever versões anteriores.
- **Retorno:** <code>propostas</code>.
- **Linguagem/dono:** <code>plpgsql</code> / <code>postgres</code>.
- **Tipo:** função; volatilidade <code>VOLATILE</code>; paralelismo <code>UNSAFE</code>.
- **Segurança:** SECURITY DEFINER — executa com privilégios do dono.
- **Configuração local:** <code>search_path=public, integracao, pg_temp</code>.

### <code>public.obter_consultor_atual_id()</code>

- **Finalidade:** Resolve o consultor associado ao usuário autenticado.
- **Objetos afetados/consultados:** perfis_usuarios, consultores.
- **Validações, efeitos e falhas:** Retorna nulo quando o usuário autenticado não possui consultor associado.
- **Retorno:** <code>uuid</code>.
- **Linguagem/dono:** <code>sql</code> / <code>postgres</code>.
- **Tipo:** função; volatilidade <code>STABLE</code>; paralelismo <code>UNSAFE</code>.
- **Segurança:** SECURITY DEFINER — executa com privilégios do dono.
- **Configuração local:** <code>search_path=public, pg_temp</code>.

### <code>public.obter_proposta_publica(p_public_token uuid)</code>

- **Finalidade:** Retorna a projeção pública de uma proposta mediante token próprio.
- **Objetos afetados/consultados:** propostas e itens_propostas.
- **Validações, efeitos e falhas:** Exige token público válido; retorna somente a projeção autorizada, sem liberar tabelas diretamente.
- **Retorno:** <code>jsonb</code>.
- **Linguagem/dono:** <code>sql</code> / <code>postgres</code>.
- **Tipo:** função; volatilidade <code>STABLE</code>; paralelismo <code>UNSAFE</code>.
- **Segurança:** SECURITY DEFINER — executa com privilégios do dono.
- **Configuração local:** <code>search_path=public, pg_temp</code>.

### <code>public.pode_acessar_escola(target_school_id uuid)</code>

- **Finalidade:** Aplica as regras de carteira, equipe e abrangência gerencial para uma escola.
- **Objetos afetados/consultados:** escolas, vinculos_comerciais_escolas, consultores e papéis.
- **Validações, efeitos e falhas:** Libera carteira própria ou abrangência gerencial; nega acesso quando nenhuma regra vigente é satisfeita.
- **Retorno:** <code>boolean</code>.
- **Linguagem/dono:** <code>plpgsql</code> / <code>postgres</code>.
- **Tipo:** função; volatilidade <code>STABLE</code>; paralelismo <code>UNSAFE</code>.
- **Segurança:** SECURITY DEFINER — executa com privilégios do dono.
- **Configuração local:** <code>search_path=public, pg_temp</code>.

### <code>public.pode_acessar_oportunidade(target_opportunity_id uuid)</code>

- **Finalidade:** Determina acesso a uma oportunidade a partir da escola, responsável e papel.
- **Objetos afetados/consultados:** oportunidades e escola relacionada.
- **Validações, efeitos e falhas:** Combina responsabilidade direta, acesso à escola e privilégios hierárquicos.
- **Retorno:** <code>boolean</code>.
- **Linguagem/dono:** <code>sql</code> / <code>postgres</code>.
- **Tipo:** função; volatilidade <code>STABLE</code>; paralelismo <code>UNSAFE</code>.
- **Segurança:** SECURITY DEFINER — executa com privilégios do dono.
- **Configuração local:** <code>search_path=public, pg_temp</code>.

### <code>public.pode_gerenciar_dados_mestres()</code>

- **Finalidade:** Verifica permissão administrativa sobre cadastros mestres.
- **Objetos afetados/consultados:** vinculos_perfis_papeis.
- **Validações, efeitos e falhas:** Exige papel administrativo/gerencial autorizado e vigente.
- **Retorno:** <code>boolean</code>.
- **Linguagem/dono:** <code>sql</code> / <code>postgres</code>.
- **Tipo:** função; volatilidade <code>STABLE</code>; paralelismo <code>UNSAFE</code>.
- **Segurança:** SECURITY DEFINER — executa com privilégios do dono.
- **Configuração local:** <code>search_path=public, pg_temp</code>.

### <code>public.possui_papel_acesso(required_roles text[])</code>

- **Finalidade:** Verifica se o usuário atual possui um papel vigente.
- **Objetos afetados/consultados:** vinculos_perfis_papeis.
- **Validações, efeitos e falhas:** Considera auth.uid(), código do papel e intervalo de vigência atual.
- **Retorno:** <code>boolean</code>.
- **Linguagem/dono:** <code>sql</code> / <code>postgres</code>.
- **Tipo:** função; volatilidade <code>STABLE</code>; paralelismo <code>UNSAFE</code>.
- **Segurança:** SECURITY DEFINER — executa com privilégios do dono.
- **Configuração local:** <code>search_path=public, pg_temp</code>.

### <code>public.publicar_parametros_comerciais(p_parameters jsonb)</code>

- **Finalidade:** Publica uma versão da política e encerra a vigência da versão anterior.
- **Objetos afetados/consultados:** versoes_parametros_comerciais.
- **Validações, efeitos e falhas:** Garante uma única política atual, encerra a anterior e publica a nova versão atomicamente.
- **Retorno:** <code>versoes_parametros_comerciais</code>.
- **Linguagem/dono:** <code>plpgsql</code> / <code>postgres</code>.
- **Tipo:** função; volatilidade <code>VOLATILE</code>; paralelismo <code>UNSAFE</code>.
- **Segurança:** SECURITY DEFINER — executa com privilégios do dono.
- **Configuração local:** <code>search_path=public, integracao, pg_temp</code>.

### <code>public.salvar_revisao_simulacao(p_opportunity_id uuid, p_simulation_id uuid, p_name text, p_input jsonb, p_result jsonb, p_parameter_version_id uuid)</code>

- **Finalidade:** Persiste revisão imutável, parâmetros, entrada e resultados de uma simulação.
- **Objetos afetados/consultados:** simulacoes, revisoes_simulacoes e tabelas filhas normalizadas.
- **Validações, efeitos e falhas:** Exige oportunidade e versão de parâmetros válidas; grava snapshots e itens de modo atômico.
- **Retorno:** <code>revisoes_simulacoes</code>.
- **Linguagem/dono:** <code>plpgsql</code> / <code>postgres</code>.
- **Tipo:** função; volatilidade <code>VOLATILE</code>; paralelismo <code>UNSAFE</code>.
- **Segurança:** SECURITY DEFINER — executa com privilégios do dono.
- **Configuração local:** <code>search_path=public, integracao, pg_temp</code>.

### <code>public.salvar_versao_matriz_core(p_opportunity_id uuid, p_rows jsonb, p_source text)</code>

- **Finalidade:** Cria versão da Matriz de Core com linhas e condições anuais de forma atômica.
- **Objetos afetados/consultados:** versoes_matriz_core, linhas_matriz_core e condicoes_anuais_matriz_core.
- **Validações, efeitos e falhas:** Valida produtos/segmentos e conteúdo recebido; desmarca a versão anterior e grava a nova composição atomicamente.
- **Retorno:** <code>versoes_matriz_core</code>.
- **Linguagem/dono:** <code>plpgsql</code> / <code>postgres</code>.
- **Tipo:** função; volatilidade <code>VOLATILE</code>; paralelismo <code>UNSAFE</code>.
- **Segurança:** SECURITY DEFINER — executa com privilégios do dono.
- **Configuração local:** <code>search_path=public, pg_temp</code>.

### <code>public.solicitar_aprovacao(p_simulation_revision_id uuid, p_justification text, p_requested_role_code text)</code>

- **Finalidade:** Abre solicitação de aprovação para uma revisão de simulação.
- **Objetos afetados/consultados:** solicitacoes_aprovacao e historico_aprovacoes.
- **Validações, efeitos e falhas:** Impede solicitação pendente duplicada para a mesma revisão e registra o evento inicial.
- **Retorno:** <code>solicitacoes_aprovacao</code>.
- **Linguagem/dono:** <code>plpgsql</code> / <code>postgres</code>.
- **Tipo:** função; volatilidade <code>VOLATILE</code>; paralelismo <code>UNSAFE</code>.
- **Segurança:** SECURITY DEFINER — executa com privilégios do dono.
- **Configuração local:** <code>search_path=public, integracao, pg_temp</code>.

### <code>public.transicionar_oportunidade(p_opportunity_id uuid, p_to_stage_code text, p_mover_answers jsonb, p_reason text)</code>

- **Finalidade:** Valida regras, MOVER, Core e simulador antes de mudar a etapa e registrar o histórico.
- **Objetos afetados/consultados:** oportunidades, regras_transicao_etapas, respostas_mover, versoes_matriz_core, simulacoes e historico_etapas_oportunidades.
- **Validações, efeitos e falhas:** Valida acesso, sequência, pré-requisitos e artefatos obrigatórios; qualquer falha desfaz toda a transação.
- **Retorno:** <code>oportunidades</code>.
- **Linguagem/dono:** <code>plpgsql</code> / <code>postgres</code>.
- **Tipo:** função; volatilidade <code>VOLATILE</code>; paralelismo <code>UNSAFE</code>.
- **Segurança:** SECURITY DEFINER — executa com privilégios do dono.
- **Configuração local:** <code>search_path=public, integracao, pg_temp</code>.

## 11. Funções gerenciadas e extensões

Este catálogo cobre as 316 rotinas que pertencem ao Supabase ou às extensões instaladas. A plataforma pode alterá-las em upgrades; o CRM não deve editar seus corpos.

| # | Rotina | Retorno | Componente | Linguagem | Tipo | Volatilidade | Paralelismo | Segurança |
|---:|---|---|---|---|---|---|---|---|
| 1 | <code>auth.email()</code> | <code>text</code> | <code>auth</code> | <code>sql</code> | função | <code>STABLE</code> | <code>UNSAFE</code> | invoker |
| 2 | <code>auth.jwt()</code> | <code>jsonb</code> | <code>auth</code> | <code>sql</code> | função | <code>STABLE</code> | <code>UNSAFE</code> | invoker |
| 3 | <code>auth.role()</code> | <code>text</code> | <code>auth</code> | <code>sql</code> | função | <code>STABLE</code> | <code>UNSAFE</code> | invoker |
| 4 | <code>auth.uid()</code> | <code>uuid</code> | <code>auth</code> | <code>sql</code> | função | <code>STABLE</code> | <code>UNSAFE</code> | invoker |
| 5 | <code>extensions.armor(bytea)</code> | <code>text</code> | <code>pgcrypto</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 6 | <code>extensions.armor(bytea, text[], text[])</code> | <code>text</code> | <code>pgcrypto</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 7 | <code>extensions.cash_dist(money, money)</code> | <code>money</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 8 | <code>extensions.crypt(text, text)</code> | <code>text</code> | <code>pgcrypto</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 9 | <code>extensions.date_dist(date, date)</code> | <code>integer</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 10 | <code>extensions.dearmor(text)</code> | <code>bytea</code> | <code>pgcrypto</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 11 | <code>extensions.decrypt(bytea, bytea, text)</code> | <code>bytea</code> | <code>pgcrypto</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 12 | <code>extensions.decrypt_iv(bytea, bytea, bytea, text)</code> | <code>bytea</code> | <code>pgcrypto</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 13 | <code>extensions.digest(bytea, text)</code> | <code>bytea</code> | <code>pgcrypto</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 14 | <code>extensions.digest(text, text)</code> | <code>bytea</code> | <code>pgcrypto</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 15 | <code>extensions.encrypt(bytea, bytea, text)</code> | <code>bytea</code> | <code>pgcrypto</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 16 | <code>extensions.encrypt_iv(bytea, bytea, bytea, text)</code> | <code>bytea</code> | <code>pgcrypto</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 17 | <code>extensions.float4_dist(real, real)</code> | <code>real</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 18 | <code>extensions.float8_dist(double precision, double precision)</code> | <code>double precision</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 19 | <code>extensions.gbt_bit_compress(internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 20 | <code>extensions.gbt_bit_consistent(internal, bit, smallint, oid, internal)</code> | <code>boolean</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 21 | <code>extensions.gbt_bit_penalty(internal, internal, internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 22 | <code>extensions.gbt_bit_picksplit(internal, internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 23 | <code>extensions.gbt_bit_same(extensions.gbtreekey_var, extensions.gbtreekey_var, internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 24 | <code>extensions.gbt_bit_union(internal, internal)</code> | <code>extensions.gbtreekey_var</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 25 | <code>extensions.gbt_bool_compress(internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>UNSAFE</code> | invoker |
| 26 | <code>extensions.gbt_bool_consistent(internal, boolean, smallint, oid, internal)</code> | <code>boolean</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>UNSAFE</code> | invoker |
| 27 | <code>extensions.gbt_bool_fetch(internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>UNSAFE</code> | invoker |
| 28 | <code>extensions.gbt_bool_penalty(internal, internal, internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>UNSAFE</code> | invoker |
| 29 | <code>extensions.gbt_bool_picksplit(internal, internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>UNSAFE</code> | invoker |
| 30 | <code>extensions.gbt_bool_same(extensions.gbtreekey2, extensions.gbtreekey2, internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>UNSAFE</code> | invoker |
| 31 | <code>extensions.gbt_bool_union(internal, internal)</code> | <code>extensions.gbtreekey2</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>UNSAFE</code> | invoker |
| 32 | <code>extensions.gbt_bpchar_compress(internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 33 | <code>extensions.gbt_bpchar_consistent(internal, character, smallint, oid, internal)</code> | <code>boolean</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 34 | <code>extensions.gbt_bytea_compress(internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 35 | <code>extensions.gbt_bytea_consistent(internal, bytea, smallint, oid, internal)</code> | <code>boolean</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 36 | <code>extensions.gbt_bytea_penalty(internal, internal, internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 37 | <code>extensions.gbt_bytea_picksplit(internal, internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 38 | <code>extensions.gbt_bytea_same(extensions.gbtreekey_var, extensions.gbtreekey_var, internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 39 | <code>extensions.gbt_bytea_union(internal, internal)</code> | <code>extensions.gbtreekey_var</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 40 | <code>extensions.gbt_cash_compress(internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 41 | <code>extensions.gbt_cash_consistent(internal, money, smallint, oid, internal)</code> | <code>boolean</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 42 | <code>extensions.gbt_cash_distance(internal, money, smallint, oid, internal)</code> | <code>double precision</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 43 | <code>extensions.gbt_cash_fetch(internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 44 | <code>extensions.gbt_cash_penalty(internal, internal, internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 45 | <code>extensions.gbt_cash_picksplit(internal, internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 46 | <code>extensions.gbt_cash_same(extensions.gbtreekey16, extensions.gbtreekey16, internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 47 | <code>extensions.gbt_cash_union(internal, internal)</code> | <code>extensions.gbtreekey16</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 48 | <code>extensions.gbt_date_compress(internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 49 | <code>extensions.gbt_date_consistent(internal, date, smallint, oid, internal)</code> | <code>boolean</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 50 | <code>extensions.gbt_date_distance(internal, date, smallint, oid, internal)</code> | <code>double precision</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 51 | <code>extensions.gbt_date_fetch(internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 52 | <code>extensions.gbt_date_penalty(internal, internal, internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 53 | <code>extensions.gbt_date_picksplit(internal, internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 54 | <code>extensions.gbt_date_same(extensions.gbtreekey8, extensions.gbtreekey8, internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 55 | <code>extensions.gbt_date_union(internal, internal)</code> | <code>extensions.gbtreekey8</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 56 | <code>extensions.gbt_decompress(internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 57 | <code>extensions.gbt_enum_compress(internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 58 | <code>extensions.gbt_enum_consistent(internal, anyenum, smallint, oid, internal)</code> | <code>boolean</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 59 | <code>extensions.gbt_enum_fetch(internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 60 | <code>extensions.gbt_enum_penalty(internal, internal, internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 61 | <code>extensions.gbt_enum_picksplit(internal, internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 62 | <code>extensions.gbt_enum_same(extensions.gbtreekey8, extensions.gbtreekey8, internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 63 | <code>extensions.gbt_enum_union(internal, internal)</code> | <code>extensions.gbtreekey8</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 64 | <code>extensions.gbt_float4_compress(internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 65 | <code>extensions.gbt_float4_consistent(internal, real, smallint, oid, internal)</code> | <code>boolean</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 66 | <code>extensions.gbt_float4_distance(internal, real, smallint, oid, internal)</code> | <code>double precision</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 67 | <code>extensions.gbt_float4_fetch(internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 68 | <code>extensions.gbt_float4_penalty(internal, internal, internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 69 | <code>extensions.gbt_float4_picksplit(internal, internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 70 | <code>extensions.gbt_float4_same(extensions.gbtreekey8, extensions.gbtreekey8, internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 71 | <code>extensions.gbt_float4_union(internal, internal)</code> | <code>extensions.gbtreekey8</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 72 | <code>extensions.gbt_float8_compress(internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 73 | <code>extensions.gbt_float8_consistent(internal, double precision, smallint, oid, internal)</code> | <code>boolean</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 74 | <code>extensions.gbt_float8_distance(internal, double precision, smallint, oid, internal)</code> | <code>double precision</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 75 | <code>extensions.gbt_float8_fetch(internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 76 | <code>extensions.gbt_float8_penalty(internal, internal, internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 77 | <code>extensions.gbt_float8_picksplit(internal, internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 78 | <code>extensions.gbt_float8_same(extensions.gbtreekey16, extensions.gbtreekey16, internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 79 | <code>extensions.gbt_float8_union(internal, internal)</code> | <code>extensions.gbtreekey16</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 80 | <code>extensions.gbt_inet_compress(internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 81 | <code>extensions.gbt_inet_consistent(internal, inet, smallint, oid, internal)</code> | <code>boolean</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 82 | <code>extensions.gbt_inet_penalty(internal, internal, internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 83 | <code>extensions.gbt_inet_picksplit(internal, internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 84 | <code>extensions.gbt_inet_same(extensions.gbtreekey16, extensions.gbtreekey16, internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 85 | <code>extensions.gbt_inet_union(internal, internal)</code> | <code>extensions.gbtreekey16</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 86 | <code>extensions.gbt_int2_compress(internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 87 | <code>extensions.gbt_int2_consistent(internal, smallint, smallint, oid, internal)</code> | <code>boolean</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 88 | <code>extensions.gbt_int2_distance(internal, smallint, smallint, oid, internal)</code> | <code>double precision</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 89 | <code>extensions.gbt_int2_fetch(internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 90 | <code>extensions.gbt_int2_penalty(internal, internal, internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 91 | <code>extensions.gbt_int2_picksplit(internal, internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 92 | <code>extensions.gbt_int2_same(extensions.gbtreekey4, extensions.gbtreekey4, internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 93 | <code>extensions.gbt_int2_union(internal, internal)</code> | <code>extensions.gbtreekey4</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 94 | <code>extensions.gbt_int4_compress(internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 95 | <code>extensions.gbt_int4_consistent(internal, integer, smallint, oid, internal)</code> | <code>boolean</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 96 | <code>extensions.gbt_int4_distance(internal, integer, smallint, oid, internal)</code> | <code>double precision</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 97 | <code>extensions.gbt_int4_fetch(internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 98 | <code>extensions.gbt_int4_penalty(internal, internal, internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 99 | <code>extensions.gbt_int4_picksplit(internal, internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 100 | <code>extensions.gbt_int4_same(extensions.gbtreekey8, extensions.gbtreekey8, internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 101 | <code>extensions.gbt_int4_union(internal, internal)</code> | <code>extensions.gbtreekey8</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 102 | <code>extensions.gbt_int8_compress(internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 103 | <code>extensions.gbt_int8_consistent(internal, bigint, smallint, oid, internal)</code> | <code>boolean</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 104 | <code>extensions.gbt_int8_distance(internal, bigint, smallint, oid, internal)</code> | <code>double precision</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 105 | <code>extensions.gbt_int8_fetch(internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 106 | <code>extensions.gbt_int8_penalty(internal, internal, internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 107 | <code>extensions.gbt_int8_picksplit(internal, internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 108 | <code>extensions.gbt_int8_same(extensions.gbtreekey16, extensions.gbtreekey16, internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 109 | <code>extensions.gbt_int8_union(internal, internal)</code> | <code>extensions.gbtreekey16</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 110 | <code>extensions.gbt_intv_compress(internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 111 | <code>extensions.gbt_intv_consistent(internal, interval, smallint, oid, internal)</code> | <code>boolean</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 112 | <code>extensions.gbt_intv_decompress(internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 113 | <code>extensions.gbt_intv_distance(internal, interval, smallint, oid, internal)</code> | <code>double precision</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 114 | <code>extensions.gbt_intv_fetch(internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 115 | <code>extensions.gbt_intv_penalty(internal, internal, internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 116 | <code>extensions.gbt_intv_picksplit(internal, internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 117 | <code>extensions.gbt_intv_same(extensions.gbtreekey32, extensions.gbtreekey32, internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 118 | <code>extensions.gbt_intv_union(internal, internal)</code> | <code>extensions.gbtreekey32</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 119 | <code>extensions.gbt_macad8_compress(internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 120 | <code>extensions.gbt_macad8_consistent(internal, macaddr8, smallint, oid, internal)</code> | <code>boolean</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 121 | <code>extensions.gbt_macad8_fetch(internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 122 | <code>extensions.gbt_macad8_penalty(internal, internal, internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 123 | <code>extensions.gbt_macad8_picksplit(internal, internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 124 | <code>extensions.gbt_macad8_same(extensions.gbtreekey16, extensions.gbtreekey16, internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 125 | <code>extensions.gbt_macad8_union(internal, internal)</code> | <code>extensions.gbtreekey16</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 126 | <code>extensions.gbt_macad_compress(internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 127 | <code>extensions.gbt_macad_consistent(internal, macaddr, smallint, oid, internal)</code> | <code>boolean</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 128 | <code>extensions.gbt_macad_fetch(internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 129 | <code>extensions.gbt_macad_penalty(internal, internal, internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 130 | <code>extensions.gbt_macad_picksplit(internal, internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 131 | <code>extensions.gbt_macad_same(extensions.gbtreekey16, extensions.gbtreekey16, internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 132 | <code>extensions.gbt_macad_union(internal, internal)</code> | <code>extensions.gbtreekey16</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 133 | <code>extensions.gbt_numeric_compress(internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 134 | <code>extensions.gbt_numeric_consistent(internal, numeric, smallint, oid, internal)</code> | <code>boolean</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 135 | <code>extensions.gbt_numeric_penalty(internal, internal, internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 136 | <code>extensions.gbt_numeric_picksplit(internal, internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 137 | <code>extensions.gbt_numeric_same(extensions.gbtreekey_var, extensions.gbtreekey_var, internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 138 | <code>extensions.gbt_numeric_union(internal, internal)</code> | <code>extensions.gbtreekey_var</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 139 | <code>extensions.gbt_oid_compress(internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 140 | <code>extensions.gbt_oid_consistent(internal, oid, smallint, oid, internal)</code> | <code>boolean</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 141 | <code>extensions.gbt_oid_distance(internal, oid, smallint, oid, internal)</code> | <code>double precision</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 142 | <code>extensions.gbt_oid_fetch(internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 143 | <code>extensions.gbt_oid_penalty(internal, internal, internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 144 | <code>extensions.gbt_oid_picksplit(internal, internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 145 | <code>extensions.gbt_oid_same(extensions.gbtreekey8, extensions.gbtreekey8, internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 146 | <code>extensions.gbt_oid_union(internal, internal)</code> | <code>extensions.gbtreekey8</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 147 | <code>extensions.gbt_text_compress(internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 148 | <code>extensions.gbt_text_consistent(internal, text, smallint, oid, internal)</code> | <code>boolean</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 149 | <code>extensions.gbt_text_penalty(internal, internal, internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 150 | <code>extensions.gbt_text_picksplit(internal, internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 151 | <code>extensions.gbt_text_same(extensions.gbtreekey_var, extensions.gbtreekey_var, internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 152 | <code>extensions.gbt_text_union(internal, internal)</code> | <code>extensions.gbtreekey_var</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 153 | <code>extensions.gbt_time_compress(internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 154 | <code>extensions.gbt_time_consistent(internal, time without time zone, smallint, oid, internal)</code> | <code>boolean</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 155 | <code>extensions.gbt_time_distance(internal, time without time zone, smallint, oid, internal)</code> | <code>double precision</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 156 | <code>extensions.gbt_time_fetch(internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 157 | <code>extensions.gbt_time_penalty(internal, internal, internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 158 | <code>extensions.gbt_time_picksplit(internal, internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 159 | <code>extensions.gbt_time_same(extensions.gbtreekey16, extensions.gbtreekey16, internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 160 | <code>extensions.gbt_time_union(internal, internal)</code> | <code>extensions.gbtreekey16</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 161 | <code>extensions.gbt_timetz_compress(internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 162 | <code>extensions.gbt_timetz_consistent(internal, time with time zone, smallint, oid, internal)</code> | <code>boolean</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 163 | <code>extensions.gbt_ts_compress(internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 164 | <code>extensions.gbt_ts_consistent(internal, timestamp without time zone, smallint, oid, internal)</code> | <code>boolean</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 165 | <code>extensions.gbt_ts_distance(internal, timestamp without time zone, smallint, oid, internal)</code> | <code>double precision</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 166 | <code>extensions.gbt_ts_fetch(internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 167 | <code>extensions.gbt_ts_penalty(internal, internal, internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 168 | <code>extensions.gbt_ts_picksplit(internal, internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 169 | <code>extensions.gbt_ts_same(extensions.gbtreekey16, extensions.gbtreekey16, internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 170 | <code>extensions.gbt_ts_union(internal, internal)</code> | <code>extensions.gbtreekey16</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 171 | <code>extensions.gbt_tstz_compress(internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 172 | <code>extensions.gbt_tstz_consistent(internal, timestamp with time zone, smallint, oid, internal)</code> | <code>boolean</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 173 | <code>extensions.gbt_tstz_distance(internal, timestamp with time zone, smallint, oid, internal)</code> | <code>double precision</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 174 | <code>extensions.gbt_uuid_compress(internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 175 | <code>extensions.gbt_uuid_consistent(internal, uuid, smallint, oid, internal)</code> | <code>boolean</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 176 | <code>extensions.gbt_uuid_fetch(internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 177 | <code>extensions.gbt_uuid_penalty(internal, internal, internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 178 | <code>extensions.gbt_uuid_picksplit(internal, internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 179 | <code>extensions.gbt_uuid_same(extensions.gbtreekey32, extensions.gbtreekey32, internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 180 | <code>extensions.gbt_uuid_union(internal, internal)</code> | <code>extensions.gbtreekey32</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 181 | <code>extensions.gbt_var_decompress(internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 182 | <code>extensions.gbt_var_fetch(internal)</code> | <code>internal</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 183 | <code>extensions.gbtreekey16_in(cstring)</code> | <code>extensions.gbtreekey16</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 184 | <code>extensions.gbtreekey16_out(extensions.gbtreekey16)</code> | <code>cstring</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 185 | <code>extensions.gbtreekey2_in(cstring)</code> | <code>extensions.gbtreekey2</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 186 | <code>extensions.gbtreekey2_out(extensions.gbtreekey2)</code> | <code>cstring</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 187 | <code>extensions.gbtreekey32_in(cstring)</code> | <code>extensions.gbtreekey32</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 188 | <code>extensions.gbtreekey32_out(extensions.gbtreekey32)</code> | <code>cstring</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 189 | <code>extensions.gbtreekey4_in(cstring)</code> | <code>extensions.gbtreekey4</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 190 | <code>extensions.gbtreekey4_out(extensions.gbtreekey4)</code> | <code>cstring</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 191 | <code>extensions.gbtreekey8_in(cstring)</code> | <code>extensions.gbtreekey8</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 192 | <code>extensions.gbtreekey8_out(extensions.gbtreekey8)</code> | <code>cstring</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 193 | <code>extensions.gbtreekey_var_in(cstring)</code> | <code>extensions.gbtreekey_var</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 194 | <code>extensions.gbtreekey_var_out(extensions.gbtreekey_var)</code> | <code>cstring</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 195 | <code>extensions.gen_random_bytes(integer)</code> | <code>bytea</code> | <code>pgcrypto</code> | <code>c</code> | função | <code>VOLATILE</code> | <code>SAFE</code> | invoker |
| 196 | <code>extensions.gen_random_uuid()</code> | <code>uuid</code> | <code>pgcrypto</code> | <code>c</code> | função | <code>VOLATILE</code> | <code>SAFE</code> | invoker |
| 197 | <code>extensions.gen_salt(text)</code> | <code>text</code> | <code>pgcrypto</code> | <code>c</code> | função | <code>VOLATILE</code> | <code>SAFE</code> | invoker |
| 198 | <code>extensions.gen_salt(text, integer)</code> | <code>text</code> | <code>pgcrypto</code> | <code>c</code> | função | <code>VOLATILE</code> | <code>SAFE</code> | invoker |
| 199 | <code>extensions.gin_extract_query_trgm(text, internal, smallint, internal, internal, internal, internal)</code> | <code>internal</code> | <code>pg_trgm</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 200 | <code>extensions.gin_extract_value_trgm(text, internal)</code> | <code>internal</code> | <code>pg_trgm</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 201 | <code>extensions.gin_trgm_consistent(internal, smallint, text, integer, internal, internal, internal, internal)</code> | <code>boolean</code> | <code>pg_trgm</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 202 | <code>extensions.gin_trgm_triconsistent(internal, smallint, text, integer, internal, internal, internal)</code> | <code>"char"</code> | <code>pg_trgm</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 203 | <code>extensions.grant_pg_cron_access()</code> | <code>event_trigger</code> | <code>extensions</code> | <code>plpgsql</code> | função | <code>VOLATILE</code> | <code>UNSAFE</code> | invoker |
| 204 | <code>extensions.grant_pg_graphql_access()</code> | <code>event_trigger</code> | <code>extensions</code> | <code>plpgsql</code> | função | <code>VOLATILE</code> | <code>UNSAFE</code> | invoker |
| 205 | <code>extensions.grant_pg_net_access()</code> | <code>event_trigger</code> | <code>extensions</code> | <code>plpgsql</code> | função | <code>VOLATILE</code> | <code>UNSAFE</code> | invoker |
| 206 | <code>extensions.gtrgm_compress(internal)</code> | <code>internal</code> | <code>pg_trgm</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 207 | <code>extensions.gtrgm_consistent(internal, text, smallint, oid, internal)</code> | <code>boolean</code> | <code>pg_trgm</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 208 | <code>extensions.gtrgm_decompress(internal)</code> | <code>internal</code> | <code>pg_trgm</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 209 | <code>extensions.gtrgm_distance(internal, text, smallint, oid, internal)</code> | <code>double precision</code> | <code>pg_trgm</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 210 | <code>extensions.gtrgm_in(cstring)</code> | <code>extensions.gtrgm</code> | <code>pg_trgm</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 211 | <code>extensions.gtrgm_options(internal)</code> | <code>void</code> | <code>pg_trgm</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 212 | <code>extensions.gtrgm_out(extensions.gtrgm)</code> | <code>cstring</code> | <code>pg_trgm</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 213 | <code>extensions.gtrgm_penalty(internal, internal, internal)</code> | <code>internal</code> | <code>pg_trgm</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 214 | <code>extensions.gtrgm_picksplit(internal, internal)</code> | <code>internal</code> | <code>pg_trgm</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 215 | <code>extensions.gtrgm_same(extensions.gtrgm, extensions.gtrgm, internal)</code> | <code>internal</code> | <code>pg_trgm</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 216 | <code>extensions.gtrgm_union(internal, internal)</code> | <code>extensions.gtrgm</code> | <code>pg_trgm</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 217 | <code>extensions.hmac(bytea, bytea, text)</code> | <code>bytea</code> | <code>pgcrypto</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 218 | <code>extensions.hmac(text, text, text)</code> | <code>bytea</code> | <code>pgcrypto</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 219 | <code>extensions.int2_dist(smallint, smallint)</code> | <code>smallint</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 220 | <code>extensions.int4_dist(integer, integer)</code> | <code>integer</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 221 | <code>extensions.int8_dist(bigint, bigint)</code> | <code>bigint</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 222 | <code>extensions.interval_dist(interval, interval)</code> | <code>interval</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 223 | <code>extensions.oid_dist(oid, oid)</code> | <code>oid</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 224 | <code>extensions.pg_stat_statements(showtext boolean, OUT userid oid, OUT dbid oid, OUT toplevel boolean, OUT queryid bigint, OUT query text, OUT plans bigint, OUT total_plan_time double precision, OUT min_plan_time double precision, OUT max_plan_time double precision, OUT mean_plan_time double precision, OUT stddev_plan_time double precision, OUT calls bigint, OUT total_exec_time double precision, OUT min_exec_time double precision, OUT max_exec_time double precision, OUT mean_exec_time double precision, OUT stddev_exec_time double precision, OUT rows bigint, OUT shared_blks_hit bigint, OUT shared_blks_read bigint, OUT shared_blks_dirtied bigint, OUT shared_blks_written bigint, OUT local_blks_hit bigint, OUT local_blks_read bigint, OUT local_blks_dirtied bigint, OUT local_blks_written bigint, OUT temp_blks_read bigint, OUT temp_blks_written bigint, OUT shared_blk_read_time double precision, OUT shared_blk_write_time double precision, OUT local_blk_read_time double precision, OUT local_blk_write_time double precision, OUT temp_blk_read_time double precision, OUT temp_blk_write_time double precision, OUT wal_records bigint, OUT wal_fpi bigint, OUT wal_bytes numeric, OUT jit_functions bigint, OUT jit_generation_time double precision, OUT jit_inlining_count bigint, OUT jit_inlining_time double precision, OUT jit_optimization_count bigint, OUT jit_optimization_time double precision, OUT jit_emission_count bigint, OUT jit_emission_time double precision, OUT jit_deform_count bigint, OUT jit_deform_time double precision, OUT stats_since timestamp with time zone, OUT minmax_stats_since timestamp with time zone)</code> | <code>SETOF record</code> | <code>pg_stat_statements</code> | <code>c</code> | função | <code>VOLATILE</code> | <code>SAFE</code> | invoker |
| 225 | <code>extensions.pg_stat_statements_info(OUT dealloc bigint, OUT stats_reset timestamp with time zone)</code> | <code>record</code> | <code>pg_stat_statements</code> | <code>c</code> | função | <code>VOLATILE</code> | <code>SAFE</code> | invoker |
| 226 | <code>extensions.pg_stat_statements_reset(userid oid, dbid oid, queryid bigint, minmax_only boolean)</code> | <code>timestamp with time zone</code> | <code>pg_stat_statements</code> | <code>c</code> | função | <code>VOLATILE</code> | <code>SAFE</code> | invoker |
| 227 | <code>extensions.pgp_armor_headers(text, OUT key text, OUT value text)</code> | <code>SETOF record</code> | <code>pgcrypto</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 228 | <code>extensions.pgp_key_id(bytea)</code> | <code>text</code> | <code>pgcrypto</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 229 | <code>extensions.pgp_pub_decrypt(bytea, bytea)</code> | <code>text</code> | <code>pgcrypto</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 230 | <code>extensions.pgp_pub_decrypt(bytea, bytea, text)</code> | <code>text</code> | <code>pgcrypto</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 231 | <code>extensions.pgp_pub_decrypt(bytea, bytea, text, text)</code> | <code>text</code> | <code>pgcrypto</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 232 | <code>extensions.pgp_pub_decrypt_bytea(bytea, bytea)</code> | <code>bytea</code> | <code>pgcrypto</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 233 | <code>extensions.pgp_pub_decrypt_bytea(bytea, bytea, text)</code> | <code>bytea</code> | <code>pgcrypto</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 234 | <code>extensions.pgp_pub_decrypt_bytea(bytea, bytea, text, text)</code> | <code>bytea</code> | <code>pgcrypto</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 235 | <code>extensions.pgp_pub_encrypt(text, bytea)</code> | <code>bytea</code> | <code>pgcrypto</code> | <code>c</code> | função | <code>VOLATILE</code> | <code>SAFE</code> | invoker |
| 236 | <code>extensions.pgp_pub_encrypt(text, bytea, text)</code> | <code>bytea</code> | <code>pgcrypto</code> | <code>c</code> | função | <code>VOLATILE</code> | <code>SAFE</code> | invoker |
| 237 | <code>extensions.pgp_pub_encrypt_bytea(bytea, bytea)</code> | <code>bytea</code> | <code>pgcrypto</code> | <code>c</code> | função | <code>VOLATILE</code> | <code>SAFE</code> | invoker |
| 238 | <code>extensions.pgp_pub_encrypt_bytea(bytea, bytea, text)</code> | <code>bytea</code> | <code>pgcrypto</code> | <code>c</code> | função | <code>VOLATILE</code> | <code>SAFE</code> | invoker |
| 239 | <code>extensions.pgp_sym_decrypt(bytea, text)</code> | <code>text</code> | <code>pgcrypto</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 240 | <code>extensions.pgp_sym_decrypt(bytea, text, text)</code> | <code>text</code> | <code>pgcrypto</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 241 | <code>extensions.pgp_sym_decrypt_bytea(bytea, text)</code> | <code>bytea</code> | <code>pgcrypto</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 242 | <code>extensions.pgp_sym_decrypt_bytea(bytea, text, text)</code> | <code>bytea</code> | <code>pgcrypto</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 243 | <code>extensions.pgp_sym_encrypt(text, text)</code> | <code>bytea</code> | <code>pgcrypto</code> | <code>c</code> | função | <code>VOLATILE</code> | <code>SAFE</code> | invoker |
| 244 | <code>extensions.pgp_sym_encrypt(text, text, text)</code> | <code>bytea</code> | <code>pgcrypto</code> | <code>c</code> | função | <code>VOLATILE</code> | <code>SAFE</code> | invoker |
| 245 | <code>extensions.pgp_sym_encrypt_bytea(bytea, text)</code> | <code>bytea</code> | <code>pgcrypto</code> | <code>c</code> | função | <code>VOLATILE</code> | <code>SAFE</code> | invoker |
| 246 | <code>extensions.pgp_sym_encrypt_bytea(bytea, text, text)</code> | <code>bytea</code> | <code>pgcrypto</code> | <code>c</code> | função | <code>VOLATILE</code> | <code>SAFE</code> | invoker |
| 247 | <code>extensions.pgrst_ddl_watch()</code> | <code>event_trigger</code> | <code>extensions</code> | <code>plpgsql</code> | função | <code>VOLATILE</code> | <code>UNSAFE</code> | invoker |
| 248 | <code>extensions.pgrst_drop_watch()</code> | <code>event_trigger</code> | <code>extensions</code> | <code>plpgsql</code> | função | <code>VOLATILE</code> | <code>UNSAFE</code> | invoker |
| 249 | <code>extensions.set_graphql_placeholder()</code> | <code>event_trigger</code> | <code>extensions</code> | <code>plpgsql</code> | função | <code>VOLATILE</code> | <code>UNSAFE</code> | invoker |
| 250 | <code>extensions.set_limit(real)</code> | <code>real</code> | <code>pg_trgm</code> | <code>c</code> | função | <code>VOLATILE</code> | <code>UNSAFE</code> | invoker |
| 251 | <code>extensions.show_limit()</code> | <code>real</code> | <code>pg_trgm</code> | <code>c</code> | função | <code>STABLE</code> | <code>SAFE</code> | invoker |
| 252 | <code>extensions.show_trgm(text)</code> | <code>text[]</code> | <code>pg_trgm</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 253 | <code>extensions.similarity(text, text)</code> | <code>real</code> | <code>pg_trgm</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 254 | <code>extensions.similarity_dist(text, text)</code> | <code>real</code> | <code>pg_trgm</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 255 | <code>extensions.similarity_op(text, text)</code> | <code>boolean</code> | <code>pg_trgm</code> | <code>c</code> | função | <code>STABLE</code> | <code>SAFE</code> | invoker |
| 256 | <code>extensions.strict_word_similarity(text, text)</code> | <code>real</code> | <code>pg_trgm</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 257 | <code>extensions.strict_word_similarity_commutator_op(text, text)</code> | <code>boolean</code> | <code>pg_trgm</code> | <code>c</code> | função | <code>STABLE</code> | <code>SAFE</code> | invoker |
| 258 | <code>extensions.strict_word_similarity_dist_commutator_op(text, text)</code> | <code>real</code> | <code>pg_trgm</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 259 | <code>extensions.strict_word_similarity_dist_op(text, text)</code> | <code>real</code> | <code>pg_trgm</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 260 | <code>extensions.strict_word_similarity_op(text, text)</code> | <code>boolean</code> | <code>pg_trgm</code> | <code>c</code> | função | <code>STABLE</code> | <code>SAFE</code> | invoker |
| 261 | <code>extensions.time_dist(time without time zone, time without time zone)</code> | <code>interval</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 262 | <code>extensions.ts_dist(timestamp without time zone, timestamp without time zone)</code> | <code>interval</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 263 | <code>extensions.tstz_dist(timestamp with time zone, timestamp with time zone)</code> | <code>interval</code> | <code>btree_gist</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 264 | <code>extensions.uuid_generate_v1()</code> | <code>uuid</code> | <code>uuid-ossp</code> | <code>c</code> | função | <code>VOLATILE</code> | <code>SAFE</code> | invoker |
| 265 | <code>extensions.uuid_generate_v1mc()</code> | <code>uuid</code> | <code>uuid-ossp</code> | <code>c</code> | função | <code>VOLATILE</code> | <code>SAFE</code> | invoker |
| 266 | <code>extensions.uuid_generate_v3(namespace uuid, name text)</code> | <code>uuid</code> | <code>uuid-ossp</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 267 | <code>extensions.uuid_generate_v4()</code> | <code>uuid</code> | <code>uuid-ossp</code> | <code>c</code> | função | <code>VOLATILE</code> | <code>SAFE</code> | invoker |
| 268 | <code>extensions.uuid_generate_v5(namespace uuid, name text)</code> | <code>uuid</code> | <code>uuid-ossp</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 269 | <code>extensions.uuid_nil()</code> | <code>uuid</code> | <code>uuid-ossp</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 270 | <code>extensions.uuid_ns_dns()</code> | <code>uuid</code> | <code>uuid-ossp</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 271 | <code>extensions.uuid_ns_oid()</code> | <code>uuid</code> | <code>uuid-ossp</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 272 | <code>extensions.uuid_ns_url()</code> | <code>uuid</code> | <code>uuid-ossp</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 273 | <code>extensions.uuid_ns_x500()</code> | <code>uuid</code> | <code>uuid-ossp</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 274 | <code>extensions.word_similarity(text, text)</code> | <code>real</code> | <code>pg_trgm</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 275 | <code>extensions.word_similarity_commutator_op(text, text)</code> | <code>boolean</code> | <code>pg_trgm</code> | <code>c</code> | função | <code>STABLE</code> | <code>SAFE</code> | invoker |
| 276 | <code>extensions.word_similarity_dist_commutator_op(text, text)</code> | <code>real</code> | <code>pg_trgm</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 277 | <code>extensions.word_similarity_dist_op(text, text)</code> | <code>real</code> | <code>pg_trgm</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>SAFE</code> | invoker |
| 278 | <code>extensions.word_similarity_op(text, text)</code> | <code>boolean</code> | <code>pg_trgm</code> | <code>c</code> | função | <code>STABLE</code> | <code>SAFE</code> | invoker |
| 279 | <code>graphql_public.graphql("operationName" text, query text, variables jsonb, extensions jsonb)</code> | <code>jsonb</code> | <code>graphql_public</code> | <code>plpgsql</code> | função | <code>VOLATILE</code> | <code>UNSAFE</code> | invoker |
| 280 | <code>realtime.apply_rls(wal jsonb, max_record_bytes integer)</code> | <code>SETOF realtime.wal_rls</code> | <code>realtime</code> | <code>plpgsql</code> | função | <code>VOLATILE</code> | <code>UNSAFE</code> | invoker |
| 281 | <code>realtime.broadcast_changes(topic_name text, event_name text, operation text, table_name text, table_schema text, new record, old record, level text)</code> | <code>void</code> | <code>realtime</code> | <code>plpgsql</code> | função | <code>VOLATILE</code> | <code>UNSAFE</code> | invoker |
| 282 | <code>realtime.build_prepared_statement_sql(prepared_statement_name text, entity regclass, columns realtime.wal_column[])</code> | <code>text</code> | <code>realtime</code> | <code>sql</code> | função | <code>VOLATILE</code> | <code>UNSAFE</code> | invoker |
| 283 | <code>realtime.cast(val text, type_ regtype)</code> | <code>jsonb</code> | <code>realtime</code> | <code>plpgsql</code> | função | <code>IMMUTABLE</code> | <code>UNSAFE</code> | invoker |
| 284 | <code>realtime.check_equality_op(op realtime.equality_op, type_ regtype, val_1 text, val_2 text)</code> | <code>boolean</code> | <code>realtime</code> | <code>plpgsql</code> | função | <code>IMMUTABLE</code> | <code>UNSAFE</code> | invoker |
| 285 | <code>realtime.check_equality_op(op realtime.equality_op, type_ regtype, val_1 text, val_2 text, negate boolean)</code> | <code>boolean</code> | <code>realtime</code> | <code>plpgsql</code> | função | <code>STABLE</code> | <code>UNSAFE</code> | invoker |
| 286 | <code>realtime.is_visible_through_filters(columns realtime.wal_column[], filters realtime.user_defined_filter[])</code> | <code>boolean</code> | <code>realtime</code> | <code>sql</code> | função | <code>STABLE</code> | <code>UNSAFE</code> | invoker |
| 287 | <code>realtime.list_changes(publication name, slot_name name, max_changes integer, max_record_bytes integer)</code> | <code>TABLE(wal jsonb, is_rls_enabled boolean, subscription_ids uuid[], errors text[], slot_changes_count bigint)</code> | <code>realtime</code> | <code>sql</code> | função | <code>VOLATILE</code> | <code>UNSAFE</code> | invoker |
| 288 | <code>realtime.quote_wal2json(entity regclass)</code> | <code>text</code> | <code>realtime</code> | <code>sql</code> | função | <code>IMMUTABLE</code> | <code>UNSAFE</code> | invoker |
| 289 | <code>realtime.send(payload jsonb, event text, topic text, private boolean)</code> | <code>void</code> | <code>realtime</code> | <code>plpgsql</code> | função | <code>VOLATILE</code> | <code>UNSAFE</code> | invoker |
| 290 | <code>realtime.send_binary(payload bytea, event text, topic text, private boolean)</code> | <code>void</code> | <code>realtime</code> | <code>plpgsql</code> | função | <code>VOLATILE</code> | <code>UNSAFE</code> | invoker |
| 291 | <code>realtime.subscription_check_filters()</code> | <code>trigger</code> | <code>realtime</code> | <code>plpgsql</code> | função | <code>VOLATILE</code> | <code>UNSAFE</code> | invoker |
| 292 | <code>realtime.to_regrole(role_name text)</code> | <code>regrole</code> | <code>realtime</code> | <code>sql</code> | função | <code>IMMUTABLE</code> | <code>UNSAFE</code> | invoker |
| 293 | <code>realtime.topic()</code> | <code>text</code> | <code>realtime</code> | <code>sql</code> | função | <code>STABLE</code> | <code>UNSAFE</code> | invoker |
| 294 | <code>realtime.wal2json_escape_identifier(name text)</code> | <code>text</code> | <code>realtime</code> | <code>sql</code> | função | <code>IMMUTABLE</code> | <code>UNSAFE</code> | invoker |
| 295 | <code>storage.allow_any_operation(expected_operations text[])</code> | <code>boolean</code> | <code>storage</code> | <code>sql</code> | função | <code>STABLE</code> | <code>UNSAFE</code> | invoker |
| 296 | <code>storage.allow_only_operation(expected_operation text)</code> | <code>boolean</code> | <code>storage</code> | <code>sql</code> | função | <code>STABLE</code> | <code>UNSAFE</code> | invoker |
| 297 | <code>storage.can_insert_object(bucketid text, name text, owner uuid, metadata jsonb)</code> | <code>void</code> | <code>storage</code> | <code>plpgsql</code> | função | <code>VOLATILE</code> | <code>UNSAFE</code> | invoker |
| 298 | <code>storage.enforce_bucket_name_length()</code> | <code>trigger</code> | <code>storage</code> | <code>plpgsql</code> | função | <code>VOLATILE</code> | <code>UNSAFE</code> | invoker |
| 299 | <code>storage.extension(name text)</code> | <code>text</code> | <code>storage</code> | <code>plpgsql</code> | função | <code>IMMUTABLE</code> | <code>UNSAFE</code> | invoker |
| 300 | <code>storage.filename(name text)</code> | <code>text</code> | <code>storage</code> | <code>plpgsql</code> | função | <code>IMMUTABLE</code> | <code>UNSAFE</code> | invoker |
| 301 | <code>storage.foldername(name text)</code> | <code>text[]</code> | <code>storage</code> | <code>plpgsql</code> | função | <code>IMMUTABLE</code> | <code>UNSAFE</code> | invoker |
| 302 | <code>storage.get_common_prefix(p_key text, p_prefix text, p_delimiter text)</code> | <code>text</code> | <code>storage</code> | <code>sql</code> | função | <code>IMMUTABLE</code> | <code>UNSAFE</code> | invoker |
| 303 | <code>storage.get_size_by_bucket()</code> | <code>TABLE(size bigint, bucket_id text)</code> | <code>storage</code> | <code>plpgsql</code> | função | <code>STABLE</code> | <code>UNSAFE</code> | invoker |
| 304 | <code>storage.list_multipart_uploads_with_delimiter(bucket_id text, prefix_param text, delimiter_param text, max_keys integer, next_key_token text, next_upload_token text)</code> | <code>TABLE(key text, id text, created_at timestamp with time zone)</code> | <code>storage</code> | <code>plpgsql</code> | função | <code>VOLATILE</code> | <code>UNSAFE</code> | invoker |
| 305 | <code>storage.list_objects_with_delimiter(_bucket_id text, prefix_param text, delimiter_param text, max_keys integer, start_after text, next_token text, sort_order text)</code> | <code>TABLE(name text, id uuid, metadata jsonb, updated_at timestamp with time zone, created_at timestamp with time zone, last_accessed_at timestamp with time zone)</code> | <code>storage</code> | <code>plpgsql</code> | função | <code>STABLE</code> | <code>UNSAFE</code> | invoker |
| 306 | <code>storage.operation()</code> | <code>text</code> | <code>storage</code> | <code>plpgsql</code> | função | <code>STABLE</code> | <code>UNSAFE</code> | invoker |
| 307 | <code>storage.protect_delete()</code> | <code>trigger</code> | <code>storage</code> | <code>plpgsql</code> | função | <code>VOLATILE</code> | <code>UNSAFE</code> | invoker |
| 308 | <code>storage.search(prefix text, bucketname text, limits integer, levels integer, offsets integer, search text, sortcolumn text, sortorder text)</code> | <code>TABLE(name text, id uuid, updated_at timestamp with time zone, created_at timestamp with time zone, last_accessed_at timestamp with time zone, metadata jsonb)</code> | <code>storage</code> | <code>plpgsql</code> | função | <code>STABLE</code> | <code>UNSAFE</code> | invoker |
| 309 | <code>storage.search_by_timestamp(p_prefix text, p_bucket_id text, p_limit integer, p_level integer, p_start_after text, p_sort_order text, p_sort_column text, p_sort_column_after text)</code> | <code>TABLE(key text, name text, id uuid, updated_at timestamp with time zone, created_at timestamp with time zone, last_accessed_at timestamp with time zone, metadata jsonb)</code> | <code>storage</code> | <code>plpgsql</code> | função | <code>STABLE</code> | <code>UNSAFE</code> | invoker |
| 310 | <code>storage.search_v2(prefix text, bucket_name text, limits integer, levels integer, start_after text, sort_order text, sort_column text, sort_column_after text)</code> | <code>TABLE(key text, name text, id uuid, updated_at timestamp with time zone, created_at timestamp with time zone, last_accessed_at timestamp with time zone, metadata jsonb)</code> | <code>storage</code> | <code>plpgsql</code> | função | <code>STABLE</code> | <code>UNSAFE</code> | invoker |
| 311 | <code>storage.update_updated_at_column()</code> | <code>trigger</code> | <code>storage</code> | <code>plpgsql</code> | função | <code>VOLATILE</code> | <code>UNSAFE</code> | invoker |
| 312 | <code>vault._crypto_aead_det_decrypt(message bytea, additional bytea, key_id bigint, context bytea, nonce bytea)</code> | <code>bytea</code> | <code>supabase_vault</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>UNSAFE</code> | invoker |
| 313 | <code>vault._crypto_aead_det_encrypt(message bytea, additional bytea, key_id bigint, context bytea, nonce bytea)</code> | <code>bytea</code> | <code>supabase_vault</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>UNSAFE</code> | invoker |
| 314 | <code>vault._crypto_aead_det_noncegen()</code> | <code>bytea</code> | <code>supabase_vault</code> | <code>c</code> | função | <code>IMMUTABLE</code> | <code>UNSAFE</code> | invoker |
| 315 | <code>vault.create_secret(new_secret text, new_name text, new_description text, new_key_id uuid)</code> | <code>uuid</code> | <code>supabase_vault</code> | <code>plpgsql</code> | função | <code>VOLATILE</code> | <code>UNSAFE</code> | definer |
| 316 | <code>vault.update_secret(secret_id uuid, new_secret text, new_name text, new_description text, new_key_id uuid)</code> | <code>void</code> | <code>supabase_vault</code> | <code>plpgsql</code> | função | <code>VOLATILE</code> | <code>UNSAFE</code> | definer |

## 12. Enums, extensões, sequências e publicações

### 12.1 Enums

| Schema | Enum | Valores na ordem |
|---|---|---|
| <code>auth</code> | <code>aal_level</code> | <code>aal1</code>, <code>aal2</code>, <code>aal3</code> |
| <code>auth</code> | <code>code_challenge_method</code> | <code>s256</code>, <code>plain</code> |
| <code>auth</code> | <code>factor_status</code> | <code>unverified</code>, <code>verified</code> |
| <code>auth</code> | <code>factor_type</code> | <code>totp</code>, <code>webauthn</code>, <code>phone</code> |
| <code>auth</code> | <code>oauth_authorization_status</code> | <code>pending</code>, <code>approved</code>, <code>denied</code>, <code>expired</code> |
| <code>auth</code> | <code>oauth_client_type</code> | <code>public</code>, <code>confidential</code> |
| <code>auth</code> | <code>oauth_registration_type</code> | <code>dynamic</code>, <code>manual</code> |
| <code>auth</code> | <code>oauth_response_type</code> | <code>code</code> |
| <code>auth</code> | <code>one_time_token_type</code> | <code>confirmation_token</code>, <code>reauthentication_token</code>, <code>recovery_token</code>, <code>email_change_token_new</code>, <code>email_change_token_current</code>, <code>phone_change_token</code> |
| <code>realtime</code> | <code>action</code> | <code>INSERT</code>, <code>UPDATE</code>, <code>DELETE</code>, <code>TRUNCATE</code>, <code>ERROR</code> |
| <code>realtime</code> | <code>equality_op</code> | <code>eq</code>, <code>neq</code>, <code>lt</code>, <code>lte</code>, <code>gt</code>, <code>gte</code>, <code>in</code>, <code>like</code>, <code>ilike</code>, <code>is</code>, <code>match</code>, <code>imatch</code>, <code>isdistinct</code> |
| <code>storage</code> | <code>buckettype</code> | <code>STANDARD</code>, <code>ANALYTICS</code>, <code>VECTOR</code> |

### 12.2 Extensões instaladas

| Extensão | Versão | Schema | Descrição |
|---|---|---|---|
| <code>btree_gist</code> | <code>1.7</code> | <code>extensions</code> | support for indexing common datatypes in GiST |
| <code>pg_stat_statements</code> | <code>1.11</code> | <code>extensions</code> | track planning and execution statistics of all SQL statements executed |
| <code>pg_trgm</code> | <code>1.6</code> | <code>extensions</code> | text similarity measurement and index searching based on trigrams |
| <code>pgcrypto</code> | <code>1.3</code> | <code>extensions</code> | cryptographic functions |
| <code>plpgsql</code> | <code>1.0</code> | <code>pg_catalog</code> | PL/pgSQL procedural language |
| <code>supabase_vault</code> | <code>0.3.1</code> | <code>vault</code> | Supabase Vault Extension |
| <code>uuid-ossp</code> | <code>1.1</code> | <code>extensions</code> | generate universally unique identifiers (UUIDs) |

### 12.3 Sequências

| Sequência | Tipo | Início | Incremento | Mínimo | Máximo | Cache | Cíclica |
|---|---|---:|---:|---:|---:|---:|---|
| <code>auditoria.change_log_id_seq</code> | <code>bigint</code> | 1 | 1 | 1 | 9223372036854775807 | 1 | não |
| <code>auth.refresh_tokens_id_seq</code> | <code>bigint</code> | 1 | 1 | 1 | 9223372036854775807 | 1 | não |
| <code>public.opportunity_number_seq</code> | <code>bigint</code> | 1000 | 1 | 1 | 9223372036854775807 | 1 | não |
| <code>realtime.subscription_id_seq</code> | <code>bigint</code> | 1 | 1 | 1 | 9223372036854775807 | 1 | não |

### 12.4 Publicações lógicas

| Publicação | Todas as tabelas | Operações | Tabelas explícitas |
|---|---|---|---|
| <code>supabase_realtime</code> | não | <code>INSERT, UPDATE, DELETE, TRUNCATE</code> | — |

## 13. Segurança e matriz de acesso

### 13.1 Matriz funcional

| Papel | Escopo funcional esperado | Mecanismo |
|---|---|---|
| Consultor | Escolas e oportunidades da própria carteira/território vigente | RLS + `obter_consultor_atual_id` + funções `pode_acessar_*` |
| Gerente Regional | Equipe e região sob sua responsabilidade | Papéis vigentes + regras de acesso |
| Gerente Nacional | Operação nacional conforme hierarquia | Papéis vigentes + regras de acesso |
| Diretoria | Visão ampla, aprovações e decisões de maior alçada | Hierarquia + alçadas comerciais |
| Administrador | Cadastros mestres e operação completa | `pode_gerenciar_dados_mestres` e políticas administrativas |
| `anon` | Somente interfaces explicitamente públicas, como proposta por token | Grants/RPC específica; sem acesso geral às tabelas |
| `authenticated` | Acesso submetido a RLS e ao perfil do usuário | JWT do Supabase Auth |
| `service_role` | Integrações e tarefas exclusivamente no servidor | Bypass de RLS; nunca expor no navegador |

### 13.2 Privilégios por schema

| Schema | Papel | Privilégio | Pode conceder |
|---|---|---|---|
| <code>auditoria</code> | <code>postgres</code> | <code>CREATE</code> | não |
| <code>auditoria</code> | <code>postgres</code> | <code>USAGE</code> | não |
| <code>auditoria</code> | <code>service_role</code> | <code>USAGE</code> | não |
| <code>auth</code> | <code>anon</code> | <code>USAGE</code> | não |
| <code>auth</code> | <code>authenticated</code> | <code>USAGE</code> | não |
| <code>auth</code> | <code>dashboard_user</code> | <code>CREATE</code> | não |
| <code>auth</code> | <code>dashboard_user</code> | <code>USAGE</code> | não |
| <code>auth</code> | <code>postgres</code> | <code>USAGE</code> | não |
| <code>auth</code> | <code>service_role</code> | <code>USAGE</code> | não |
| <code>auth</code> | <code>supabase_admin</code> | <code>CREATE</code> | não |
| <code>auth</code> | <code>supabase_admin</code> | <code>USAGE</code> | não |
| <code>auth</code> | <code>supabase_auth_admin</code> | <code>CREATE</code> | não |
| <code>auth</code> | <code>supabase_auth_admin</code> | <code>USAGE</code> | não |
| <code>extensions</code> | <code>anon</code> | <code>USAGE</code> | não |
| <code>extensions</code> | <code>authenticated</code> | <code>USAGE</code> | não |
| <code>extensions</code> | <code>dashboard_user</code> | <code>CREATE</code> | não |
| <code>extensions</code> | <code>dashboard_user</code> | <code>USAGE</code> | não |
| <code>extensions</code> | <code>postgres</code> | <code>CREATE</code> | não |
| <code>extensions</code> | <code>postgres</code> | <code>USAGE</code> | não |
| <code>extensions</code> | <code>service_role</code> | <code>USAGE</code> | não |
| <code>graphql</code> | <code>anon</code> | <code>USAGE</code> | não |
| <code>graphql</code> | <code>authenticated</code> | <code>USAGE</code> | não |
| <code>graphql</code> | <code>postgres</code> | <code>USAGE</code> | sim |
| <code>graphql</code> | <code>service_role</code> | <code>USAGE</code> | não |
| <code>graphql</code> | <code>supabase_admin</code> | <code>CREATE</code> | não |
| <code>graphql</code> | <code>supabase_admin</code> | <code>USAGE</code> | não |
| <code>graphql_public</code> | <code>anon</code> | <code>USAGE</code> | não |
| <code>graphql_public</code> | <code>authenticated</code> | <code>USAGE</code> | não |
| <code>graphql_public</code> | <code>postgres</code> | <code>USAGE</code> | sim |
| <code>graphql_public</code> | <code>service_role</code> | <code>USAGE</code> | não |
| <code>graphql_public</code> | <code>supabase_admin</code> | <code>CREATE</code> | não |
| <code>graphql_public</code> | <code>supabase_admin</code> | <code>USAGE</code> | não |
| <code>integracao</code> | <code>postgres</code> | <code>CREATE</code> | não |
| <code>integracao</code> | <code>postgres</code> | <code>USAGE</code> | não |
| <code>integracao</code> | <code>service_role</code> | <code>USAGE</code> | não |
| <code>private</code> | <code>postgres</code> | <code>CREATE</code> | não |
| <code>private</code> | <code>postgres</code> | <code>USAGE</code> | não |
| <code>public</code> | <code>PUBLIC</code> | <code>USAGE</code> | não |
| <code>public</code> | <code>anon</code> | <code>USAGE</code> | não |
| <code>public</code> | <code>authenticated</code> | <code>USAGE</code> | não |
| <code>public</code> | <code>pg_database_owner</code> | <code>CREATE</code> | não |
| <code>public</code> | <code>pg_database_owner</code> | <code>USAGE</code> | não |
| <code>public</code> | <code>postgres</code> | <code>USAGE</code> | não |
| <code>public</code> | <code>service_role</code> | <code>USAGE</code> | não |
| <code>realtime</code> | <code>anon</code> | <code>USAGE</code> | não |
| <code>realtime</code> | <code>authenticated</code> | <code>USAGE</code> | não |
| <code>realtime</code> | <code>postgres</code> | <code>USAGE</code> | sim |
| <code>realtime</code> | <code>service_role</code> | <code>USAGE</code> | não |
| <code>realtime</code> | <code>supabase_admin</code> | <code>CREATE</code> | não |
| <code>realtime</code> | <code>supabase_admin</code> | <code>USAGE</code> | não |
| <code>realtime</code> | <code>supabase_realtime_admin</code> | <code>CREATE</code> | sim |
| <code>realtime</code> | <code>supabase_realtime_admin</code> | <code>USAGE</code> | sim |
| <code>storage</code> | <code>anon</code> | <code>USAGE</code> | não |
| <code>storage</code> | <code>authenticated</code> | <code>USAGE</code> | não |
| <code>storage</code> | <code>dashboard_user</code> | <code>CREATE</code> | não |
| <code>storage</code> | <code>dashboard_user</code> | <code>USAGE</code> | não |
| <code>storage</code> | <code>postgres</code> | <code>USAGE</code> | sim |
| <code>storage</code> | <code>service_role</code> | <code>USAGE</code> | não |
| <code>storage</code> | <code>supabase_admin</code> | <code>CREATE</code> | não |
| <code>storage</code> | <code>supabase_admin</code> | <code>USAGE</code> | não |
| <code>storage</code> | <code>supabase_storage_admin</code> | <code>CREATE</code> | sim |
| <code>storage</code> | <code>supabase_storage_admin</code> | <code>USAGE</code> | sim |
| <code>supabase_migrations</code> | <code>postgres</code> | <code>CREATE</code> | não |
| <code>supabase_migrations</code> | <code>postgres</code> | <code>USAGE</code> | não |
| <code>vault</code> | <code>postgres</code> | <code>USAGE</code> | sim |
| <code>vault</code> | <code>service_role</code> | <code>USAGE</code> | não |
| <code>vault</code> | <code>supabase_admin</code> | <code>CREATE</code> | não |
| <code>vault</code> | <code>supabase_admin</code> | <code>USAGE</code> | não |

### 13.3 Regras operacionais

- RLS não substitui validação transacional: mudanças críticas passam pelas RPCs.
- `service_role` e credenciais de banco são segredos de servidor.
- Tabelas de `auth`, `storage`, `realtime`, `vault` e `supabase_migrations` são administradas pela plataforma.
- Auditoria técnica e históricos de negócio possuem finalidades diferentes e devem coexistir.
- Exclusão física de dados comerciais é bloqueada por gatilhos; arquivamento é a operação esperada.

## 14. Migrações e ciclo de vida

### 14.1 Migrações do CRM aplicadas

| Versão | Nome registrado |
|---|---|
| <code>202608210001</code> | <code>foundation_and_master_data</code> |
| <code>202608210002</code> | <code>commercial_domain</code> |
| <code>202608210003</code> | <code>reference_security_audit</code> |
| <code>202608210004</code> | <code>workflows_views</code> |
| <code>202608210005</code> | <code>commercial_delete_guard</code> |
| <code>202608210006</code> | <code>fix_school_access_variable</code> |
| <code>202608210007</code> | <code>portuguese_schema</code> |

### 14.2 Política de evolução

- Alterações de schema devem ocorrer por novas migrations versionadas; migrations já publicadas não devem ser reescritas.
- Tipos TypeScript devem ser regenerados após mudanças no banco.
- Dados temporais preservam vigências anteriores; snapshots financeiros permanecem imutáveis.
- Tabelas internas do Supabase evoluem com upgrades da plataforma e não devem ser renomeadas pelo CRM.
- As contagens deste documento são informativas e devem receber nova data quando a documentação for atualizada manualmente.

## 15. Verificações de completude

| Verificação | Resultado |
|---|---|
| Schemas esperados | OK — 12/12 |
| Tabelas esperadas | OK — 104/104 |
| Tabelas do CRM | OK — 67/67 |
| Views | OK — 8/8 |
| Funções | OK — 339/339 |
| Enums | OK — 12/12 |
| Foreign keys catalogadas | OK — 197/197 |
| Primary keys | OK — 104/104 |
| Constraints UNIQUE | OK — 57/57 |
| Constraints CHECK | OK — 165/165 |
| Constraints EXCLUDE | OK — 6/6 |
| Índices | OK — 287/287 |
| Políticas RLS | OK — 163/163 |
| Gatilhos não internos | OK — 114/114 |
| Tabelas sem FK classificadas | OK — 14/14 |
| Tabelas sem colunas | OK — nenhuma |
| Conteúdo pessoal/comercial reproduzido | OK — nenhum; somente contagens e catálogos controlados |
| Segredos e credenciais | OK — não incluídos |

### 15.1 Limites conscientes

- O documento descreve o estado observado na data da fotografia; não é atualização automática.
- Corpos completos das funções não são duplicados: as migrations e a plataforma continuam sendo a fonte executável.
- Tabelas do PostgreSQL nativo (`pg_catalog` e `information_schema`) estão fora do escopo porque não pertencem ao CRM nem ao projeto Supabase.
- Definições internas do Supabase podem mudar em upgrades; qualquer edição manual nesses schemas é desaconselhada.

---

Documento encerrado com 104 tabelas descritas individualmente e 197 relacionamentos físicos catalogados.

