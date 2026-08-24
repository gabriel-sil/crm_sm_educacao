# Dicionário de dados — schema em português

> O `naming-map.json` registra a tradução histórica; as migrations posteriores
> registram as consolidações do modelo atual.
> No modelo vigente, `escolas.rede_ensino_id` é a ligação direta e obrigatória
> com `redes_ensino`; as antigas entidades intermediárias existem apenas no
> histórico imutável das migrations.

Padrão: português sem acentos, `snake_case`, tabelas no plural, `id` para PK e `<entidade>_id` para FKs.

## Tabelas e colunas

### `public.perfis_usuarios`

Anterior: `public.profiles`

| Coluna anterior | Coluna atual |
|---|---|
| `id` | `id` |
| `full_name` | `nome_completo` |
| `business_email` | `email_corporativo` |
| `phone` | `telefone` |
| `avatar_url` | `url_avatar` |
| `is_active` | `ativo` |
| `created_at` | `criado_em` |
| `updated_at` | `atualizado_em` |
| `created_by` | `criado_por` |
| `updated_by` | `atualizado_por` |
| `row_version` | `versao_registro` |

Campos comerciais consolidados nesta tabela:

| Coluna | Finalidade |
|---|---|
| `codigo_papel_acesso` | Papel atual, FK para `papeis_acesso(codigo)` |
| `matricula_funcional` | Identificador funcional único; nulo para perfis não comerciais |
| `cargo` | Cargo comercial exibido no CRM |
| `gerente_id` | Gerente atual, FK para outro `perfis_usuarios(id)` |
| `diretor_id` | Diretor atual, FK para outro `perfis_usuarios(id)` |
| `territorio_comercial_id` | Território atual, FK para `territorios_comerciais(id)` |
| `situacao_comercial` | `active`, `inactive` ou `leave` |
| `arquivado_comercial_em` | Data da inativação comercial |

As antigas tabelas `vinculos_perfis_papeis`, `consultores` e
`vinculos_consultores_territorios` foram removidas. O CRM trabalha com um papel,
um território e uma hierarquia atuais por perfil.

### `public.papeis_acesso`

Anterior: `public.roles`

| Coluna anterior | Coluna atual |
|---|---|
| `code` | `codigo` |
| `name` | `nome` |
| `hierarchy_rank` | `nivel_hierarquia` |
| `description` | `descricao` |
| `created_at` | `criado_em` |

### `public.verticais_negocio`

Anterior: `public.business_verticals`

Tabela simplificada após a padronização: mantém somente `id`, `vertical`,
`criado_em` e `atualizado_em`. A coluna `vertical` aceita exclusivamente
`Contrato` ou `Adoção`.

### `public.regioes_comerciais`

Anterior: `public.sales_regions`. O cadastro atual mantém somente `id`, `nome`,
`criado_em` e `atualizado_em`; todas as regiões são oferecidas pelo formulário
de territórios.

### `public.territorios_comerciais`

Anterior: `public.territories`

| Coluna anterior | Coluna atual |
|---|---|
| `id` | `id` |
| `code` | `codigo` |
| `name` | `nome` |
| `region_id` | `regiao_comercial_id` |
| `vertical_id` | `vertical_negocio_id` |
| `created_at` | `criado_em` |
| `updated_at` | `atualizado_em` |
| `created_by` | `criado_por` |
| `updated_by` | `atualizado_por` |
| `row_version` | `versao_registro` |

Não existe inativação ou arquivamento: todo território cadastrado permanece
disponível e pode ser editado por Diretor ou Administrador.

### `public.redes_ensino`

Anterior: `public.networks`

| Coluna anterior | Coluna atual |
|---|---|
| `id` | `id` |
| `code` | `codigo` |
| `name` | `nome` |
| `network_type` | `tipo_rede` |
| `congregation` | `congregacao` |
| `description` | `descricao` |
| `observations` | `observacoes` |
| `status` | `situacao` |
| `archived_at` | `arquivado_em` |
| `created_at` | `criado_em` |
| `updated_at` | `atualizado_em` |
| `created_by` | `criado_por` |
| `updated_by` | `atualizado_por` |
| `row_version` | `versao_registro` |

### `public.escolas`

Anterior: `public.schools`

| Coluna anterior | Coluna atual |
|---|---|
| `id` | `id` |
| `school_code` | `codigo_escola` |
| `school_name` | `nome_escola` |
| `legal_name` | `razao_social` |
| `trade_name` | `nome_fantasia` |
| `cnpj` | `cnpj` |
| `sic_code` | `codigo_sic` |
| `mec_code` | `codigo_mec` |
| `segment` | `segmento` |
| `size_label` | `porte` |
| `website` | `site` |
| `account_status` | `situacao_cadastro` |
| `archived_at` | `arquivado_em` |
| `created_at` | `criado_em` |
| `updated_at` | `atualizado_em` |
| `created_by` | `criado_por` |
| `updated_by` | `atualizado_por` |
| `row_version` | `versao_registro` |
| — | `rede_ensino_id` |

