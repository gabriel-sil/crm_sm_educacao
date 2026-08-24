begin;

-- Views não armazenam dados e são recriadas depois dos renomes.
drop view if exists public.v_approval_queue;
drop view if exists public.v_opportunity_detail;
drop view if exists public.v_opportunity_products;
drop view if exists public.v_school_360;
drop view if exists public.v_pipeline_cards;

-- Schemas privados.
alter schema audit rename to auditoria;
alter schema integration rename to integracao;

-- Tabelas: ALTER RENAME preserva OIDs, dados, FKs e UUIDs.
alter table public.profiles rename to perfis_usuarios;
alter table public.roles rename to papeis_acesso;
alter table public.profile_roles rename to vinculos_perfis_papeis;
alter table public.business_verticals rename to verticais_negocio;
alter table public.sales_regions rename to regioes_comerciais;
alter table public.consultants rename to consultores;
alter table public.territories rename to territorios_comerciais;
alter table public.consultant_territory_assignments rename to vinculos_consultores_territorios;
alter table public.networks rename to redes_ensino;
alter table public.maintainers rename to mantenedoras;
alter table public.schools rename to escolas;
alter table public.school_organization_assignments rename to vinculos_organizacionais_escolas;
alter table public.school_sales_assignments rename to vinculos_comerciais_escolas;
alter table public.school_addresses rename to enderecos_escolas;
alter table public.contacts rename to contatos;
alter table public.school_contacts rename to vinculos_escolas_contatos;
alter table public.education_segments rename to segmentos_ensino;
alter table public.school_enrollment_snapshots rename to historico_matriculas_escolas;
alter table public.school_commercial_profiles rename to perfis_comerciais_escolas;
alter table public.products rename to produtos;
alter table public.product_segment_eligibility rename to segmentos_elegiveis_produtos;
alter table public.school_product_adoptions rename to adocoes_produtos_escolas;
alter table public.pipelines rename to funis_comerciais;
alter table public.pipeline_stages rename to etapas_funis;
alter table public.pipeline_transition_rules rename to regras_transicao_etapas;
alter table public.transition_rule_mover_categories rename to categorias_mover_regras_transicao;
alter table public.opportunities rename to oportunidades;
alter table public.opportunity_contexts rename to contextos_oportunidades;
alter table public.opportunity_contacts rename to vinculos_oportunidades_contatos;
alter table public.opportunity_stage_events rename to historico_etapas_oportunidades;
alter table public.opportunity_activities rename to atividades_oportunidades;
alter table public.opportunity_notes rename to notas_oportunidades;
alter table public.mover_question_sets rename to versoes_questionarios_mover;
alter table public.mover_questions rename to perguntas_mover;
alter table public.mover_answers rename to respostas_mover;
alter table public.commercial_parameter_versions rename to versoes_parametros_comerciais;
alter table public.parameter_product_values rename to condicoes_comerciais_produtos;
alter table public.approval_tiers rename to alcadas_aprovacao;
alter table public.core_matrix_versions rename to versoes_matriz_core;
alter table public.core_matrix_rows rename to linhas_matriz_core;
alter table public.core_matrix_row_years rename to condicoes_anuais_matriz_core;
alter table public.simulations rename to simulacoes;
alter table public.simulation_revisions rename to revisoes_simulacoes;
alter table public.simulation_series rename to series_ensino_simulacoes;
alter table public.simulation_series_products rename to produtos_series_simulacoes;
alter table public.simulation_product_years rename to condicoes_anuais_produtos_simulacoes;
alter table public.simulation_years rename to resultados_anuais_simulacoes;
alter table public.simulation_ecommerce_settings rename to configuracoes_ecommerce_simulacoes;
alter table public.simulation_bonus_items rename to itens_bonificacao_simulacoes;
alter table public.approval_requests rename to solicitacoes_aprovacao;
alter table public.approval_events rename to historico_aprovacoes;
alter table public.proposals rename to propostas;
alter table public.proposal_items rename to itens_propostas;
alter table public.proposal_status_events rename to historico_situacoes_propostas;
alter table public.contracts rename to contratos;
alter table public.contract_items rename to itens_contratos;
alter table public.contract_status_events rename to historico_situacoes_contratos;
alter table public.documents rename to documentos;
alter table public.proposal_documents rename to documentos_propostas;
alter table public.contract_documents rename to documentos_contratos;
alter table auditoria.change_log rename to alteracoes_registros;
alter table integracao.source_systems rename to sistemas_origem;
alter table integracao.entity_mappings rename to mapeamentos_entidades;
alter table integracao.inbox_events rename to eventos_recebidos;
alter table integracao.outbox_events rename to eventos_a_publicar;
alter table integracao.sync_runs rename to execucoes_sincronizacao;
alter table integracao.sync_errors rename to erros_sincronizacao;

