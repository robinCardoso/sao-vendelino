-- Migration: Create notification triggers for key events
-- This migration adds automatic notification creation for:
-- 1. New transactions requiring approval
-- 2. Transaction approvals/rejections
-- 3. New transfer requests
-- 4. Transfer approvals/rejections

-- Function to create a notification
CREATE OR REPLACE FUNCTION api.create_notification(
  p_user_id UUID,
  p_tipo TEXT,
  p_titulo TEXT,
  p_mensagem TEXT,
  p_link TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = api, public, pg_temp
AS $$
BEGIN
  INSERT INTO api.notificacoes (
    user_id,
    tipo,
    titulo,
    mensagem,
    link,
    lida,
    excluido
  ) VALUES (
    p_user_id,
    p_tipo,
    p_titulo,
    p_mensagem,
    p_link,
    false,
    false
  );
END;
$$;

-- Trigger function for new transactions requiring approval
CREATE OR REPLACE FUNCTION api.notify_new_transaction()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_tesoureiros UUID[];
BEGIN
  -- Only notify for pending transactions
  IF NEW.status = 'pendente' THEN
    -- Get all tesoureiros
    SELECT ARRAY(
      SELECT id 
      FROM api.user_profiles 
      WHERE tipo_usuario = 'tesoureiro' AND ativo = true
    ) INTO v_tesoureiros;
    
    -- Create notification for each tesoureiro
    IF array_length(v_tesoureiros, 1) > 0 THEN
      FOR i IN array_lower(v_tesoureiros, 1)..array_upper(v_tesoureiros, 1) LOOP
        PERFORM api.create_notification(
          v_tesoureiros[i],
          'transacao',
          'Nova transação pendente',
          'Uma nova transação precisa de aprovação: ' || COALESCE(NEW.descricao, 'Sem descrição'),
          '/transacoes/' || NEW.id
        );
      END LOOP;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Trigger for new transactions
DROP TRIGGER IF EXISTS trigger_notify_new_transaction ON api.transacoes;
CREATE TRIGGER trigger_notify_new_transaction
  AFTER INSERT ON api.transacoes
  FOR EACH ROW
  EXECUTE FUNCTION api.notify_new_transaction();

-- Trigger function for transaction status changes
CREATE OR REPLACE FUNCTION api.notify_transaction_status_change()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  -- Only notify if status changed
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    -- Notify the creator of the transaction
    PERFORM api.create_notification(
      NEW.created_by,
      'transacao',
      CASE 
        WHEN NEW.status = 'aprovado' THEN 'Transação aprovada'
        WHEN NEW.status = 'rejeitado' THEN 'Transação rejeitada'
        ELSE 'Status da transação atualizado'
      END,
      CASE 
        WHEN NEW.status = 'aprovado' THEN 'Sua transação foi aprovada: ' || COALESCE(NEW.descricao, 'Sem descrição')
        WHEN NEW.status = 'rejeitado' THEN 'Sua transação foi rejeitada: ' || COALESCE(NEW.descricao, 'Sem descrição')
        ELSE 'O status da sua transação foi atualizado para: ' || NEW.status
      END,
      '/transacoes/' || NEW.id
    );
  END IF;
  
  RETURN NEW;
END;
$$;

-- Trigger for transaction status changes
DROP TRIGGER IF EXISTS trigger_notify_transaction_status_change ON api.transacoes;
CREATE TRIGGER trigger_notify_transaction_status_change
  AFTER UPDATE ON api.transacoes
  FOR EACH ROW
  WHEN (OLD.status IS DISTINCT FROM NEW.status)
  EXECUTE FUNCTION api.notify_transaction_status_change();

-- Trigger function for new transfer requests
CREATE OR REPLACE FUNCTION api.notify_new_transfer()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_tesoureiros UUID[];
BEGIN
  -- Only notify for pending transfers
  IF NEW.status = 'pendente' THEN
    -- Get all tesoureiros
    SELECT ARRAY(
      SELECT id 
      FROM api.user_profiles 
      WHERE tipo_usuario = 'tesoureiro' AND ativo = true
    ) INTO v_tesoureiros;
    
    -- Create notification for each tesoureiro
    IF array_length(v_tesoureiros, 1) > 0 THEN
      FOR i IN array_lower(v_tesoureiros, 1)..array_upper(v_tesoureiros, 1) LOOP
        PERFORM api.create_notification(
          v_tesoureiros[i],
          'transferencia',
          'Nova transferência pendente',
          'Uma nova transferência precisa de aprovação: ' || COALESCE(NEW.descricao, 'Sem descrição'),
          '/transferencias/' || NEW.id
        );
      END LOOP;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Trigger for new transfers
DROP TRIGGER IF EXISTS trigger_notify_new_transfer ON api.transferencias;
CREATE TRIGGER trigger_notify_new_transfer
  AFTER INSERT ON api.transferencias
  FOR EACH ROW
  EXECUTE FUNCTION api.notify_new_transfer();

-- Trigger function for transfer status changes
CREATE OR REPLACE FUNCTION api.notify_transfer_status_change()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  -- Only notify if status changed
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    -- Notify the creator of the transfer
    PERFORM api.create_notification(
      NEW.created_by,
      'transferencia',
      CASE 
        WHEN NEW.status = 'aprovado' THEN 'Transferência aprovada'
        WHEN NEW.status = 'rejeitado' THEN 'Transferência rejeitada'
        ELSE 'Status da transferência atualizado'
      END,
      CASE 
        WHEN NEW.status = 'aprovado' THEN 'Sua transferência foi aprovada: ' || COALESCE(NEW.descricao, 'Sem descrição')
        WHEN NEW.status = 'rejeitado' THEN 'Sua transferência foi rejeitada: ' || COALESCE(NEW.descricao, 'Sem descrição')
        ELSE 'O status da sua transferência foi atualizado para: ' || NEW.status
      END,
      '/transferencias/' || NEW.id
    );
  END IF;
  
  RETURN NEW;
END;
$$;

-- Trigger for transfer status changes
DROP TRIGGER IF EXISTS trigger_notify_transfer_status_change ON api.transferencias;
CREATE TRIGGER trigger_notify_transfer_status_change
  AFTER UPDATE ON api.transferencias
  FOR EACH ROW
  WHEN (OLD.status IS DISTINCT FROM NEW.status)
  EXECUTE FUNCTION api.notify_transfer_status_change();

-- Grant necessary permissions
GRANT EXECUTE ON FUNCTION api.create_notification(UUID, TEXT, TEXT, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION api.notify_new_transaction() TO authenticated;
GRANT EXECUTE ON FUNCTION api.notify_transaction_status_change() TO authenticated;
GRANT EXECUTE ON FUNCTION api.notify_new_transfer() TO authenticated;
GRANT EXECUTE ON FUNCTION api.notify_transfer_status_change() TO authenticated;