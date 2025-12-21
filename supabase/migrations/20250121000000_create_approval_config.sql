-- Migration: Create approval configuration settings
-- This migration adds support for configurable approval workflows

-- Create approval configuration table
CREATE TABLE IF NOT EXISTS api.approval_config (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID REFERENCES auth.users(id), -- For multi-tenant support in future
  require_approval BOOLEAN DEFAULT true,
  auto_mark_paid_on_approval BOOLEAN DEFAULT false,
  allow_direct_payment BOOLEAN DEFAULT true,
  default_status public.status_enum DEFAULT 'pendente',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add configuration reference to user_profiles
ALTER TABLE api.user_profiles 
ADD COLUMN IF NOT EXISTS approval_config_id UUID REFERENCES api.approval_config(id);

-- Create function to get organization approval config
CREATE OR REPLACE FUNCTION api.get_org_approval_config()
RETURNS SETOF api.approval_config
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = api, public, pg_temp
AS $$
DECLARE
  v_config RECORD;
BEGIN
  -- For now, we'll use a single global config
  -- In the future, this could be per-organization
  SELECT * INTO v_config FROM api.approval_config LIMIT 1;
  
  -- If no config exists, create a default one
  IF NOT FOUND THEN
    INSERT INTO api.approval_config (
      require_approval,
      auto_mark_paid_on_approval,
      allow_direct_payment,
      default_status
    ) VALUES (
      true,  -- Require approval by default
      false, -- Don't auto-mark as paid
      true,  -- Allow direct payment
      'pendente'
    )
    RETURNING * INTO v_config;
  END IF;
  
  RETURN NEXT v_config;
END;
$$;

-- Create function to update approval configuration
CREATE OR REPLACE FUNCTION api.update_approval_config(
  p_require_approval BOOLEAN,
  p_auto_mark_paid BOOLEAN,
  p_allow_direct_payment BOOLEAN
)
RETURNS SETOF api.approval_config
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = api, public, pg_temp
AS $$
DECLARE
  v_config api.approval_config;
BEGIN
  -- Update existing config or create new one
  INSERT INTO api.approval_config (
    require_approval,
    auto_mark_paid_on_approval,
    allow_direct_payment,
    default_status
  ) VALUES (
    p_require_approval,
    p_auto_mark_paid,
    p_allow_direct_payment,
    'pendente'
  )
  ON CONFLICT (id) DO UPDATE SET
    require_approval = EXCLUDED.require_approval,
    auto_mark_paid_on_approval = EXCLUDED.auto_mark_paid_on_approval,
    allow_direct_payment = EXCLUDED.allow_direct_payment,
    updated_at = NOW()
  RETURNING * INTO v_config;
  
  RETURN NEXT v_config;
END;
$$;

-- Update create transaction RPC to respect approval configuration
CREATE OR REPLACE FUNCTION api.create_transacao(
  conta_id UUID,
  tipo public.transacao_tipo,
  valor DECIMAL(15, 2),
  descricao TEXT DEFAULT NULL,
  categoria TEXT DEFAULT NULL,
  data_transacao DATE DEFAULT CURRENT_DATE,
  data_vencimento DATE DEFAULT CURRENT_DATE,
  transferencia_id UUID DEFAULT NULL,
  evento_id UUID DEFAULT NULL,
  parcela_numero INTEGER DEFAULT NULL,
  parcela_total INTEGER DEFAULT NULL,
  transacao_pai_id UUID DEFAULT NULL,
  valor_original DECIMAL(15, 2) DEFAULT NULL
)
RETURNS api.transacoes
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = api, public, pg_temp
AS $$
DECLARE
  v_transacao api.transacoes;
  v_config RECORD;
  v_status public.status_enum;
  v_user_id UUID;
BEGIN
  -- Get current user
  SELECT auth.uid() INTO v_user_id;
  
  -- Get approval configuration
  SELECT * INTO v_config FROM api.get_org_approval_config();
  
  -- Determine initial status based on configuration
  IF v_config.require_approval THEN
    v_status := 'pendente';
  ELSE
    v_status := 'aprovado';
  END IF;
  
  -- Insert transaction with determined status
  INSERT INTO api.transacoes (
    conta_id,
    tipo,
    valor,
    descricao,
    categoria,
    data_transacao,
    data_vencimento,
    transferencia_id,
    evento_id,
    status,
    created_by,
    parcela_numero,
    parcela_total,
    transacao_pai_id,
    valor_original
  ) VALUES (
    conta_id,
    tipo,
    valor,
    descricao,
    categoria,
    data_transacao,
    data_vencimento,
    transferencia_id,
    evento_id,
    v_status,
    v_user_id,
    parcela_numero,
    parcela_total,
    transacao_pai_id,
    valor_original
  )
  RETURNING * INTO v_transacao;
  
  -- If auto-mark as paid is enabled and this is an approved transaction, mark as paid
  IF v_config.auto_mark_paid_on_approval AND v_status = 'aprovado' THEN
    -- Call the payment marking function with today's date
    PERFORM api.marcar_transacao_paga(v_transacao.id, CURRENT_DATE, false);
    
    -- Refresh the transaction record
    SELECT * INTO v_transacao FROM api.transacoes WHERE id = v_transacao.id;
  END IF;
  
  RETURN v_transacao;
END;
$$;

-- Grant necessary permissions
GRANT SELECT, INSERT, UPDATE ON api.approval_config TO authenticated;
GRANT EXECUTE ON FUNCTION api.get_org_approval_config() TO authenticated;
GRANT EXECUTE ON FUNCTION api.update_approval_config(BOOLEAN, BOOLEAN, BOOLEAN) TO authenticated;