### `public.vinculos_comerciais_escolas`

Anterior: `public.school_sales_assignments`

| Coluna anterior | Coluna atual |
|---|---|
| `id` | `id` |
| `school_id` | `escola_id` |
| `territory_id` | `territorio_comercial_id` |
| `consultant_id` | `consultor_id` |
| `valid_from` | `inicio_vigencia` |
| `valid_to` | `fim_vigencia` |
| `reason` | `motivo` |
| `source` | `origem` |
| `created_at` | `criado_em` |
| `created_by` | `criado_por` |

### `public.enderecos_escolas`

Anterior: `public.school_addresses`

| Coluna anterior | Coluna atual |
|---|---|
| `id` | `id` |
| `school_id` | `escola_id` |
| `address_type` | `tipo_endereco` |
| `postal_code` | `cep` |
| `state_code` | `uf` |
| `city` | `municipio` |
| `municipality_code` | `codigo_municipio` |
| `street` | `logradouro` |
| `street_number` | `numero_logradouro` |
| `complement` | `complemento` |
| `neighborhood` | `bairro` |
| `microregion` | `microrregiao` |
| `mesoregion` | `mesorregiao` |
| `is_primary` | `principal` |
| `valid_from` | `inicio_vigencia` |
| `valid_to` | `fim_vigencia` |
| `created_at` | `criado_em` |
| `updated_at` | `atualizado_em` |
| `created_by` | `criado_por` |
| `updated_by` | `atualizado_por` |
| `row_version` | `versao_registro` |

### `public.contatos`

Anterior: `public.contacts`

| Coluna anterior | Coluna atual |
|---|---|
| `id` | `id` |
| `full_name` | `nome_completo` |
| `job_title` | `cargo` |
| `email` | `email` |
| `phone` | `telefone` |
| `archived_at` | `arquivado_em` |
| `created_at` | `criado_em` |
| `updated_at` | `atualizado_em` |
| `created_by` | `criado_por` |
| `updated_by` | `atualizado_por` |
| `row_version` | `versao_registro` |
| — | `escola_id` |
| — | `papel_relacionamento` |
| — | `principal` |
| — | `inicio_vigencia` |
| — | `fim_vigencia` |

### `public.segmentos_ensino`

Anterior: `public.education_segments`

| Coluna anterior | Coluna atual |
|---|---|
| `id` | `id` |
| `code` | `codigo` |
| `name` | `nome` |
| `display_order` | `ordem_exibicao` |
| `status` | `situacao` |

### `public.historico_matriculas_escolas`

Anterior: `public.school_enrollment_snapshots`

| Coluna anterior | Coluna atual |
|---|---|
| `id` | `id` |
| `school_id` | `escola_id` |
| `academic_year` | `ano_letivo` |
| `segment_id` | `segmento_ensino_id` |
| `grade` | `serie` |
| `student_count` | `quantidade_alunos` |
| `measured_at` | `medido_em` |
| `source` | `origem` |
| `created_at` | `criado_em` |
| `created_by` | `criado_por` |

### `public.perfis_comerciais_escolas`

Anterior: `public.school_commercial_profiles`

| Coluna anterior | Coluna atual |
|---|---|
| `school_id` | `escola_id` |
| `classification` | `classificacao` |
| `student_range` | `faixa_alunos` |
| `commercial_score` | `pontuacao_comercial` |
| `total_score` | `pontuacao_total` |
| `potential` | `potencial` |
| `province` | `provincia` |
| `confession` | `confissao` |
| `is_network` | `pertence_rede` |
| `nec` | `nec` |
| `matrix_class` | `classe_matriz` |
| `strategy` | `estrategia` |
| `mapped_opportunity` | `oportunidade_mapeada` |
| `ftd_opening` | `abertura_ftd` |
| `ai_action_plan` | `plano_acao_ia` |
| `health_score` | `pontuacao_saude` |
| `relationship_temperature` | `temperatura_relacionamento` |
| `risk_signal` | `sinal_risco` |
| `growth_potential` | `potencial_crescimento` |
| `is_key_account` | `conta_estrategica` |
| `portfolio_type` | `tipo_carteira` |
| `current_net_revenue` | `receita_liquida_atual` |
| `sm_direct_activation` | `ativacao_sm_direto` |
| `ecos_experience` | `experiencia_ecos` |
| `bett_stand` | `estande_bett` |
| `bett_sponsored` | `patrocinado_bett` |
| `pending_validation` | `validacao_pendente` |
| `created_at` | `criado_em` |
| `updated_at` | `atualizado_em` |
| `created_by` | `criado_por` |
| `updated_by` | `atualizado_por` |
| `row_version` | `versao_registro` |

### `public.produtos`

Anterior: `public.products`

