export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.15"
  }
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      adocoes_produtos_escolas: {
        Row: {
          ano_campanha: number | null
          criado_em: string
          criado_por: string | null
          escola_id: string
          fim_vigencia: string | null
          id: string
          inicio_vigencia: string
          origem: string
          produto_id: string
        }
        Insert: {
          ano_campanha?: number | null
          criado_em?: string
          criado_por?: string | null
          escola_id: string
          fim_vigencia?: string | null
          id?: string
          inicio_vigencia?: string
          origem?: string
          produto_id: string
        }
        Update: {
          ano_campanha?: number | null
          criado_em?: string
          criado_por?: string | null
          escola_id?: string
          fim_vigencia?: string | null
          id?: string
          inicio_vigencia?: string
          origem?: string
          produto_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chave_estrangeira_adocoes_produtos_escolas_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "perfis_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_adocoes_produtos_escolas_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_adocoes_produtos_escolas_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_adocoes_produtos_escolas_escola_id"
            columns: ["escola_id"]
            isOneToOne: false
            referencedRelation: "escolas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_adocoes_produtos_escolas_escola_id"
            columns: ["escola_id"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["escola_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_adocoes_produtos_escolas_escola_id"
            columns: ["escola_id"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["escola_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_adocoes_produtos_escolas_escola_id"
            columns: ["escola_id"]
            isOneToOne: false
            referencedRelation: "v_fila_aprovacoes"
            referencedColumns: ["escola_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_adocoes_produtos_escolas_escola_id"
            columns: ["escola_id"]
            isOneToOne: false
            referencedRelation: "v_visao_360_escolas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_adocoes_produtos_escolas_produto_id"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_adocoes_produtos_escolas_produto_id"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "v_produtos_oportunidades"
            referencedColumns: ["produto_id"]
          },
        ]
      }
      alcadas_aprovacao: {
        Row: {
          codigo_papel_acesso: string
          desconto_maximo: number | null
          habilitado: boolean
          versao_parametros_id: string
        }
        Insert: {
          codigo_papel_acesso: string
          desconto_maximo?: number | null
          habilitado?: boolean
          versao_parametros_id: string
        }
        Update: {
          codigo_papel_acesso?: string
          desconto_maximo?: number | null
          habilitado?: boolean
          versao_parametros_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chave_estrangeira_alcadas_aprovacao_codigo_papel_acesso"
            columns: ["codigo_papel_acesso"]
            isOneToOne: false
            referencedRelation: "papeis_acesso"
            referencedColumns: ["codigo"]
          },
          {
            foreignKeyName: "chave_estrangeira_alcadas_aprovacao_versao_parametros_id"
            columns: ["versao_parametros_id"]
            isOneToOne: false
            referencedRelation: "versoes_parametros_comerciais"
            referencedColumns: ["id"]
          },
        ]
      }
      atividades_oportunidades: {
        Row: {
          arquivado_em: string | null
          copiado_de_id: string | null
          criado_em: string
          criado_por: string | null
          descricao: string | null
          id: string
          ocorrido_em: string
          oportunidade_id: string
          tipo_atividade: string
          titulo: string
        }
        Insert: {
          arquivado_em?: string | null
          copiado_de_id?: string | null
          criado_em?: string
          criado_por?: string | null
          descricao?: string | null
          id?: string
          ocorrido_em: string
          oportunidade_id: string
          tipo_atividade: string
          titulo: string
        }
        Update: {
          arquivado_em?: string | null
          copiado_de_id?: string | null
          criado_em?: string
          criado_por?: string | null
          descricao?: string | null
          id?: string
          ocorrido_em?: string
          oportunidade_id?: string
          tipo_atividade?: string
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "chave_estrangeira_atividades_oportunidades_copiado_de_id"
            columns: ["copiado_de_id"]
            isOneToOne: false
            referencedRelation: "atividades_oportunidades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_atividades_oportunidades_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "perfis_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_atividades_oportunidades_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_atividades_oportunidades_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_atividades_oportunidades_oportunidade_id"
            columns: ["oportunidade_id"]
            isOneToOne: false
            referencedRelation: "oportunidades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_atividades_oportunidades_oportunidade_id"
            columns: ["oportunidade_id"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_atividades_oportunidades_oportunidade_id"
            columns: ["oportunidade_id"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_atividades_oportunidades_oportunidade_id"
            columns: ["oportunidade_id"]
            isOneToOne: false
            referencedRelation: "v_fila_aprovacoes"
            referencedColumns: ["oportunidade_id"]
          },
        ]
      }
      categorias_mover_regras_transicao: {
        Row: {
          categoria: string
          ordem_exibicao: number
          regra_transicao_id: string
        }
        Insert: {
          categoria: string
          ordem_exibicao: number
          regra_transicao_id: string
        }
        Update: {
          categoria?: string
          ordem_exibicao?: number
          regra_transicao_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chave_estrangeira_categorias_mover_regras_transicao_regr_96fb61"
            columns: ["regra_transicao_id"]
            isOneToOne: false
            referencedRelation: "regras_transicao_etapas"
            referencedColumns: ["id"]
          },
        ]
      }
      condicoes_anuais_matriz_core: {
        Row: {
          ano_contrato: number
          linha_core_id: string
          taxa_desconto: number
        }
        Insert: {
          ano_contrato: number
          linha_core_id: string
          taxa_desconto?: number
        }
        Update: {
          ano_contrato?: number
          linha_core_id?: string
          taxa_desconto?: number
        }
        Relationships: [
          {
            foreignKeyName: "chave_estrangeira_condicoes_anuais_matriz_core_linha_core_id"
            columns: ["linha_core_id"]
            isOneToOne: false
            referencedRelation: "linhas_matriz_core"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_condicoes_anuais_matriz_core_linha_core_id"
            columns: ["linha_core_id"]
            isOneToOne: false
            referencedRelation: "v_produtos_oportunidades"
            referencedColumns: ["linha_core_id"]
          },
        ]
      }
      condicoes_anuais_produtos_simulacoes: {
        Row: {
          ano_contrato: number
          produto_serie_id: string
          taxa_desconto: number
        }
        Insert: {
          ano_contrato: number
          produto_serie_id: string
          taxa_desconto?: number
        }
        Update: {
          ano_contrato?: number
          produto_serie_id?: string
          taxa_desconto?: number
        }
        Relationships: [
          {
            foreignKeyName: "chave_estrangeira_condicoes_anuais_produtos_simulacoes_p_10777a"
            columns: ["produto_serie_id"]
            isOneToOne: false
            referencedRelation: "produtos_series_simulacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      condicoes_comerciais_produtos: {
        Row: {
          ativo: boolean
          curva_utilizacao: number
          custo_unitario: number
          preco: number
          produto_id: string
          versao_parametros_id: string
        }
        Insert: {
          ativo?: boolean
          curva_utilizacao?: number
          custo_unitario: number
          preco: number
          produto_id: string
          versao_parametros_id: string
        }
        Update: {
          ativo?: boolean
          curva_utilizacao?: number
          custo_unitario?: number
          preco?: number
          produto_id?: string
          versao_parametros_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chave_estrangeira_condicoes_comerciais_produtos_produto_id"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_condicoes_comerciais_produtos_produto_id"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "v_produtos_oportunidades"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_condicoes_comerciais_produtos_versao_p_b7cd37"
            columns: ["versao_parametros_id"]
            isOneToOne: false
            referencedRelation: "versoes_parametros_comerciais"
            referencedColumns: ["id"]
          },
        ]
      }
      configuracoes_ecommerce_simulacoes: {
        Row: {
          preco_venda: number
          serie_simulacao_id: string
          taxa_ecommerce: number
          taxa_markup: number
          ultimo_campo_editado: string
        }
        Insert: {
          preco_venda?: number
          serie_simulacao_id: string
          taxa_ecommerce?: number
          taxa_markup?: number
          ultimo_campo_editado: string
        }
        Update: {
          preco_venda?: number
          serie_simulacao_id?: string
          taxa_ecommerce?: number
          taxa_markup?: number
          ultimo_campo_editado?: string
        }
        Relationships: [
          {
            foreignKeyName: "chave_estrangeira_configuracoes_ecommerce_simulacoes_ser_fd6c32"
            columns: ["serie_simulacao_id"]
            isOneToOne: true
            referencedRelation: "series_ensino_simulacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      contatos: {
        Row: {
          arquivado_em: string | null
          atualizado_em: string
          atualizado_por: string | null
          cargo: string | null
          criado_em: string
          criado_por: string | null
          email: string | null
          escola_id: string
          fim_vigencia: string | null
          id: string
          inicio_vigencia: string
          nome_completo: string
          papel_relacionamento: string | null
          principal: boolean
          telefone: string | null
          versao_registro: number
        }
        Insert: {
          arquivado_em?: string | null
          atualizado_em?: string
          atualizado_por?: string | null
          cargo?: string | null
          criado_em?: string
          criado_por?: string | null
          email?: string | null
          escola_id: string
          fim_vigencia?: string | null
          id?: string
          inicio_vigencia?: string
          nome_completo: string
          papel_relacionamento?: string | null
          principal?: boolean
          telefone?: string | null
          versao_registro?: number
        }
        Update: {
          arquivado_em?: string | null
          atualizado_em?: string
          atualizado_por?: string | null
          cargo?: string | null
          criado_em?: string
          criado_por?: string | null
          email?: string | null
          escola_id?: string
          fim_vigencia?: string | null
          id?: string
          inicio_vigencia?: string
          nome_completo?: string
          papel_relacionamento?: string | null
          principal?: boolean
          telefone?: string | null
          versao_registro?: number
        }
        Relationships: [
          {
            foreignKeyName: "chave_estrangeira_contatos_atualizado_por"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "perfis_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_contatos_atualizado_por"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_contatos_atualizado_por"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_contatos_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "perfis_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_contatos_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_contatos_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_contatos_escola_id"
            columns: ["escola_id"]
            isOneToOne: false
            referencedRelation: "escolas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_contatos_escola_id"
            columns: ["escola_id"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["escola_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_contatos_escola_id"
            columns: ["escola_id"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["escola_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_contatos_escola_id"
            columns: ["escola_id"]
            isOneToOne: false
            referencedRelation: "v_fila_aprovacoes"
            referencedColumns: ["escola_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_contatos_escola_id"
            columns: ["escola_id"]
            isOneToOne: false
            referencedRelation: "v_visao_360_escolas"
            referencedColumns: ["id"]
          },
        ]
      }
      contextos_oportunidades: {
        Row: {
          anos_contrato: number | null
          atualizado_em: string
          atualizado_por: string | null
          concorrente_atual: string | null
          criado_em: string
          criado_por: string | null
          dores: string | null
          estrategia_comercial: string | null
          janela_saida: string | null
          necessidades: string | null
          objetivo: string | null
          observacoes: string | null
          oportunidade_id: string
          resumo_executivo: string | null
          tipo_negociacao_comercial: string | null
          versao_registro: number
        }
        Insert: {
          anos_contrato?: number | null
          atualizado_em?: string
          atualizado_por?: string | null
          concorrente_atual?: string | null
          criado_em?: string
          criado_por?: string | null
          dores?: string | null
          estrategia_comercial?: string | null
          janela_saida?: string | null
          necessidades?: string | null
          objetivo?: string | null
          observacoes?: string | null
          oportunidade_id: string
          resumo_executivo?: string | null
          tipo_negociacao_comercial?: string | null
          versao_registro?: number
        }
        Update: {
          anos_contrato?: number | null
          atualizado_em?: string
          atualizado_por?: string | null
          concorrente_atual?: string | null
          criado_em?: string
          criado_por?: string | null
          dores?: string | null
          estrategia_comercial?: string | null
          janela_saida?: string | null
          necessidades?: string | null
          objetivo?: string | null
          observacoes?: string | null
          oportunidade_id?: string
          resumo_executivo?: string | null
          tipo_negociacao_comercial?: string | null
          versao_registro?: number
        }
        Relationships: [
          {
            foreignKeyName: "chave_estrangeira_contextos_oportunidades_atualizado_por"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "perfis_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_contextos_oportunidades_atualizado_por"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_contextos_oportunidades_atualizado_por"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_contextos_oportunidades_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "perfis_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_contextos_oportunidades_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_contextos_oportunidades_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_contextos_oportunidades_oportunidade_id"
            columns: ["oportunidade_id"]
            isOneToOne: true
            referencedRelation: "oportunidades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_contextos_oportunidades_oportunidade_id"
            columns: ["oportunidade_id"]
            isOneToOne: true
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_contextos_oportunidades_oportunidade_id"
            columns: ["oportunidade_id"]
            isOneToOne: true
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_contextos_oportunidades_oportunidade_id"
            columns: ["oportunidade_id"]
            isOneToOne: true
            referencedRelation: "v_fila_aprovacoes"
            referencedColumns: ["oportunidade_id"]
          },
        ]
      }
      contratos: {
        Row: {
          arquivado_em: string | null
          assinado_em: string | null
          atualizado_em: string
          atualizado_por: string | null
          contato_signatario_id: string | null
          criado_em: string
          criado_por: string | null
          data_fim: string | null
          data_inicio: string | null
          escola_id: string
          id: string
          numero_contrato: string
          oportunidade_id: string | null
          situacao: string
          titulo: string
          valor_total: number
          versao_registro: number
        }
        Insert: {
          arquivado_em?: string | null
          assinado_em?: string | null
          atualizado_em?: string
          atualizado_por?: string | null
          contato_signatario_id?: string | null
          criado_em?: string
          criado_por?: string | null
          data_fim?: string | null
          data_inicio?: string | null
          escola_id: string
          id?: string
          numero_contrato: string
          oportunidade_id?: string | null
          situacao?: string
          titulo: string
          valor_total?: number
          versao_registro?: number
        }
        Update: {
          arquivado_em?: string | null
          assinado_em?: string | null
          atualizado_em?: string
          atualizado_por?: string | null
          contato_signatario_id?: string | null
          criado_em?: string
          criado_por?: string | null
          data_fim?: string | null
          data_inicio?: string | null
          escola_id?: string
          id?: string
          numero_contrato?: string
          oportunidade_id?: string | null
          situacao?: string
          titulo?: string
          valor_total?: number
          versao_registro?: number
        }
        Relationships: [
          {
            foreignKeyName: "chave_estrangeira_contratos_atualizado_por"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "perfis_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_contratos_atualizado_por"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_contratos_atualizado_por"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_contratos_contato_signatario_id"
            columns: ["contato_signatario_id"]
            isOneToOne: false
            referencedRelation: "contatos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_contratos_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "perfis_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_contratos_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_contratos_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_contratos_escola_id"
            columns: ["escola_id"]
            isOneToOne: false
            referencedRelation: "escolas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_contratos_escola_id"
            columns: ["escola_id"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["escola_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_contratos_escola_id"
            columns: ["escola_id"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["escola_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_contratos_escola_id"
            columns: ["escola_id"]
            isOneToOne: false
            referencedRelation: "v_fila_aprovacoes"
            referencedColumns: ["escola_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_contratos_escola_id"
            columns: ["escola_id"]
            isOneToOne: false
            referencedRelation: "v_visao_360_escolas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_contratos_oportunidade_id"
            columns: ["oportunidade_id"]
            isOneToOne: false
            referencedRelation: "oportunidades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_contratos_oportunidade_id"
            columns: ["oportunidade_id"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_contratos_oportunidade_id"
            columns: ["oportunidade_id"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_contratos_oportunidade_id"
            columns: ["oportunidade_id"]
            isOneToOne: false
            referencedRelation: "v_fila_aprovacoes"
            referencedColumns: ["oportunidade_id"]
          },
        ]
      }
      documentos: {
        Row: {
          bucket_armazenamento: string
          caminho_armazenamento: string
          criado_em: string
          criado_por: string | null
          id: string
          nome_original: string
          sha256: string | null
          tamanho_bytes: number
          tipo_mime: string
        }
        Insert: {
          bucket_armazenamento: string
          caminho_armazenamento: string
          criado_em?: string
          criado_por?: string | null
          id?: string
          nome_original: string
          sha256?: string | null
          tamanho_bytes: number
          tipo_mime: string
        }
        Update: {
          bucket_armazenamento?: string
          caminho_armazenamento?: string
          criado_em?: string
          criado_por?: string | null
          id?: string
          nome_original?: string
          sha256?: string | null
          tamanho_bytes?: number
          tipo_mime?: string
        }
        Relationships: [
          {
            foreignKeyName: "chave_estrangeira_documentos_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "perfis_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_documentos_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_documentos_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["consultor_id"]
          },
        ]
      }
      documentos_contratos: {
        Row: {
          contrato_id: string
          documento_id: string
          finalidade_documento: string
        }
        Insert: {
          contrato_id: string
          documento_id: string
          finalidade_documento?: string
        }
        Update: {
          contrato_id?: string
          documento_id?: string
          finalidade_documento?: string
        }
        Relationships: [
          {
            foreignKeyName: "chave_estrangeira_documentos_contratos_contrato_id"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "contratos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_documentos_contratos_documento_id"
            columns: ["documento_id"]
            isOneToOne: false
            referencedRelation: "documentos"
            referencedColumns: ["id"]
          },
        ]
      }
      documentos_propostas: {
        Row: {
          documento_id: string
          finalidade_documento: string
          proposta_id: string
        }
        Insert: {
          documento_id: string
          finalidade_documento?: string
          proposta_id: string
        }
        Update: {
          documento_id?: string
          finalidade_documento?: string
          proposta_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chave_estrangeira_documentos_propostas_documento_id"
            columns: ["documento_id"]
            isOneToOne: false
            referencedRelation: "documentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_documentos_propostas_proposta_id"
            columns: ["proposta_id"]
            isOneToOne: false
            referencedRelation: "propostas"
            referencedColumns: ["id"]
          },
        ]
      }
      enderecos_escolas: {
        Row: {
          atualizado_em: string
          atualizado_por: string | null
          bairro: string | null
          cep: string | null
          criado_em: string
          criado_por: string | null
          escola_id: string
          id: string
          logradouro: string | null
          municipio: string | null
          numero_logradouro: string | null
          tipo_endereco: string
          uf: string | null
        }
        Insert: {
          atualizado_em?: string
          atualizado_por?: string | null
          bairro?: string | null
          cep?: string | null
          criado_em?: string
          criado_por?: string | null
          escola_id: string
          id?: string
          logradouro?: string | null
          municipio?: string | null
          numero_logradouro?: string | null
          tipo_endereco?: string
          uf?: string | null
        }
        Update: {
          atualizado_em?: string
          atualizado_por?: string | null
          bairro?: string | null
          cep?: string | null
          criado_em?: string
          criado_por?: string | null
          escola_id?: string
          id?: string
          logradouro?: string | null
          municipio?: string | null
          numero_logradouro?: string | null
          tipo_endereco?: string
          uf?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "chave_estrangeira_enderecos_escolas_atualizado_por"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "perfis_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_enderecos_escolas_atualizado_por"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_enderecos_escolas_atualizado_por"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_enderecos_escolas_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "perfis_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_enderecos_escolas_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_enderecos_escolas_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_enderecos_escolas_escola_id"
            columns: ["escola_id"]
            isOneToOne: false
            referencedRelation: "escolas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_enderecos_escolas_escola_id"
            columns: ["escola_id"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["escola_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_enderecos_escolas_escola_id"
            columns: ["escola_id"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["escola_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_enderecos_escolas_escola_id"
            columns: ["escola_id"]
            isOneToOne: false
            referencedRelation: "v_fila_aprovacoes"
            referencedColumns: ["escola_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_enderecos_escolas_escola_id"
            columns: ["escola_id"]
            isOneToOne: false
            referencedRelation: "v_visao_360_escolas"
            referencedColumns: ["id"]
          },
        ]
      }
      escolas: {
        Row: {
          arquivado_em: string | null
          atualizado_em: string
          atualizado_por: string | null
          cnpj: string | null
          codigo_escola: string
          codigo_mec: string | null
          codigo_sic: string | null
          criado_em: string
          criado_por: string | null
          id: string
          nome_escola: string
          nome_fantasia: string
          porte: string | null
          quantidade_alunos: number
          razao_social: string
          rede_ensino_id: string
          segmento: string
          site: string | null
          situacao_cadastro: string
          versao_registro: number
        }
        Insert: {
          arquivado_em?: string | null
          atualizado_em?: string
          atualizado_por?: string | null
          cnpj?: string | null
          codigo_escola: string
          codigo_mec?: string | null
          codigo_sic?: string | null
          criado_em?: string
          criado_por?: string | null
          id?: string
          nome_escola: string
          nome_fantasia: string
          porte?: string | null
          quantidade_alunos?: number
          razao_social: string
          rede_ensino_id: string
          segmento: string
          site?: string | null
          situacao_cadastro?: string
          versao_registro?: number
        }
        Update: {
          arquivado_em?: string | null
          atualizado_em?: string
          atualizado_por?: string | null
          cnpj?: string | null
          codigo_escola?: string
          codigo_mec?: string | null
          codigo_sic?: string | null
          criado_em?: string
          criado_por?: string | null
          id?: string
          nome_escola?: string
          nome_fantasia?: string
          porte?: string | null
          quantidade_alunos?: number
          razao_social?: string
          rede_ensino_id?: string
          segmento?: string
          site?: string | null
          situacao_cadastro?: string
          versao_registro?: number
        }
        Relationships: [
          {
            foreignKeyName: "chave_estrangeira_escolas_atualizado_por"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "perfis_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_escolas_atualizado_por"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_escolas_atualizado_por"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_escolas_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "perfis_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_escolas_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_escolas_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_escolas_rede_ensino_id"
            columns: ["rede_ensino_id"]
            isOneToOne: false
            referencedRelation: "redes_ensino"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_escolas_rede_ensino_id"
            columns: ["rede_ensino_id"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["rede_ensino_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_escolas_rede_ensino_id"
            columns: ["rede_ensino_id"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["rede_ensino_id"]
          },
        ]
      }
      etapas_funis: {
        Row: {
          atualizado_em: string
          atualizado_por: string | null
          codigo: string
          cor: string
          criado_em: string
          criado_por: string | null
          funil_comercial_id: string
          id: string
          nome: string
          ordem_exibicao: number
          resultado: string | null
          situacao: string
          terminal: boolean
          versao_registro: number
        }
        Insert: {
          atualizado_em?: string
          atualizado_por?: string | null
          codigo: string
          cor: string
          criado_em?: string
          criado_por?: string | null
          funil_comercial_id: string
          id?: string
          nome: string
          ordem_exibicao: number
          resultado?: string | null
          situacao?: string
          terminal?: boolean
          versao_registro?: number
        }
        Update: {
          atualizado_em?: string
          atualizado_por?: string | null
          codigo?: string
          cor?: string
          criado_em?: string
          criado_por?: string | null
          funil_comercial_id?: string
          id?: string
          nome?: string
          ordem_exibicao?: number
          resultado?: string | null
          situacao?: string
          terminal?: boolean
          versao_registro?: number
        }
        Relationships: [
          {
            foreignKeyName: "chave_estrangeira_etapas_funis_atualizado_por"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "perfis_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_etapas_funis_atualizado_por"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_etapas_funis_atualizado_por"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_etapas_funis_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "perfis_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_etapas_funis_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_etapas_funis_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_etapas_funis_funil_comercial_id"
            columns: ["funil_comercial_id"]
            isOneToOne: false
            referencedRelation: "funis_comerciais"
            referencedColumns: ["id"]
          },
        ]
      }
      funis_comerciais: {
        Row: {
          atualizado_em: string
          atualizado_por: string | null
          codigo: string
          criado_em: string
          criado_por: string | null
          descricao: string | null
          id: string
          nome: string
          ordem_exibicao: number
          situacao: string
          versao_registro: number
        }
        Insert: {
          atualizado_em?: string
          atualizado_por?: string | null
          codigo: string
          criado_em?: string
          criado_por?: string | null
          descricao?: string | null
          id?: string
          nome: string
          ordem_exibicao: number
          situacao?: string
          versao_registro?: number
        }
        Update: {
          atualizado_em?: string
          atualizado_por?: string | null
          codigo?: string
          criado_em?: string
          criado_por?: string | null
          descricao?: string | null
          id?: string
          nome?: string
          ordem_exibicao?: number
          situacao?: string
          versao_registro?: number
        }
        Relationships: [
          {
            foreignKeyName: "chave_estrangeira_funis_comerciais_atualizado_por"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "perfis_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_funis_comerciais_atualizado_por"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_funis_comerciais_atualizado_por"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_funis_comerciais_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "perfis_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_funis_comerciais_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_funis_comerciais_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["consultor_id"]
          },
        ]
      }
      historico_aprovacoes: {
        Row: {
          codigo_papel_autor: string | null
          criado_em: string
          id: string
          perfil_autor_id: string | null
          solicitacao_aprovacao_id: string
          texto_evento: string | null
          tipo_evento: string
        }
        Insert: {
          codigo_papel_autor?: string | null
          criado_em?: string
          id?: string
          perfil_autor_id?: string | null
          solicitacao_aprovacao_id: string
          texto_evento?: string | null
          tipo_evento: string
        }
        Update: {
          codigo_papel_autor?: string | null
          criado_em?: string
          id?: string
          perfil_autor_id?: string | null
          solicitacao_aprovacao_id?: string
          texto_evento?: string | null
          tipo_evento?: string
        }
        Relationships: [
          {
            foreignKeyName: "chave_estrangeira_historico_aprovacoes_codigo_papel_autor"
            columns: ["codigo_papel_autor"]
            isOneToOne: false
            referencedRelation: "papeis_acesso"
            referencedColumns: ["codigo"]
          },
          {
            foreignKeyName: "chave_estrangeira_historico_aprovacoes_perfil_autor_id"
            columns: ["perfil_autor_id"]
            isOneToOne: false
            referencedRelation: "perfis_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_historico_aprovacoes_perfil_autor_id"
            columns: ["perfil_autor_id"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_historico_aprovacoes_perfil_autor_id"
            columns: ["perfil_autor_id"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_historico_aprovacoes_solicitacao_aprovacao_id"
            columns: ["solicitacao_aprovacao_id"]
            isOneToOne: false
            referencedRelation: "solicitacoes_aprovacao"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_historico_aprovacoes_solicitacao_aprovacao_id"
            columns: ["solicitacao_aprovacao_id"]
            isOneToOne: false
            referencedRelation: "v_fila_aprovacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      historico_etapas_oportunidades: {
        Row: {
          alterado_em: string
          alterado_por: string | null
          etapa_destino_id: string
          etapa_origem_id: string | null
          id: string
          metadados: Json
          motivo: string | null
          oportunidade_id: string
        }
        Insert: {
          alterado_em?: string
          alterado_por?: string | null
          etapa_destino_id: string
          etapa_origem_id?: string | null
          id?: string
          metadados?: Json
          motivo?: string | null
          oportunidade_id: string
        }
        Update: {
          alterado_em?: string
          alterado_por?: string | null
          etapa_destino_id?: string
          etapa_origem_id?: string | null
          id?: string
          metadados?: Json
          motivo?: string | null
          oportunidade_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chave_estrangeira_historico_etapas_oportunidades_alterado_por"
            columns: ["alterado_por"]
            isOneToOne: false
            referencedRelation: "perfis_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_historico_etapas_oportunidades_alterado_por"
            columns: ["alterado_por"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_historico_etapas_oportunidades_alterado_por"
            columns: ["alterado_por"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_historico_etapas_oportunidades_etapa_d_14d9ce"
            columns: ["etapa_destino_id"]
            isOneToOne: false
            referencedRelation: "etapas_funis"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_historico_etapas_oportunidades_etapa_o_f074e2"
            columns: ["etapa_origem_id"]
            isOneToOne: false
            referencedRelation: "etapas_funis"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_historico_etapas_oportunidades_oportun_948102"
            columns: ["oportunidade_id"]
            isOneToOne: false
            referencedRelation: "oportunidades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_historico_etapas_oportunidades_oportun_948102"
            columns: ["oportunidade_id"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_historico_etapas_oportunidades_oportun_948102"
            columns: ["oportunidade_id"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_historico_etapas_oportunidades_oportun_948102"
            columns: ["oportunidade_id"]
            isOneToOne: false
            referencedRelation: "v_fila_aprovacoes"
            referencedColumns: ["oportunidade_id"]
          },
        ]
      }
      historico_matriculas_escolas: {
        Row: {
          ano_letivo: number
          criado_em: string
          criado_por: string | null
          escola_id: string
          id: string
          medido_em: string
          origem: string
          quantidade_alunos: number
          segmento_ensino_id: string
          serie: string | null
        }
        Insert: {
          ano_letivo: number
          criado_em?: string
          criado_por?: string | null
          escola_id: string
          id?: string
          medido_em?: string
          origem?: string
          quantidade_alunos: number
          segmento_ensino_id: string
          serie?: string | null
        }
        Update: {
          ano_letivo?: number
          criado_em?: string
          criado_por?: string | null
          escola_id?: string
          id?: string
          medido_em?: string
          origem?: string
          quantidade_alunos?: number
          segmento_ensino_id?: string
          serie?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "chave_estrangeira_historico_matriculas_escolas_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "perfis_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_historico_matriculas_escolas_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_historico_matriculas_escolas_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_historico_matriculas_escolas_escola_id"
            columns: ["escola_id"]
            isOneToOne: false
            referencedRelation: "escolas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_historico_matriculas_escolas_escola_id"
            columns: ["escola_id"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["escola_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_historico_matriculas_escolas_escola_id"
            columns: ["escola_id"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["escola_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_historico_matriculas_escolas_escola_id"
            columns: ["escola_id"]
            isOneToOne: false
            referencedRelation: "v_fila_aprovacoes"
            referencedColumns: ["escola_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_historico_matriculas_escolas_escola_id"
            columns: ["escola_id"]
            isOneToOne: false
            referencedRelation: "v_visao_360_escolas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_historico_matriculas_escolas_segmento__1c19c7"
            columns: ["segmento_ensino_id"]
            isOneToOne: false
            referencedRelation: "segmentos_ensino"
            referencedColumns: ["id"]
          },
        ]
      }
      historico_situacoes_contratos: {
        Row: {
          alterado_em: string
          alterado_por: string | null
          contrato_id: string
          id: string
          motivo: string | null
          situacao_anterior: string | null
          situacao_nova: string
        }
        Insert: {
          alterado_em?: string
          alterado_por?: string | null
          contrato_id: string
          id?: string
          motivo?: string | null
          situacao_anterior?: string | null
          situacao_nova: string
        }
        Update: {
          alterado_em?: string
          alterado_por?: string | null
          contrato_id?: string
          id?: string
          motivo?: string | null
          situacao_anterior?: string | null
          situacao_nova?: string
        }
        Relationships: [
          {
            foreignKeyName: "chave_estrangeira_historico_situacoes_contratos_alterado_por"
            columns: ["alterado_por"]
            isOneToOne: false
            referencedRelation: "perfis_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_historico_situacoes_contratos_alterado_por"
            columns: ["alterado_por"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_historico_situacoes_contratos_alterado_por"
            columns: ["alterado_por"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_historico_situacoes_contratos_contrato_id"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "contratos"
            referencedColumns: ["id"]
          },
        ]
      }
      historico_situacoes_propostas: {
        Row: {
          alterado_em: string
          alterado_por: string | null
          id: string
          motivo: string | null
          proposta_id: string
          situacao_anterior: string | null
          situacao_nova: string
        }
        Insert: {
          alterado_em?: string
          alterado_por?: string | null
          id?: string
          motivo?: string | null
          proposta_id: string
          situacao_anterior?: string | null
          situacao_nova: string
        }
        Update: {
          alterado_em?: string
          alterado_por?: string | null
          id?: string
          motivo?: string | null
          proposta_id?: string
          situacao_anterior?: string | null
          situacao_nova?: string
        }
        Relationships: [
          {
            foreignKeyName: "chave_estrangeira_historico_situacoes_propostas_alterado_por"
            columns: ["alterado_por"]
            isOneToOne: false
            referencedRelation: "perfis_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_historico_situacoes_propostas_alterado_por"
            columns: ["alterado_por"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_historico_situacoes_propostas_alterado_por"
            columns: ["alterado_por"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_historico_situacoes_propostas_proposta_id"
            columns: ["proposta_id"]
            isOneToOne: false
            referencedRelation: "propostas"
            referencedColumns: ["id"]
          },
        ]
      }
      itens_bonificacao_simulacoes: {
        Row: {
          quantidade: number
          serie_simulacao_id: string
        }
        Insert: {
          quantidade?: number
          serie_simulacao_id: string
        }
        Update: {
          quantidade?: number
          serie_simulacao_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chave_estrangeira_itens_bonificacao_simulacoes_serie_sim_073c37"
            columns: ["serie_simulacao_id"]
            isOneToOne: true
            referencedRelation: "series_ensino_simulacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      itens_contratos: {
        Row: {
          contrato_id: string
          descricao: string | null
          id: string
          nome_produto_geracao: string
          ordem_exibicao: number
          produto_id: string | null
          quantidade: number
          valor_total: number
          valor_unitario: number
        }
        Insert: {
          contrato_id: string
          descricao?: string | null
          id?: string
          nome_produto_geracao: string
          ordem_exibicao: number
          produto_id?: string | null
          quantidade?: number
          valor_total?: number
          valor_unitario?: number
        }
        Update: {
          contrato_id?: string
          descricao?: string | null
          id?: string
          nome_produto_geracao?: string
          ordem_exibicao?: number
          produto_id?: string | null
          quantidade?: number
          valor_total?: number
          valor_unitario?: number
        }
        Relationships: [
          {
            foreignKeyName: "chave_estrangeira_itens_contratos_contrato_id"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "contratos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_itens_contratos_produto_id"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_itens_contratos_produto_id"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "v_produtos_oportunidades"
            referencedColumns: ["produto_id"]
          },
        ]
      }
      itens_propostas: {
        Row: {
          descricao: string | null
          id: string
          nome_produto_geracao: string
          ordem_exibicao: number
          produto_id: string | null
          proposta_id: string
          quantidade: number
          segmento: string | null
          taxa_desconto: number
          valor_total: number
          valor_unitario: number
        }
        Insert: {
          descricao?: string | null
          id?: string
          nome_produto_geracao: string
          ordem_exibicao: number
          produto_id?: string | null
          proposta_id: string
          quantidade?: number
          segmento?: string | null
          taxa_desconto?: number
          valor_total?: number
          valor_unitario?: number
        }
        Update: {
          descricao?: string | null
          id?: string
          nome_produto_geracao?: string
          ordem_exibicao?: number
          produto_id?: string | null
          proposta_id?: string
          quantidade?: number
          segmento?: string | null
          taxa_desconto?: number
          valor_total?: number
          valor_unitario?: number
        }
        Relationships: [
          {
            foreignKeyName: "chave_estrangeira_itens_propostas_produto_id"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_itens_propostas_produto_id"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "v_produtos_oportunidades"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_itens_propostas_proposta_id"
            columns: ["proposta_id"]
            isOneToOne: false
            referencedRelation: "propostas"
            referencedColumns: ["id"]
          },
        ]
      }
      linhas_matriz_core: {
        Row: {
          copiado_de_id: string | null
          id: string
          ordem_exibicao: number
          produto_core_id: string | null
          quantidade_alunos: number
          quantidade_disciplinas: number
          segmento_ensino_id: string
          serie: string
          versao_matriz_id: string
        }
        Insert: {
          copiado_de_id?: string | null
          id?: string
          ordem_exibicao: number
          produto_core_id?: string | null
          quantidade_alunos: number
          quantidade_disciplinas?: number
          segmento_ensino_id: string
          serie: string
          versao_matriz_id: string
        }
        Update: {
          copiado_de_id?: string | null
          id?: string
          ordem_exibicao?: number
          produto_core_id?: string | null
          quantidade_alunos?: number
          quantidade_disciplinas?: number
          segmento_ensino_id?: string
          serie?: string
          versao_matriz_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chave_estrangeira_linhas_matriz_core_copiado_de_id"
            columns: ["copiado_de_id"]
            isOneToOne: false
            referencedRelation: "linhas_matriz_core"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_linhas_matriz_core_copiado_de_id"
            columns: ["copiado_de_id"]
            isOneToOne: false
            referencedRelation: "v_produtos_oportunidades"
            referencedColumns: ["linha_core_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_linhas_matriz_core_produto_core_id"
            columns: ["produto_core_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_linhas_matriz_core_produto_core_id"
            columns: ["produto_core_id"]
            isOneToOne: false
            referencedRelation: "v_produtos_oportunidades"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_linhas_matriz_core_segmento_ensino_id"
            columns: ["segmento_ensino_id"]
            isOneToOne: false
            referencedRelation: "segmentos_ensino"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_linhas_matriz_core_versao_matriz_id"
            columns: ["versao_matriz_id"]
            isOneToOne: false
            referencedRelation: "v_produtos_oportunidades"
            referencedColumns: ["versao_matriz_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_linhas_matriz_core_versao_matriz_id"
            columns: ["versao_matriz_id"]
            isOneToOne: false
            referencedRelation: "versoes_matriz_core"
            referencedColumns: ["id"]
          },
        ]
      }
      notas_oportunidades: {
        Row: {
          arquivado_em: string | null
          atualizado_em: string
          atualizado_por: string | null
          conteudo: string
          copiado_de_id: string | null
          criado_em: string
          criado_por: string | null
          id: string
          oportunidade_id: string
          versao_registro: number
        }
        Insert: {
          arquivado_em?: string | null
          atualizado_em?: string
          atualizado_por?: string | null
          conteudo: string
          copiado_de_id?: string | null
          criado_em?: string
          criado_por?: string | null
          id?: string
          oportunidade_id: string
          versao_registro?: number
        }
        Update: {
          arquivado_em?: string | null
          atualizado_em?: string
          atualizado_por?: string | null
          conteudo?: string
          copiado_de_id?: string | null
          criado_em?: string
          criado_por?: string | null
          id?: string
          oportunidade_id?: string
          versao_registro?: number
        }
        Relationships: [
          {
            foreignKeyName: "chave_estrangeira_notas_oportunidades_atualizado_por"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "perfis_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_notas_oportunidades_atualizado_por"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_notas_oportunidades_atualizado_por"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_notas_oportunidades_copiado_de_id"
            columns: ["copiado_de_id"]
            isOneToOne: false
            referencedRelation: "notas_oportunidades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_notas_oportunidades_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "perfis_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_notas_oportunidades_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_notas_oportunidades_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_notas_oportunidades_oportunidade_id"
            columns: ["oportunidade_id"]
            isOneToOne: false
            referencedRelation: "oportunidades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_notas_oportunidades_oportunidade_id"
            columns: ["oportunidade_id"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_notas_oportunidades_oportunidade_id"
            columns: ["oportunidade_id"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_notas_oportunidades_oportunidade_id"
            columns: ["oportunidade_id"]
            isOneToOne: false
            referencedRelation: "v_fila_aprovacoes"
            referencedColumns: ["oportunidade_id"]
          },
        ]
      }
      oportunidades: {
        Row: {
          arquivado_em: string | null
          atualizado_em: string
          atualizado_por: string | null
          consultor_responsavel_id: string
          convertido_em: string | null
          copiado_de_id: string | null
          criado_em: string
          criado_por: string | null
          descricao: string | null
          escola_id: string
          etapa_funil_id: string
          fechado_em: string | null
          funil_comercial_id: string
          id: string
          numero: string
          oportunidade_origem_id: string | null
          previsao_fechamento_em: string | null
          probabilidade: number
          proxima_reuniao_em: string | null
          tipo_oportunidade: string
          titulo: string
          valor: number
          versao_registro: number
        }
        Insert: {
          arquivado_em?: string | null
          atualizado_em?: string
          atualizado_por?: string | null
          consultor_responsavel_id: string
          convertido_em?: string | null
          copiado_de_id?: string | null
          criado_em?: string
          criado_por?: string | null
          descricao?: string | null
          escola_id: string
          etapa_funil_id: string
          fechado_em?: string | null
          funil_comercial_id: string
          id?: string
          numero: string
          oportunidade_origem_id?: string | null
          previsao_fechamento_em?: string | null
          probabilidade?: number
          proxima_reuniao_em?: string | null
          tipo_oportunidade: string
          titulo: string
          valor?: number
          versao_registro?: number
        }
        Update: {
          arquivado_em?: string | null
          atualizado_em?: string
          atualizado_por?: string | null
          consultor_responsavel_id?: string
          convertido_em?: string | null
          copiado_de_id?: string | null
          criado_em?: string
          criado_por?: string | null
          descricao?: string | null
          escola_id?: string
          etapa_funil_id?: string
          fechado_em?: string | null
          funil_comercial_id?: string
          id?: string
          numero?: string
          oportunidade_origem_id?: string | null
          previsao_fechamento_em?: string | null
          probabilidade?: number
          proxima_reuniao_em?: string | null
          tipo_oportunidade?: string
          titulo?: string
          valor?: number
          versao_registro?: number
        }
        Relationships: [
          {
            foreignKeyName: "chave_estrangeira_oportunidades_atualizado_por"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "perfis_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_oportunidades_atualizado_por"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_oportunidades_atualizado_por"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_oportunidades_consultor_responsavel_id"
            columns: ["consultor_responsavel_id"]
            isOneToOne: false
            referencedRelation: "perfis_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_oportunidades_consultor_responsavel_id"
            columns: ["consultor_responsavel_id"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_oportunidades_consultor_responsavel_id"
            columns: ["consultor_responsavel_id"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_oportunidades_copiado_de_id"
            columns: ["copiado_de_id"]
            isOneToOne: false
            referencedRelation: "oportunidades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_oportunidades_copiado_de_id"
            columns: ["copiado_de_id"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_oportunidades_copiado_de_id"
            columns: ["copiado_de_id"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_oportunidades_copiado_de_id"
            columns: ["copiado_de_id"]
            isOneToOne: false
            referencedRelation: "v_fila_aprovacoes"
            referencedColumns: ["oportunidade_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_oportunidades_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "perfis_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_oportunidades_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_oportunidades_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_oportunidades_escola_id"
            columns: ["escola_id"]
            isOneToOne: false
            referencedRelation: "escolas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_oportunidades_escola_id"
            columns: ["escola_id"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["escola_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_oportunidades_escola_id"
            columns: ["escola_id"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["escola_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_oportunidades_escola_id"
            columns: ["escola_id"]
            isOneToOne: false
            referencedRelation: "v_fila_aprovacoes"
            referencedColumns: ["escola_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_oportunidades_escola_id"
            columns: ["escola_id"]
            isOneToOne: false
            referencedRelation: "v_visao_360_escolas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_oportunidades_etapa_funil_id_funil_com_e42668"
            columns: ["etapa_funil_id", "funil_comercial_id"]
            isOneToOne: false
            referencedRelation: "etapas_funis"
            referencedColumns: ["id", "funil_comercial_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_oportunidades_funil_comercial_id"
            columns: ["funil_comercial_id"]
            isOneToOne: false
            referencedRelation: "funis_comerciais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_oportunidades_oportunidade_origem_id"
            columns: ["oportunidade_origem_id"]
            isOneToOne: false
            referencedRelation: "oportunidades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_oportunidades_oportunidade_origem_id"
            columns: ["oportunidade_origem_id"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_oportunidades_oportunidade_origem_id"
            columns: ["oportunidade_origem_id"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_oportunidades_oportunidade_origem_id"
            columns: ["oportunidade_origem_id"]
            isOneToOne: false
            referencedRelation: "v_fila_aprovacoes"
            referencedColumns: ["oportunidade_id"]
          },
        ]
      }
      papeis_acesso: {
        Row: {
          codigo: string
          criado_em: string
          descricao: string | null
          nivel_hierarquia: number
          nome: string
        }
        Insert: {
          codigo: string
          criado_em?: string
          descricao?: string | null
          nivel_hierarquia: number
          nome: string
        }
        Update: {
          codigo?: string
          criado_em?: string
          descricao?: string | null
          nivel_hierarquia?: number
          nome?: string
        }
        Relationships: []
      }
      perfis_comerciais_escolas: {
        Row: {
          abertura_ftd: boolean | null
          ativacao_sm_direto: number | null
          atualizado_em: string
          atualizado_por: string | null
          classe_matriz: string | null
          classificacao: string | null
          confissao: string | null
          conta_estrategica: boolean | null
          criado_em: string
          criado_por: string | null
          escola_id: string
          estande_bett: boolean | null
          estrategia: string | null
          experiencia_ecos: boolean | null
          faixa_alunos: string | null
          nec: boolean
          oportunidade_mapeada: boolean | null
          patrocinado_bett: boolean | null
          pertence_rede: boolean | null
          plano_acao_ia: string | null
          pontuacao_comercial: number | null
          pontuacao_saude: number | null
          pontuacao_total: number | null
          potencial: string | null
          potencial_crescimento: string | null
          provincia: string | null
          receita_liquida_atual: number | null
          sinal_risco: string | null
          temperatura_relacionamento: string | null
          tipo_carteira: string | null
          validacao_pendente: boolean
          versao_registro: number
        }
        Insert: {
          abertura_ftd?: boolean | null
          ativacao_sm_direto?: number | null
          atualizado_em?: string
          atualizado_por?: string | null
          classe_matriz?: string | null
          classificacao?: string | null
          confissao?: string | null
          conta_estrategica?: boolean | null
          criado_em?: string
          criado_por?: string | null
          escola_id: string
          estande_bett?: boolean | null
          estrategia?: string | null
          experiencia_ecos?: boolean | null
          faixa_alunos?: string | null
          nec?: boolean
          oportunidade_mapeada?: boolean | null
          patrocinado_bett?: boolean | null
          pertence_rede?: boolean | null
          plano_acao_ia?: string | null
          pontuacao_comercial?: number | null
          pontuacao_saude?: number | null
          pontuacao_total?: number | null
          potencial?: string | null
          potencial_crescimento?: string | null
          provincia?: string | null
          receita_liquida_atual?: number | null
          sinal_risco?: string | null
          temperatura_relacionamento?: string | null
          tipo_carteira?: string | null
          validacao_pendente?: boolean
          versao_registro?: number
        }
        Update: {
          abertura_ftd?: boolean | null
          ativacao_sm_direto?: number | null
          atualizado_em?: string
          atualizado_por?: string | null
          classe_matriz?: string | null
          classificacao?: string | null
          confissao?: string | null
          conta_estrategica?: boolean | null
          criado_em?: string
          criado_por?: string | null
          escola_id?: string
          estande_bett?: boolean | null
          estrategia?: string | null
          experiencia_ecos?: boolean | null
          faixa_alunos?: string | null
          nec?: boolean
          oportunidade_mapeada?: boolean | null
          patrocinado_bett?: boolean | null
          pertence_rede?: boolean | null
          plano_acao_ia?: string | null
          pontuacao_comercial?: number | null
          pontuacao_saude?: number | null
          pontuacao_total?: number | null
          potencial?: string | null
          potencial_crescimento?: string | null
          provincia?: string | null
          receita_liquida_atual?: number | null
          sinal_risco?: string | null
          temperatura_relacionamento?: string | null
          tipo_carteira?: string | null
          validacao_pendente?: boolean
          versao_registro?: number
        }
        Relationships: [
          {
            foreignKeyName: "chave_estrangeira_perfis_comerciais_escolas_atualizado_por"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "perfis_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_perfis_comerciais_escolas_atualizado_por"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_perfis_comerciais_escolas_atualizado_por"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_perfis_comerciais_escolas_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "perfis_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_perfis_comerciais_escolas_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_perfis_comerciais_escolas_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_perfis_comerciais_escolas_escola_id"
            columns: ["escola_id"]
            isOneToOne: true
            referencedRelation: "escolas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_perfis_comerciais_escolas_escola_id"
            columns: ["escola_id"]
            isOneToOne: true
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["escola_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_perfis_comerciais_escolas_escola_id"
            columns: ["escola_id"]
            isOneToOne: true
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["escola_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_perfis_comerciais_escolas_escola_id"
            columns: ["escola_id"]
            isOneToOne: true
            referencedRelation: "v_fila_aprovacoes"
            referencedColumns: ["escola_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_perfis_comerciais_escolas_escola_id"
            columns: ["escola_id"]
            isOneToOne: true
            referencedRelation: "v_visao_360_escolas"
            referencedColumns: ["id"]
          },
        ]
      }
      perfis_usuarios: {
        Row: {
          arquivado_comercial_em: string | null
          ativo: boolean
          atualizado_em: string
          atualizado_por: string | null
          cargo: string | null
          codigo_papel_acesso: string | null
          criado_em: string
          criado_por: string | null
          diretor_id: string | null
          email_corporativo: string
          gerente_id: string | null
          id: string
          matricula_funcional: string | null
          nome_completo: string
          situacao_comercial: string | null
          telefone: string | null
          territorio_comercial_id: string | null
          url_avatar: string | null
          versao_registro: number
        }
        Insert: {
          arquivado_comercial_em?: string | null
          ativo?: boolean
          atualizado_em?: string
          atualizado_por?: string | null
          cargo?: string | null
          codigo_papel_acesso?: string | null
          criado_em?: string
          criado_por?: string | null
          diretor_id?: string | null
          email_corporativo: string
          gerente_id?: string | null
          id: string
          matricula_funcional?: string | null
          nome_completo: string
          situacao_comercial?: string | null
          telefone?: string | null
          territorio_comercial_id?: string | null
          url_avatar?: string | null
          versao_registro?: number
        }
        Update: {
          arquivado_comercial_em?: string | null
          ativo?: boolean
          atualizado_em?: string
          atualizado_por?: string | null
          cargo?: string | null
          codigo_papel_acesso?: string | null
          criado_em?: string
          criado_por?: string | null
          diretor_id?: string | null
          email_corporativo?: string
          gerente_id?: string | null
          id?: string
          matricula_funcional?: string | null
          nome_completo?: string
          situacao_comercial?: string | null
          telefone?: string | null
          territorio_comercial_id?: string | null
          url_avatar?: string | null
          versao_registro?: number
        }
        Relationships: [
          {
            foreignKeyName: "chave_estrangeira_perfis_usuarios_atualizado_por"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "perfis_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_perfis_usuarios_atualizado_por"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_perfis_usuarios_atualizado_por"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_perfis_usuarios_codigo_papel_acesso"
            columns: ["codigo_papel_acesso"]
            isOneToOne: false
            referencedRelation: "papeis_acesso"
            referencedColumns: ["codigo"]
          },
          {
            foreignKeyName: "chave_estrangeira_perfis_usuarios_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "perfis_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_perfis_usuarios_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_perfis_usuarios_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_perfis_usuarios_diretor_id"
            columns: ["diretor_id"]
            isOneToOne: false
            referencedRelation: "perfis_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_perfis_usuarios_diretor_id"
            columns: ["diretor_id"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_perfis_usuarios_diretor_id"
            columns: ["diretor_id"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_perfis_usuarios_gerente_id"
            columns: ["gerente_id"]
            isOneToOne: false
            referencedRelation: "perfis_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_perfis_usuarios_gerente_id"
            columns: ["gerente_id"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_perfis_usuarios_gerente_id"
            columns: ["gerente_id"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_perfis_usuarios_territorio_comercial_id"
            columns: ["territorio_comercial_id"]
            isOneToOne: false
            referencedRelation: "territorios_comerciais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_perfis_usuarios_territorio_comercial_id"
            columns: ["territorio_comercial_id"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["territorio_comercial_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_perfis_usuarios_territorio_comercial_id"
            columns: ["territorio_comercial_id"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["territorio_comercial_id"]
          },
        ]
      }
      perguntas_mover: {
        Row: {
          categoria: string
          codigo: string
          criado_em: string
          id: string
          obrigatorio: boolean
          ordem_exibicao: number
          tamanho_maximo: number
          texto_pergunta: string
          versao_questionario_id: string
        }
        Insert: {
          categoria: string
          codigo: string
          criado_em?: string
          id?: string
          obrigatorio?: boolean
          ordem_exibicao: number
          tamanho_maximo?: number
          texto_pergunta: string
          versao_questionario_id: string
        }
        Update: {
          categoria?: string
          codigo?: string
          criado_em?: string
          id?: string
          obrigatorio?: boolean
          ordem_exibicao?: number
          tamanho_maximo?: number
          texto_pergunta?: string
          versao_questionario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chave_estrangeira_perguntas_mover_versao_questionario_id"
            columns: ["versao_questionario_id"]
            isOneToOne: false
            referencedRelation: "versoes_questionarios_mover"
            referencedColumns: ["id"]
          },
        ]
      }
      produtos: {
        Row: {
          arquivado_em: string | null
          atualizado_em: string
          atualizado_por: string | null
          categoria: string
          codigo: string
          criado_em: string
          criado_por: string | null
          descricao: string | null
          id: string
          linha_produto: string | null
          nome: string
          situacao: string
          subcategoria: string | null
          versao_registro: number
        }
        Insert: {
          arquivado_em?: string | null
          atualizado_em?: string
          atualizado_por?: string | null
          categoria: string
          codigo: string
          criado_em?: string
          criado_por?: string | null
          descricao?: string | null
          id?: string
          linha_produto?: string | null
          nome: string
          situacao?: string
          subcategoria?: string | null
          versao_registro?: number
        }
        Update: {
          arquivado_em?: string | null
          atualizado_em?: string
          atualizado_por?: string | null
          categoria?: string
          codigo?: string
          criado_em?: string
          criado_por?: string | null
          descricao?: string | null
          id?: string
          linha_produto?: string | null
          nome?: string
          situacao?: string
          subcategoria?: string | null
          versao_registro?: number
        }
        Relationships: [
          {
            foreignKeyName: "chave_estrangeira_produtos_atualizado_por"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "perfis_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_produtos_atualizado_por"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_produtos_atualizado_por"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_produtos_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "perfis_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_produtos_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_produtos_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["consultor_id"]
          },
        ]
      }
      produtos_series_simulacoes: {
        Row: {
          copiado_de_id: string | null
          id: string
          origem_desconto: string
          produto_id: string
          serie_simulacao_id: string
          taxa_desconto_base: number
          tipo_produto: string
        }
        Insert: {
          copiado_de_id?: string | null
          id?: string
          origem_desconto?: string
          produto_id: string
          serie_simulacao_id: string
          taxa_desconto_base?: number
          tipo_produto: string
        }
        Update: {
          copiado_de_id?: string | null
          id?: string
          origem_desconto?: string
          produto_id?: string
          serie_simulacao_id?: string
          taxa_desconto_base?: number
          tipo_produto?: string
        }
        Relationships: [
          {
            foreignKeyName: "chave_estrangeira_produtos_series_simulacoes_copiado_de_id"
            columns: ["copiado_de_id"]
            isOneToOne: false
            referencedRelation: "produtos_series_simulacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_produtos_series_simulacoes_produto_id"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_produtos_series_simulacoes_produto_id"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "v_produtos_oportunidades"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_produtos_series_simulacoes_serie_simulacao_id"
            columns: ["serie_simulacao_id"]
            isOneToOne: false
            referencedRelation: "series_ensino_simulacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      propostas: {
        Row: {
          atualizado_em: string
          atualizado_por: string | null
          condicoes_pagamento: string | null
          conteudo_publico: Json
          copiado_de_id: string | null
          criado_em: string
          criado_por: string | null
          dados_cliente_geracao: Json
          id: string
          observacoes: string | null
          oportunidade_id: string
          revisao_simulacao_id: string | null
          situacao: string
          termos_pagamento: string | null
          titulo: string
          token_publico: string
          valido_ate: string | null
          valor_total: number
          versao: number
          versao_registro: number
        }
        Insert: {
          atualizado_em?: string
          atualizado_por?: string | null
          condicoes_pagamento?: string | null
          conteudo_publico?: Json
          copiado_de_id?: string | null
          criado_em?: string
          criado_por?: string | null
          dados_cliente_geracao?: Json
          id?: string
          observacoes?: string | null
          oportunidade_id: string
          revisao_simulacao_id?: string | null
          situacao?: string
          termos_pagamento?: string | null
          titulo: string
          token_publico?: string
          valido_ate?: string | null
          valor_total?: number
          versao: number
          versao_registro?: number
        }
        Update: {
          atualizado_em?: string
          atualizado_por?: string | null
          condicoes_pagamento?: string | null
          conteudo_publico?: Json
          copiado_de_id?: string | null
          criado_em?: string
          criado_por?: string | null
          dados_cliente_geracao?: Json
          id?: string
          observacoes?: string | null
          oportunidade_id?: string
          revisao_simulacao_id?: string | null
          situacao?: string
          termos_pagamento?: string | null
          titulo?: string
          token_publico?: string
          valido_ate?: string | null
          valor_total?: number
          versao?: number
          versao_registro?: number
        }
        Relationships: [
          {
            foreignKeyName: "chave_estrangeira_propostas_atualizado_por"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "perfis_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_propostas_atualizado_por"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_propostas_atualizado_por"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_propostas_copiado_de_id"
            columns: ["copiado_de_id"]
            isOneToOne: false
            referencedRelation: "propostas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_propostas_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "perfis_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_propostas_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_propostas_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_propostas_oportunidade_id"
            columns: ["oportunidade_id"]
            isOneToOne: false
            referencedRelation: "oportunidades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_propostas_oportunidade_id"
            columns: ["oportunidade_id"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_propostas_oportunidade_id"
            columns: ["oportunidade_id"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_propostas_oportunidade_id"
            columns: ["oportunidade_id"]
            isOneToOne: false
            referencedRelation: "v_fila_aprovacoes"
            referencedColumns: ["oportunidade_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_propostas_revisao_simulacao_id"
            columns: ["revisao_simulacao_id"]
            isOneToOne: false
            referencedRelation: "revisoes_simulacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_propostas_revisao_simulacao_id"
            columns: ["revisao_simulacao_id"]
            isOneToOne: false
            referencedRelation: "v_fila_aprovacoes"
            referencedColumns: ["revisao_simulacao_id"]
          },
        ]
      }
      redes_ensino: {
        Row: {
          arquivado_em: string | null
          atualizado_em: string
          atualizado_por: string | null
          codigo: string
          codigo_municipio: string | null
          complemento: string | null
          congregacao: string | null
          criado_em: string
          criado_por: string | null
          descricao: string | null
          id: string
          mesorregiao: string | null
          microrregiao: string | null
          nome: string
          observacoes: string | null
          situacao: string
          tipo_rede: string
          versao_registro: number
        }
        Insert: {
          arquivado_em?: string | null
          atualizado_em?: string
          atualizado_por?: string | null
          codigo: string
          codigo_municipio?: string | null
          complemento?: string | null
          congregacao?: string | null
          criado_em?: string
          criado_por?: string | null
          descricao?: string | null
          id?: string
          mesorregiao?: string | null
          microrregiao?: string | null
          nome: string
          observacoes?: string | null
          situacao?: string
          tipo_rede: string
          versao_registro?: number
        }
        Update: {
          arquivado_em?: string | null
          atualizado_em?: string
          atualizado_por?: string | null
          codigo?: string
          codigo_municipio?: string | null
          complemento?: string | null
          congregacao?: string | null
          criado_em?: string
          criado_por?: string | null
          descricao?: string | null
          id?: string
          mesorregiao?: string | null
          microrregiao?: string | null
          nome?: string
          observacoes?: string | null
          situacao?: string
          tipo_rede?: string
          versao_registro?: number
        }
        Relationships: [
          {
            foreignKeyName: "chave_estrangeira_redes_ensino_atualizado_por"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "perfis_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_redes_ensino_atualizado_por"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_redes_ensino_atualizado_por"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_redes_ensino_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "perfis_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_redes_ensino_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_redes_ensino_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["consultor_id"]
          },
        ]
      }
      regioes_comerciais: {
        Row: {
          atualizado_em: string
          criado_em: string
          id: string
          nome: string
        }
        Insert: {
          atualizado_em?: string
          criado_em?: string
          id?: string
          nome: string
        }
        Update: {
          atualizado_em?: string
          criado_em?: string
          id?: string
          nome?: string
        }
        Relationships: []
      }
      regras_transicao_etapas: {
        Row: {
          confirmacao_necessaria: boolean
          criado_em: string
          criado_por: string | null
          etapa_destino_id: string
          etapa_origem_id: string
          exige_aprovacao_completa: boolean
          exige_matriz_core: boolean
          exige_simulacao: boolean
          funil_comercial_id: string
          id: string
          somente_proxima_etapa: boolean
        }
        Insert: {
          confirmacao_necessaria?: boolean
          criado_em?: string
          criado_por?: string | null
          etapa_destino_id: string
          etapa_origem_id: string
          exige_aprovacao_completa?: boolean
          exige_matriz_core?: boolean
          exige_simulacao?: boolean
          funil_comercial_id: string
          id?: string
          somente_proxima_etapa?: boolean
        }
        Update: {
          confirmacao_necessaria?: boolean
          criado_em?: string
          criado_por?: string | null
          etapa_destino_id?: string
          etapa_origem_id?: string
          exige_aprovacao_completa?: boolean
          exige_matriz_core?: boolean
          exige_simulacao?: boolean
          funil_comercial_id?: string
          id?: string
          somente_proxima_etapa?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "chave_estrangeira_regras_transicao_etapas_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "perfis_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_regras_transicao_etapas_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_regras_transicao_etapas_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_regras_transicao_etapas_etapa_destino__0898d0"
            columns: ["etapa_destino_id", "funil_comercial_id"]
            isOneToOne: false
            referencedRelation: "etapas_funis"
            referencedColumns: ["id", "funil_comercial_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_regras_transicao_etapas_etapa_origem_i_7ddad2"
            columns: ["etapa_origem_id", "funil_comercial_id"]
            isOneToOne: false
            referencedRelation: "etapas_funis"
            referencedColumns: ["id", "funil_comercial_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_regras_transicao_etapas_funil_comercial_id"
            columns: ["funil_comercial_id"]
            isOneToOne: false
            referencedRelation: "funis_comerciais"
            referencedColumns: ["id"]
          },
        ]
      }
      respostas_mover: {
        Row: {
          atualizado_em: string
          atualizado_por: string | null
          copiado_de_id: string | null
          criado_em: string
          criado_por: string | null
          id: string
          oportunidade_id: string
          pergunta_id: string
          texto_resposta: string
          versao_registro: number
          versao_resposta: number
        }
        Insert: {
          atualizado_em?: string
          atualizado_por?: string | null
          copiado_de_id?: string | null
          criado_em?: string
          criado_por?: string | null
          id?: string
          oportunidade_id: string
          pergunta_id: string
          texto_resposta: string
          versao_registro?: number
          versao_resposta?: number
        }
        Update: {
          atualizado_em?: string
          atualizado_por?: string | null
          copiado_de_id?: string | null
          criado_em?: string
          criado_por?: string | null
          id?: string
          oportunidade_id?: string
          pergunta_id?: string
          texto_resposta?: string
          versao_registro?: number
          versao_resposta?: number
        }
        Relationships: [
          {
            foreignKeyName: "chave_estrangeira_respostas_mover_atualizado_por"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "perfis_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_respostas_mover_atualizado_por"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_respostas_mover_atualizado_por"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_respostas_mover_copiado_de_id"
            columns: ["copiado_de_id"]
            isOneToOne: false
            referencedRelation: "respostas_mover"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_respostas_mover_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "perfis_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_respostas_mover_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_respostas_mover_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_respostas_mover_oportunidade_id"
            columns: ["oportunidade_id"]
            isOneToOne: false
            referencedRelation: "oportunidades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_respostas_mover_oportunidade_id"
            columns: ["oportunidade_id"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_respostas_mover_oportunidade_id"
            columns: ["oportunidade_id"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_respostas_mover_oportunidade_id"
            columns: ["oportunidade_id"]
            isOneToOne: false
            referencedRelation: "v_fila_aprovacoes"
            referencedColumns: ["oportunidade_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_respostas_mover_pergunta_id"
            columns: ["pergunta_id"]
            isOneToOne: false
            referencedRelation: "perguntas_mover"
            referencedColumns: ["id"]
          },
        ]
      }
      resultados_anuais_simulacoes: {
        Row: {
          ano_contrato: number
          bonificacao: number
          contribuicao: number
          custo_ecommerce: number
          custo_grafico: number
          data_pagamento_patrocinio: string | null
          descontos: number
          despesas_gerais_administrativas: number
          ebitda: number
          frete: number
          impostos: number
          margem: number
          patrocinio: number
          perdas: number
          receita_bruta: number
          receita_ecommerce: number
          receita_liquida: number
          receita_negociada: number
          revisao_simulacao_id: string
          taxa_desconto_frete: number
        }
        Insert: {
          ano_contrato: number
          bonificacao?: number
          contribuicao?: number
          custo_ecommerce?: number
          custo_grafico?: number
          data_pagamento_patrocinio?: string | null
          descontos?: number
          despesas_gerais_administrativas?: number
          ebitda?: number
          frete?: number
          impostos?: number
          margem?: number
          patrocinio?: number
          perdas?: number
          receita_bruta?: number
          receita_ecommerce?: number
          receita_liquida?: number
          receita_negociada?: number
          revisao_simulacao_id: string
          taxa_desconto_frete?: number
        }
        Update: {
          ano_contrato?: number
          bonificacao?: number
          contribuicao?: number
          custo_ecommerce?: number
          custo_grafico?: number
          data_pagamento_patrocinio?: string | null
          descontos?: number
          despesas_gerais_administrativas?: number
          ebitda?: number
          frete?: number
          impostos?: number
          margem?: number
          patrocinio?: number
          perdas?: number
          receita_bruta?: number
          receita_ecommerce?: number
          receita_liquida?: number
          receita_negociada?: number
          revisao_simulacao_id?: string
          taxa_desconto_frete?: number
        }
        Relationships: [
          {
            foreignKeyName: "chave_estrangeira_resultados_anuais_simulacoes_revisao_s_b8ab24"
            columns: ["revisao_simulacao_id"]
            isOneToOne: false
            referencedRelation: "revisoes_simulacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_resultados_anuais_simulacoes_revisao_s_b8ab24"
            columns: ["revisao_simulacao_id"]
            isOneToOne: false
            referencedRelation: "v_fila_aprovacoes"
            referencedColumns: ["revisao_simulacao_id"]
          },
        ]
      }
      revisoes_simulacoes: {
        Row: {
          anos_contrato: number
          aprovacao_necessaria: boolean
          codigo_papel_necessario: string | null
          concorrente: string | null
          contribuicao: number
          copiado_de_id: string | null
          criado_em: string
          criado_por: string | null
          dados_entrada: Json
          dados_resultado: Json
          desconto_ponderado: number
          escola_id: string
          id: string
          janela_saida: string | null
          margem: number
          modelo_venda: string
          numero_revisao: number
          observacoes: string | null
          parametros_aplicados: Json
          quantidade_parcelas: number
          receita_bruta: number
          receita_liquida: number
          receita_negociada: number
          simulacao_id: string
          situacao_auditoria: string
          situacao_politica: string | null
          tipo_negociacao: string | null
          versao_parametros_id: string
        }
        Insert: {
          anos_contrato: number
          aprovacao_necessaria?: boolean
          codigo_papel_necessario?: string | null
          concorrente?: string | null
          contribuicao?: number
          copiado_de_id?: string | null
          criado_em?: string
          criado_por?: string | null
          dados_entrada: Json
          dados_resultado: Json
          desconto_ponderado?: number
          escola_id: string
          id?: string
          janela_saida?: string | null
          margem?: number
          modelo_venda: string
          numero_revisao: number
          observacoes?: string | null
          parametros_aplicados: Json
          quantidade_parcelas: number
          receita_bruta?: number
          receita_liquida?: number
          receita_negociada?: number
          simulacao_id: string
          situacao_auditoria?: string
          situacao_politica?: string | null
          tipo_negociacao?: string | null
          versao_parametros_id: string
        }
        Update: {
          anos_contrato?: number
          aprovacao_necessaria?: boolean
          codigo_papel_necessario?: string | null
          concorrente?: string | null
          contribuicao?: number
          copiado_de_id?: string | null
          criado_em?: string
          criado_por?: string | null
          dados_entrada?: Json
          dados_resultado?: Json
          desconto_ponderado?: number
          escola_id?: string
          id?: string
          janela_saida?: string | null
          margem?: number
          modelo_venda?: string
          numero_revisao?: number
          observacoes?: string | null
          parametros_aplicados?: Json
          quantidade_parcelas?: number
          receita_bruta?: number
          receita_liquida?: number
          receita_negociada?: number
          simulacao_id?: string
          situacao_auditoria?: string
          situacao_politica?: string | null
          tipo_negociacao?: string | null
          versao_parametros_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chave_estrangeira_revisoes_simulacoes_codigo_papel_necessario"
            columns: ["codigo_papel_necessario"]
            isOneToOne: false
            referencedRelation: "papeis_acesso"
            referencedColumns: ["codigo"]
          },
          {
            foreignKeyName: "chave_estrangeira_revisoes_simulacoes_copiado_de_id"
            columns: ["copiado_de_id"]
            isOneToOne: false
            referencedRelation: "revisoes_simulacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_revisoes_simulacoes_copiado_de_id"
            columns: ["copiado_de_id"]
            isOneToOne: false
            referencedRelation: "v_fila_aprovacoes"
            referencedColumns: ["revisao_simulacao_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_revisoes_simulacoes_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "perfis_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_revisoes_simulacoes_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_revisoes_simulacoes_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_revisoes_simulacoes_escola_id"
            columns: ["escola_id"]
            isOneToOne: false
            referencedRelation: "escolas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_revisoes_simulacoes_escola_id"
            columns: ["escola_id"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["escola_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_revisoes_simulacoes_escola_id"
            columns: ["escola_id"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["escola_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_revisoes_simulacoes_escola_id"
            columns: ["escola_id"]
            isOneToOne: false
            referencedRelation: "v_fila_aprovacoes"
            referencedColumns: ["escola_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_revisoes_simulacoes_escola_id"
            columns: ["escola_id"]
            isOneToOne: false
            referencedRelation: "v_visao_360_escolas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_revisoes_simulacoes_simulacao_id"
            columns: ["simulacao_id"]
            isOneToOne: false
            referencedRelation: "simulacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_revisoes_simulacoes_simulacao_id"
            columns: ["simulacao_id"]
            isOneToOne: false
            referencedRelation: "v_fila_aprovacoes"
            referencedColumns: ["simulacao_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_revisoes_simulacoes_versao_parametros_id"
            columns: ["versao_parametros_id"]
            isOneToOne: false
            referencedRelation: "versoes_parametros_comerciais"
            referencedColumns: ["id"]
          },
        ]
      }
      segmentos_elegiveis_produtos: {
        Row: {
          criado_em: string
          criado_por: string | null
          produto_id: string
          segmento_ensino_id: string
        }
        Insert: {
          criado_em?: string
          criado_por?: string | null
          produto_id: string
          segmento_ensino_id: string
        }
        Update: {
          criado_em?: string
          criado_por?: string | null
          produto_id?: string
          segmento_ensino_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chave_estrangeira_segmentos_elegiveis_produtos_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "perfis_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_segmentos_elegiveis_produtos_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_segmentos_elegiveis_produtos_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_segmentos_elegiveis_produtos_produto_id"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_segmentos_elegiveis_produtos_produto_id"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "v_produtos_oportunidades"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_segmentos_elegiveis_produtos_segmento__44107f"
            columns: ["segmento_ensino_id"]
            isOneToOne: false
            referencedRelation: "segmentos_ensino"
            referencedColumns: ["id"]
          },
        ]
      }
      segmentos_ensino: {
        Row: {
          codigo: string
          id: string
          nome: string
          ordem_exibicao: number
          situacao: string
        }
        Insert: {
          codigo: string
          id?: string
          nome: string
          ordem_exibicao: number
          situacao?: string
        }
        Update: {
          codigo?: string
          id?: string
          nome?: string
          ordem_exibicao?: number
          situacao?: string
        }
        Relationships: []
      }
      series_ensino_simulacoes: {
        Row: {
          copiado_de_id: string | null
          id: string
          ordem_exibicao: number
          quantidade_alunos: number
          quantidade_disciplinas: number
          revisao_simulacao_id: string
          segmento_ensino_id: string
          serie: string
        }
        Insert: {
          copiado_de_id?: string | null
          id?: string
          ordem_exibicao: number
          quantidade_alunos: number
          quantidade_disciplinas?: number
          revisao_simulacao_id: string
          segmento_ensino_id: string
          serie: string
        }
        Update: {
          copiado_de_id?: string | null
          id?: string
          ordem_exibicao?: number
          quantidade_alunos?: number
          quantidade_disciplinas?: number
          revisao_simulacao_id?: string
          segmento_ensino_id?: string
          serie?: string
        }
        Relationships: [
          {
            foreignKeyName: "chave_estrangeira_series_ensino_simulacoes_copiado_de_id"
            columns: ["copiado_de_id"]
            isOneToOne: false
            referencedRelation: "series_ensino_simulacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_series_ensino_simulacoes_revisao_simulacao_id"
            columns: ["revisao_simulacao_id"]
            isOneToOne: false
            referencedRelation: "revisoes_simulacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_series_ensino_simulacoes_revisao_simulacao_id"
            columns: ["revisao_simulacao_id"]
            isOneToOne: false
            referencedRelation: "v_fila_aprovacoes"
            referencedColumns: ["revisao_simulacao_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_series_ensino_simulacoes_segmento_ensino_id"
            columns: ["segmento_ensino_id"]
            isOneToOne: false
            referencedRelation: "segmentos_ensino"
            referencedColumns: ["id"]
          },
        ]
      }
      simulacoes: {
        Row: {
          arquivado_em: string | null
          atualizado_em: string
          atualizado_por: string | null
          copiado_de_id: string | null
          criado_em: string
          criado_por: string | null
          id: string
          nome: string
          oportunidade_id: string
          revisao_atual: number
          situacao: string
          versao_registro: number
        }
        Insert: {
          arquivado_em?: string | null
          atualizado_em?: string
          atualizado_por?: string | null
          copiado_de_id?: string | null
          criado_em?: string
          criado_por?: string | null
          id?: string
          nome: string
          oportunidade_id: string
          revisao_atual?: number
          situacao?: string
          versao_registro?: number
        }
        Update: {
          arquivado_em?: string | null
          atualizado_em?: string
          atualizado_por?: string | null
          copiado_de_id?: string | null
          criado_em?: string
          criado_por?: string | null
          id?: string
          nome?: string
          oportunidade_id?: string
          revisao_atual?: number
          situacao?: string
          versao_registro?: number
        }
        Relationships: [
          {
            foreignKeyName: "chave_estrangeira_simulacoes_atualizado_por"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "perfis_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_simulacoes_atualizado_por"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_simulacoes_atualizado_por"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_simulacoes_copiado_de_id"
            columns: ["copiado_de_id"]
            isOneToOne: false
            referencedRelation: "simulacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_simulacoes_copiado_de_id"
            columns: ["copiado_de_id"]
            isOneToOne: false
            referencedRelation: "v_fila_aprovacoes"
            referencedColumns: ["simulacao_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_simulacoes_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "perfis_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_simulacoes_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_simulacoes_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_simulacoes_oportunidade_id"
            columns: ["oportunidade_id"]
            isOneToOne: false
            referencedRelation: "oportunidades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_simulacoes_oportunidade_id"
            columns: ["oportunidade_id"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_simulacoes_oportunidade_id"
            columns: ["oportunidade_id"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_simulacoes_oportunidade_id"
            columns: ["oportunidade_id"]
            isOneToOne: false
            referencedRelation: "v_fila_aprovacoes"
            referencedColumns: ["oportunidade_id"]
          },
        ]
      }
      solicitacoes_aprovacao: {
        Row: {
          atualizado_em: string
          atualizado_por: string | null
          codigo_papel_necessario: string
          codigo_papel_solicitante: string
          copiado_de_id: string | null
          criado_em: string
          decidido_em: string | null
          decidido_por: string | null
          id: string
          justificativa: string
          oportunidade_id: string
          revisao_simulacao_id: string
          situacao: string
          solicitado_por: string | null
          versao_registro: number
        }
        Insert: {
          atualizado_em?: string
          atualizado_por?: string | null
          codigo_papel_necessario: string
          codigo_papel_solicitante: string
          copiado_de_id?: string | null
          criado_em?: string
          decidido_em?: string | null
          decidido_por?: string | null
          id?: string
          justificativa: string
          oportunidade_id: string
          revisao_simulacao_id: string
          situacao?: string
          solicitado_por?: string | null
          versao_registro?: number
        }
        Update: {
          atualizado_em?: string
          atualizado_por?: string | null
          codigo_papel_necessario?: string
          codigo_papel_solicitante?: string
          copiado_de_id?: string | null
          criado_em?: string
          decidido_em?: string | null
          decidido_por?: string | null
          id?: string
          justificativa?: string
          oportunidade_id?: string
          revisao_simulacao_id?: string
          situacao?: string
          solicitado_por?: string | null
          versao_registro?: number
        }
        Relationships: [
          {
            foreignKeyName: "chave_estrangeira_solicitacoes_aprovacao_atualizado_por"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "perfis_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_solicitacoes_aprovacao_atualizado_por"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_solicitacoes_aprovacao_atualizado_por"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_solicitacoes_aprovacao_codigo_papel_ne_8d3aaa"
            columns: ["codigo_papel_necessario"]
            isOneToOne: false
            referencedRelation: "papeis_acesso"
            referencedColumns: ["codigo"]
          },
          {
            foreignKeyName: "chave_estrangeira_solicitacoes_aprovacao_codigo_papel_so_464ead"
            columns: ["codigo_papel_solicitante"]
            isOneToOne: false
            referencedRelation: "papeis_acesso"
            referencedColumns: ["codigo"]
          },
          {
            foreignKeyName: "chave_estrangeira_solicitacoes_aprovacao_copiado_de_id"
            columns: ["copiado_de_id"]
            isOneToOne: false
            referencedRelation: "solicitacoes_aprovacao"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_solicitacoes_aprovacao_copiado_de_id"
            columns: ["copiado_de_id"]
            isOneToOne: false
            referencedRelation: "v_fila_aprovacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_solicitacoes_aprovacao_decidido_por"
            columns: ["decidido_por"]
            isOneToOne: false
            referencedRelation: "perfis_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_solicitacoes_aprovacao_decidido_por"
            columns: ["decidido_por"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_solicitacoes_aprovacao_decidido_por"
            columns: ["decidido_por"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_solicitacoes_aprovacao_oportunidade_id"
            columns: ["oportunidade_id"]
            isOneToOne: false
            referencedRelation: "oportunidades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_solicitacoes_aprovacao_oportunidade_id"
            columns: ["oportunidade_id"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_solicitacoes_aprovacao_oportunidade_id"
            columns: ["oportunidade_id"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_solicitacoes_aprovacao_oportunidade_id"
            columns: ["oportunidade_id"]
            isOneToOne: false
            referencedRelation: "v_fila_aprovacoes"
            referencedColumns: ["oportunidade_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_solicitacoes_aprovacao_revisao_simulacao_id"
            columns: ["revisao_simulacao_id"]
            isOneToOne: false
            referencedRelation: "revisoes_simulacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_solicitacoes_aprovacao_revisao_simulacao_id"
            columns: ["revisao_simulacao_id"]
            isOneToOne: false
            referencedRelation: "v_fila_aprovacoes"
            referencedColumns: ["revisao_simulacao_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_solicitacoes_aprovacao_solicitado_por"
            columns: ["solicitado_por"]
            isOneToOne: false
            referencedRelation: "perfis_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_solicitacoes_aprovacao_solicitado_por"
            columns: ["solicitado_por"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_solicitacoes_aprovacao_solicitado_por"
            columns: ["solicitado_por"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["consultor_id"]
          },
        ]
      }
      territorios_comerciais: {
        Row: {
          atualizado_em: string
          atualizado_por: string | null
          codigo: string
          criado_em: string
          criado_por: string | null
          id: string
          nome: string
          regiao_comercial_id: string
          versao_registro: number
          vertical_negocio_id: string
        }
        Insert: {
          atualizado_em?: string
          atualizado_por?: string | null
          codigo: string
          criado_em?: string
          criado_por?: string | null
          id?: string
          nome: string
          regiao_comercial_id: string
          versao_registro?: number
          vertical_negocio_id: string
        }
        Update: {
          atualizado_em?: string
          atualizado_por?: string | null
          codigo?: string
          criado_em?: string
          criado_por?: string | null
          id?: string
          nome?: string
          regiao_comercial_id?: string
          versao_registro?: number
          vertical_negocio_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chave_estrangeira_territorios_comerciais_atualizado_por"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "perfis_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_territorios_comerciais_atualizado_por"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_territorios_comerciais_atualizado_por"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_territorios_comerciais_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "perfis_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_territorios_comerciais_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_territorios_comerciais_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_territorios_comerciais_regiao_comercial_id"
            columns: ["regiao_comercial_id"]
            isOneToOne: false
            referencedRelation: "regioes_comerciais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_territorios_comerciais_vertical_negocio_id"
            columns: ["vertical_negocio_id"]
            isOneToOne: false
            referencedRelation: "verticais_negocio"
            referencedColumns: ["id"]
          },
        ]
      }
      versoes_matriz_core: {
        Row: {
          atual: boolean
          copiado_de_id: string | null
          criado_em: string
          criado_por: string | null
          id: string
          oportunidade_id: string
          origem: string
          revisao_simulacao_origem_id: string | null
          versao: number
        }
        Insert: {
          atual?: boolean
          copiado_de_id?: string | null
          criado_em?: string
          criado_por?: string | null
          id?: string
          oportunidade_id: string
          origem: string
          revisao_simulacao_origem_id?: string | null
          versao: number
        }
        Update: {
          atual?: boolean
          copiado_de_id?: string | null
          criado_em?: string
          criado_por?: string | null
          id?: string
          oportunidade_id?: string
          origem?: string
          revisao_simulacao_origem_id?: string | null
          versao?: number
        }
        Relationships: [
          {
            foreignKeyName: "chave_estrangeira_versoes_matriz_core_copiado_de_id"
            columns: ["copiado_de_id"]
            isOneToOne: false
            referencedRelation: "v_produtos_oportunidades"
            referencedColumns: ["versao_matriz_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_versoes_matriz_core_copiado_de_id"
            columns: ["copiado_de_id"]
            isOneToOne: false
            referencedRelation: "versoes_matriz_core"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_versoes_matriz_core_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "perfis_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_versoes_matriz_core_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_versoes_matriz_core_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_versoes_matriz_core_oportunidade_id"
            columns: ["oportunidade_id"]
            isOneToOne: false
            referencedRelation: "oportunidades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_versoes_matriz_core_oportunidade_id"
            columns: ["oportunidade_id"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_versoes_matriz_core_oportunidade_id"
            columns: ["oportunidade_id"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_versoes_matriz_core_oportunidade_id"
            columns: ["oportunidade_id"]
            isOneToOne: false
            referencedRelation: "v_fila_aprovacoes"
            referencedColumns: ["oportunidade_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_versoes_matriz_core_revisao_simulacao__63cf88"
            columns: ["revisao_simulacao_origem_id"]
            isOneToOne: false
            referencedRelation: "revisoes_simulacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_versoes_matriz_core_revisao_simulacao__63cf88"
            columns: ["revisao_simulacao_origem_id"]
            isOneToOne: false
            referencedRelation: "v_fila_aprovacoes"
            referencedColumns: ["revisao_simulacao_id"]
          },
        ]
      }
      versoes_parametros_comerciais: {
        Row: {
          ano_campanha: number
          criado_em: string
          criado_por: string | null
          encerrado_em: string | null
          id: string
          inicio_vigencia: string
          margem_atencao: number
          margem_minima: number
          parametros_aplicados: Json
          taxa_despesas_gerais_administrativas: number
          taxa_ecommerce_padrao: number
          taxa_frete_base: number
          taxa_impostos: number
          taxa_perdas: number
          versao: number
        }
        Insert: {
          ano_campanha: number
          criado_em?: string
          criado_por?: string | null
          encerrado_em?: string | null
          id?: string
          inicio_vigencia?: string
          margem_atencao: number
          margem_minima: number
          parametros_aplicados?: Json
          taxa_despesas_gerais_administrativas: number
          taxa_ecommerce_padrao: number
          taxa_frete_base: number
          taxa_impostos: number
          taxa_perdas: number
          versao: number
        }
        Update: {
          ano_campanha?: number
          criado_em?: string
          criado_por?: string | null
          encerrado_em?: string | null
          id?: string
          inicio_vigencia?: string
          margem_atencao?: number
          margem_minima?: number
          parametros_aplicados?: Json
          taxa_despesas_gerais_administrativas?: number
          taxa_ecommerce_padrao?: number
          taxa_frete_base?: number
          taxa_impostos?: number
          taxa_perdas?: number
          versao?: number
        }
        Relationships: [
          {
            foreignKeyName: "chave_estrangeira_versoes_parametros_comerciais_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "perfis_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_versoes_parametros_comerciais_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_versoes_parametros_comerciais_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["consultor_id"]
          },
        ]
      }
      versoes_questionarios_mover: {
        Row: {
          criado_em: string
          criado_por: string | null
          encerrado_em: string | null
          id: string
          inicio_vigencia: string
          nome: string
          versao: number
        }
        Insert: {
          criado_em?: string
          criado_por?: string | null
          encerrado_em?: string | null
          id?: string
          inicio_vigencia?: string
          nome: string
          versao: number
        }
        Update: {
          criado_em?: string
          criado_por?: string | null
          encerrado_em?: string | null
          id?: string
          inicio_vigencia?: string
          nome?: string
          versao?: number
        }
        Relationships: [
          {
            foreignKeyName: "chave_estrangeira_versoes_questionarios_mover_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "perfis_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_versoes_questionarios_mover_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_versoes_questionarios_mover_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["consultor_id"]
          },
        ]
      }
      verticais_negocio: {
        Row: {
          atualizado_em: string
          criado_em: string
          id: string
          vertical: string
        }
        Insert: {
          atualizado_em?: string
          criado_em?: string
          id?: string
          vertical: string
        }
        Update: {
          atualizado_em?: string
          criado_em?: string
          id?: string
          vertical?: string
        }
        Relationships: []
      }
      vinculos_comerciais_escolas: {
        Row: {
          consultor_id: string
          criado_em: string
          criado_por: string | null
          escola_id: string
          fim_vigencia: string | null
          id: string
          inicio_vigencia: string
          motivo: string | null
          origem: string
          territorio_comercial_id: string
        }
        Insert: {
          consultor_id: string
          criado_em?: string
          criado_por?: string | null
          escola_id: string
          fim_vigencia?: string | null
          id?: string
          inicio_vigencia?: string
          motivo?: string | null
          origem?: string
          territorio_comercial_id: string
        }
        Update: {
          consultor_id?: string
          criado_em?: string
          criado_por?: string | null
          escola_id?: string
          fim_vigencia?: string | null
          id?: string
          inicio_vigencia?: string
          motivo?: string | null
          origem?: string
          territorio_comercial_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chave_estrangeira_vinculos_comerciais_escolas_consultor_id"
            columns: ["consultor_id"]
            isOneToOne: false
            referencedRelation: "perfis_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_vinculos_comerciais_escolas_consultor_id"
            columns: ["consultor_id"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_vinculos_comerciais_escolas_consultor_id"
            columns: ["consultor_id"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_vinculos_comerciais_escolas_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "perfis_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_vinculos_comerciais_escolas_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_vinculos_comerciais_escolas_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_vinculos_comerciais_escolas_escola_id"
            columns: ["escola_id"]
            isOneToOne: false
            referencedRelation: "escolas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_vinculos_comerciais_escolas_escola_id"
            columns: ["escola_id"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["escola_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_vinculos_comerciais_escolas_escola_id"
            columns: ["escola_id"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["escola_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_vinculos_comerciais_escolas_escola_id"
            columns: ["escola_id"]
            isOneToOne: false
            referencedRelation: "v_fila_aprovacoes"
            referencedColumns: ["escola_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_vinculos_comerciais_escolas_escola_id"
            columns: ["escola_id"]
            isOneToOne: false
            referencedRelation: "v_visao_360_escolas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_vinculos_comerciais_escolas_territorio_e02c7e"
            columns: ["territorio_comercial_id"]
            isOneToOne: false
            referencedRelation: "territorios_comerciais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_vinculos_comerciais_escolas_territorio_e02c7e"
            columns: ["territorio_comercial_id"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["territorio_comercial_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_vinculos_comerciais_escolas_territorio_e02c7e"
            columns: ["territorio_comercial_id"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["territorio_comercial_id"]
          },
        ]
      }
      vinculos_oportunidades_contatos: {
        Row: {
          contato_id: string
          copiado_de_id: string | null
          criado_em: string
          criado_por: string | null
          id: string
          oportunidade_id: string
          papel_participacao: string | null
          principal: boolean
        }
        Insert: {
          contato_id: string
          copiado_de_id?: string | null
          criado_em?: string
          criado_por?: string | null
          id?: string
          oportunidade_id: string
          papel_participacao?: string | null
          principal?: boolean
        }
        Update: {
          contato_id?: string
          copiado_de_id?: string | null
          criado_em?: string
          criado_por?: string | null
          id?: string
          oportunidade_id?: string
          papel_participacao?: string | null
          principal?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "chave_estrangeira_vinculos_oportunidades_contatos_contato_id"
            columns: ["contato_id"]
            isOneToOne: false
            referencedRelation: "contatos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_vinculos_oportunidades_contatos_copiado_de_id"
            columns: ["copiado_de_id"]
            isOneToOne: false
            referencedRelation: "vinculos_oportunidades_contatos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_vinculos_oportunidades_contatos_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "perfis_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_vinculos_oportunidades_contatos_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_vinculos_oportunidades_contatos_criado_por"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_vinculos_oportunidades_contatos_oportu_7e5619"
            columns: ["oportunidade_id"]
            isOneToOne: false
            referencedRelation: "oportunidades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_vinculos_oportunidades_contatos_oportu_7e5619"
            columns: ["oportunidade_id"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_vinculos_oportunidades_contatos_oportu_7e5619"
            columns: ["oportunidade_id"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_vinculos_oportunidades_contatos_oportu_7e5619"
            columns: ["oportunidade_id"]
            isOneToOne: false
            referencedRelation: "v_fila_aprovacoes"
            referencedColumns: ["oportunidade_id"]
          },
        ]
      }
    }
    Views: {
      v_cartoes_funil: {
        Row: {
          atualizado_em: string | null
          cnpj: string | null
          codigo_escola: string | null
          codigo_etapa: string | null
          codigo_funil: string | null
          codigo_rede: string | null
          codigo_territorio: string | null
          consultor_id: string | null
          convertido_em: string | null
          cor_etapa: string | null
          criado_em: string | null
          descricao: string | null
          email_consultor: string | null
          escola_id: string | null
          fechado_em: string | null
          id: string | null
          nome_consultor: string | null
          nome_escola: string | null
          nome_etapa: string | null
          nome_funil: string | null
          nome_rede: string | null
          nome_territorio: string | null
          numero: string | null
          oportunidade_origem_id: string | null
          ordem_etapa: number | null
          previsao_fechamento_em: string | null
          probabilidade: number | null
          proxima_reuniao_em: string | null
          rede_ensino_id: string | null
          site: string | null
          territorio_comercial_id: string | null
          tipo_oportunidade: string | null
          titulo: string | null
          valor: number | null
        }
        Relationships: [
          {
            foreignKeyName: "chave_estrangeira_oportunidades_oportunidade_origem_id"
            columns: ["oportunidade_origem_id"]
            isOneToOne: false
            referencedRelation: "oportunidades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_oportunidades_oportunidade_origem_id"
            columns: ["oportunidade_origem_id"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_oportunidades_oportunidade_origem_id"
            columns: ["oportunidade_origem_id"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_oportunidades_oportunidade_origem_id"
            columns: ["oportunidade_origem_id"]
            isOneToOne: false
            referencedRelation: "v_fila_aprovacoes"
            referencedColumns: ["oportunidade_id"]
          },
        ]
      }
      v_detalhes_oportunidades: {
        Row: {
          atualizado_em: string | null
          cnpj: string | null
          codigo_escola: string | null
          codigo_etapa: string | null
          codigo_funil: string | null
          codigo_rede: string | null
          codigo_territorio: string | null
          consultor_id: string | null
          contexto: Json | null
          convertido_em: string | null
          cor_etapa: string | null
          criado_em: string | null
          descricao: string | null
          email_consultor: string | null
          escola_id: string | null
          fechado_em: string | null
          id: string | null
          nome_consultor: string | null
          nome_escola: string | null
          nome_etapa: string | null
          nome_funil: string | null
          nome_rede: string | null
          nome_territorio: string | null
          numero: string | null
          oportunidade_origem_id: string | null
          ordem_etapa: number | null
          previsao_fechamento_em: string | null
          probabilidade: number | null
          produtos_core: Json | null
          proxima_reuniao_em: string | null
          quantidade_propostas: number | null
          quantidade_simulacoes: number | null
          rede_ensino_id: string | null
          respostas_mover: Json | null
          site: string | null
          territorio_comercial_id: string | null
          tipo_oportunidade: string | null
          titulo: string | null
          valor: number | null
        }
        Relationships: [
          {
            foreignKeyName: "chave_estrangeira_oportunidades_oportunidade_origem_id"
            columns: ["oportunidade_origem_id"]
            isOneToOne: false
            referencedRelation: "oportunidades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_oportunidades_oportunidade_origem_id"
            columns: ["oportunidade_origem_id"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_oportunidades_oportunidade_origem_id"
            columns: ["oportunidade_origem_id"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_oportunidades_oportunidade_origem_id"
            columns: ["oportunidade_origem_id"]
            isOneToOne: false
            referencedRelation: "v_fila_aprovacoes"
            referencedColumns: ["oportunidade_id"]
          },
        ]
      }
      v_fila_aprovacoes: {
        Row: {
          codigo_papel_necessario: string | null
          codigo_papel_solicitante: string | null
          criado_em: string | null
          decidido_em: string | null
          decidido_por: string | null
          desconto_ponderado: number | null
          escola_id: string | null
          id: string | null
          justificativa: string | null
          margem: number | null
          nome_decisor: string | null
          nome_escola: string | null
          nome_simulacao: string | null
          nome_solicitante: string | null
          numero_oportunidade: string | null
          numero_revisao: number | null
          oportunidade_id: string | null
          receita_negociada: number | null
          revisao_simulacao_id: string | null
          simulacao_id: string | null
          situacao: string | null
          situacao_politica: string | null
          solicitado_por: string | null
          titulo_oportunidade: string | null
        }
        Relationships: [
          {
            foreignKeyName: "chave_estrangeira_solicitacoes_aprovacao_codigo_papel_ne_8d3aaa"
            columns: ["codigo_papel_necessario"]
            isOneToOne: false
            referencedRelation: "papeis_acesso"
            referencedColumns: ["codigo"]
          },
          {
            foreignKeyName: "chave_estrangeira_solicitacoes_aprovacao_codigo_papel_so_464ead"
            columns: ["codigo_papel_solicitante"]
            isOneToOne: false
            referencedRelation: "papeis_acesso"
            referencedColumns: ["codigo"]
          },
          {
            foreignKeyName: "chave_estrangeira_solicitacoes_aprovacao_decidido_por"
            columns: ["decidido_por"]
            isOneToOne: false
            referencedRelation: "perfis_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_solicitacoes_aprovacao_decidido_por"
            columns: ["decidido_por"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_solicitacoes_aprovacao_decidido_por"
            columns: ["decidido_por"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_solicitacoes_aprovacao_solicitado_por"
            columns: ["solicitado_por"]
            isOneToOne: false
            referencedRelation: "perfis_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_solicitacoes_aprovacao_solicitado_por"
            columns: ["solicitado_por"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["consultor_id"]
          },
          {
            foreignKeyName: "chave_estrangeira_solicitacoes_aprovacao_solicitado_por"
            columns: ["solicitado_por"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["consultor_id"]
          },
        ]
      }
      v_produtos_oportunidades: {
        Row: {
          codigo_produto: string | null
          codigo_segmento: string | null
          condicoes_anuais: Json | null
          linha_core_id: string | null
          nome_produto: string | null
          nome_segmento: string | null
          oportunidade_id: string | null
          origem: string | null
          produto_id: string | null
          quantidade_alunos: number | null
          quantidade_disciplinas: number | null
          serie: string | null
          versao: number | null
          versao_matriz_id: string | null
        }
        Relationships: [
          {
            foreignKeyName: "chave_estrangeira_versoes_matriz_core_oportunidade_id"
            columns: ["oportunidade_id"]
            isOneToOne: false
            referencedRelation: "oportunidades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_versoes_matriz_core_oportunidade_id"
            columns: ["oportunidade_id"]
            isOneToOne: false
            referencedRelation: "v_cartoes_funil"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_versoes_matriz_core_oportunidade_id"
            columns: ["oportunidade_id"]
            isOneToOne: false
            referencedRelation: "v_detalhes_oportunidades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chave_estrangeira_versoes_matriz_core_oportunidade_id"
            columns: ["oportunidade_id"]
            isOneToOne: false
            referencedRelation: "v_fila_aprovacoes"
            referencedColumns: ["oportunidade_id"]
          },
        ]
      }
      v_visao_360_escolas: {
        Row: {
          atualizado_em: string | null
          cnpj: string | null
          codigo_escola: string | null
          codigo_mec: string | null
          codigo_sic: string | null
          contatos: Json | null
          criado_em: string | null
          endereco_principal: Json | null
          id: string | null
          matriculas: Json | null
          nome_escola: string | null
          nome_fantasia: string | null
          organizacao: Json | null
          perfil_comercial: Json | null
          porte: string | null
          quantidade_oportunidades: number | null
          razao_social: string | null
          segmento: string | null
          site: string | null
          situacao_cadastro: string | null
          vinculo_comercial: Json | null
        }
        Relationships: []
      }
    }
    Functions: {
      atualizar_situacao_proposta: {
        Args: { p_proposal_id: string; p_reason?: string; p_status: string }
        Returns: {
          atualizado_em: string
          atualizado_por: string | null
          condicoes_pagamento: string | null
          conteudo_publico: Json
          copiado_de_id: string | null
          criado_em: string
          criado_por: string | null
          dados_cliente_geracao: Json
          id: string
          observacoes: string | null
          oportunidade_id: string
          revisao_simulacao_id: string | null
          situacao: string
          termos_pagamento: string | null
          titulo: string
          token_publico: string
          valido_ate: string | null
          valor_total: number
          versao: number
          versao_registro: number
        }
        SetofOptions: {
          from: "*"
          to: "propostas"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      comentar_aprovacao: {
        Args: {
          p_approval_request_id: string
          p_author_role_code?: string
          p_comment: string
        }
        Returns: {
          codigo_papel_autor: string | null
          criado_em: string
          id: string
          perfil_autor_id: string | null
          solicitacao_aprovacao_id: string
          texto_evento: string | null
          tipo_evento: string
        }
        SetofOptions: {
          from: "*"
          to: "historico_aprovacoes"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      converter_prospeccao_para_base: {
        Args: { p_source_opportunity_id: string }
        Returns: {
          arquivado_em: string | null
          atualizado_em: string
          atualizado_por: string | null
          consultor_responsavel_id: string
          convertido_em: string | null
          copiado_de_id: string | null
          criado_em: string
          criado_por: string | null
          descricao: string | null
          escola_id: string
          etapa_funil_id: string
          fechado_em: string | null
          funil_comercial_id: string
          id: string
          numero: string
          oportunidade_origem_id: string | null
          previsao_fechamento_em: string | null
          probabilidade: number
          proxima_reuniao_em: string | null
          tipo_oportunidade: string
          titulo: string
          valor: number
          versao_registro: number
        }
        SetofOptions: {
          from: "*"
          to: "oportunidades"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      decidir_aprovacao: {
        Args: {
          p_approval_request_id: string
          p_comment?: string
          p_decision: string
        }
        Returns: {
          atualizado_em: string
          atualizado_por: string | null
          codigo_papel_necessario: string
          codigo_papel_solicitante: string
          copiado_de_id: string | null
          criado_em: string
          decidido_em: string | null
          decidido_por: string | null
          id: string
          justificativa: string
          oportunidade_id: string
          revisao_simulacao_id: string
          situacao: string
          solicitado_por: string | null
          versao_registro: number
        }
        SetofOptions: {
          from: "*"
          to: "solicitacoes_aprovacao"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      definir_vinculo_comercial_escola: {
        Args: {
          p_consultor_id: string
          p_escola_id: string
          p_motivo?: string
          p_territorio_comercial_id: string
        }
        Returns: {
          consultor_id: string
          criado_em: string
          criado_por: string | null
          escola_id: string
          fim_vigencia: string | null
          id: string
          inicio_vigencia: string
          motivo: string | null
          origem: string
          territorio_comercial_id: string
        }
        SetofOptions: {
          from: "*"
          to: "vinculos_comerciais_escolas"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      gerar_versao_proposta: {
        Args: {
          p_observations?: string
          p_opportunity_id: string
          p_payment_conditions?: string
          p_payment_terms?: string
          p_public_content?: Json
          p_simulation_revision_id: string
          p_title: string
          p_valid_until?: string
        }
        Returns: {
          atualizado_em: string
          atualizado_por: string | null
          condicoes_pagamento: string | null
          conteudo_publico: Json
          copiado_de_id: string | null
          criado_em: string
          criado_por: string | null
          dados_cliente_geracao: Json
          id: string
          observacoes: string | null
          oportunidade_id: string
          revisao_simulacao_id: string | null
          situacao: string
          termos_pagamento: string | null
          titulo: string
          token_publico: string
          valido_ate: string | null
          valor_total: number
          versao: number
          versao_registro: number
        }
        SetofOptions: {
          from: "*"
          to: "propostas"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      obter_consultor_atual_id: { Args: never; Returns: string }
      obter_proposta_publica: {
        Args: { p_public_token: string }
        Returns: Json
      }
      perfil_usuario_ativo: { Args: never; Returns: boolean }
      pode_acessar_escola: {
        Args: { target_school_id: string }
        Returns: boolean
      }
      pode_acessar_oportunidade: {
        Args: { target_opportunity_id: string }
        Returns: boolean
      }
      pode_gerenciar_dados_mestres: { Args: never; Returns: boolean }
      possui_papel_acesso: {
        Args: { required_roles: string[] }
        Returns: boolean
      }
      publicar_parametros_comerciais: {
        Args: { p_parameters: Json }
        Returns: {
          ano_campanha: number
          criado_em: string
          criado_por: string | null
          encerrado_em: string | null
          id: string
          inicio_vigencia: string
          margem_atencao: number
          margem_minima: number
          parametros_aplicados: Json
          taxa_despesas_gerais_administrativas: number
          taxa_ecommerce_padrao: number
          taxa_frete_base: number
          taxa_impostos: number
          taxa_perdas: number
          versao: number
        }
        SetofOptions: {
          from: "*"
          to: "versoes_parametros_comerciais"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      salvar_cadastro_escola: { Args: { p_cadastro: Json }; Returns: Json }
      salvar_revisao_simulacao: {
        Args: {
          p_input: Json
          p_name: string
          p_opportunity_id: string
          p_parameter_version_id?: string
          p_result: Json
          p_simulation_id: string
        }
        Returns: {
          anos_contrato: number
          aprovacao_necessaria: boolean
          codigo_papel_necessario: string | null
          concorrente: string | null
          contribuicao: number
          copiado_de_id: string | null
          criado_em: string
          criado_por: string | null
          dados_entrada: Json
          dados_resultado: Json
          desconto_ponderado: number
          escola_id: string
          id: string
          janela_saida: string | null
          margem: number
          modelo_venda: string
          numero_revisao: number
          observacoes: string | null
          parametros_aplicados: Json
          quantidade_parcelas: number
          receita_bruta: number
          receita_liquida: number
          receita_negociada: number
          simulacao_id: string
          situacao_auditoria: string
          situacao_politica: string | null
          tipo_negociacao: string | null
          versao_parametros_id: string
        }
        SetofOptions: {
          from: "*"
          to: "revisoes_simulacoes"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      salvar_versao_matriz_core: {
        Args: { p_opportunity_id: string; p_rows: Json; p_source?: string }
        Returns: {
          atual: boolean
          copiado_de_id: string | null
          criado_em: string
          criado_por: string | null
          id: string
          oportunidade_id: string
          origem: string
          revisao_simulacao_origem_id: string | null
          versao: number
        }
        SetofOptions: {
          from: "*"
          to: "versoes_matriz_core"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      solicitar_aprovacao: {
        Args: {
          p_justification: string
          p_requested_role_code?: string
          p_simulation_revision_id: string
        }
        Returns: {
          atualizado_em: string
          atualizado_por: string | null
          codigo_papel_necessario: string
          codigo_papel_solicitante: string
          copiado_de_id: string | null
          criado_em: string
          decidido_em: string | null
          decidido_por: string | null
          id: string
          justificativa: string
          oportunidade_id: string
          revisao_simulacao_id: string
          situacao: string
          solicitado_por: string | null
          versao_registro: number
        }
        SetofOptions: {
          from: "*"
          to: "solicitacoes_aprovacao"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      transicionar_oportunidade: {
        Args: {
          p_mover_answers?: Json
          p_opportunity_id: string
          p_reason?: string
          p_to_stage_code: string
        }
        Returns: {
          arquivado_em: string | null
          atualizado_em: string
          atualizado_por: string | null
          consultor_responsavel_id: string
          convertido_em: string | null
          copiado_de_id: string | null
          criado_em: string
          criado_por: string | null
          descricao: string | null
          escola_id: string
          etapa_funil_id: string
          fechado_em: string | null
          funil_comercial_id: string
          id: string
          numero: string
          oportunidade_origem_id: string | null
          previsao_fechamento_em: string | null
          probabilidade: number
          proxima_reuniao_em: string | null
          tipo_oportunidade: string
          titulo: string
          valor: number
          versao_registro: number
        }
        SetofOptions: {
          from: "*"
          to: "oportunidades"
          isOneToOne: true
          isSetofReturn: false
        }
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const