-- Colunas.
alter table public.perfis_usuarios rename column full_name to nome_completo;
alter table public.perfis_usuarios rename column business_email to email_corporativo;
alter table public.perfis_usuarios rename column phone to telefone;
alter table public.perfis_usuarios rename column avatar_url to url_avatar;
alter table public.perfis_usuarios rename column is_active to ativo;
alter table public.perfis_usuarios rename column created_at to criado_em;
alter table public.perfis_usuarios rename column updated_at to atualizado_em;
alter table public.perfis_usuarios rename column created_by to criado_por;
alter table public.perfis_usuarios rename column updated_by to atualizado_por;
alter table public.perfis_usuarios rename column row_version to versao_registro;
alter table public.papeis_acesso rename column code to codigo;
alter table public.papeis_acesso rename column name to nome;
alter table public.papeis_acesso rename column hierarchy_rank to nivel_hierarquia;
alter table public.papeis_acesso rename column description to descricao;
alter table public.papeis_acesso rename column created_at to criado_em;
alter table public.vinculos_perfis_papeis rename column profile_id to perfil_usuario_id;
alter table public.vinculos_perfis_papeis rename column role_code to codigo_papel_acesso;
alter table public.vinculos_perfis_papeis rename column valid_from to inicio_vigencia;
alter table public.vinculos_perfis_papeis rename column valid_to to fim_vigencia;
alter table public.vinculos_perfis_papeis rename column assigned_by to atribuido_por;
alter table public.vinculos_perfis_papeis rename column created_at to criado_em;
alter table public.verticais_negocio rename column code to codigo;
alter table public.verticais_negocio rename column name to nome;
alter table public.verticais_negocio rename column status to situacao;
alter table public.verticais_negocio rename column created_at to criado_em;
alter table public.verticais_negocio rename column updated_at to atualizado_em;
alter table public.verticais_negocio rename column created_by to criado_por;
alter table public.verticais_negocio rename column updated_by to atualizado_por;
alter table public.verticais_negocio rename column row_version to versao_registro;
alter table public.regioes_comerciais rename column code to codigo;
alter table public.regioes_comerciais rename column name to nome;
alter table public.regioes_comerciais rename column status to situacao;
alter table public.regioes_comerciais rename column created_at to criado_em;
alter table public.regioes_comerciais rename column updated_at to atualizado_em;
alter table public.regioes_comerciais rename column created_by to criado_por;
alter table public.regioes_comerciais rename column updated_by to atualizado_por;
alter table public.regioes_comerciais rename column row_version to versao_registro;
alter table public.consultores rename column employee_code to matricula_funcional;
alter table public.consultores rename column profile_id to perfil_usuario_id;
alter table public.consultores rename column full_name to nome_completo;
alter table public.consultores rename column phone to telefone;
alter table public.consultores rename column job_title to cargo;
alter table public.consultores rename column manager_id to gerente_id;
alter table public.consultores rename column director_id to diretor_id;
alter table public.consultores rename column status to situacao;
alter table public.consultores rename column archived_at to arquivado_em;
alter table public.consultores rename column created_at to criado_em;
alter table public.consultores rename column updated_at to atualizado_em;
alter table public.consultores rename column created_by to criado_por;
alter table public.consultores rename column updated_by to atualizado_por;
alter table public.consultores rename column row_version to versao_registro;
alter table public.territorios_comerciais rename column code to codigo;
alter table public.territorios_comerciais rename column name to nome;
alter table public.territorios_comerciais rename column region_id to regiao_comercial_id;
alter table public.territorios_comerciais rename column vertical_id to vertical_negocio_id;
alter table public.territorios_comerciais rename column status to situacao;
alter table public.territorios_comerciais rename column archived_at to arquivado_em;
alter table public.territorios_comerciais rename column created_at to criado_em;
alter table public.territorios_comerciais rename column updated_at to atualizado_em;
alter table public.territorios_comerciais rename column created_by to criado_por;
alter table public.territorios_comerciais rename column updated_by to atualizado_por;
alter table public.territorios_comerciais rename column row_version to versao_registro;
alter table public.vinculos_consultores_territorios rename column consultant_id to consultor_id;
alter table public.vinculos_consultores_territorios rename column territory_id to territorio_comercial_id;
alter table public.vinculos_consultores_territorios rename column is_primary to principal;
alter table public.vinculos_consultores_territorios rename column valid_from to inicio_vigencia;
alter table public.vinculos_consultores_territorios rename column valid_to to fim_vigencia;
alter table public.vinculos_consultores_territorios rename column reason to motivo;
alter table public.vinculos_consultores_territorios rename column assigned_by to atribuido_por;
alter table public.vinculos_consultores_territorios rename column created_at to criado_em;
alter table public.redes_ensino rename column code to codigo;
alter table public.redes_ensino rename column name to nome;
alter table public.redes_ensino rename column network_type to tipo_rede;
alter table public.redes_ensino rename column congregation to congregacao;
alter table public.redes_ensino rename column description to descricao;
alter table public.redes_ensino rename column observations to observacoes;
alter table public.redes_ensino rename column status to situacao;
alter table public.redes_ensino rename column archived_at to arquivado_em;
alter table public.redes_ensino rename column created_at to criado_em;
alter table public.redes_ensino rename column updated_at to atualizado_em;
alter table public.redes_ensino rename column created_by to criado_por;
alter table public.redes_ensino rename column updated_by to atualizado_por;
alter table public.redes_ensino rename column row_version to versao_registro;
alter table public.mantenedoras rename column code to codigo;
alter table public.mantenedoras rename column network_id to rede_ensino_id;
alter table public.mantenedoras rename column name to nome;
alter table public.mantenedoras rename column phone to telefone;
alter table public.mantenedoras rename column observations to observacoes;
alter table public.mantenedoras rename column status to situacao;
alter table public.mantenedoras rename column archived_at to arquivado_em;
alter table public.mantenedoras rename column created_at to criado_em;
alter table public.mantenedoras rename column updated_at to atualizado_em;
alter table public.mantenedoras rename column created_by to criado_por;
alter table public.mantenedoras rename column updated_by to atualizado_por;
alter table public.mantenedoras rename column row_version to versao_registro;
alter table public.escolas rename column school_code to codigo_escola;
alter table public.escolas rename column school_name to nome_escola;
alter table public.escolas rename column legal_name to razao_social;
alter table public.escolas rename column trade_name to nome_fantasia;
alter table public.escolas rename column sic_code to codigo_sic;
alter table public.escolas rename column mec_code to codigo_mec;
alter table public.escolas rename column segment to segmento;
alter table public.escolas rename column size_label to porte;
alter table public.escolas rename column website to site;
alter table public.escolas rename column account_status to situacao_cadastro;
alter table public.escolas rename column archived_at to arquivado_em;
alter table public.escolas rename column created_at to criado_em;
alter table public.escolas rename column updated_at to atualizado_em;
alter table public.escolas rename column created_by to criado_por;
alter table public.escolas rename column updated_by to atualizado_por;
alter table public.escolas rename column row_version to versao_registro;
alter table public.vinculos_organizacionais_escolas rename column school_id to escola_id;
alter table public.vinculos_organizacionais_escolas rename column network_id to rede_ensino_id;
alter table public.vinculos_organizacionais_escolas rename column maintainer_id to mantenedora_id;
alter table public.vinculos_organizacionais_escolas rename column valid_from to inicio_vigencia;
alter table public.vinculos_organizacionais_escolas rename column valid_to to fim_vigencia;
alter table public.vinculos_organizacionais_escolas rename column source to origem;
alter table public.vinculos_organizacionais_escolas rename column reason to motivo;
alter table public.vinculos_organizacionais_escolas rename column created_at to criado_em;
alter table public.vinculos_organizacionais_escolas rename column created_by to criado_por;
alter table public.vinculos_comerciais_escolas rename column school_id to escola_id;
alter table public.vinculos_comerciais_escolas rename column territory_id to territorio_comercial_id;
alter table public.vinculos_comerciais_escolas rename column consultant_id to consultor_id;
alter table public.vinculos_comerciais_escolas rename column valid_from to inicio_vigencia;
alter table public.vinculos_comerciais_escolas rename column valid_to to fim_vigencia;
alter table public.vinculos_comerciais_escolas rename column reason to motivo;
alter table public.vinculos_comerciais_escolas rename column source to origem;
alter table public.vinculos_comerciais_escolas rename column created_at to criado_em;
alter table public.vinculos_comerciais_escolas rename column created_by to criado_por;
alter table public.enderecos_escolas rename column school_id to escola_id;
alter table public.enderecos_escolas rename column address_type to tipo_endereco;
alter table public.enderecos_escolas rename column postal_code to cep;
alter table public.enderecos_escolas rename column state_code to uf;
alter table public.enderecos_escolas rename column city to municipio;
alter table public.enderecos_escolas rename column municipality_code to codigo_municipio;
alter table public.enderecos_escolas rename column street to logradouro;
alter table public.enderecos_escolas rename column street_number to numero_logradouro;
alter table public.enderecos_escolas rename column complement to complemento;
alter table public.enderecos_escolas rename column neighborhood to bairro;
alter table public.enderecos_escolas rename column microregion to microrregiao;
alter table public.enderecos_escolas rename column mesoregion to mesorregiao;
alter table public.enderecos_escolas rename column is_primary to principal;
alter table public.enderecos_escolas rename column valid_from to inicio_vigencia;
alter table public.enderecos_escolas rename column valid_to to fim_vigencia;
alter table public.enderecos_escolas rename column created_at to criado_em;
alter table public.enderecos_escolas rename column updated_at to atualizado_em;
alter table public.enderecos_escolas rename column created_by to criado_por;
alter table public.enderecos_escolas rename column updated_by to atualizado_por;
alter table public.enderecos_escolas rename column row_version to versao_registro;
alter table public.contatos rename column full_name to nome_completo;
alter table public.contatos rename column job_title to cargo;
alter table public.contatos rename column phone to telefone;
alter table public.contatos rename column archived_at to arquivado_em;
alter table public.contatos rename column created_at to criado_em;
alter table public.contatos rename column updated_at to atualizado_em;
alter table public.contatos rename column created_by to criado_por;
alter table public.contatos rename column updated_by to atualizado_por;
alter table public.contatos rename column row_version to versao_registro;
alter table public.vinculos_escolas_contatos rename column school_id to escola_id;
alter table public.vinculos_escolas_contatos rename column contact_id to contato_id;
alter table public.vinculos_escolas_contatos rename column relationship_role to papel_relacionamento;
alter table public.vinculos_escolas_contatos rename column is_primary to principal;
alter table public.vinculos_escolas_contatos rename column valid_from to inicio_vigencia;
alter table public.vinculos_escolas_contatos rename column valid_to to fim_vigencia;
alter table public.vinculos_escolas_contatos rename column created_at to criado_em;
alter table public.vinculos_escolas_contatos rename column created_by to criado_por;
alter table public.segmentos_ensino rename column code to codigo;
alter table public.segmentos_ensino rename column name to nome;
alter table public.segmentos_ensino rename column display_order to ordem_exibicao;
alter table public.segmentos_ensino rename column status to situacao;
alter table public.historico_matriculas_escolas rename column school_id to escola_id;
alter table public.historico_matriculas_escolas rename column academic_year to ano_letivo;
alter table public.historico_matriculas_escolas rename column segment_id to segmento_ensino_id;
alter table public.historico_matriculas_escolas rename column grade to serie;
alter table public.historico_matriculas_escolas rename column student_count to quantidade_alunos;
alter table public.historico_matriculas_escolas rename column measured_at to medido_em;
alter table public.historico_matriculas_escolas rename column source to origem;
alter table public.historico_matriculas_escolas rename column created_at to criado_em;
alter table public.historico_matriculas_escolas rename column created_by to criado_por;
alter table public.perfis_comerciais_escolas rename column school_id to escola_id;
alter table public.perfis_comerciais_escolas rename column classification to classificacao;
alter table public.perfis_comerciais_escolas rename column student_range to faixa_alunos;
alter table public.perfis_comerciais_escolas rename column commercial_score to pontuacao_comercial;
alter table public.perfis_comerciais_escolas rename column total_score to pontuacao_total;
alter table public.perfis_comerciais_escolas rename column potential to potencial;
alter table public.perfis_comerciais_escolas rename column province to provincia;
alter table public.perfis_comerciais_escolas rename column confession to confissao;
alter table public.perfis_comerciais_escolas rename column is_network to pertence_rede;
alter table public.perfis_comerciais_escolas rename column matrix_class to classe_matriz;
alter table public.perfis_comerciais_escolas rename column strategy to estrategia;
alter table public.perfis_comerciais_escolas rename column mapped_opportunity to oportunidade_mapeada;
alter table public.perfis_comerciais_escolas rename column ftd_opening to abertura_ftd;
alter table public.perfis_comerciais_escolas rename column ai_action_plan to plano_acao_ia;
alter table public.perfis_comerciais_escolas rename column health_score to pontuacao_saude;
alter table public.perfis_comerciais_escolas rename column relationship_temperature to temperatura_relacionamento;
alter table public.perfis_comerciais_escolas rename column risk_signal to sinal_risco;
alter table public.perfis_comerciais_escolas rename column growth_potential to potencial_crescimento;
alter table public.perfis_comerciais_escolas rename column is_key_account to conta_estrategica;
alter table public.perfis_comerciais_escolas rename column portfolio_type to tipo_carteira;
alter table public.perfis_comerciais_escolas rename column current_net_revenue to receita_liquida_atual;
alter table public.perfis_comerciais_escolas rename column sm_direct_activation to ativacao_sm_direto;
alter table public.perfis_comerciais_escolas rename column ecos_experience to experiencia_ecos;
alter table public.perfis_comerciais_escolas rename column bett_stand to estande_bett;
alter table public.perfis_comerciais_escolas rename column bett_sponsored to patrocinado_bett;
alter table public.perfis_comerciais_escolas rename column pending_validation to validacao_pendente;
alter table public.perfis_comerciais_escolas rename column created_at to criado_em;
alter table public.perfis_comerciais_escolas rename column updated_at to atualizado_em;
alter table public.perfis_comerciais_escolas rename column created_by to criado_por;
alter table public.perfis_comerciais_escolas rename column updated_by to atualizado_por;
alter table public.perfis_comerciais_escolas rename column row_version to versao_registro;
alter table public.produtos rename column code to codigo;
alter table public.produtos rename column name to nome;
alter table public.produtos rename column category to categoria;
alter table public.produtos rename column subcategory to subcategoria;
alter table public.produtos rename column product_line to linha_produto;
alter table public.produtos rename column description to descricao;
alter table public.produtos rename column status to situacao;
alter table public.produtos rename column archived_at to arquivado_em;
alter table public.produtos rename column created_at to criado_em;
alter table public.produtos rename column updated_at to atualizado_em;
alter table public.produtos rename column created_by to criado_por;
alter table public.produtos rename column updated_by to atualizado_por;
alter table public.produtos rename column row_version to versao_registro;
alter table public.segmentos_elegiveis_produtos rename column product_id to produto_id;
alter table public.segmentos_elegiveis_produtos rename column segment_id to segmento_ensino_id;
alter table public.segmentos_elegiveis_produtos rename column created_at to criado_em;
alter table public.segmentos_elegiveis_produtos rename column created_by to criado_por;
alter table public.adocoes_produtos_escolas rename column school_id to escola_id;
alter table public.adocoes_produtos_escolas rename column product_id to produto_id;
alter table public.adocoes_produtos_escolas rename column campaign_year to ano_campanha;
alter table public.adocoes_produtos_escolas rename column valid_from to inicio_vigencia;
alter table public.adocoes_produtos_escolas rename column valid_to to fim_vigencia;
alter table public.adocoes_produtos_escolas rename column source to origem;
alter table public.adocoes_produtos_escolas rename column created_at to criado_em;
alter table public.adocoes_produtos_escolas rename column created_by to criado_por;
alter table public.funis_comerciais rename column code to codigo;
alter table public.funis_comerciais rename column name to nome;
alter table public.funis_comerciais rename column description to descricao;
alter table public.funis_comerciais rename column display_order to ordem_exibicao;
alter table public.funis_comerciais rename column status to situacao;
alter table public.funis_comerciais rename column created_at to criado_em;
alter table public.funis_comerciais rename column updated_at to atualizado_em;
alter table public.funis_comerciais rename column created_by to criado_por;
alter table public.funis_comerciais rename column updated_by to atualizado_por;
alter table public.funis_comerciais rename column row_version to versao_registro;
alter table public.etapas_funis rename column pipeline_id to funil_comercial_id;
alter table public.etapas_funis rename column code to codigo;
alter table public.etapas_funis rename column name to nome;
alter table public.etapas_funis rename column display_order to ordem_exibicao;
alter table public.etapas_funis rename column color to cor;
alter table public.etapas_funis rename column is_terminal to terminal;
alter table public.etapas_funis rename column outcome to resultado;
alter table public.etapas_funis rename column status to situacao;
alter table public.etapas_funis rename column created_at to criado_em;
alter table public.etapas_funis rename column updated_at to atualizado_em;
alter table public.etapas_funis rename column created_by to criado_por;
alter table public.etapas_funis rename column updated_by to atualizado_por;
alter table public.etapas_funis rename column row_version to versao_registro;
alter table public.regras_transicao_etapas rename column pipeline_id to funil_comercial_id;
alter table public.regras_transicao_etapas rename column from_stage_id to etapa_origem_id;
alter table public.regras_transicao_etapas rename column to_stage_id to etapa_destino_id;
alter table public.regras_transicao_etapas rename column requires_core_matrix to exige_matriz_core;
alter table public.regras_transicao_etapas rename column requires_simulation to exige_simulacao;
alter table public.regras_transicao_etapas rename column requires_full_approval to exige_aprovacao_completa;
alter table public.regras_transicao_etapas rename column only_next_stage to somente_proxima_etapa;
alter table public.regras_transicao_etapas rename column confirmation_required to confirmacao_necessaria;
alter table public.regras_transicao_etapas rename column created_at to criado_em;
alter table public.regras_transicao_etapas rename column created_by to criado_por;
alter table public.categorias_mover_regras_transicao rename column transition_rule_id to regra_transicao_id;
alter table public.categorias_mover_regras_transicao rename column category to categoria;
alter table public.categorias_mover_regras_transicao rename column display_order to ordem_exibicao;
alter table public.oportunidades rename column number to numero;
alter table public.oportunidades rename column school_id to escola_id;
alter table public.oportunidades rename column pipeline_id to funil_comercial_id;
alter table public.oportunidades rename column stage_id to etapa_funil_id;
alter table public.oportunidades rename column owner_consultant_id to consultor_responsavel_id;
alter table public.oportunidades rename column source_opportunity_id to oportunidade_origem_id;
alter table public.oportunidades rename column copied_from_id to copiado_de_id;
alter table public.oportunidades rename column opportunity_type to tipo_oportunidade;
alter table public.oportunidades rename column title to titulo;
alter table public.oportunidades rename column description to descricao;
alter table public.oportunidades rename column amount to valor;
alter table public.oportunidades rename column probability to probabilidade;
alter table public.oportunidades rename column next_meeting_at to proxima_reuniao_em;
alter table public.oportunidades rename column expected_close_at to previsao_fechamento_em;
alter table public.oportunidades rename column closed_at to fechado_em;
alter table public.oportunidades rename column transformed_at to convertido_em;
alter table public.oportunidades rename column archived_at to arquivado_em;
alter table public.oportunidades rename column created_at to criado_em;
alter table public.oportunidades rename column updated_at to atualizado_em;
alter table public.oportunidades rename column created_by to criado_por;
alter table public.oportunidades rename column updated_by to atualizado_por;
alter table public.oportunidades rename column row_version to versao_registro;
alter table public.contextos_oportunidades rename column opportunity_id to oportunidade_id;
alter table public.contextos_oportunidades rename column pains to dores;
alter table public.contextos_oportunidades rename column needs to necessidades;
alter table public.contextos_oportunidades rename column objective to objetivo;
alter table public.contextos_oportunidades rename column current_competitor to concorrente_atual;
alter table public.contextos_oportunidades rename column commercial_deal_type to tipo_negociacao_comercial;
alter table public.contextos_oportunidades rename column contract_years to anos_contrato;
alter table public.contextos_oportunidades rename column exit_window to janela_saida;
alter table public.contextos_oportunidades rename column commercial_strategy to estrategia_comercial;
alter table public.contextos_oportunidades rename column executive_summary to resumo_executivo;
alter table public.contextos_oportunidades rename column observations to observacoes;
alter table public.contextos_oportunidades rename column created_at to criado_em;
alter table public.contextos_oportunidades rename column updated_at to atualizado_em;
alter table public.contextos_oportunidades rename column created_by to criado_por;
alter table public.contextos_oportunidades rename column updated_by to atualizado_por;
alter table public.contextos_oportunidades rename column row_version to versao_registro;
alter table public.vinculos_oportunidades_contatos rename column opportunity_id to oportunidade_id;
alter table public.vinculos_oportunidades_contatos rename column contact_id to contato_id;
alter table public.vinculos_oportunidades_contatos rename column participation_role to papel_participacao;
alter table public.vinculos_oportunidades_contatos rename column is_primary to principal;
alter table public.vinculos_oportunidades_contatos rename column copied_from_id to copiado_de_id;
alter table public.vinculos_oportunidades_contatos rename column created_at to criado_em;
alter table public.vinculos_oportunidades_contatos rename column created_by to criado_por;
alter table public.historico_etapas_oportunidades rename column opportunity_id to oportunidade_id;
alter table public.historico_etapas_oportunidades rename column from_stage_id to etapa_origem_id;
alter table public.historico_etapas_oportunidades rename column to_stage_id to etapa_destino_id;
alter table public.historico_etapas_oportunidades rename column reason to motivo;
alter table public.historico_etapas_oportunidades rename column metadata to metadados;
alter table public.historico_etapas_oportunidades rename column changed_by to alterado_por;
alter table public.historico_etapas_oportunidades rename column changed_at to alterado_em;
alter table public.atividades_oportunidades rename column opportunity_id to oportunidade_id;
alter table public.atividades_oportunidades rename column activity_type to tipo_atividade;
alter table public.atividades_oportunidades rename column title to titulo;
alter table public.atividades_oportunidades rename column description to descricao;
alter table public.atividades_oportunidades rename column occurred_at to ocorrido_em;
alter table public.atividades_oportunidades rename column copied_from_id to copiado_de_id;
alter table public.atividades_oportunidades rename column created_at to criado_em;
alter table public.atividades_oportunidades rename column created_by to criado_por;
alter table public.atividades_oportunidades rename column archived_at to arquivado_em;
alter table public.notas_oportunidades rename column opportunity_id to oportunidade_id;
alter table public.notas_oportunidades rename column body to conteudo;
alter table public.notas_oportunidades rename column archived_at to arquivado_em;
alter table public.notas_oportunidades rename column copied_from_id to copiado_de_id;
alter table public.notas_oportunidades rename column created_at to criado_em;
alter table public.notas_oportunidades rename column updated_at to atualizado_em;
alter table public.notas_oportunidades rename column created_by to criado_por;
alter table public.notas_oportunidades rename column updated_by to atualizado_por;
alter table public.notas_oportunidades rename column row_version to versao_registro;
alter table public.versoes_questionarios_mover rename column version to versao;
alter table public.versoes_questionarios_mover rename column name to nome;
alter table public.versoes_questionarios_mover rename column effective_from to inicio_vigencia;
alter table public.versoes_questionarios_mover rename column retired_at to encerrado_em;
alter table public.versoes_questionarios_mover rename column created_at to criado_em;
alter table public.versoes_questionarios_mover rename column created_by to criado_por;
alter table public.perguntas_mover rename column question_set_id to versao_questionario_id;
alter table public.perguntas_mover rename column code to codigo;
alter table public.perguntas_mover rename column category to categoria;
alter table public.perguntas_mover rename column display_order to ordem_exibicao;
alter table public.perguntas_mover rename column question_text to texto_pergunta;
alter table public.perguntas_mover rename column max_length to tamanho_maximo;
alter table public.perguntas_mover rename column is_required to obrigatorio;
alter table public.perguntas_mover rename column created_at to criado_em;
alter table public.respostas_mover rename column opportunity_id to oportunidade_id;
alter table public.respostas_mover rename column question_id to pergunta_id;
alter table public.respostas_mover rename column answer_text to texto_resposta;
alter table public.respostas_mover rename column answer_version to versao_resposta;
alter table public.respostas_mover rename column copied_from_id to copiado_de_id;
alter table public.respostas_mover rename column created_at to criado_em;
alter table public.respostas_mover rename column updated_at to atualizado_em;
alter table public.respostas_mover rename column created_by to criado_por;
alter table public.respostas_mover rename column updated_by to atualizado_por;
alter table public.respostas_mover rename column row_version to versao_registro;
alter table public.versoes_parametros_comerciais rename column version to versao;
alter table public.versoes_parametros_comerciais rename column campaign_year to ano_campanha;
alter table public.versoes_parametros_comerciais rename column freight_base_rate to taxa_frete_base;
alter table public.versoes_parametros_comerciais rename column default_ecommerce_rate to taxa_ecommerce_padrao;
alter table public.versoes_parametros_comerciais rename column loss_rate to taxa_perdas;
alter table public.versoes_parametros_comerciais rename column ga_rate to taxa_despesas_gerais_administrativas;
alter table public.versoes_parametros_comerciais rename column tax_rate to taxa_impostos;
alter table public.versoes_parametros_comerciais rename column minimum_margin to margem_minima;
alter table public.versoes_parametros_comerciais rename column attention_margin to margem_atencao;
alter table public.versoes_parametros_comerciais rename column parameter_snapshot to parametros_aplicados;
alter table public.versoes_parametros_comerciais rename column effective_from to inicio_vigencia;
alter table public.versoes_parametros_comerciais rename column retired_at to encerrado_em;
alter table public.versoes_parametros_comerciais rename column created_at to criado_em;
alter table public.versoes_parametros_comerciais rename column created_by to criado_por;
alter table public.condicoes_comerciais_produtos rename column parameter_version_id to versao_parametros_id;
alter table public.condicoes_comerciais_produtos rename column product_id to produto_id;
alter table public.condicoes_comerciais_produtos rename column price to preco;
alter table public.condicoes_comerciais_produtos rename column unit_cost to custo_unitario;
alter table public.condicoes_comerciais_produtos rename column usage_curve to curva_utilizacao;
alter table public.condicoes_comerciais_produtos rename column is_active to ativo;
alter table public.alcadas_aprovacao rename column parameter_version_id to versao_parametros_id;
alter table public.alcadas_aprovacao rename column role_code to codigo_papel_acesso;
alter table public.alcadas_aprovacao rename column max_discount to desconto_maximo;
alter table public.alcadas_aprovacao rename column is_enabled to habilitado;
alter table public.versoes_matriz_core rename column opportunity_id to oportunidade_id;
alter table public.versoes_matriz_core rename column version to versao;
alter table public.versoes_matriz_core rename column source to origem;
alter table public.versoes_matriz_core rename column source_simulation_revision_id to revisao_simulacao_origem_id;
alter table public.versoes_matriz_core rename column is_current to atual;
alter table public.versoes_matriz_core rename column copied_from_id to copiado_de_id;
alter table public.versoes_matriz_core rename column created_at to criado_em;
alter table public.versoes_matriz_core rename column created_by to criado_por;
alter table public.linhas_matriz_core rename column matrix_version_id to versao_matriz_id;
alter table public.linhas_matriz_core rename column segment_id to segmento_ensino_id;
alter table public.linhas_matriz_core rename column grade to serie;
alter table public.linhas_matriz_core rename column student_count to quantidade_alunos;
alter table public.linhas_matriz_core rename column core_product_id to produto_core_id;
alter table public.linhas_matriz_core rename column discipline_count to quantidade_disciplinas;
alter table public.linhas_matriz_core rename column display_order to ordem_exibicao;
alter table public.linhas_matriz_core rename column copied_from_id to copiado_de_id;
alter table public.condicoes_anuais_matriz_core rename column core_row_id to linha_core_id;
alter table public.condicoes_anuais_matriz_core rename column contract_year to ano_contrato;
alter table public.condicoes_anuais_matriz_core rename column discount_rate to taxa_desconto;
alter table public.simulacoes rename column opportunity_id to oportunidade_id;
alter table public.simulacoes rename column name to nome;
alter table public.simulacoes rename column status to situacao;
alter table public.simulacoes rename column current_revision to revisao_atual;
alter table public.simulacoes rename column copied_from_id to copiado_de_id;
alter table public.simulacoes rename column archived_at to arquivado_em;
alter table public.simulacoes rename column created_at to criado_em;
alter table public.simulacoes rename column updated_at to atualizado_em;
alter table public.simulacoes rename column created_by to criado_por;
alter table public.simulacoes rename column updated_by to atualizado_por;
alter table public.simulacoes rename column row_version to versao_registro;
alter table public.revisoes_simulacoes rename column simulation_id to simulacao_id;
alter table public.revisoes_simulacoes rename column revision_number to numero_revisao;
alter table public.revisoes_simulacoes rename column parameter_version_id to versao_parametros_id;
alter table public.revisoes_simulacoes rename column school_id to escola_id;
alter table public.revisoes_simulacoes rename column sale_model to modelo_venda;
alter table public.revisoes_simulacoes rename column contract_years to anos_contrato;
alter table public.revisoes_simulacoes rename column installments to quantidade_parcelas;
alter table public.revisoes_simulacoes rename column competitor to concorrente;
alter table public.revisoes_simulacoes rename column deal_type to tipo_negociacao;
alter table public.revisoes_simulacoes rename column exit_window to janela_saida;
alter table public.revisoes_simulacoes rename column observations to observacoes;
alter table public.revisoes_simulacoes rename column gross_revenue to receita_bruta;
alter table public.revisoes_simulacoes rename column negotiated_revenue to receita_negociada;
alter table public.revisoes_simulacoes rename column net_revenue to receita_liquida;
alter table public.revisoes_simulacoes rename column contribution to contribuicao;
alter table public.revisoes_simulacoes rename column margin to margem;
alter table public.revisoes_simulacoes rename column weighted_discount to desconto_ponderado;
alter table public.revisoes_simulacoes rename column required_role_code to codigo_papel_necessario;
alter table public.revisoes_simulacoes rename column approval_required to aprovacao_necessaria;
alter table public.revisoes_simulacoes rename column policy_health to situacao_politica;
alter table public.revisoes_simulacoes rename column input_snapshot to dados_entrada;
alter table public.revisoes_simulacoes rename column result_snapshot to dados_resultado;
alter table public.revisoes_simulacoes rename column parameter_snapshot to parametros_aplicados;
alter table public.revisoes_simulacoes rename column audit_status to situacao_auditoria;
alter table public.revisoes_simulacoes rename column copied_from_id to copiado_de_id;
alter table public.revisoes_simulacoes rename column created_at to criado_em;
alter table public.revisoes_simulacoes rename column created_by to criado_por;
alter table public.series_ensino_simulacoes rename column simulation_revision_id to revisao_simulacao_id;
alter table public.series_ensino_simulacoes rename column segment_id to segmento_ensino_id;
alter table public.series_ensino_simulacoes rename column grade to serie;
alter table public.series_ensino_simulacoes rename column student_count to quantidade_alunos;
alter table public.series_ensino_simulacoes rename column discipline_count to quantidade_disciplinas;
alter table public.series_ensino_simulacoes rename column display_order to ordem_exibicao;
alter table public.series_ensino_simulacoes rename column copied_from_id to copiado_de_id;
alter table public.produtos_series_simulacoes rename column simulation_series_id to serie_simulacao_id;
alter table public.produtos_series_simulacoes rename column product_id to produto_id;
alter table public.produtos_series_simulacoes rename column product_kind to tipo_produto;
alter table public.produtos_series_simulacoes rename column discount_origin to origem_desconto;
alter table public.produtos_series_simulacoes rename column base_discount_rate to taxa_desconto_base;
alter table public.produtos_series_simulacoes rename column copied_from_id to copiado_de_id;
alter table public.condicoes_anuais_produtos_simulacoes rename column series_product_id to produto_serie_id;
alter table public.condicoes_anuais_produtos_simulacoes rename column contract_year to ano_contrato;
alter table public.condicoes_anuais_produtos_simulacoes rename column discount_rate to taxa_desconto;
alter table public.resultados_anuais_simulacoes rename column simulation_revision_id to revisao_simulacao_id;
alter table public.resultados_anuais_simulacoes rename column contract_year to ano_contrato;
alter table public.resultados_anuais_simulacoes rename column sponsorship to patrocinio;
alter table public.resultados_anuais_simulacoes rename column sponsorship_payment_date to data_pagamento_patrocinio;
alter table public.resultados_anuais_simulacoes rename column freight_discount_rate to taxa_desconto_frete;
alter table public.resultados_anuais_simulacoes rename column gross_revenue to receita_bruta;
alter table public.resultados_anuais_simulacoes rename column discounts to descontos;
alter table public.resultados_anuais_simulacoes rename column negotiated_revenue to receita_negociada;
alter table public.resultados_anuais_simulacoes rename column bonus to bonificacao;
alter table public.resultados_anuais_simulacoes rename column freight to frete;
alter table public.resultados_anuais_simulacoes rename column ecommerce_revenue to receita_ecommerce;
alter table public.resultados_anuais_simulacoes rename column ecommerce_cost to custo_ecommerce;
alter table public.resultados_anuais_simulacoes rename column graphic_cost to custo_grafico;
alter table public.resultados_anuais_simulacoes rename column losses to perdas;
alter table public.resultados_anuais_simulacoes rename column ga to despesas_gerais_administrativas;
alter table public.resultados_anuais_simulacoes rename column net_revenue to receita_liquida;
alter table public.resultados_anuais_simulacoes rename column taxes to impostos;
alter table public.resultados_anuais_simulacoes rename column contribution to contribuicao;
alter table public.resultados_anuais_simulacoes rename column margin to margem;
alter table public.configuracoes_ecommerce_simulacoes rename column simulation_series_id to serie_simulacao_id;
alter table public.configuracoes_ecommerce_simulacoes rename column selling_price to preco_venda;
alter table public.configuracoes_ecommerce_simulacoes rename column markup_rate to taxa_markup;
alter table public.configuracoes_ecommerce_simulacoes rename column ecommerce_rate to taxa_ecommerce;
alter table public.configuracoes_ecommerce_simulacoes rename column last_edited to ultimo_campo_editado;
alter table public.itens_bonificacao_simulacoes rename column simulation_series_id to serie_simulacao_id;
alter table public.itens_bonificacao_simulacoes rename column quantity to quantidade;
alter table public.solicitacoes_aprovacao rename column simulation_revision_id to revisao_simulacao_id;
alter table public.solicitacoes_aprovacao rename column opportunity_id to oportunidade_id;
alter table public.solicitacoes_aprovacao rename column requested_by to solicitado_por;
alter table public.solicitacoes_aprovacao rename column requested_role_code to codigo_papel_solicitante;
alter table public.solicitacoes_aprovacao rename column required_role_code to codigo_papel_necessario;
alter table public.solicitacoes_aprovacao rename column status to situacao;
alter table public.solicitacoes_aprovacao rename column justification to justificativa;
alter table public.solicitacoes_aprovacao rename column decided_by to decidido_por;
alter table public.solicitacoes_aprovacao rename column decided_at to decidido_em;
alter table public.solicitacoes_aprovacao rename column copied_from_id to copiado_de_id;
alter table public.solicitacoes_aprovacao rename column created_at to criado_em;
alter table public.solicitacoes_aprovacao rename column updated_at to atualizado_em;
alter table public.solicitacoes_aprovacao rename column updated_by to atualizado_por;
alter table public.solicitacoes_aprovacao rename column row_version to versao_registro;
alter table public.historico_aprovacoes rename column approval_request_id to solicitacao_aprovacao_id;
alter table public.historico_aprovacoes rename column event_type to tipo_evento;
alter table public.historico_aprovacoes rename column author_profile_id to perfil_autor_id;
alter table public.historico_aprovacoes rename column author_role_code to codigo_papel_autor;
alter table public.historico_aprovacoes rename column event_text to texto_evento;
alter table public.historico_aprovacoes rename column created_at to criado_em;
alter table public.propostas rename column opportunity_id to oportunidade_id;
alter table public.propostas rename column simulation_revision_id to revisao_simulacao_id;
alter table public.propostas rename column version to versao;
alter table public.propostas rename column title to titulo;
alter table public.propostas rename column status to situacao;
alter table public.propostas rename column valid_until to valido_ate;
alter table public.propostas rename column total_value to valor_total;
alter table public.propostas rename column payment_terms to termos_pagamento;
alter table public.propostas rename column payment_conditions to condicoes_pagamento;
alter table public.propostas rename column observations to observacoes;
alter table public.propostas rename column public_token to token_publico;
alter table public.propostas rename column customer_snapshot to dados_cliente_geracao;
alter table public.propostas rename column public_content to conteudo_publico;
alter table public.propostas rename column copied_from_id to copiado_de_id;
alter table public.propostas rename column created_at to criado_em;
alter table public.propostas rename column updated_at to atualizado_em;
alter table public.propostas rename column created_by to criado_por;
alter table public.propostas rename column updated_by to atualizado_por;
alter table public.propostas rename column row_version to versao_registro;
alter table public.itens_propostas rename column proposal_id to proposta_id;
alter table public.itens_propostas rename column product_id to produto_id;
alter table public.itens_propostas rename column product_name_snapshot to nome_produto_geracao;
alter table public.itens_propostas rename column segment to segmento;
alter table public.itens_propostas rename column quantity to quantidade;
alter table public.itens_propostas rename column unit_value to valor_unitario;
alter table public.itens_propostas rename column total_value to valor_total;
alter table public.itens_propostas rename column discount_rate to taxa_desconto;
alter table public.itens_propostas rename column description to descricao;
alter table public.itens_propostas rename column display_order to ordem_exibicao;
alter table public.historico_situacoes_propostas rename column proposal_id to proposta_id;
alter table public.historico_situacoes_propostas rename column from_status to situacao_anterior;
alter table public.historico_situacoes_propostas rename column to_status to situacao_nova;
alter table public.historico_situacoes_propostas rename column reason to motivo;
alter table public.historico_situacoes_propostas rename column changed_by to alterado_por;
alter table public.historico_situacoes_propostas rename column changed_at to alterado_em;
alter table public.contratos rename column contract_number to numero_contrato;
alter table public.contratos rename column school_id to escola_id;
alter table public.contratos rename column opportunity_id to oportunidade_id;
alter table public.contratos rename column signatory_contact_id to contato_signatario_id;
alter table public.contratos rename column title to titulo;
alter table public.contratos rename column status to situacao;
alter table public.contratos rename column start_date to data_inicio;
alter table public.contratos rename column end_date to data_fim;
alter table public.contratos rename column signed_at to assinado_em;
alter table public.contratos rename column total_value to valor_total;
alter table public.contratos rename column archived_at to arquivado_em;
alter table public.contratos rename column created_at to criado_em;
alter table public.contratos rename column updated_at to atualizado_em;
alter table public.contratos rename column created_by to criado_por;
alter table public.contratos rename column updated_by to atualizado_por;
alter table public.contratos rename column row_version to versao_registro;
alter table public.itens_contratos rename column contract_id to contrato_id;
alter table public.itens_contratos rename column product_id to produto_id;
alter table public.itens_contratos rename column product_name_snapshot to nome_produto_geracao;
alter table public.itens_contratos rename column quantity to quantidade;
alter table public.itens_contratos rename column unit_value to valor_unitario;
alter table public.itens_contratos rename column total_value to valor_total;
alter table public.itens_contratos rename column description to descricao;
alter table public.itens_contratos rename column display_order to ordem_exibicao;
alter table public.historico_situacoes_contratos rename column contract_id to contrato_id;
alter table public.historico_situacoes_contratos rename column from_status to situacao_anterior;
alter table public.historico_situacoes_contratos rename column to_status to situacao_nova;
alter table public.historico_situacoes_contratos rename column reason to motivo;
alter table public.historico_situacoes_contratos rename column changed_by to alterado_por;
alter table public.historico_situacoes_contratos rename column changed_at to alterado_em;
alter table public.documentos rename column storage_bucket to bucket_armazenamento;
alter table public.documentos rename column storage_path to caminho_armazenamento;
alter table public.documentos rename column original_name to nome_original;
alter table public.documentos rename column mime_type to tipo_mime;
alter table public.documentos rename column size_bytes to tamanho_bytes;
alter table public.documentos rename column created_at to criado_em;
alter table public.documentos rename column created_by to criado_por;
alter table public.documentos_propostas rename column proposal_id to proposta_id;
alter table public.documentos_propostas rename column document_id to documento_id;
alter table public.documentos_propostas rename column document_role to finalidade_documento;
alter table public.documentos_contratos rename column contract_id to contrato_id;
alter table public.documentos_contratos rename column document_id to documento_id;
alter table public.documentos_contratos rename column document_role to finalidade_documento;
alter table auditoria.alteracoes_registros rename column schema_name to nome_schema;
alter table auditoria.alteracoes_registros rename column table_name to nome_tabela;
alter table auditoria.alteracoes_registros rename column record_id to registro_id;
alter table auditoria.alteracoes_registros rename column operation to operacao;
alter table auditoria.alteracoes_registros rename column actor_profile_id to perfil_responsavel_id;
alter table auditoria.alteracoes_registros rename column request_source to origem_requisicao;
alter table auditoria.alteracoes_registros rename column correlation_id to correlacao_id;
alter table auditoria.alteracoes_registros rename column old_values to valores_anteriores;
alter table auditoria.alteracoes_registros rename column new_values to valores_novos;
alter table auditoria.alteracoes_registros rename column changed_at to alterado_em;
alter table integracao.sistemas_origem rename column code to codigo;
alter table integracao.sistemas_origem rename column name to nome;
alter table integracao.sistemas_origem rename column direction to direcao;
alter table integracao.sistemas_origem rename column is_active to ativo;
alter table integracao.sistemas_origem rename column configuration to configuracao;
alter table integracao.sistemas_origem rename column created_at to criado_em;
alter table integracao.sistemas_origem rename column updated_at to atualizado_em;
alter table integracao.mapeamentos_entidades rename column source_system_id to sistema_origem_id;
alter table integracao.mapeamentos_entidades rename column entity_type to tipo_entidade;
alter table integracao.mapeamentos_entidades rename column external_id to id_externo;
alter table integracao.mapeamentos_entidades rename column internal_id to id_interno;
alter table integracao.mapeamentos_entidades rename column external_version to versao_externa;
alter table integracao.mapeamentos_entidades rename column last_payload_hash to hash_ultimo_conteudo;
alter table integracao.mapeamentos_entidades rename column last_synced_at to sincronizado_em;
alter table integracao.mapeamentos_entidades rename column created_at to criado_em;
alter table integracao.mapeamentos_entidades rename column updated_at to atualizado_em;
alter table integracao.eventos_recebidos rename column source_system_id to sistema_origem_id;
alter table integracao.eventos_recebidos rename column event_type to tipo_evento;
alter table integracao.eventos_recebidos rename column idempotency_key to chave_idempotencia;
alter table integracao.eventos_recebidos rename column payload to dados_evento;
alter table integracao.eventos_recebidos rename column status to situacao;
alter table integracao.eventos_recebidos rename column received_at to recebido_em;
alter table integracao.eventos_recebidos rename column processed_at to processado_em;
alter table integracao.eventos_recebidos rename column error_message to mensagem_erro;
alter table integracao.eventos_a_publicar rename column aggregate_type to tipo_agregado;
alter table integracao.eventos_a_publicar rename column aggregate_id to agregado_id;
alter table integracao.eventos_a_publicar rename column event_type to tipo_evento;
alter table integracao.eventos_a_publicar rename column payload to dados_evento;
alter table integracao.eventos_a_publicar rename column correlation_id to correlacao_id;
alter table integracao.eventos_a_publicar rename column status to situacao;
alter table integracao.eventos_a_publicar rename column attempts to tentativas;
alter table integracao.eventos_a_publicar rename column available_at to disponivel_em;
alter table integracao.eventos_a_publicar rename column created_at to criado_em;
alter table integracao.eventos_a_publicar rename column published_at to publicado_em;
alter table integracao.eventos_a_publicar rename column last_error to ultimo_erro;
alter table integracao.execucoes_sincronizacao rename column source_system_id to sistema_origem_id;
alter table integracao.execucoes_sincronizacao rename column direction to direcao;
alter table integracao.execucoes_sincronizacao rename column status to situacao;
alter table integracao.execucoes_sincronizacao rename column started_at to iniciado_em;
alter table integracao.execucoes_sincronizacao rename column finished_at to finalizado_em;
alter table integracao.execucoes_sincronizacao rename column received_count to quantidade_recebida;
alter table integracao.execucoes_sincronizacao rename column processed_count to quantidade_processada;
alter table integracao.execucoes_sincronizacao rename column failed_count to quantidade_falhas;
alter table integracao.execucoes_sincronizacao rename column metadata to metadados;
alter table integracao.erros_sincronizacao rename column sync_run_id to execucao_sincronizacao_id;
alter table integracao.erros_sincronizacao rename column inbox_event_id to evento_recebido_id;
alter table integracao.erros_sincronizacao rename column outbox_event_id to evento_publicacao_id;
alter table integracao.erros_sincronizacao rename column entity_type to tipo_entidade;
alter table integracao.erros_sincronizacao rename column entity_external_id to id_externo_entidade;
alter table integracao.erros_sincronizacao rename column error_code to codigo_erro;
alter table integracao.erros_sincronizacao rename column error_message to mensagem_erro;
alter table integracao.erros_sincronizacao rename column error_detail to detalhe_erro;
alter table integracao.erros_sincronizacao rename column created_at to criado_em;