| Coluna anterior | Coluna atual |
|---|---|
| `id` | `id` |
| `code` | `codigo` |
| `name` | `nome` |
| `category` | `categoria` |
| `subcategory` | `subcategoria` |
| `product_line` | `linha_produto` |
| `description` | `descricao` |
| `status` | `situacao` |
| `archived_at` | `arquivado_em` |
| `created_at` | `criado_em` |
| `updated_at` | `atualizado_em` |
| `created_by` | `criado_por` |
| `updated_by` | `atualizado_por` |
| `row_version` | `versao_registro` |

### `public.segmentos_elegiveis_produtos`

Anterior: `public.product_segment_eligibility`

| Coluna anterior | Coluna atual |
|---|---|
| `product_id` | `produto_id` |
| `segment_id` | `segmento_ensino_id` |
| `created_at` | `criado_em` |
| `created_by` | `criado_por` |

### `public.adocoes_produtos_escolas`

Anterior: `public.school_product_adoptions`

| Coluna anterior | Coluna atual |
|---|---|
| `id` | `id` |
| `school_id` | `escola_id` |
| `product_id` | `produto_id` |
| `campaign_year` | `ano_campanha` |
| `valid_from` | `inicio_vigencia` |
| `valid_to` | `fim_vigencia` |
| `source` | `origem` |
| `created_at` | `criado_em` |
| `created_by` | `criado_por` |

### `public.funis_comerciais`

Anterior: `public.pipelines`

| Coluna anterior | Coluna atual |
|---|---|
| `id` | `id` |
| `code` | `codigo` |
| `name` | `nome` |
| `description` | `descricao` |
| `display_order` | `ordem_exibicao` |
| `status` | `situacao` |
| `created_at` | `criado_em` |
| `updated_at` | `atualizado_em` |
| `created_by` | `criado_por` |
| `updated_by` | `atualizado_por` |
| `row_version` | `versao_registro` |

### `public.etapas_funis`

Anterior: `public.pipeline_stages`

| Coluna anterior | Coluna atual |
|---|---|
| `id` | `id` |
| `pipeline_id` | `funil_comercial_id` |
| `code` | `codigo` |
| `name` | `nome` |
| `display_order` | `ordem_exibicao` |
| `color` | `cor` |
| `is_terminal` | `terminal` |
| `outcome` | `resultado` |
| `status` | `situacao` |
| `created_at` | `criado_em` |
| `updated_at` | `atualizado_em` |
| `created_by` | `criado_por` |
| `updated_by` | `atualizado_por` |
| `row_version` | `versao_registro` |

### `public.regras_transicao_etapas`

Anterior: `public.pipeline_transition_rules`

| Coluna anterior | Coluna atual |
|---|---|
| `id` | `id` |
| `pipeline_id` | `funil_comercial_id` |
| `from_stage_id` | `etapa_origem_id` |
| `to_stage_id` | `etapa_destino_id` |
| `requires_core_matrix` | `exige_matriz_core` |
| `requires_simulation` | `exige_simulacao` |
| `requires_full_approval` | `exige_aprovacao_completa` |
| `only_next_stage` | `somente_proxima_etapa` |
| `confirmation_required` | `confirmacao_necessaria` |
| `created_at` | `criado_em` |
| `created_by` | `criado_por` |

### `public.categorias_mover_regras_transicao`

Anterior: `public.transition_rule_mover_categories`

| Coluna anterior | Coluna atual |
|---|---|
| `transition_rule_id` | `regra_transicao_id` |
| `category` | `categoria` |
| `display_order` | `ordem_exibicao` |

### `public.oportunidades`

Anterior: `public.opportunities`

| Coluna anterior | Coluna atual |
|---|---|
| `id` | `id` |
| `number` | `numero` |
| `school_id` | `escola_id` |
| `pipeline_id` | `funil_comercial_id` |
| `stage_id` | `etapa_funil_id` |
| `owner_consultant_id` | `consultor_responsavel_id` |
| `source_opportunity_id` | `oportunidade_origem_id` |
| `copied_from_id` | `copiado_de_id` |
| `opportunity_type` | `tipo_oportunidade` |
| `title` | `titulo` |
| `description` | `descricao` |
| `amount` | `valor` |
| `probability` | `probabilidade` |
| `next_meeting_at` | `proxima_reuniao_em` |
| `expected_close_at` | `previsao_fechamento_em` |
| `closed_at` | `fechado_em` |
| `transformed_at` | `convertido_em` |
| `archived_at` | `arquivado_em` |
| `created_at` | `criado_em` |
| `updated_at` | `atualizado_em` |
| `created_by` | `criado_por` |
| `updated_by` | `atualizado_por` |
| `row_version` | `versao_registro` |

### `public.contextos_oportunidades`

Anterior: `public.opportunity_contexts`

