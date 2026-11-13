-- EXPERIMENTO LOCAL. Não aplicar remotamente ou utilizar como auditoria de produção.
-- Depende de recursos_fazenda_somente_leitura.sql e auth.uid().
BEGIN;
CREATE SCHEMA IF NOT EXISTS agrotech_auditoria_experimento;
REVOKE ALL ON SCHEMA agrotech_auditoria_experimento FROM PUBLIC, anon, authenticated;
CREATE TABLE agrotech_auditoria_experimento.eventos_recursos (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  tenant_id uuid NOT NULL,
  ator_id uuid NOT NULL,
  recurso text NOT NULL,
  acao text NOT NULL CHECK (acao IN ('INSERT', 'UPDATE', 'DELETE')),
  anterior boolean,
  atual boolean,
  ocorrido_em timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON agrotech_auditoria_experimento.eventos_recursos FROM PUBLIC, anon, authenticated;
CREATE FUNCTION agrotech_auditoria_experimento.registrar_recurso()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, public, auth, agrotech_auditoria_experimento AS $$
DECLARE ator uuid;
BEGIN
  ator := auth.uid();
  IF ator IS NULL THEN RAISE EXCEPTION 'ATOR_OBRIGATORIO'; END IF;
  IF TG_OP = 'UPDATE' AND (OLD.tenant_id IS DISTINCT FROM NEW.tenant_id OR OLD.recurso IS DISTINCT FROM NEW.recurso) THEN
    RAISE EXCEPTION 'IDENTIDADE_IMUTAVEL';
  END IF;
  IF TG_OP = 'UPDATE' AND OLD.habilitado IS NOT DISTINCT FROM NEW.habilitado THEN RETURN NEW; END IF;
  INSERT INTO agrotech_auditoria_experimento.eventos_recursos (tenant_id, ator_id, recurso, acao, anterior, atual)
  VALUES (CASE WHEN TG_OP = 'DELETE' THEN OLD.tenant_id ELSE NEW.tenant_id END, ator,
          CASE WHEN TG_OP = 'DELETE' THEN OLD.recurso ELSE NEW.recurso END, TG_OP,
          CASE WHEN TG_OP = 'INSERT' THEN NULL ELSE OLD.habilitado END,
          CASE WHEN TG_OP = 'DELETE' THEN NULL ELSE NEW.habilitado END);
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION agrotech_auditoria_experimento.registrar_recurso() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER recursos_auditoria_experimental
AFTER INSERT OR UPDATE OR DELETE ON public.agrotech_recursos_fazenda_experimento
FOR EACH ROW EXECUTE FUNCTION agrotech_auditoria_experimento.registrar_recurso();
COMMIT;