-- Funções são renomeadas sem trocar seus OIDs; políticas e gatilhos mantêm as dependências.
alter function private.touch_row() rename to atualizar_registro;
alter function private.validate_school_organization_assignment() rename to validar_vinculo_organizacional_escola;
alter function public.handle_new_auth_user() rename to criar_perfil_usuario_autenticado;
alter function auditoria.capture_change() rename to registrar_alteracao;
alter function public.has_role(text[]) rename to possui_papel_acesso;
alter function public.current_consultant_id() rename to obter_consultor_atual_id;
alter function public.can_access_school(uuid) rename to pode_acessar_escola;
alter function public.can_access_opportunity(uuid) rename to pode_acessar_oportunidade;
alter function public.can_manage_master_data() rename to pode_gerenciar_dados_mestres;
alter function private.prevent_mutation() rename to impedir_alteracao;
alter function private.prevent_commercial_delete() rename to impedir_exclusao_comercial;
alter function public.transition_opportunity(uuid, text, jsonb, text) rename to transicionar_oportunidade;
alter function public.generate_proposal_version(uuid, uuid, text, date, text, text, text, jsonb) rename to gerar_versao_proposta;
alter function public.get_public_proposal(uuid) rename to obter_proposta_publica;
alter function public.save_simulation_revision(uuid, uuid, text, jsonb, jsonb, uuid) rename to salvar_revisao_simulacao;
alter function public.submit_approval(uuid, text, text) rename to solicitar_aprovacao;
alter function public.decide_approval(uuid, text, text) rename to decidir_aprovacao;
alter function public.convert_prospect_to_base(uuid) rename to converter_prospeccao_para_base;
alter function public.update_proposal_status(uuid, text, text) rename to atualizar_situacao_proposta;
alter function public.publish_commercial_parameters(jsonb) rename to publicar_parametros_comerciais;
alter function public.comment_approval(uuid, text, text) rename to comentar_aprovacao;
alter function private.guard_opportunity_stage_update() rename to proteger_alteracao_etapa_oportunidade;
alter function public.save_core_matrix_version(uuid, jsonb, text) rename to salvar_versao_matriz_core;