| Coluna anterior | Coluna atual |
|---|---|
| `opportunity_id` | `oportunidade_id` |
| `pains` | `dores` |
| `needs` | `necessidades` |
| `objective` | `objetivo` |
| `current_competitor` | `concorrente_atual` |
| `commercial_deal_type` | `tipo_negociacao_comercial` |
| `contract_years` | `anos_contrato` |
| `exit_window` | `janela_saida` |
| `commercial_strategy` | `estrategia_comercial` |
| `executive_summary` | `resumo_executivo` |
| `observations` | `observacoes` |
| `created_at` | `criado_em` |
| `updated_at` | `atualizado_em` |
| `created_by` | `criado_por` |
| `updated_by` | `atualizado_por` |
| `row_version` | `versao_registro` |

### `public.vinculos_oportunidades_contatos`

Anterior: `public.opportunity_contacts`

| Coluna anterior | Coluna atual |
|---|---|
| `id` | `id` |
| `opportunity_id` | `oportunidade_id` |
| `contact_id` | `contato_id` |
| `participation_role` | `papel_participacao` |
| `is_primary` | `principal` |
| `copied_from_id` | `copiado_de_id` |
| `created_at` | `criado_em` |
| `created_by` | `criado_por` |

### `public.historico_etapas_oportunidades`

Anterior: `public.opportunity_stage_events`

| Coluna anterior | Coluna atual |
|---|---|
| `id` | `id` |
| `opportunity_id` | `oportunidade_id` |
| `from_stage_id` | `etapa_origem_id` |
| `to_stage_id` | `etapa_destino_id` |
| `reason` | `motivo` |
| `metadata` | `metadados` |
| `changed_by` | `alterado_por` |
| `changed_at` | `alterado_em` |

### `public.atividades_oportunidades`

Anterior: `public.opportunity_activities`

| Coluna anterior | Coluna atual |
|---|---|
| `id` | `id` |
| `opportunity_id` | `oportunidade_id` |
| `activity_type` | `tipo_atividade` |
| `title` | `titulo` |
| `description` | `descricao` |
| `occurred_at` | `ocorrido_em` |
| `copied_from_id` | `copiado_de_id` |
| `created_at` | `criado_em` |
| `created_by` | `criado_por` |
| `archived_at` | `arquivado_em` |

### `public.notas_oportunidades`

Anterior: `public.opportunity_notes`

| Coluna anterior | Coluna atual |
|---|---|
| `id` | `id` |
| `opportunity_id` | `oportunidade_id` |
| `body` | `conteudo` |
| `archived_at` | `arquivado_em` |
| `copied_from_id` | `copiado_de_id` |
| `created_at` | `criado_em` |
| `updated_at` | `atualizado_em` |
| `created_by` | `criado_por` |
| `updated_by` | `atualizado_por` |
| `row_version` | `versao_registro` |

### `public.versoes_questionarios_mover`

Anterior: `public.mover_question_sets`

| Coluna anterior | Coluna atual |
|---|---|
| `id` | `id` |
| `version` | `versao` |
| `name` | `nome` |
| `effective_from` | `inicio_vigencia` |
| `retired_at` | `encerrado_em` |
| `created_at` | `criado_em` |
| `created_by` | `criado_por` |

### `public.perguntas_mover`

Anterior: `public.mover_questions`

| Coluna anterior | Coluna atual |
|---|---|
| `id` | `id` |
| `question_set_id` | `versao_questionario_id` |
| `code` | `codigo` |
| `category` | `categoria` |
| `display_order` | `ordem_exibicao` |
| `question_text` | `texto_pergunta` |
| `max_length` | `tamanho_maximo` |
| `is_required` | `obrigatorio` |
| `created_at` | `criado_em` |

### `public.respostas_mover`

Anterior: `public.mover_answers`

| Coluna anterior | Coluna atual |
|---|---|
| `id` | `id` |
| `opportunity_id` | `oportunidade_id` |
| `question_id` | `pergunta_id` |
| `answer_text` | `texto_resposta` |
| `answer_version` | `versao_resposta` |
| `copied_from_id` | `copiado_de_id` |
| `created_at` | `criado_em` |
| `updated_at` | `atualizado_em` |
| `created_by` | `criado_por` |
| `updated_by` | `atualizado_por` |
| `row_version` | `versao_registro` |

### `public.versoes_parametros_comerciais`

Anterior: `public.commercial_parameter_versions`

| Coluna anterior | Coluna atual |
|---|---|
| `id` | `id` |
| `version` | `versao` |
| `campaign_year` | `ano_campanha` |
| `freight_base_rate` | `taxa_frete_base` |
| `default_ecommerce_rate` | `taxa_ecommerce_padrao` |
| `loss_rate` | `taxa_perdas` |
| `ga_rate` | `taxa_despesas_gerais_administrativas` |
| `tax_rate` | `taxa_impostos` |
| `minimum_margin` | `margem_minima` |
| `attention_margin` | `margem_atencao` |
| `parameter_snapshot` | `parametros_aplicados` |
| `effective_from` | `inicio_vigencia` |
| `retired_at` | `encerrado_em` |
| `created_at` | `criado_em` |
| `created_by` | `criado_por` |

