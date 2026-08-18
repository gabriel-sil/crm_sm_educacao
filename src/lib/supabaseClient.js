import { createClient } from '@supabase/supabase-js'

// 1. Busca a URL e a Chave Pública das variáveis de ambiente (.env.local)
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

// 2. Inicializa o cliente do Supabase
export const supabase = createClient(supabaseUrl, supabaseAnonKey)