-- Corpos recompilados com os novos identificadores; códigos e chaves JSON permanecem estáveis.
create or replace function private.atualizar_registro()
returns trigger
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
begin
  new.atualizado_em := now();
  new.atualizado_por := auth.uid();
  new.versao_registro := old.versao_registro + 1;
  return new;
end;
$$;

create or replace function private.validar_vinculo_organizacional_escola()
returns trigger
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  maintainer_network_id uuid;
begin
  if new.mantenedora_id is null then
    return new;
  end if;
  select rede_ensino_id into maintainer_network_id from public.mantenedoras where id = new.mantenedora_id;
  if maintainer_network_id is distinct from new.rede_ensino_id then
    raise exception 'Maintainer must belong to the selected network' using errcode = '23514';
  end if;
  return new;
end;
$$;

create or replace function public.criar_perfil_usuario_autenticado()
returns trigger
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
begin
  insert into public.perfis_usuarios (id, nome_completo, email_corporativo)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), split_part(new.email, '@', 1)),
    new.email
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create or replace function auditoria.registrar_alteracao()
returns trigger
language plpgsql
security definer
set search_path = auditoria, public, pg_temp
as $$
declare
  row_before jsonb;
  row_after jsonb;
  request_headers jsonb;
begin
  row_before := case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end;
  row_after := case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end;

  begin
    request_headers := nullif(current_setting('request.headers', true), '')::jsonb;
  exception when others then
    request_headers := '{}'::jsonb;
  end;

  insert into auditoria.alteracoes_registros (
    nome_schema, nome_tabela, registro_id, operacao, perfil_responsavel_id,
    origem_requisicao, correlacao_id, valores_anteriores, valores_novos
  ) values (
    tg_table_schema,
    tg_table_name,
    coalesce(row_after ->> 'id', row_before ->> 'id'),
    tg_op,
    auth.uid(),
    coalesce(request_headers ->> 'x-client-info', request_headers ->> 'user-agent', 'database'),
    request_headers ->> 'x-request-id',
    row_before,
    row_after
  );

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

create or replace function public.possui_papel_acesso(required_roles text[])
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.vinculos_perfis_papeis pr
    join public.papeis_acesso r on r.codigo = pr.codigo_papel_acesso
    where pr.perfil_usuario_id = auth.uid()
      and pr.inicio_vigencia <= current_date
      and (pr.fim_vigencia is null or pr.fim_vigencia >= current_date)
      and r.codigo = any(required_roles)
  );
$$;

create or replace function public.obter_consultor_atual_id()
returns uuid
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select c.id
  from public.consultores c
  where c.perfil_usuario_id = auth.uid()
    and c.situacao = 'active'
  limit 1;
$$;