### `public.condicoes_comerciais_produtos`

Anterior: `public.parameter_product_values`

| Coluna anterior | Coluna atual |
|---|---|
| `parameter_version_id` | `versao_parametros_id` |
| `product_id` | `produto_id` |
| `price` | `preco` |
| `unit_cost` | `custo_unitario` |
| `usage_curve` | `curva_utilizacao` |
| `is_active` | `ativo` |

### `public.alcadas_aprovacao`

Anterior: `public.approval_tiers`

| Coluna anterior | Coluna atual |
|---|---|
| `parameter_version_id` | `versao_parametros_id` |
| `role_code` | `codigo_papel_acesso` |
| `max_discount` | `desconto_maximo` |
| `is_enabled` | `habilitado` |

### `public.versoes_matriz_core`

Anterior: `public.core_matrix_versions`

| Coluna anterior | Coluna atual |
|---|---|
| `id` | `id` |
| `opportunity_id` | `oportunidade_id` |
| `version` | `versao` |
| `source` | `origem` |
| `source_simulation_revision_id` | `revisao_simulacao_origem_id` |
| `is_current` | `atual` |
| `copied_from_id` | `copiado_de_id` |
| `created_at` | `criado_em` |
| `created_by` | `criado_por` |

### `public.linhas_matriz_core`

Anterior: `public.core_matrix_rows`

| Coluna anterior | Coluna atual |
|---|---|
| `id` | `id` |
| `matrix_version_id` | `versao_matriz_id` |
| `segment_id` | `segmento_ensino_id` |
| `grade` | `serie` |
| `student_count` | `quantidade_alunos` |
| `core_product_id` | `produto_core_id` |
| `discipline_count` | `quantidade_disciplinas` |
| `display_order` | `ordem_exibicao` |
| `copied_from_id` | `copiado_de_id` |

### `public.condicoes_anuais_matriz_core`

Anterior: `public.core_matrix_row_years`

| Coluna anterior | Coluna atual |
|---|---|
| `core_row_id` | `linha_core_id` |
| `contract_year` | `ano_contrato` |
| `discount_rate` | `taxa_desconto` |

### `public.simulacoes`

Anterior: `public.simulations`

| Coluna anterior | Coluna atual |
|---|---|
| `id` | `id` |
| `opportunity_id` | `oportunidade_id` |
| `name` | `nome` |
| `status` | `situacao` |
| `current_revision` | `revisao_atual` |
| `copied_from_id` | `copiado_de_id` |
| `archived_at` | `arquivado_em` |
| `created_at` | `criado_em` |
| `updated_at` | `atualizado_em` |
| `created_by` | `criado_por` |
| `updated_by` | `atualizado_por` |
| `row_version` | `versao_registro` |

### `public.revisoes_simulacoes`

Anterior: `public.simulation_revisions`

| Coluna anterior | Coluna atual |
|---|---|
| `id` | `id` |
| `simulation_id` | `simulacao_id` |
| `revision_number` | `numero_revisao` |
| `parameter_version_id` | `versao_parametros_id` |
| `school_id` | `escola_id` |
| `sale_model` | `modelo_venda` |
| `contract_years` | `anos_contrato` |
| `installments` | `quantidade_parcelas` |
| `competitor` | `concorrente` |
| `deal_type` | `tipo_negociacao` |
| `exit_window` | `janela_saida` |
| `observations` | `observacoes` |
| `gross_revenue` | `receita_bruta` |
| `negotiated_revenue` | `receita_negociada` |
| `net_revenue` | `receita_liquida` |
| `contribution` | `contribuicao` |
| `margin` | `margem` |
| `weighted_discount` | `desconto_ponderado` |
| `required_role_code` | `codigo_papel_necessario` |
| `approval_required` | `aprovacao_necessaria` |
| `policy_health` | `situacao_politica` |
| `input_snapshot` | `dados_entrada` |
| `result_snapshot` | `dados_resultado` |
| `parameter_snapshot` | `parametros_aplicados` |
| `audit_status` | `situacao_auditoria` |
| `copied_from_id` | `copiado_de_id` |
| `created_at` | `criado_em` |
| `created_by` | `criado_por` |

### `public.series_ensino_simulacoes`

Anterior: `public.simulation_series`

| Coluna anterior | Coluna atual |
|---|---|
| `id` | `id` |
| `simulation_revision_id` | `revisao_simulacao_id` |
| `segment_id` | `segmento_ensino_id` |
| `grade` | `serie` |
| `student_count` | `quantidade_alunos` |
| `discipline_count` | `quantidade_disciplinas` |
| `display_order` | `ordem_exibicao` |
| `copied_from_id` | `copiado_de_id` |

### `public.produtos_series_simulacoes`

Anterior: `public.simulation_series_products`

| Coluna anterior | Coluna atual |
|---|---|
| `id` | `id` |
| `simulation_series_id` | `serie_simulacao_id` |
| `product_id` | `produto_id` |
| `product_kind` | `tipo_produto` |
| `discount_origin` | `origem_desconto` |
| `base_discount_rate` | `taxa_desconto_base` |
| `copied_from_id` | `copiado_de_id` |

### `public.condicoes_anuais_produtos_simulacoes`

Anterior: `public.simulation_product_years`

| Coluna anterior | Coluna atual |
|---|---|
| `series_product_id` | `produto_serie_id` |
| `contract_year` | `ano_contrato` |
| `discount_rate` | `taxa_desconto` |

### `public.resultados_anuais_simulacoes`

Anterior: `public.simulation_years`

| Coluna anterior | Coluna atual |
|---|---|
| `simulation_revision_id` | `revisao_simulacao_id` |
| `contract_year` | `ano_contrato` |
| `sponsorship` | `patrocinio` |
| `sponsorship_payment_date` | `data_pagamento_patrocinio` |
| `freight_discount_rate` | `taxa_desconto_frete` |
| `gross_revenue` | `receita_bruta` |
| `discounts` | `descontos` |
| `negotiated_revenue` | `receita_negociada` |
| `bonus` | `bonificacao` |
| `freight` | `frete` |
| `ecommerce_revenue` | `receita_ecommerce` |
| `ecommerce_cost` | `custo_ecommerce` |
| `graphic_cost` | `custo_grafico` |
| `losses` | `perdas` |
| `ga` | `despesas_gerais_administrativas` |
| `net_revenue` | `receita_liquida` |
| `ebitda` | `ebitda` |
| `taxes` | `impostos` |
| `contribution` | `contribuicao` |
| `margin` | `margem` |

### `public.configuracoes_ecommerce_simulacoes`

Anterior: `public.simulation_ecommerce_settings`

| Coluna anterior | Coluna atual |
|---|---|
| `simulation_series_id` | `serie_simulacao_id` |
| `selling_price` | `preco_venda` |
| `markup_rate` | `taxa_markup` |
| `ecommerce_rate` | `taxa_ecommerce` |
| `last_edited` | `ultimo_campo_editado` |

### `public.itens_bonificacao_simulacoes`

Anterior: `public.simulation_bonus_items`

| Coluna anterior | Coluna atual |
|---|---|
| `simulation_series_id` | `serie_simulacao_id` |
| `quantity` | `quantidade` |

### `public.solicitacoes_aprovacao`

Anterior: `public.approval_requests`

| Coluna anterior | Coluna atual |
|---|---|
| `id` | `id` |
| `simulation_revision_id` | `revisao_simulacao_id` |
| `opportunity_id` | `oportunidade_id` |
| `requested_by` | `solicitado_por` |
| `requested_role_code` | `codigo_papel_solicitante` |
| `required_role_code` | `codigo_papel_necessario` |
| `status` | `situacao` |
| `justification` | `justificativa` |
| `decided_by` | `decidido_por` |
| `decided_at` | `decidido_em` |
| `copied_from_id` | `copiado_de_id` |
| `created_at` | `criado_em` |
| `updated_at` | `atualizado_em` |
| `updated_by` | `atualizado_por` |
| `row_version` | `versao_registro` |

### `public.historico_aprovacoes`

Anterior: `public.approval_events`

| Coluna anterior | Coluna atual |
|---|---|
| `id` | `id` |
| `approval_request_id` | `solicitacao_aprovacao_id` |
| `event_type` | `tipo_evento` |
| `author_profile_id` | `perfil_autor_id` |
| `author_role_code` | `codigo_papel_autor` |
| `event_text` | `texto_evento` |
| `created_at` | `criado_em` |

### `public.propostas`

Anterior: `public.proposals`

| Coluna anterior | Coluna atual |
|---|---|
| `id` | `id` |
| `opportunity_id` | `oportunidade_id` |
| `simulation_revision_id` | `revisao_simulacao_id` |
| `version` | `versao` |
| `title` | `titulo` |
| `status` | `situacao` |
| `valid_until` | `valido_ate` |
| `total_value` | `valor_total` |
| `payment_terms` | `termos_pagamento` |
| `payment_conditions` | `condicoes_pagamento` |
| `observations` | `observacoes` |
| `public_token` | `token_publico` |
| `customer_snapshot` | `dados_cliente_geracao` |
| `public_content` | `conteudo_publico` |
| `copied_from_id` | `copiado_de_id` |
| `created_at` | `criado_em` |
| `updated_at` | `atualizado_em` |
| `created_by` | `criado_por` |
| `updated_by` | `atualizado_por` |
| `row_version` | `versao_registro` |

### `public.itens_propostas`

Anterior: `public.proposal_items`