create or replace function public.pode_acessar_escola(target_school_id uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  actor_consultant_id uuid := public.obter_consultor_atual_id();
begin
  if auth.uid() is null then
    return false;
  end if;

  if public.possui_papel_acesso(array['national_manager', 'director', 'admin']) then
    return true;
  end if;

  if exists (
    select 1 from public.escolas s
    where s.id = target_school_id and s.criado_por = auth.uid()
  ) then
    return true;
  end if;

  if actor_consultant_id is null then
    return false;
  end if;

  if exists (
    with recursive team as (
      select actor_consultant_id as id
      union
      select c.id
      from public.consultores c
      join team t on c.gerente_id = t.id
      where c.situacao = 'active'
    )
    select 1
    from public.vinculos_comerciais_escolas ssa
    join team t on t.id = ssa.consultor_id
    where ssa.escola_id = target_school_id
      and ssa.inicio_vigencia <= current_date
      and (ssa.fim_vigencia is null or ssa.fim_vigencia >= current_date)
  ) then
    return true;
  end if;

  if public.possui_papel_acesso(array['regional_manager']) and exists (
    select 1
    from public.vinculos_comerciais_escolas school_assignment
    join public.territorios_comerciais school_territory on school_territory.id = school_assignment.territorio_comercial_id
    join public.vinculos_consultores_territorios manager_assignment
      on manager_assignment.consultor_id = actor_consultant_id
     and manager_assignment.inicio_vigencia <= current_date
     and (manager_assignment.fim_vigencia is null or manager_assignment.fim_vigencia >= current_date)
    join public.territorios_comerciais manager_territory
      on manager_territory.id = manager_assignment.territorio_comercial_id
     and manager_territory.regiao_comercial_id = school_territory.regiao_comercial_id
    where school_assignment.escola_id = target_school_id
      and school_assignment.inicio_vigencia <= current_date
      and (school_assignment.fim_vigencia is null or school_assignment.fim_vigencia >= current_date)
  ) then
    return true;
  end if;

  return false;
end;
$$;

create or replace function public.pode_acessar_oportunidade(target_opportunity_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.oportunidades o
    where o.id = target_opportunity_id
      and (
        public.pode_acessar_escola(o.escola_id)
        or o.consultor_responsavel_id = public.obter_consultor_atual_id()
        or o.criado_por = auth.uid()
      )
  );
$$;

create or replace function public.pode_gerenciar_dados_mestres()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select public.possui_papel_acesso(array['director', 'admin']);
$$;

create or replace function private.impedir_alteracao()
returns trigger
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
begin
  raise exception '% is append-only and cannot be changed', tg_table_name using errcode = '55000';
end;
$$;

create or replace function private.impedir_exclusao_comercial()
returns trigger
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
begin
  raise exception 'Physical deletion is disabled for commercial table %', tg_table_name
    using errcode = '55000';
end;
$$;

create or replace function public.transicionar_oportunidade(
  p_opportunity_id uuid,
  p_to_stage_code text,
  p_mover_answers jsonb default '{}'::jsonb,
  p_reason text default null
)
returns public.oportunidades
language plpgsql
security definer
set search_path = public, integracao, pg_temp
as $$
declare
  opportunity_row public.oportunidades%rowtype;
  pipeline_code text;
  from_stage public.etapas_funis%rowtype;
  to_stage public.etapas_funis%rowtype;
  transition_rule public.regras_transicao_etapas%rowtype;
  required_categories text[];
  result_row public.oportunidades%rowtype;
begin
  if not public.pode_acessar_oportunidade(p_opportunity_id) then
    raise exception 'Acesso negado à oportunidade' using errcode = '42501';
  end if;

  select o.* into opportunity_row
  from public.oportunidades o
  where o.id = p_opportunity_id
  for update;

  if not found then
    raise exception 'Oportunidade não encontrada' using errcode = 'P0002';
  end if;

  select p.codigo into pipeline_code
  from public.funis_comerciais p
  where p.id = opportunity_row.funil_comercial_id;

  select * into from_stage
  from public.etapas_funis
  where id = opportunity_row.etapa_funil_id;

  select * into to_stage
  from public.etapas_funis
  where funil_comercial_id = opportunity_row.funil_comercial_id
    and codigo = p_to_stage_code
    and situacao = 'active';

  if not found then
    raise exception 'Etapa de destino inválida para este funil' using errcode = '23514';
  end if;

  if to_stage.id = from_stage.id then
    return opportunity_row;
  end if;

  if pipeline_code = 'prospecting'
     and to_stage.ordem_exibicao > from_stage.ordem_exibicao
     and to_stage.ordem_exibicao <> from_stage.ordem_exibicao + 10 then
    raise exception 'Na Prospecção só é permitido avançar uma etapa por vez'
      using errcode = '23514';
  end if;

  select * into transition_rule
  from public.regras_transicao_etapas
  where funil_comercial_id = opportunity_row.funil_comercial_id
    and etapa_origem_id = from_stage.id
    and etapa_destino_id = to_stage.id;

  if to_stage.ordem_exibicao > from_stage.ordem_exibicao and transition_rule.id is null then
    raise exception 'Transição não configurada para este funil' using errcode = '23514';
  end if;

  if transition_rule.exige_matriz_core and not exists (
    select 1
    from public.versoes_matriz_core v
    join public.linhas_matriz_core r on r.versao_matriz_id = v.id
    where v.oportunidade_id = p_opportunity_id
      and v.atual
      and r.produto_core_id is not null
  ) then
    raise exception 'A Matriz de Core precisa estar preenchida antes desta etapa'
      using errcode = '23514';
  end if;

  if transition_rule.exige_simulacao and not exists (
    select 1
    from public.simulacoes s
    join public.revisoes_simulacoes r on r.simulacao_id = s.id
    where s.oportunidade_id = p_opportunity_id
      and s.arquivado_em is null
  ) then
    raise exception 'É necessário salvar uma simulação antes desta etapa'
      using errcode = '23514';
  end if;

  if transition_rule.exige_aprovacao_completa and not exists (
    select 1
    from public.simulacoes s
    join public.revisoes_simulacoes r
      on r.simulacao_id = s.id
     and r.numero_revisao = s.revisao_atual
    left join public.solicitacoes_aprovacao a
      on a.revisao_simulacao_id = r.id
     and a.situacao = 'approved'
    where s.oportunidade_id = p_opportunity_id
      and s.arquivado_em is null
      and (not r.aprovacao_necessaria or a.id is not null)
  ) then
    raise exception 'A simulação precisa estar integralmente aprovada antes desta etapa'
      using errcode = '23514';
  end if;

  select array_agg(categoria order by ordem_exibicao)
  into required_categories
  from public.categorias_mover_regras_transicao
  where regra_transicao_id = transition_rule.id;

  if coalesce(jsonb_typeof(p_mover_answers), 'object') <> 'object' then
    raise exception 'As respostas MOVER devem ser enviadas como objeto JSON'
      using errcode = '22023';
  end if;

  insert into public.respostas_mover (
    oportunidade_id, pergunta_id, texto_resposta, criado_por, atualizado_por
  )
  select
    p_opportunity_id,
    q.id,
    trim(p_mover_answers ->> q.codigo),
    auth.uid(),
    auth.uid()
  from public.perguntas_mover q
  join public.versoes_questionarios_mover qs on qs.id = q.versao_questionario_id
  where qs.encerrado_em is null
    and p_mover_answers ? q.codigo
    and length(trim(p_mover_answers ->> q.codigo)) > 0
  on conflict (oportunidade_id, pergunta_id) do update
  set texto_resposta = excluded.texto_resposta,
      versao_resposta = public.respostas_mover.versao_resposta + 1,
      atualizado_em = now(),
      atualizado_por = auth.uid(),
      versao_registro = public.respostas_mover.versao_registro + 1;

  if coalesce(cardinality(required_categories), 0) > 0 and exists (
    select 1
    from public.perguntas_mover q
    join public.versoes_questionarios_mover qs on qs.id = q.versao_questionario_id
    where qs.encerrado_em is null
      and q.categoria = any(required_categories)
      and q.obrigatorio
      and not exists (
        select 1
        from public.respostas_mover a
        where a.oportunidade_id = p_opportunity_id
          and a.pergunta_id = q.id
          and length(trim(a.texto_resposta)) > 0
      )
  ) then
    raise exception 'Todas as respostas MOVER exigidas para a transição devem ser preenchidas'
      using errcode = '23514';
  end if;

  perform set_config('app.workflow_transition', 'allowed', true);

  update public.oportunidades
  set etapa_funil_id = to_stage.id,
      probabilidade = case to_stage.codigo
        when 'proposta' then 0.10
        when 'negociacao' then 0.25
        when 'contrato' then 0.45
        when 'ganho' then 0.65
        when 'perdido' then 0.80
        when 'aguardando_assinatura' then 0.90
        when 'contrato_assinado' then 1.00
        when 'declinado_perdido' then 0.00
        else probabilidade
      end,
      fechado_em = case when to_stage.terminal then now() else null end,
      atualizado_em = now(),
      atualizado_por = auth.uid(),
      versao_registro = versao_registro + 1
  where id = p_opportunity_id
  returning * into result_row;

  insert into public.historico_etapas_oportunidades (
    oportunidade_id, etapa_origem_id, etapa_destino_id, motivo, metadados, alterado_por
  ) values (
    p_opportunity_id,
    from_stage.id,
    to_stage.id,
    p_reason,
    jsonb_build_object(
      'pipeline', pipeline_code,
      'from_code', from_stage.codigo,
      'to_code', to_stage.codigo,
      'mover_categories', coalesce(to_jsonb(required_categories), '[]'::jsonb)
    ),
    auth.uid()
  );

  insert into integracao.eventos_a_publicar (
    tipo_agregado, agregado_id, tipo_evento, dados_evento
  ) values (
    'opportunity',
    p_opportunity_id,
    'opportunity.stage_changed',
    jsonb_build_object(
      'opportunity_id', p_opportunity_id,
      'number', result_row.numero,
      'from_stage', from_stage.codigo,
      'to_stage', to_stage.codigo,
      'changed_at', now()
    )
  );

  return result_row;
end;
$$;

create or replace function public.gerar_versao_proposta(
  p_opportunity_id uuid,
  p_simulation_revision_id uuid,
  p_title text,
  p_valid_until date default null,
  p_payment_terms text default null,
  p_payment_conditions text default null,
  p_observations text default null,
  p_public_content jsonb default '{}'::jsonb
)
returns public.propostas
language plpgsql
security definer
set search_path = public, integracao, pg_temp
as $$
declare
  revision_row public.revisoes_simulacoes%rowtype;
  simulation_opportunity_id uuid;
  proposal_row public.propostas%rowtype;
  next_version integer;
  school_snapshot jsonb;
  item_record record;
begin
  if not public.pode_acessar_oportunidade(p_opportunity_id) then
    raise exception 'Acesso negado à oportunidade' using errcode = '42501';
  end if;

  select r.*
  into revision_row
  from public.revisoes_simulacoes r
  join public.simulacoes s on s.id = r.simulacao_id
  where r.id = p_simulation_revision_id;

  if not found then
    raise exception 'A revisão não pertence à oportunidade' using errcode = '23503';
  end if;

  select s.oportunidade_id into simulation_opportunity_id
  from public.simulacoes s
  where s.id = revision_row.simulacao_id;

  if simulation_opportunity_id <> p_opportunity_id then
    raise exception 'A revisão não pertence à oportunidade' using errcode = '23503';
  end if;

  if revision_row.aprovacao_necessaria and not exists (
    select 1
    from public.solicitacoes_aprovacao a
    where a.revisao_simulacao_id = revision_row.id
      and a.situacao = 'approved'
  ) then
    raise exception 'A simulação precisa estar aprovada antes de gerar a proposta'
      using errcode = '23514';
  end if;

  perform 1 from public.oportunidades where id = p_opportunity_id for update;

  select coalesce(max(versao), 0) + 1
  into next_version
  from public.propostas
  where oportunidade_id = p_opportunity_id;

  select jsonb_build_object(
    'school_id', s.id,
    'school_code', s.codigo_escola,
    'school_name', s.nome_escola,
    'legal_name', s.razao_social,
    'trade_name', s.nome_fantasia,
    'cnpj', s.cnpj,
    'address', (
      select to_jsonb(a)
      from public.enderecos_escolas a
      where a.escola_id = s.id and a.tipo_endereco = 'primary'
      order by a.criado_em desc
      limit 1
    ),
    'captured_at', now()
  )
  into school_snapshot
  from public.escolas s
  join public.oportunidades o on o.escola_id = s.id
  where o.id = p_opportunity_id;

  insert into public.propostas (
    oportunidade_id, revisao_simulacao_id, versao, titulo, situacao,
    valido_ate, valor_total, termos_pagamento, condicoes_pagamento, observacoes,
    dados_cliente_geracao, conteudo_publico, criado_por, atualizado_por
  ) values (
    p_opportunity_id,
    p_simulation_revision_id,
    next_version,
    coalesce(nullif(trim(p_title), ''), 'Proposta comercial'),
    'draft',
    p_valid_until,
    revision_row.receita_negociada,
    p_payment_terms,
    p_payment_conditions,
    p_observations,
    school_snapshot,
    p_public_content,
    auth.uid(),
    auth.uid()
  )
  returning * into proposal_row;

  for item_record in
    select value as item_value, ordinality as item_order
    from jsonb_array_elements(
      coalesce(p_public_content -> 'products', p_public_content -> 'items', '[]'::jsonb)
    ) with ordinality
  loop
    insert into public.itens_propostas (
      proposta_id, produto_id, nome_produto_geracao, segmento, quantidade,
      valor_unitario, valor_total, taxa_desconto, descricao, ordem_exibicao
    )
    select
      proposal_row.id,
      p.id,
      coalesce(
        nullif(item_record.item_value ->> 'productName', ''),
        nullif(item_record.item_value ->> 'name', ''),
        p.nome,
        'Item comercial'
      ),
      nullif(item_record.item_value ->> 'segment', ''),
      greatest(0, coalesce((item_record.item_value ->> 'quantity')::integer, 0)),
      coalesce((item_record.item_value ->> 'unitValue')::numeric, 0),
      coalesce(
        (item_record.item_value ->> 'totalValue')::numeric,
        (item_record.item_value ->> 'value')::numeric,
        0
      ),
      greatest(0, least(1, coalesce((item_record.item_value ->> 'discount')::numeric / 100, 0))),
      nullif(item_record.item_value ->> 'description', ''),
      item_record.item_order
    from (select 1) seed
    left join public.produtos p
      on p.codigo = coalesce(
        item_record.item_value ->> 'productId',
        item_record.item_value ->> 'productCode'
      );
  end loop;

  insert into public.historico_situacoes_propostas (
    proposta_id, situacao_anterior, situacao_nova, motivo, alterado_por
  ) values (
    proposal_row.id, null, 'draft', 'Versão gerada a partir da simulação', auth.uid()
  );

  update public.simulacoes
  set situacao = 'proposal_generated', atualizado_por = auth.uid()
  where id = revision_row.simulacao_id;

  insert into integracao.eventos_a_publicar (
    tipo_agregado, agregado_id, tipo_evento, dados_evento
  ) values (
    'proposal',
    proposal_row.id,
    'proposal.generated',
    jsonb_build_object(
      'proposal_id', proposal_row.id,
      'opportunity_id', p_opportunity_id,
      'version', proposal_row.versao,
      'total_value', proposal_row.valor_total,
      'public_token', proposal_row.token_publico
    )
  );

  return proposal_row;
end;
$$;

create or replace function public.obter_proposta_publica(p_public_token uuid)
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select jsonb_build_object(
    'id', p.id,
    'version', p.versao,
    'title', p.titulo,
    'status', p.situacao,
    'valid_until', p.valido_ate,
    'total_value', p.valor_total,
    'payment_terms', p.termos_pagamento,
    'payment_conditions', p.condicoes_pagamento,
    'observations', p.observacoes,
    'customer', p.dados_cliente_geracao,
    'content', p.conteudo_publico,
    'items', coalesce((
      select jsonb_agg(to_jsonb(i) - 'proposta_id' order by i.ordem_exibicao)
      from public.itens_propostas i
      where i.proposta_id = p.id
    ), '[]'::jsonb),
    'created_at', p.criado_em,
    'updated_at', p.atualizado_em
  )
  from public.propostas p
  where p.token_publico = p_public_token
    and p.situacao in ('sent', 'accepted', 'adjustment_requested');
$$;

create or replace function public.salvar_revisao_simulacao(
  p_opportunity_id uuid,
  p_simulation_id uuid,
  p_name text,
  p_input jsonb,
  p_result jsonb,
  p_parameter_version_id uuid default null
)
returns public.revisoes_simulacoes
language plpgsql
security definer
set search_path = public, integracao, pg_temp
as $$
declare
  opportunity_row public.oportunidades%rowtype;
  simulation_row public.simulacoes%rowtype;
  parameter_id uuid;
  parametros_aplicados jsonb;
  revision_row public.revisoes_simulacoes%rowtype;
  series_record record;
  product_code text;
  product_record record;
  year_record record;
  series_id uuid;
  produto_serie_id uuid;
  segmento_ensino_id uuid;
  required_role text;
  situacao_politica text;
  row_key text;
begin
  if not public.pode_acessar_oportunidade(p_opportunity_id) then
    raise exception 'Acesso negado à oportunidade' using errcode = '42501';
  end if;

  if jsonb_typeof(p_input) <> 'object' or jsonb_typeof(p_result) <> 'object' then
    raise exception 'Entrada e resultado da simulação devem ser objetos JSON'
      using errcode = '22023';
  end if;

  select * into opportunity_row
  from public.oportunidades
  where id = p_opportunity_id;

  if p_parameter_version_id is null then
    select id into parameter_id
    from public.versoes_parametros_comerciais
    where encerrado_em is null
    order by versao desc
    limit 1;
  else
    parameter_id := p_parameter_version_id;
  end if;

  if parameter_id is null then
    raise exception 'Não existe uma política comercial ativa' using errcode = '23514';
  end if;

  select jsonb_build_object(
    'version', to_jsonb(v),
    'products', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'product_id', pv.produto_id,
          'code', p.codigo,
          'name', p.nome,
          'category', p.categoria,
          'price', pv.preco,
          'unit_cost', pv.custo_unitario,
          'usage_curve', pv.curva_utilizacao,
          'is_active', pv.ativo,
          'available_segments', coalesce((
            select jsonb_agg(segmento.nome order by segmento.ordem_exibicao)
            from public.segmentos_elegiveis_produtos eligibility
            join public.segmentos_ensino segmento on segmento.id = eligibility.segmento_ensino_id
            where eligibility.produto_id = p.id
          ), '[]'::jsonb)
        )
        order by p.codigo
      )
      from public.condicoes_comerciais_produtos pv
      join public.produtos p on p.id = pv.produto_id
      where pv.versao_parametros_id = v.id
    ), '[]'::jsonb),
    'approval_tiers', coalesce((
      select jsonb_agg(to_jsonb(t) order by r.nivel_hierarquia)
      from public.alcadas_aprovacao t
      join public.papeis_acesso r on r.codigo = t.codigo_papel_acesso
      where t.versao_parametros_id = v.id
    ), '[]'::jsonb)
  )
  into parametros_aplicados
  from public.versoes_parametros_comerciais v
  where v.id = parameter_id;

  if p_simulation_id is null then
    insert into public.simulacoes (
      oportunidade_id, nome, situacao, revisao_atual, criado_por, atualizado_por
    ) values (
      p_opportunity_id, coalesce(nullif(trim(p_name), ''), 'Simulação'), 'saved', 0,
      auth.uid(), auth.uid()
    )
    returning * into simulation_row;
  else
    select * into simulation_row
    from public.simulacoes
    where id = p_simulation_id
    for update;

    if not found or simulation_row.oportunidade_id <> p_opportunity_id then
      raise exception 'Simulação não encontrada nesta oportunidade' using errcode = 'P0002';
    end if;

    update public.simulacoes
    set nome = coalesce(nullif(trim(p_name), ''), nome),
        situacao = 'saved',
        atualizado_por = auth.uid()
    where id = simulation_row.id
    returning * into simulation_row;
  end if;

  required_role := case coalesce(p_result #>> '{policy,requiredRole}', '')
    when 'Consultor' then 'consultant'
    when 'Gerente Regional' then 'regional_manager'
    when 'Gerente Nacional' then 'national_manager'
    when 'Diretoria' then 'director'
    when 'Administrador' then 'admin'
    when 'consultant' then 'consultant'
    when 'regional_manager' then 'regional_manager'
    when 'national_manager' then 'national_manager'
    when 'director' then 'director'
    when 'admin' then 'admin'
    else null
  end;

  situacao_politica := case coalesce(p_result #>> '{policy,health}', '')
    when 'Saudável' then 'healthy'
    when 'Atenção' then 'attention'
    when 'Fora da política' then 'out_of_policy'
    when 'healthy' then 'healthy'
    when 'attention' then 'attention'
    when 'out_of_policy' then 'out_of_policy'
    else null
  end;

  insert into public.revisoes_simulacoes (
    simulacao_id, numero_revisao, versao_parametros_id, escola_id,
    modelo_venda, anos_contrato, quantidade_parcelas, concorrente, tipo_negociacao,
    janela_saida, observacoes, receita_bruta, receita_negociada,
    receita_liquida, contribuicao, margem, desconto_ponderado,
    codigo_papel_necessario, aprovacao_necessaria, situacao_politica,
    dados_entrada, dados_resultado, parametros_aplicados, criado_por
  ) values (
    simulation_row.id,
    simulation_row.revisao_atual + 1,
    parameter_id,
    opportunity_row.escola_id,
    coalesce(nullif(p_input ->> 'saleModel', ''), 'B2B'),
    greatest(1, least(10, coalesce((p_input ->> 'years')::smallint, 1))),
    greatest(1, coalesce((p_input ->> 'installments')::smallint, 1)),
    nullif(p_input ->> 'competitor', ''),
    nullif(p_input ->> 'dealType', ''),
    nullif(p_input ->> 'exitWindow', ''),
    nullif(p_input ->> 'observations', ''),
    coalesce((p_result ->> 'grossRevenue')::numeric, 0),
    coalesce((p_result ->> 'negotiatedRevenue')::numeric, 0),
    coalesce((p_result ->> 'netRevenue')::numeric, 0),
    coalesce((p_result ->> 'contribution')::numeric, 0),
    coalesce((p_result ->> 'margin')::numeric, 0),
    coalesce((p_result #>> '{policy,weightedDiscount}')::numeric, 0),
    required_role,
    coalesce((p_result ->> 'approvalRequired')::boolean, false),
    situacao_politica,
    p_input,
    p_result,
    parametros_aplicados,
    auth.uid()
  )
  returning * into revision_row;

  for series_record in
    select value as row_value, ordinality as row_order
    from jsonb_array_elements(coalesce(p_input -> 'seriesRows', '[]'::jsonb))
      with ordinality
  loop
    row_key := series_record.row_value ->> 'id';
    select id into segmento_ensino_id
    from public.segmentos_ensino
    where codigo = case series_record.row_value ->> 'segment'
      when 'Educação Infantil' then 'educacao_infantil'
      when 'Ensino Fundamental I' then 'fundamental_anos_iniciais'
      when 'Fundamental Anos Iniciais' then 'fundamental_anos_iniciais'
      when 'Ensino Fundamental II' then 'fundamental_anos_finais'
      when 'Fundamental Anos Finais' then 'fundamental_anos_finais'
      when 'Ensino Médio' then 'ensino_medio'
      else series_record.row_value ->> 'segment'
    end;

    if segmento_ensino_id is null then
      raise exception 'Segmento desconhecido na simulação: %', series_record.row_value ->> 'segment'
        using errcode = '23503';
    end if;

    insert into public.series_ensino_simulacoes (
      revisao_simulacao_id, segmento_ensino_id, serie, quantidade_alunos,
      quantidade_disciplinas, ordem_exibicao
    ) values (
      revision_row.id,
      segmento_ensino_id,
      coalesce(nullif(series_record.row_value ->> 'grade', ''), 'Não informada'),
      greatest(0, coalesce((series_record.row_value ->> 'students')::integer, 0)),
      greatest(1, coalesce((series_record.row_value ->> 'disciplines')::smallint, 1)),
      series_record.row_order
    )
    returning id into series_id;

    product_code := nullif(series_record.row_value ->> 'coreProductId', '');
    if product_code is not null then
      insert into public.produtos_series_simulacoes (
        serie_simulacao_id, produto_id, tipo_produto,
        origem_desconto, taxa_desconto_base
      )
      select
        series_id, p.id, 'core', 'manual',
        coalesce((series_record.row_value #>> '{discounts,0}')::numeric / 100, 0)
      from public.produtos p
      where p.codigo = product_code
      returning id into produto_serie_id;

      if produto_serie_id is null then
        raise exception 'Produto Core desconhecido: %', product_code using errcode = '23503';
      end if;

      insert into public.condicoes_anuais_produtos_simulacoes (
        produto_serie_id, ano_contrato, taxa_desconto
      )
      select
        produto_serie_id,
        ordinality::smallint,
        greatest(0, least(1, value::text::numeric / 100))
      from jsonb_array_elements(coalesce(series_record.row_value -> 'discounts', '[]'::jsonb))
        with ordinality;
    end if;

    for product_record in
      select value as product_code, ordinality as product_order
      from jsonb_array_elements_text(
        coalesce(series_record.row_value -> 'complementaryProductIds', '[]'::jsonb)
      ) with ordinality
    loop
      insert into public.produtos_series_simulacoes (
        serie_simulacao_id, produto_id, tipo_produto,
        origem_desconto, taxa_desconto_base
      )
      select
        series_id,
        p.id,
        'complementary',
        case
          when series_record.row_value #>> array['complementaryDiscountOrigins', product_record.product_code]
            = 'inherited' then 'inherited'
          else 'manual'
        end,
        coalesce((
          series_record.row_value #>> array['complementaryDiscounts', product_record.product_code]
        )::numeric / 100, 0)
      from public.produtos p
      where p.codigo = product_record.product_code
      returning id into produto_serie_id;

      if produto_serie_id is null then
        raise exception 'Produto complementar desconhecido: %', product_record.product_code
          using errcode = '23503';
      end if;

      insert into public.condicoes_anuais_produtos_simulacoes (
        produto_serie_id, ano_contrato, taxa_desconto
      )
      select
        produto_serie_id,
        year_number,
        coalesce((
          series_record.row_value #>> array['complementaryDiscounts', product_record.product_code]
        )::numeric / 100, 0)
      from generate_series(1, revision_row.anos_contrato) year_number;
    end loop;

    if p_input #> array['ecommerceBySeries', row_key] is not null then
      insert into public.configuracoes_ecommerce_simulacoes (
        serie_simulacao_id, preco_venda, taxa_markup, taxa_ecommerce, ultimo_campo_editado
      ) values (
        series_id,
        coalesce((p_input #>> array['ecommerceBySeries', row_key, 'sellingPrice'])::numeric, 0),
        coalesce((p_input #>> array['ecommerceBySeries', row_key, 'markup'])::numeric / 100, 0),
        coalesce((p_input #>> array['ecommerceBySeries', row_key, 'ecommerceRate'])::numeric / 100, 0),
        case when p_input #>> array['ecommerceBySeries', row_key, 'lastEdited'] = 'price'
          then 'price' else 'markup' end
      );
    end if;

    insert into public.itens_bonificacao_simulacoes (serie_simulacao_id, quantidade)
    values (
      series_id,
      greatest(0, coalesce((p_input #>> array['bonusBySeries', row_key, 'quantity'])::integer, 0))
    );
  end loop;

  for year_record in
    select value as year_value, ordinality as year_order
    from jsonb_array_elements(coalesce(p_result -> 'years', '[]'::jsonb))
      with ordinality
  loop
    insert into public.resultados_anuais_simulacoes (
      revisao_simulacao_id, ano_contrato, patrocinio, data_pagamento_patrocinio,
      taxa_desconto_frete, receita_bruta, descontos, receita_negociada,
      bonificacao, frete, receita_ecommerce, custo_ecommerce, custo_grafico, perdas,
      despesas_gerais_administrativas, receita_liquida, ebitda, impostos, contribuicao, margem
    ) values (
      revision_row.id,
      coalesce((year_record.year_value ->> 'year')::smallint, year_record.year_order::smallint),
      coalesce((year_record.year_value ->> 'sponsorship')::numeric, 0),
      nullif(p_input #>> array['sponsorshipPaymentDates', (year_record.year_order - 1)::text], '')::date,
      coalesce((p_input #>> array['freightDiscountsByYear', (year_record.year_order - 1)::text])::numeric / 100, 0),
      coalesce((year_record.year_value ->> 'grossRevenue')::numeric, 0),
      coalesce((year_record.year_value ->> 'discounts')::numeric, 0),
      coalesce((year_record.year_value ->> 'negotiatedRevenue')::numeric, 0),
      coalesce((year_record.year_value ->> 'bonus')::numeric, 0),
      coalesce((year_record.year_value ->> 'freight')::numeric, 0),
      coalesce((year_record.year_value ->> 'ecommerceRevenue')::numeric, 0),
      coalesce((year_record.year_value ->> 'ecommerceCost')::numeric, 0),
      coalesce((year_record.year_value ->> 'graphicCost')::numeric, 0),
      coalesce((year_record.year_value ->> 'losses')::numeric, 0),
      coalesce((year_record.year_value ->> 'ga')::numeric, 0),
      coalesce((year_record.year_value ->> 'netRevenue')::numeric, 0),
      coalesce((year_record.year_value ->> 'ebitda')::numeric, 0),
      coalesce((year_record.year_value ->> 'taxes')::numeric, 0),
      coalesce((year_record.year_value ->> 'contribution')::numeric, 0),
      coalesce((year_record.year_value ->> 'margin')::numeric, 0)
    );
  end loop;

  update public.simulacoes
  set revisao_atual = revision_row.numero_revisao,
      situacao = case when revision_row.aprovacao_necessaria then 'awaiting_approval' else 'saved' end,
      atualizado_por = auth.uid()
  where id = simulation_row.id;

  insert into integracao.eventos_a_publicar (
    tipo_agregado, agregado_id, tipo_evento, dados_evento
  ) values (
    'simulation',
    simulation_row.id,
    'simulation.revision_saved',
    jsonb_build_object(
      'simulation_id', simulation_row.id,
      'opportunity_id', p_opportunity_id,
      'revision_id', revision_row.id,
      'revision_number', revision_row.numero_revisao,
      'approval_required', revision_row.aprovacao_necessaria
    )
  );

  return revision_row;
end;
$$;

create or replace function public.solicitar_aprovacao(
  p_simulation_revision_id uuid,
  p_justification text,
  p_requested_role_code text default 'consultant'
)
returns public.solicitacoes_aprovacao
language plpgsql
security definer
set search_path = public, integracao, pg_temp
as $$
declare
  revision_row public.revisoes_simulacoes%rowtype;
  oportunidade_id uuid;
  request_row public.solicitacoes_aprovacao%rowtype;
begin
  select r.*
  into revision_row
  from public.revisoes_simulacoes r
  join public.simulacoes s on s.id = r.simulacao_id
  where r.id = p_simulation_revision_id;

  if not found then
    raise exception 'Revisão de simulação não encontrada ou sem acesso'
      using errcode = '42501';
  end if;

  select s.oportunidade_id into oportunidade_id
  from public.simulacoes s
  where s.id = revision_row.simulacao_id;

  if not public.pode_acessar_oportunidade(oportunidade_id) then
    raise exception 'Revisão de simulação não encontrada ou sem acesso'
      using errcode = '42501';
  end if;

  if not revision_row.aprovacao_necessaria then
    raise exception 'Esta revisão está dentro da política e não exige aprovação'
      using errcode = '23514';
  end if;

  if revision_row.codigo_papel_necessario is null then
    raise exception 'A revisão não possui uma alçada de aprovação válida'
      using errcode = '23514';
  end if;

  insert into public.solicitacoes_aprovacao (
    revisao_simulacao_id, oportunidade_id, solicitado_por,
    codigo_papel_solicitante, codigo_papel_necessario, justificativa, atualizado_por
  ) values (
    p_simulation_revision_id, oportunidade_id, auth.uid(),
    p_requested_role_code, revision_row.codigo_papel_necessario,
    coalesce(nullif(trim(p_justification), ''), 'Aprovação da condição comercial'),
    auth.uid()
  )
  returning * into request_row;

  insert into public.historico_aprovacoes (
    solicitacao_aprovacao_id, tipo_evento, perfil_autor_id, codigo_papel_autor, texto_evento
  ) values (
    request_row.id, 'requested', auth.uid(), p_requested_role_code, request_row.justificativa
  );

  update public.simulacoes
  set situacao = 'awaiting_approval', atualizado_por = auth.uid()
  where id = revision_row.simulacao_id;

  insert into integracao.eventos_a_publicar (
    tipo_agregado, agregado_id, tipo_evento, dados_evento
  ) values (
    'approval',
    request_row.id,
    'approval.requested',
    jsonb_build_object(
      'approval_request_id', request_row.id,
      'opportunity_id', oportunidade_id,
      'required_role', request_row.codigo_papel_necessario
    )
  );

  return request_row;
end;
$$;

create or replace function public.decidir_aprovacao(
  p_approval_request_id uuid,
  p_decision text,
  p_comment text default null
)
returns public.solicitacoes_aprovacao
language plpgsql
security definer
set search_path = public, integracao, pg_temp
as $$
declare
  request_row public.solicitacoes_aprovacao%rowtype;
  required_rank integer;
  actor_rank integer;
begin
  if p_decision not in ('approved', 'rejected') then
    raise exception 'A decisão deve ser approved ou rejected' using errcode = '22023';
  end if;

  select * into request_row
  from public.solicitacoes_aprovacao
  where id = p_approval_request_id
  for update;

  if not found or not public.pode_acessar_oportunidade(request_row.oportunidade_id) then
    raise exception 'Solicitação não encontrada ou sem acesso' using errcode = '42501';
  end if;

  if request_row.situacao <> 'pending' then
    raise exception 'Esta solicitação já foi decidida' using errcode = '23514';
  end if;

  select nivel_hierarquia into required_rank
  from public.papeis_acesso where codigo = request_row.codigo_papel_necessario;

  select max(r.nivel_hierarquia) into actor_rank
  from public.vinculos_perfis_papeis pr
  join public.papeis_acesso r on r.codigo = pr.codigo_papel_acesso
  where pr.perfil_usuario_id = auth.uid()
    and pr.inicio_vigencia <= current_date
    and (pr.fim_vigencia is null or pr.fim_vigencia >= current_date);

  if coalesce(actor_rank, 0) < required_rank then
    raise exception 'O perfil atual não possui a alçada necessária'
      using errcode = '42501';
  end if;

  update public.solicitacoes_aprovacao
  set situacao = p_decision,
      decidido_por = auth.uid(),
      decidido_em = now(),
      atualizado_por = auth.uid()
  where id = p_approval_request_id
  returning * into request_row;

  insert into public.historico_aprovacoes (
    solicitacao_aprovacao_id, tipo_evento, perfil_autor_id, texto_evento
  ) values (
    request_row.id,
    case when p_decision = 'approved' then 'approved' else 'rejected' end,
    auth.uid(),
    nullif(trim(p_comment), '')
  );

  update public.simulacoes s
  set situacao = case when p_decision = 'approved' then 'approved' else 'rejected' end,
      atualizado_por = auth.uid()
  from public.revisoes_simulacoes r
  where r.id = request_row.revisao_simulacao_id
    and s.id = r.simulacao_id;

  insert into integracao.eventos_a_publicar (
    tipo_agregado, agregado_id, tipo_evento, dados_evento
  ) values (
    'approval',
    request_row.id,
    'approval.' || p_decision,
    jsonb_build_object(
      'approval_request_id', request_row.id,
      'opportunity_id', request_row.oportunidade_id,
      'decision', p_decision,
      'decided_at', request_row.decidido_em
    )
  );

  return request_row;
end;
$$;

create or replace function public.converter_prospeccao_para_base(p_source_opportunity_id uuid)
returns public.oportunidades
language plpgsql
security definer
set search_path = public, integracao, pg_temp
as $$
declare
  source_row public.oportunidades%rowtype;
  source_pipeline_code text;
  source_stage_code text;
  target_pipeline_id uuid;
  target_stage_id uuid;
  target_stage_probability numeric(9,6);
  target_row public.oportunidades%rowtype;
  new_matrix_id uuid;
  old_matrix_id uuid;
begin
  if not public.pode_acessar_oportunidade(p_source_opportunity_id) then
    raise exception 'Acesso negado à oportunidade' using errcode = '42501';
  end if;

  select o.* into source_row
  from public.oportunidades o
  where o.id = p_source_opportunity_id
  for update;

  if not found then
    raise exception 'Oportunidade de Prospecção não encontrada' using errcode = 'P0002';
  end if;

  select p.codigo, s.codigo
  into source_pipeline_code, source_stage_code
  from public.funis_comerciais p
  join public.etapas_funis s on s.id = source_row.etapa_funil_id
  where p.id = source_row.funil_comercial_id;

  if source_pipeline_code <> 'prospecting' then
    raise exception 'Somente oportunidades de Prospecção podem ser convertidas'
      using errcode = '23514';
  end if;

  if source_stage_code <> 'contrato_assinado' then
    raise exception 'A conversão para Base exige contrato assinado'
      using errcode = '23514';
  end if;

  if exists (
    select 1 from public.oportunidades
    where oportunidade_origem_id = p_source_opportunity_id
      and arquivado_em is null
  ) then
    raise exception 'Esta oportunidade já possui uma conversão ativa na Base'
      using errcode = '23505';
  end if;

  select p.id, s.id
  into target_pipeline_id, target_stage_id
  from public.funis_comerciais p
  join public.etapas_funis s on s.funil_comercial_id = p.id and s.codigo = 'proposta'
  where p.codigo = 'base';

  target_stage_probability := 0.10;

  insert into public.oportunidades (
    numero, escola_id, funil_comercial_id, etapa_funil_id, consultor_responsavel_id,
    oportunidade_origem_id, copiado_de_id, tipo_oportunidade, titulo, descricao,
    valor, probabilidade, proxima_reuniao_em, previsao_fechamento_em,
    convertido_em, criado_por, atualizado_por
  ) values (
    'BASE-' || lpad(nextval('public.opportunity_number_seq')::text, 6, '0'),
    source_row.escola_id,
    target_pipeline_id,
    target_stage_id,
    source_row.consultor_responsavel_id,
    source_row.id,
    source_row.id,
    case when source_row.tipo_oportunidade = 'new_sale' then 'renewal' else source_row.tipo_oportunidade end,
    source_row.titulo,
    source_row.descricao,
    source_row.valor,
    target_stage_probability,
    source_row.proxima_reuniao_em,
    source_row.previsao_fechamento_em,
    now(),
    auth.uid(),
    auth.uid()
  )
  returning * into target_row;

  insert into public.contextos_oportunidades (
    oportunidade_id, dores, necessidades, objetivo, concorrente_atual,
    tipo_negociacao_comercial, anos_contrato, janela_saida, estrategia_comercial,
    resumo_executivo, observacoes, criado_por, atualizado_por
  )
  select
    target_row.id, dores, necessidades, objetivo, concorrente_atual,
    tipo_negociacao_comercial, anos_contrato, janela_saida, estrategia_comercial,
    resumo_executivo, observacoes, auth.uid(), auth.uid()
  from public.contextos_oportunidades
  where oportunidade_id = source_row.id;

  insert into public.vinculos_oportunidades_contatos (
    oportunidade_id, contato_id, papel_participacao, principal, copiado_de_id, criado_por
  )
  select target_row.id, contato_id, papel_participacao, principal, id, auth.uid()
  from public.vinculos_oportunidades_contatos
  where oportunidade_id = source_row.id;

  insert into public.atividades_oportunidades (
    oportunidade_id, tipo_atividade, titulo, descricao, ocorrido_em,
    copiado_de_id, criado_por, arquivado_em
  )
  select target_row.id, tipo_atividade, titulo, descricao, ocorrido_em,
    id, auth.uid(), arquivado_em
  from public.atividades_oportunidades
  where oportunidade_id = source_row.id;

  insert into public.notas_oportunidades (
    oportunidade_id, conteudo, arquivado_em, copiado_de_id, criado_por, atualizado_por
  )
  select target_row.id, conteudo, arquivado_em, id, auth.uid(), auth.uid()
  from public.notas_oportunidades
  where oportunidade_id = source_row.id;

  insert into public.respostas_mover (
    oportunidade_id, pergunta_id, texto_resposta, versao_resposta,
    copiado_de_id, criado_por, atualizado_por
  )
  select target_row.id, pergunta_id, texto_resposta, versao_resposta,
    id, auth.uid(), auth.uid()
  from public.respostas_mover
  where oportunidade_id = source_row.id;

  select id into old_matrix_id
  from public.versoes_matriz_core
  where oportunidade_id = source_row.id and atual;

  if old_matrix_id is not null then
    insert into public.versoes_matriz_core (
      oportunidade_id, versao, origem, atual, copiado_de_id, criado_por
    ) values (
      target_row.id, 1, 'migration', true, old_matrix_id, auth.uid()
    )
    returning id into new_matrix_id;

    insert into public.linhas_matriz_core (
      versao_matriz_id, segmento_ensino_id, serie, quantidade_alunos, produto_core_id,
      quantidade_disciplinas, ordem_exibicao, copiado_de_id
    )
    select
      new_matrix_id, segmento_ensino_id, serie, quantidade_alunos, produto_core_id,
      quantidade_disciplinas, ordem_exibicao, id
    from public.linhas_matriz_core
    where versao_matriz_id = old_matrix_id;

    insert into public.condicoes_anuais_matriz_core (
      linha_core_id, ano_contrato, taxa_desconto
    )
    select new_row.id, old_year.ano_contrato, old_year.taxa_desconto
    from public.linhas_matriz_core new_row
    join public.condicoes_anuais_matriz_core old_year
      on old_year.linha_core_id = new_row.copiado_de_id
    where new_row.versao_matriz_id = new_matrix_id;
  end if;

  insert into public.simulacoes (
    oportunidade_id, nome, situacao, revisao_atual, copiado_de_id,
    arquivado_em, criado_por, atualizado_por
  )
  select
    target_row.id, nome, situacao, revisao_atual, id,
    arquivado_em, auth.uid(), auth.uid()
  from public.simulacoes
  where oportunidade_id = source_row.id;

  insert into public.revisoes_simulacoes (
    simulacao_id, numero_revisao, versao_parametros_id, escola_id,
    modelo_venda, anos_contrato, quantidade_parcelas, concorrente, tipo_negociacao,
    janela_saida, observacoes, receita_bruta, receita_negociada, receita_liquida,
    contribuicao, margem, desconto_ponderado, codigo_papel_necessario,
    aprovacao_necessaria, situacao_politica, dados_entrada, dados_resultado,
    parametros_aplicados, situacao_auditoria, copiado_de_id, criado_por
  )
  select
    new_sim.id, old_rev.numero_revisao, old_rev.versao_parametros_id, old_rev.escola_id,
    old_rev.modelo_venda, old_rev.anos_contrato, old_rev.quantidade_parcelas, old_rev.concorrente,
    old_rev.tipo_negociacao, old_rev.janela_saida, old_rev.observacoes,
    old_rev.receita_bruta, old_rev.receita_negociada, old_rev.receita_liquida,
    old_rev.contribuicao, old_rev.margem, old_rev.desconto_ponderado,
    old_rev.codigo_papel_necessario, old_rev.aprovacao_necessaria, old_rev.situacao_politica,
    old_rev.dados_entrada, old_rev.dados_resultado, old_rev.parametros_aplicados,
    old_rev.situacao_auditoria, old_rev.id, auth.uid()
  from public.revisoes_simulacoes old_rev
  join public.simulacoes old_sim on old_sim.id = old_rev.simulacao_id
  join public.simulacoes new_sim on new_sim.copiado_de_id = old_sim.id
  where old_sim.oportunidade_id = source_row.id
    and new_sim.oportunidade_id = target_row.id;

  insert into public.series_ensino_simulacoes (
    revisao_simulacao_id, segmento_ensino_id, serie, quantidade_alunos,
    quantidade_disciplinas, ordem_exibicao, copiado_de_id
  )
  select
    new_rev.id, old_series.segmento_ensino_id, old_series.serie, old_series.quantidade_alunos,
    old_series.quantidade_disciplinas, old_series.ordem_exibicao, old_series.id
  from public.series_ensino_simulacoes old_series
  join public.revisoes_simulacoes old_rev on old_rev.id = old_series.revisao_simulacao_id
  join public.revisoes_simulacoes new_rev on new_rev.copiado_de_id = old_rev.id
  join public.simulacoes new_sim on new_sim.id = new_rev.simulacao_id
  where new_sim.oportunidade_id = target_row.id;

  insert into public.produtos_series_simulacoes (
    serie_simulacao_id, produto_id, tipo_produto, origem_desconto,
    taxa_desconto_base, copiado_de_id
  )
  select
    new_series.id, old_product.produto_id, old_product.tipo_produto,
    old_product.origem_desconto, old_product.taxa_desconto_base, old_product.id
  from public.produtos_series_simulacoes old_product
  join public.series_ensino_simulacoes new_series
    on new_series.copiado_de_id = old_product.serie_simulacao_id
  join public.revisoes_simulacoes new_rev on new_rev.id = new_series.revisao_simulacao_id
  join public.simulacoes new_sim on new_sim.id = new_rev.simulacao_id
  where new_sim.oportunidade_id = target_row.id;

  insert into public.condicoes_anuais_produtos_simulacoes (
    produto_serie_id, ano_contrato, taxa_desconto
  )
  select new_product.id, old_year.ano_contrato, old_year.taxa_desconto
  from public.produtos_series_simulacoes new_product
  join public.condicoes_anuais_produtos_simulacoes old_year
    on old_year.produto_serie_id = new_product.copiado_de_id
  join public.series_ensino_simulacoes new_series on new_series.id = new_product.serie_simulacao_id
  join public.revisoes_simulacoes new_rev on new_rev.id = new_series.revisao_simulacao_id
  join public.simulacoes new_sim on new_sim.id = new_rev.simulacao_id
  where new_sim.oportunidade_id = target_row.id;

  insert into public.resultados_anuais_simulacoes (
    revisao_simulacao_id, ano_contrato, patrocinio, data_pagamento_patrocinio,
    taxa_desconto_frete, receita_bruta, descontos, receita_negociada,
    bonificacao, frete, receita_ecommerce, custo_ecommerce, custo_grafico, perdas,
    despesas_gerais_administrativas, receita_liquida, ebitda, impostos, contribuicao, margem
  )
  select
    new_rev.id, y.ano_contrato, y.patrocinio, y.data_pagamento_patrocinio,
    y.taxa_desconto_frete, y.receita_bruta, y.descontos, y.receita_negociada,
    y.bonificacao, y.frete, y.receita_ecommerce, y.custo_ecommerce, y.custo_grafico,
    y.perdas, y.despesas_gerais_administrativas, y.receita_liquida, y.ebitda, y.impostos, y.contribuicao, y.margem
  from public.resultados_anuais_simulacoes y
  join public.revisoes_simulacoes new_rev on new_rev.copiado_de_id = y.revisao_simulacao_id
  join public.simulacoes new_sim on new_sim.id = new_rev.simulacao_id
  where new_sim.oportunidade_id = target_row.id;

  insert into public.configuracoes_ecommerce_simulacoes (
    serie_simulacao_id, preco_venda, taxa_markup, taxa_ecommerce, ultimo_campo_editado
  )
  select
    new_series.id, e.preco_venda, e.taxa_markup, e.taxa_ecommerce, e.ultimo_campo_editado
  from public.configuracoes_ecommerce_simulacoes e
  join public.series_ensino_simulacoes new_series on new_series.copiado_de_id = e.serie_simulacao_id
  join public.revisoes_simulacoes new_rev on new_rev.id = new_series.revisao_simulacao_id
  join public.simulacoes new_sim on new_sim.id = new_rev.simulacao_id
  where new_sim.oportunidade_id = target_row.id;

  insert into public.itens_bonificacao_simulacoes (serie_simulacao_id, quantidade)
  select new_series.id, b.quantidade
  from public.itens_bonificacao_simulacoes b
  join public.series_ensino_simulacoes new_series on new_series.copiado_de_id = b.serie_simulacao_id
  join public.revisoes_simulacoes new_rev on new_rev.id = new_series.revisao_simulacao_id
  join public.simulacoes new_sim on new_sim.id = new_rev.simulacao_id
  where new_sim.oportunidade_id = target_row.id;

  insert into public.solicitacoes_aprovacao (
    revisao_simulacao_id, oportunidade_id, solicitado_por, codigo_papel_solicitante,
    codigo_papel_necessario, situacao, justificativa, decidido_por, decidido_em,
    copiado_de_id, atualizado_por
  )
  select
    new_rev.id, target_row.id, a.solicitado_por, a.codigo_papel_solicitante,
    a.codigo_papel_necessario, a.situacao, a.justificativa, a.decidido_por, a.decidido_em,
    a.id, auth.uid()
  from public.solicitacoes_aprovacao a
  join public.revisoes_simulacoes new_rev on new_rev.copiado_de_id = a.revisao_simulacao_id
  join public.simulacoes new_sim on new_sim.id = new_rev.simulacao_id
  where new_sim.oportunidade_id = target_row.id;

  insert into public.historico_aprovacoes (
    solicitacao_aprovacao_id, tipo_evento, perfil_autor_id,
    codigo_papel_autor, texto_evento, criado_em
  )
  select
    new_request.id, e.tipo_evento, e.perfil_autor_id,
    e.codigo_papel_autor, e.texto_evento, e.criado_em
  from public.historico_aprovacoes e
  join public.solicitacoes_aprovacao new_request on new_request.copiado_de_id = e.solicitacao_aprovacao_id
  where new_request.oportunidade_id = target_row.id;

  insert into public.propostas (
    oportunidade_id, revisao_simulacao_id, versao, titulo, situacao,
    valido_ate, valor_total, termos_pagamento, condicoes_pagamento, observacoes,
    dados_cliente_geracao, conteudo_publico, copiado_de_id, criado_por, atualizado_por
  )
  select
    target_row.id, new_rev.id, p.versao, p.titulo, p.situacao,
    p.valido_ate, p.valor_total, p.termos_pagamento, p.condicoes_pagamento,
    p.observacoes, p.dados_cliente_geracao, p.conteudo_publico, p.id,
    auth.uid(), auth.uid()
  from public.propostas p
  left join public.revisoes_simulacoes new_rev on new_rev.copiado_de_id = p.revisao_simulacao_id
  where p.oportunidade_id = source_row.id;

  insert into public.itens_propostas (
    proposta_id, produto_id, nome_produto_geracao, segmento, quantidade,
    valor_unitario, valor_total, taxa_desconto, descricao, ordem_exibicao
  )
  select
    new_proposal.id, item.produto_id, item.nome_produto_geracao, item.segmento,
    item.quantidade, item.valor_unitario, item.valor_total, item.taxa_desconto,
    item.descricao, item.ordem_exibicao
  from public.itens_propostas item
  join public.propostas new_proposal on new_proposal.copiado_de_id = item.proposta_id
  where new_proposal.oportunidade_id = target_row.id;

  insert into public.historico_situacoes_propostas (
    proposta_id, situacao_anterior, situacao_nova, motivo, alterado_por, alterado_em
  )
  select
    new_proposal.id, e.situacao_anterior, e.situacao_nova, e.motivo, e.alterado_por, e.alterado_em
  from public.historico_situacoes_propostas e
  join public.propostas new_proposal on new_proposal.copiado_de_id = e.proposta_id
  where new_proposal.oportunidade_id = target_row.id;

  update public.oportunidades
  set convertido_em = now(), atualizado_por = auth.uid()
  where id = source_row.id;

  insert into public.historico_etapas_oportunidades (
    oportunidade_id, etapa_destino_id, motivo, metadados, alterado_por
  ) values (
    target_row.id,
    target_row.etapa_funil_id,
    'Conversão transacional de Prospecção para Base',
    jsonb_build_object('source_opportunity_id', source_row.id),
    auth.uid()
  );

  insert into integracao.eventos_a_publicar (
    tipo_agregado, agregado_id, tipo_evento, dados_evento
  ) values (
    'opportunity',
    target_row.id,
    'opportunity.converted_to_base',
    jsonb_build_object(
      'source_opportunity_id', source_row.id,
      'base_opportunity_id', target_row.id,
      'base_number', target_row.numero,
      'converted_at', now()
    )
  );

  return target_row;
end;
$$;

create or replace function public.atualizar_situacao_proposta(
  p_proposal_id uuid,
  p_status text,
  p_reason text default null
)
returns public.propostas
language plpgsql
security definer
set search_path = public, integracao, pg_temp
as $$
declare
  proposal_row public.propostas%rowtype;
  prior_status text;
begin
  select * into proposal_row
  from public.propostas
  where id = p_proposal_id
  for update;

  if not found or not public.pode_acessar_oportunidade(proposal_row.oportunidade_id) then
    raise exception 'Proposta não encontrada ou sem acesso' using errcode = '42501';
  end if;
  if p_status not in ('draft', 'sent', 'accepted', 'adjustment_requested', 'rejected') then
    raise exception 'Status de proposta inválido' using errcode = '22023';
  end if;
  if proposal_row.situacao = p_status then
    return proposal_row;
  end if;

  prior_status := proposal_row.situacao;
  update public.propostas
  set situacao = p_status, atualizado_por = auth.uid()
  where id = p_proposal_id
  returning * into proposal_row;

  insert into public.historico_situacoes_propostas (
    proposta_id, situacao_anterior, situacao_nova, motivo, alterado_por
  ) values (
    p_proposal_id, prior_status, p_status, p_reason, auth.uid()
  );

  insert into integracao.eventos_a_publicar (
    tipo_agregado, agregado_id, tipo_evento, dados_evento
  ) values (
    'proposal', p_proposal_id, 'proposal.status_changed',
    jsonb_build_object('from_status', prior_status, 'to_status', p_status)
  );
  return proposal_row;
end;
$$;

create or replace function public.publicar_parametros_comerciais(p_parameters jsonb)
returns public.versoes_parametros_comerciais
language plpgsql
security definer
set search_path = public, integracao, pg_temp
as $$
declare
  version_row public.versoes_parametros_comerciais%rowtype;
  next_version integer;
  product_entry record;
  tier_entry record;
begin
  if not public.pode_gerenciar_dados_mestres() then
    raise exception 'Somente Diretoria ou Administrador pode publicar a política comercial'
      using errcode = '42501';
  end if;
  if jsonb_typeof(p_parameters) <> 'object' then
    raise exception 'Parâmetros inválidos' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtext('crm_sm_commercial_parameters'));
  select coalesce(max(versao), 0) + 1 into next_version
  from public.versoes_parametros_comerciais;

  update public.versoes_parametros_comerciais
  set encerrado_em = now()
  where encerrado_em is null;

  insert into public.versoes_parametros_comerciais (
    versao, ano_campanha, taxa_frete_base, taxa_ecommerce_padrao,
    taxa_perdas, taxa_despesas_gerais_administrativas, taxa_impostos, margem_minima, margem_atencao,
    parametros_aplicados, inicio_vigencia, criado_por
  ) values (
    next_version,
    coalesce((p_parameters ->> 'campaignYear')::smallint, extract(year from current_date)::smallint),
    coalesce((p_parameters ->> 'freightBaseRate')::numeric, 0),
    coalesce((p_parameters ->> 'defaultEcommerceRate')::numeric, 0),
    coalesce((p_parameters ->> 'lossRate')::numeric, 0),
    coalesce((p_parameters ->> 'gaRate')::numeric, 0),
    coalesce((p_parameters ->> 'taxRate')::numeric, 0),
    coalesce((p_parameters ->> 'minimumMargin')::numeric, 0),
    coalesce((p_parameters ->> 'attentionMargin')::numeric, 0),
    p_parameters,
    now(),
    auth.uid()
  )
  returning * into version_row;

  for product_entry in
    select key as product_code, value as product_value
    from jsonb_each(coalesce(p_parameters -> 'products', '{}'::jsonb))
  loop
    insert into public.condicoes_comerciais_produtos (
      versao_parametros_id, produto_id, preco, custo_unitario, curva_utilizacao, ativo
    )
    select
      version_row.id,
      product.id,
      coalesce((product_entry.product_value ->> 'price')::numeric, 0),
      coalesce((product_entry.product_value ->> 'unitCost')::numeric, 0),
      coalesce((product_entry.product_value ->> 'usageCurve')::numeric, 1),
      coalesce((product_entry.product_value ->> 'active')::boolean, true)
    from public.produtos product
    where product.codigo = product_entry.product_code;
  end loop;

  for tier_entry in
    select value as tier_value
    from jsonb_array_elements(coalesce(p_parameters -> 'approvalTiers', '[]'::jsonb))
  loop
    insert into public.alcadas_aprovacao (
      versao_parametros_id, codigo_papel_acesso, desconto_maximo, habilitado
    ) values (
      version_row.id,
      case tier_entry.tier_value ->> 'role'
        when 'Consultor' then 'consultant'
        when 'Gerente Regional' then 'regional_manager'
        when 'Gerente Nacional' then 'national_manager'
        when 'Diretoria' then 'director'
        when 'Administrador' then 'admin'
        else tier_entry.tier_value ->> 'role'
      end,
      nullif(tier_entry.tier_value ->> 'maxDiscount', '')::numeric,
      coalesce((tier_entry.tier_value ->> 'enabled')::boolean, true)
    );
  end loop;

  insert into integracao.eventos_a_publicar (
    tipo_agregado, agregado_id, tipo_evento, dados_evento
  ) values (
    'commercial_parameter_version', version_row.id, 'commercial_parameters.published',
    jsonb_build_object('id', version_row.id, 'version', version_row.versao)
  );
  return version_row;
end;
$$;

create or replace function public.comentar_aprovacao(
  p_approval_request_id uuid,
  p_comment text,
  p_author_role_code text default null
)
returns public.historico_aprovacoes
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  oportunidade_id uuid;
  event_row public.historico_aprovacoes%rowtype;
begin
  select a.oportunidade_id into oportunidade_id
  from public.solicitacoes_aprovacao a
  where a.id = p_approval_request_id;

  if oportunidade_id is null or not public.pode_acessar_oportunidade(oportunidade_id) then
    raise exception 'Solicitação não encontrada ou sem acesso' using errcode = '42501';
  end if;
  if length(trim(coalesce(p_comment, ''))) = 0 then
    raise exception 'O comentário não pode ser vazio' using errcode = '22023';
  end if;

  insert into public.historico_aprovacoes (
    solicitacao_aprovacao_id, tipo_evento, perfil_autor_id, codigo_papel_autor, texto_evento
  ) values (
    p_approval_request_id, 'commented', auth.uid(), p_author_role_code, trim(p_comment)
  )
  returning * into event_row;
  return event_row;
end;
$$;

create or replace function private.proteger_alteracao_etapa_oportunidade()
returns trigger
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
begin
  if new.etapa_funil_id is distinct from old.etapa_funil_id
     and coalesce(current_setting('app.workflow_transition', true), '') <> 'allowed'
     and current_user not in ('postgres', 'service_role', 'supabase_admin') then
    raise exception 'Mudanças de etapa devem usar transicionar_oportunidade()'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

create or replace function public.salvar_versao_matriz_core(
  p_opportunity_id uuid,
  p_rows jsonb,
  p_source text default 'products'
)
returns public.versoes_matriz_core
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  version_row public.versoes_matriz_core%rowtype;
  next_version integer;
  row_record record;
  row_id uuid;
  segmento_ensino_id uuid;
  produto_id uuid;
begin
  if not public.pode_acessar_oportunidade(p_opportunity_id) then
    raise exception 'Acesso negado à oportunidade' using errcode = '42501';
  end if;

  if p_source not in ('migration', 'products', 'simulator') then
    raise exception 'Origem da Matriz de Core inválida' using errcode = '22023';
  end if;

  if jsonb_typeof(p_rows) <> 'array' then
    raise exception 'As linhas da Matriz de Core devem ser um array JSON'
      using errcode = '22023';
  end if;

  perform 1 from public.oportunidades where id = p_opportunity_id for update;
  select coalesce(max(versao), 0) + 1 into next_version
  from public.versoes_matriz_core where oportunidade_id = p_opportunity_id;

  update public.versoes_matriz_core
  set atual = false
  where oportunidade_id = p_opportunity_id and atual;

  insert into public.versoes_matriz_core (
    oportunidade_id, versao, origem, atual, criado_por
  ) values (
    p_opportunity_id, next_version, p_source, true, auth.uid()
  )
  returning * into version_row;

  for row_record in
    select value as row_value, ordinality as row_order
    from jsonb_array_elements(p_rows) with ordinality
  loop
    select id into segmento_ensino_id
    from public.segmentos_ensino
    where codigo = case row_record.row_value ->> 'segment'
      when 'Educação Infantil' then 'educacao_infantil'
      when 'Ensino Fundamental I' then 'fundamental_anos_iniciais'
      when 'Fundamental Anos Iniciais' then 'fundamental_anos_iniciais'
      when 'Ensino Fundamental II' then 'fundamental_anos_finais'
      when 'Fundamental Anos Finais' then 'fundamental_anos_finais'
      when 'Ensino Médio' then 'ensino_medio'
      else row_record.row_value ->> 'segment'
    end;

    select id into produto_id
    from public.produtos
    where codigo = nullif(row_record.row_value ->> 'coreProductId', '');

    insert into public.linhas_matriz_core (
      versao_matriz_id, segmento_ensino_id, serie, quantidade_alunos,
      produto_core_id, quantidade_disciplinas, ordem_exibicao
    ) values (
      version_row.id,
      segmento_ensino_id,
      coalesce(nullif(row_record.row_value ->> 'grade', ''), 'Não informada'),
      greatest(0, coalesce((row_record.row_value ->> 'students')::integer, 0)),
      produto_id,
      greatest(1, coalesce((row_record.row_value ->> 'disciplines')::smallint, 1)),
      row_record.row_order
    )
    returning id into row_id;

    insert into public.condicoes_anuais_matriz_core (
      linha_core_id, ano_contrato, taxa_desconto
    )
    select
      row_id,
      ordinality::smallint,
      greatest(0, least(1, value::text::numeric / 100))
    from jsonb_array_elements(
      coalesce(row_record.row_value -> 'discounts', '[]'::jsonb)
    ) with ordinality;
  end loop;

  return version_row;
end;
$$;

-- Views em português, inclusive as colunas expostas pela API.
create or replace view public.v_cartoes_funil
with (security_invoker = true)
as
select
  o.id,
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
  p.codigo as codigo_funil,
  p.nome as nome_funil,
  ps.codigo as codigo_etapa,
  ps.nome as nome_etapa,
  ps.cor as cor_etapa,
  ps.ordem_exibicao as ordem_etapa,
  s.id as escola_id,
  s.codigo_escola,
  s.nome_escola,
  s.cnpj,
  s.site,
  c.id as consultor_id,
  c.nome_completo as nome_consultor,
  c.email as email_consultor,
  t.id as territorio_comercial_id,
  t.codigo as codigo_territorio,
  t.nome as nome_territorio,
  n.id as rede_ensino_id,
  n.codigo as codigo_rede,
  n.nome as nome_rede,
  m.id as mantenedora_id,
  m.codigo as codigo_mantenedora,
  m.nome as nome_mantenedora
from public.oportunidades o
join public.funis_comerciais p on p.id = o.funil_comercial_id
join public.etapas_funis ps on ps.id = o.etapa_funil_id
join public.escolas s on s.id = o.escola_id
join public.consultores c on c.id = o.consultor_responsavel_id
left join public.vinculos_comerciais_escolas sales
  on sales.escola_id = s.id
 and sales.inicio_vigencia <= now()
 and (sales.fim_vigencia is null or sales.fim_vigencia > now())
left join public.territorios_comerciais t on t.id = sales.territorio_comercial_id
left join public.vinculos_organizacionais_escolas org
  on org.escola_id = s.id
 and org.inicio_vigencia <= now()
 and (org.fim_vigencia is null or org.fim_vigencia > now())
left join public.redes_ensino n on n.id = org.rede_ensino_id
left join public.mantenedoras m on m.id = org.mantenedora_id
where o.arquivado_em is null;

create or replace view public.v_visao_360_escolas
with (security_invoker = true)
as
select
  s.id,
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
  to_jsonb(cp) - 'escola_id' as perfil_comercial,
  (
    select to_jsonb(a) - 'escola_id'
    from public.enderecos_escolas a
    where a.escola_id = s.id and a.tipo_endereco = 'primary'
    order by a.criado_em desc
    limit 1
  ) as endereco_principal,
  (
    select jsonb_build_object(
      'network', to_jsonb(n),
      'maintainer', to_jsonb(m),
      'valid_from', org.inicio_vigencia
    )
    from public.vinculos_organizacionais_escolas org
    left join public.redes_ensino n on n.id = org.rede_ensino_id
    left join public.mantenedoras m on m.id = org.mantenedora_id
    where org.escola_id = s.id
      and org.inicio_vigencia <= now()
      and (org.fim_vigencia is null or org.fim_vigencia > now())
    order by org.inicio_vigencia desc
    limit 1
  ) as organizacao,
  (
    select jsonb_build_object(
      'consultant', to_jsonb(c),
      'territory', to_jsonb(t),
      'valid_from', sales.inicio_vigencia
    )
    from public.vinculos_comerciais_escolas sales
    join public.consultores c on c.id = sales.consultor_id
    join public.territorios_comerciais t on t.id = sales.territorio_comercial_id
    where sales.escola_id = s.id
      and sales.inicio_vigencia <= now()
      and (sales.fim_vigencia is null or sales.fim_vigencia > now())
    order by sales.inicio_vigencia desc
    limit 1
  ) as vinculo_comercial,
  coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'academic_year', enrollment.ano_letivo,
        'segment_code', segmento.codigo,
        'segment_name', segmento.nome,
        'grade', enrollment.serie,
        'student_count', enrollment.quantidade_alunos,
        'measured_at', enrollment.medido_em
      )
      order by enrollment.ano_letivo desc, segmento.ordem_exibicao, enrollment.serie
    )
    from public.historico_matriculas_escolas enrollment
    join public.segmentos_ensino segmento on segmento.id = enrollment.segmento_ensino_id
    where enrollment.escola_id = s.id
  ), '[]'::jsonb) as matriculas,
  coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'contact', to_jsonb(contact),
        'relationship_role', relation.papel_relacionamento,
        'is_primary', relation.principal
      )
      order by relation.principal desc, contact.nome_completo
    )
    from public.vinculos_escolas_contatos relation
    join public.contatos contact on contact.id = relation.contato_id
    where relation.escola_id = s.id
      and relation.inicio_vigencia <= now()
      and (relation.fim_vigencia is null or relation.fim_vigencia > now())
  ), '[]'::jsonb) as contatos,
  (
    select count(*)::integer
    from public.oportunidades o
    where o.escola_id = s.id and o.arquivado_em is null
  ) as quantidade_oportunidades,
  s.criado_em,
  s.atualizado_em
from public.escolas s
left join public.perfis_comerciais_escolas cp on cp.escola_id = s.id
where s.arquivado_em is null;

create or replace view public.v_produtos_oportunidades
with (security_invoker = true)
as
select
  v.oportunidade_id,
  v.id as versao_matriz_id,
  v.versao,
  v.origem,
  row.id as linha_core_id,
  segmento.codigo as codigo_segmento,
  segmento.nome as nome_segmento,
  row.serie,
  row.quantidade_alunos,
  row.quantidade_disciplinas,
  product.id as produto_id,
  product.codigo as codigo_produto,
  product.nome as nome_produto,
  coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'contract_year', year.ano_contrato,
        'discount_rate', year.taxa_desconto
      )
      order by year.ano_contrato
    )
    from public.condicoes_anuais_matriz_core year
    where year.linha_core_id = row.id
  ), '[]'::jsonb) as condicoes_anuais
from public.versoes_matriz_core v
join public.linhas_matriz_core row on row.versao_matriz_id = v.id
join public.segmentos_ensino segmento on segmento.id = row.segmento_ensino_id
left join public.produtos product on product.id = row.produto_core_id
where v.atual;

create or replace view public.v_detalhes_oportunidades
with (security_invoker = true)
as
select
  card.*,
  to_jsonb(contexto) - 'oportunidade_id' as contexto,
  coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'question_code', question.codigo,
        'category', question.categoria,
        'question', question.texto_pergunta,
        'answer', answer.texto_resposta,
        'answer_version', answer.versao_resposta,
        'updated_at', answer.atualizado_em
      )
      order by question.categoria, question.ordem_exibicao
    )
    from public.respostas_mover answer
    join public.perguntas_mover question on question.id = answer.pergunta_id
    where answer.oportunidade_id = card.id
  ), '[]'::jsonb) as respostas_mover,
  coalesce((
    select jsonb_agg(to_jsonb(product) order by product.nome_segmento, product.serie)
    from public.v_produtos_oportunidades product
    where product.oportunidade_id = card.id
  ), '[]'::jsonb) as produtos_core,
  (
    select count(*)::integer
    from public.simulacoes simulation
    where simulation.oportunidade_id = card.id and simulation.arquivado_em is null
  ) as quantidade_simulacoes,
  (
    select count(*)::integer
    from public.propostas proposal
    where proposal.oportunidade_id = card.id
  ) as quantidade_propostas
from public.v_cartoes_funil card
left join public.contextos_oportunidades contexto on contexto.oportunidade_id = card.id;

create or replace view public.v_fila_aprovacoes
with (security_invoker = true)
as
select
  request.id,
  request.situacao,
  request.justificativa,
  request.codigo_papel_solicitante,
  request.codigo_papel_necessario,
  request.solicitado_por,
  requester.nome_completo as nome_solicitante,
  request.criado_em,
  request.decidido_por,
  decider.nome_completo as nome_decisor,
  request.decidido_em,
  revision.id as revisao_simulacao_id,
  revision.numero_revisao,
  revision.receita_negociada,
  revision.margem,
  revision.desconto_ponderado,
  revision.situacao_politica,
  simulation.id as simulacao_id,
  simulation.nome as nome_simulacao,
  opportunity.id as oportunidade_id,
  opportunity.numero as numero_oportunidade,
  opportunity.titulo as titulo_oportunidade,
  school.id as escola_id,
  school.nome_escola
from public.solicitacoes_aprovacao request
join public.revisoes_simulacoes revision on revision.id = request.revisao_simulacao_id
join public.simulacoes simulation on simulation.id = revision.simulacao_id
join public.oportunidades opportunity on opportunity.id = request.oportunidade_id
join public.escolas school on school.id = opportunity.escola_id
left join public.perfis_usuarios requester on requester.id = request.solicitado_por
left join public.perfis_usuarios decider on decider.id = request.decidido_por;

-- Nomes internos também ficam legíveis. Um sufixo curto evita colisões.
do $$
declare
  item record;
  colunas text;
  base_nome text;
  novo_nome text;
begin
  for item in
    select c.oid, c.conname, c.contype, n.nspname as schema_nome, t.relname as tabela_nome,
           c.conrelid, c.conkey
    from pg_constraint c
    join pg_class t on t.oid = c.conrelid
    join pg_namespace n on n.oid = t.relnamespace
    where n.nspname in ('public', 'auditoria', 'integracao')
    order by n.nspname, t.relname, c.conname
  loop
    select string_agg(a.attname, '_' order by chave.ordinalidade)
      into colunas
    from unnest(item.conkey) with ordinality as chave(numero_atributo, ordinalidade)
    join pg_attribute a on a.attrelid = item.conrelid and a.attnum = chave.numero_atributo;

    base_nome := case item.contype
      when 'p' then 'chave_primaria_' || item.tabela_nome
      when 'f' then 'chave_estrangeira_' || item.tabela_nome || '_' || coalesce(colunas, 'referencia')
      when 'u' then 'chave_unica_' || item.tabela_nome || '_' || coalesce(colunas, 'campos')
      when 'c' then 'validacao_' || item.tabela_nome || '_' || coalesce(colunas, 'regra') || '_' || left(md5(item.conname), 6)
      when 'x' then 'sem_sobreposicao_' || item.tabela_nome || '_' || coalesce(colunas, 'vigencia')
      else 'restricao_' || item.tabela_nome || '_' || left(md5(item.conname), 6)
    end;
    novo_nome := case when length(base_nome) <= 63 then base_nome
      else left(base_nome, 56) || '_' || left(md5(base_nome), 6) end;
    if item.conname <> novo_nome then
      execute format('alter table %I.%I rename constraint %I to %I',
        item.schema_nome, item.tabela_nome, item.conname, novo_nome);
    end if;
  end loop;

  for item in
    select i.indexrelid, indice.relname as indice_nome, n.nspname as schema_nome,
           tabela.relname as tabela_nome, i.indrelid, i.indkey, i.indisunique
    from pg_index i
    join pg_class indice on indice.oid = i.indexrelid
    join pg_class tabela on tabela.oid = i.indrelid
    join pg_namespace n on n.oid = tabela.relnamespace
    left join pg_constraint c on c.conindid = i.indexrelid
    where n.nspname in ('public', 'auditoria', 'integracao') and c.oid is null
    order by n.nspname, tabela.relname, indice.relname
  loop
    select string_agg(a.attname, '_' order by chave.ordinalidade)
      into colunas
    from unnest(item.indkey::smallint[]) with ordinality as chave(numero_atributo, ordinalidade)
    join pg_attribute a on a.attrelid = item.indrelid and a.attnum = chave.numero_atributo
    where chave.numero_atributo > 0;
    base_nome := case when item.indisunique then 'indice_unico_' else 'indice_' end
      || item.tabela_nome || '_' || coalesce(colunas, 'expressao') || '_' || left(md5(item.indice_nome), 6);
    novo_nome := case when length(base_nome) <= 63 then base_nome
      else left(base_nome, 56) || '_' || left(md5(base_nome), 6) end;
    if item.indice_nome <> novo_nome then
      execute format('alter index %I.%I rename to %I', item.schema_nome, item.indice_nome, novo_nome);
    end if;
  end loop;

  for item in
    select p.polname, p.polcmd, n.nspname as schema_nome, t.relname as tabela_nome
    from pg_policy p
    join pg_class t on t.oid = p.polrelid
    join pg_namespace n on n.oid = t.relnamespace
    where n.nspname = 'public'
    order by t.relname, p.polname
  loop
    base_nome := 'politica_' || item.tabela_nome || '_' || case item.polcmd
      when 'r' then 'leitura' when 'a' then 'insercao' when 'w' then 'atualizacao'
      when 'd' then 'exclusao' else 'todas' end || '_' || left(md5(item.polname), 6);
    novo_nome := case when length(base_nome) <= 63 then base_nome
      else left(base_nome, 56) || '_' || left(md5(base_nome), 6) end;
    if item.polname <> novo_nome then
      execute format('alter policy %I on %I.%I rename to %I',
        item.polname, item.schema_nome, item.tabela_nome, novo_nome);
    end if;
  end loop;

  for item in
    select t.tgname, n.nspname as schema_nome, tabela.relname as tabela_nome,
           funcao.proname as funcao_nome
    from pg_trigger t
    join pg_class tabela on tabela.oid = t.tgrelid
    join pg_namespace n on n.oid = tabela.relnamespace
    join pg_proc funcao on funcao.oid = t.tgfoid
    where not t.tgisinternal and n.nspname in ('public', 'auditoria', 'integracao')
    order by n.nspname, tabela.relname, t.tgname
  loop
    base_nome := 'gatilho_' || item.tabela_nome || '_' || case item.funcao_nome
      when 'atualizar_registro' then 'atualizar_metadados'
      when 'registrar_alteracao' then 'auditoria'
      when 'impedir_exclusao_comercial' then 'impedir_exclusao'
      when 'impedir_alteracao' then 'impedir_alteracao'
      when 'validar_vinculo_organizacional_escola' then 'validar_vinculo'
      when 'proteger_alteracao_etapa_oportunidade' then 'proteger_etapa'
      else item.funcao_nome end;
    novo_nome := case when length(base_nome) <= 63 then base_nome
      else left(base_nome, 56) || '_' || left(md5(base_nome), 6) end;
    if item.tgname <> novo_nome then
      execute format('alter trigger %I on %I.%I rename to %I',
        item.tgname, item.schema_nome, item.tabela_nome, novo_nome);
    end if;
  end loop;
end;
$$;

revoke all on schema auditoria, integracao from public, anon, authenticated;
grant usage on schema auditoria, integracao to service_role;
grant all on all tables in schema auditoria, integracao to service_role;
grant usage, select on all sequences in schema auditoria, integracao to service_role;

grant select on public.v_cartoes_funil, public.v_visao_360_escolas,
  public.v_produtos_oportunidades, public.v_detalhes_oportunidades,
  public.v_fila_aprovacoes to authenticated;

commit;