| Coluna anterior | Coluna atual |
|---|---|
| `id` | `id` |
| `proposal_id` | `proposta_id` |
| `product_id` | `produto_id` |
| `product_name_snapshot` | `nome_produto_geracao` |
| `segment` | `segmento` |
| `quantity` | `quantidade` |
| `unit_value` | `valor_unitario` |
| `total_value` | `valor_total` |
| `discount_rate` | `taxa_desconto` |
| `description` | `descricao` |
| `display_order` | `ordem_exibicao` |

### `public.historico_situacoes_propostas`

Anterior: `public.proposal_status_events`

| Coluna anterior | Coluna atual |
|---|---|
| `id` | `id` |
| `proposal_id` | `proposta_id` |
| `from_status` | `situacao_anterior` |
| `to_status` | `situacao_nova` |
| `reason` | `motivo` |
| `changed_by` | `alterado_por` |
| `changed_at` | `alterado_em` |

### `public.contratos`

Anterior: `public.contracts`

| Coluna anterior | Coluna atual |
|---|---|
| `id` | `id` |
| `contract_number` | `numero_contrato` |
| `school_id` | `escola_id` |
| `opportunity_id` | `oportunidade_id` |
| `signatory_contact_id` | `contato_signatario_id` |
| `title` | `titulo` |
| `status` | `situacao` |
| `start_date` | `data_inicio` |
| `end_date` | `data_fim` |
| `signed_at` | `assinado_em` |
| `total_value` | `valor_total` |
| `archived_at` | `arquivado_em` |
| `created_at` | `criado_em` |
| `updated_at` | `atualizado_em` |
| `created_by` | `criado_por` |
| `updated_by` | `atualizado_por` |
| `row_version` | `versao_registro` |

### `public.itens_contratos`

Anterior: `public.contract_items`

| Coluna anterior | Coluna atual |
|---|---|
| `id` | `id` |
| `contract_id` | `contrato_id` |
| `product_id` | `produto_id` |
| `product_name_snapshot` | `nome_produto_geracao` |
| `quantity` | `quantidade` |
| `unit_value` | `valor_unitario` |
| `total_value` | `valor_total` |
| `description` | `descricao` |
| `display_order` | `ordem_exibicao` |

### `public.historico_situacoes_contratos`

Anterior: `public.contract_status_events`

| Coluna anterior | Coluna atual |
|---|---|
| `id` | `id` |
| `contract_id` | `contrato_id` |
| `from_status` | `situacao_anterior` |
| `to_status` | `situacao_nova` |
| `reason` | `motivo` |
| `changed_by` | `alterado_por` |
| `changed_at` | `alterado_em` |

### `public.documentos`

Anterior: `public.documents`

| Coluna anterior | Coluna atual |
|---|---|
| `id` | `id` |
| `storage_bucket` | `bucket_armazenamento` |
| `storage_path` | `caminho_armazenamento` |
| `original_name` | `nome_original` |
| `mime_type` | `tipo_mime` |
| `size_bytes` | `tamanho_bytes` |
| `sha256` | `sha256` |
| `created_at` | `criado_em` |
| `created_by` | `criado_por` |

### `public.documentos_propostas`

Anterior: `public.proposal_documents`

| Coluna anterior | Coluna atual |
|---|---|
| `proposal_id` | `proposta_id` |
| `document_id` | `documento_id` |
| `document_role` | `finalidade_documento` |

### `public.documentos_contratos`

Anterior: `public.contract_documents`

| Coluna anterior | Coluna atual |
|---|---|
| `contract_id` | `contrato_id` |
| `document_id` | `documento_id` |
| `document_role` | `finalidade_documento` |

### `auditoria.alteracoes_registros`

Anterior: `audit.change_log`

| Coluna anterior | Coluna atual |
|---|---|
| `id` | `id` |
| `schema_name` | `nome_schema` |
| `table_name` | `nome_tabela` |
| `record_id` | `registro_id` |
| `operation` | `operacao` |
| `actor_profile_id` | `perfil_responsavel_id` |
| `request_source` | `origem_requisicao` |
| `correlation_id` | `correlacao_id` |
| `old_values` | `valores_anteriores` |
| `new_values` | `valores_novos` |
| `changed_at` | `alterado_em` |

### `integracao.sistemas_origem`

Anterior: `integration.source_systems`

| Coluna anterior | Coluna atual |
|---|---|
| `id` | `id` |
| `code` | `codigo` |
| `name` | `nome` |
| `direction` | `direcao` |
| `is_active` | `ativo` |
| `configuration` | `configuracao` |
| `created_at` | `criado_em` |
| `updated_at` | `atualizado_em` |

### `integracao.mapeamentos_entidades`

Anterior: `integration.entity_mappings`

| Coluna anterior | Coluna atual |
|---|---|
| `id` | `id` |
| `source_system_id` | `sistema_origem_id` |
| `entity_type` | `tipo_entidade` |
| `external_id` | `id_externo` |
| `internal_id` | `id_interno` |
| `external_version` | `versao_externa` |
| `last_payload_hash` | `hash_ultimo_conteudo` |
| `last_synced_at` | `sincronizado_em` |
| `created_at` | `criado_em` |
| `updated_at` | `atualizado_em` |

### `integracao.eventos_recebidos`

Anterior: `integration.inbox_events`

| Coluna anterior | Coluna atual |
|---|---|
| `id` | `id` |
| `source_system_id` | `sistema_origem_id` |
| `event_type` | `tipo_evento` |
| `idempotency_key` | `chave_idempotencia` |
| `payload` | `dados_evento` |
| `status` | `situacao` |
| `received_at` | `recebido_em` |
| `processed_at` | `processado_em` |
| `error_message` | `mensagem_erro` |

### `integracao.eventos_a_publicar`

Anterior: `integration.outbox_events`

| Coluna anterior | Coluna atual |
|---|---|
| `id` | `id` |
| `aggregate_type` | `tipo_agregado` |
| `aggregate_id` | `agregado_id` |
| `event_type` | `tipo_evento` |
| `payload` | `dados_evento` |
| `correlation_id` | `correlacao_id` |
| `status` | `situacao` |
| `attempts` | `tentativas` |
| `available_at` | `disponivel_em` |
| `created_at` | `criado_em` |
| `published_at` | `publicado_em` |
| `last_error` | `ultimo_erro` |

### `integracao.execucoes_sincronizacao`

Anterior: `integration.sync_runs`

| Coluna anterior | Coluna atual |
|---|---|
| `id` | `id` |
| `source_system_id` | `sistema_origem_id` |
| `direction` | `direcao` |
| `status` | `situacao` |
| `started_at` | `iniciado_em` |
| `finished_at` | `finalizado_em` |
| `received_count` | `quantidade_recebida` |
| `processed_count` | `quantidade_processada` |
| `failed_count` | `quantidade_falhas` |
| `metadata` | `metadados` |

### `integracao.erros_sincronizacao`

Anterior: `integration.sync_errors`

| Coluna anterior | Coluna atual |
|---|---|
| `id` | `id` |
| `sync_run_id` | `execucao_sincronizacao_id` |
| `inbox_event_id` | `evento_recebido_id` |
| `outbox_event_id` | `evento_publicacao_id` |
| `entity_type` | `tipo_entidade` |
| `entity_external_id` | `id_externo_entidade` |
| `error_code` | `codigo_erro` |
| `error_message` | `mensagem_erro` |
| `error_detail` | `detalhe_erro` |
| `created_at` | `criado_em` |

## Views

| Anterior | Atual |
|---|---|
| `public.v_pipeline_cards` | `public.v_cartoes_funil` |
| `public.v_school_360` | `public.v_visao_360_escolas` |
| `public.v_opportunity_products` | `public.v_produtos_oportunidades` |
| `public.v_opportunity_detail` | `public.v_detalhes_oportunidades` |
| `public.v_approval_queue` | `public.v_fila_aprovacoes` |

## Funções

| Anterior | Atual |
|---|---|
| `private.touch_row` | `private.atualizar_registro` |
| `private.validate_school_organization_assignment` | `private.validar_vinculo_organizacional_escola` |
| `public.handle_new_auth_user` | `public.criar_perfil_usuario_autenticado` |
| `audit.capture_change` | `auditoria.registrar_alteracao` |
| `public.has_role` | `public.possui_papel_acesso` |
| `public.current_consultant_id` | `public.obter_consultor_atual_id` |
| `public.can_access_school` | `public.pode_acessar_escola` |
| `public.can_access_opportunity` | `public.pode_acessar_oportunidade` |
| `public.can_manage_master_data` | `public.pode_gerenciar_dados_mestres` |
| `private.prevent_mutation` | `private.impedir_alteracao` |
| `private.prevent_commercial_delete` | `private.impedir_exclusao_comercial` |
| `public.transition_opportunity` | `public.transicionar_oportunidade` |
| `public.generate_proposal_version` | `public.gerar_versao_proposta` |
| `public.get_public_proposal` | `public.obter_proposta_publica` |
| `public.save_simulation_revision` | `public.salvar_revisao_simulacao` |
| `public.submit_approval` | `public.solicitar_aprovacao` |
| `public.decide_approval` | `public.decidir_aprovacao` |
| `public.convert_prospect_to_base` | `public.converter_prospeccao_para_base` |
| `public.update_proposal_status` | `public.atualizar_situacao_proposta` |
| `public.publish_commercial_parameters` | `public.publicar_parametros_comerciais` |
| `public.comment_approval` | `public.comentar_aprovacao` |
| `private.guard_opportunity_stage_update` | `private.proteger_alteracao_etapa_oportunidade` |
| `public.save_core_matrix_version` | `public.salvar_versao_matriz_core` |
