-- EXPERIMENTO LOCAL: NÃO aplicar remotamente; não é migração de produção.
-- Esquema fiscal mínimo não homologado. Não concede execução a papéis de navegador.
BEGIN;
CREATE SCHEMA IF NOT EXISTS agrotech_fiscal_experimento;
REVOKE ALL ON SCHEMA agrotech_fiscal_experimento FROM PUBLIC, anon, authenticated;
CREATE TABLE agrotech_fiscal_experimento.requisicoes (
  tenant_id uuid NOT NULL REFERENCES public.agrotech_tenants(id),
  chave uuid NOT NULL,
  ator_id uuid NOT NULL REFERENCES auth.users(id),
  dados jsonb NOT NULL,
  lancamento_id uuid REFERENCES public.agrotech_lcdpr_lancamentos(id),
  PRIMARY KEY (tenant_id, chave)
);
CREATE TABLE agrotech_fiscal_experimento.auditoria (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  tenant_id uuid NOT NULL,
  ator_id uuid NOT NULL,
  lancamento_id uuid NOT NULL,
  acao text NOT NULL CHECK (acao = 'CRIAR'),
  ocorrido_em timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON ALL TABLES IN SCHEMA agrotech_fiscal_experimento FROM PUBLIC, anon, authenticated;
CREATE FUNCTION agrotech_fiscal_experimento.criar_lancamento(
  p_tenant uuid, p_chave uuid, p_data date, p_descricao text, p_tipo text, p_valor bigint
) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, public, auth, agrotech_fiscal_experimento AS $$
DECLARE
  ator uuid := auth.uid();
  dados_normalizados jsonb;
  existente agrotech_fiscal_experimento.requisicoes%ROWTYPE;
  novo_id uuid;
BEGIN
  IF ator IS NULL OR p_tenant IS NULL OR p_chave IS NULL OR p_data IS NULL OR NOT isfinite(p_data) OR p_descricao IS NULL
    OR length(btrim(p_descricao)) NOT BETWEEN 1 AND 500 OR p_tipo IS NULL OR p_tipo NOT IN ('receita','despesa')
    OR p_valor IS NULL OR p_valor NOT BETWEEN 1 AND 9007199254740991 THEN
    RAISE EXCEPTION 'REQUISICAO_INVALIDA';
  END IF;
  -- Trava o vínculo para que revogações concorrentes não sejam ignoradas durante a transação.
  PERFORM 1 FROM public.agrotech_tenant_members m
    WHERE m.tenant_id=p_tenant AND m.user_id=ator AND m.papel IN ('proprietario','gestor') FOR SHARE;
  IF NOT FOUND THEN RAISE EXCEPTION 'ACESSO_NEGADO'; END IF;
  dados_normalizados := jsonb_build_object('data',p_data,'descricao',btrim(p_descricao),'tipo',p_tipo,'valor_centavos',p_valor);
  INSERT INTO agrotech_fiscal_experimento.requisicoes(tenant_id,chave,ator_id,dados)
    VALUES(p_tenant,p_chave,ator,dados_normalizados) ON CONFLICT DO NOTHING;
  SELECT * INTO existente FROM agrotech_fiscal_experimento.requisicoes
    WHERE tenant_id=p_tenant AND chave=p_chave FOR UPDATE;
  IF existente.ator_id IS DISTINCT FROM ator OR existente.dados IS DISTINCT FROM dados_normalizados THEN
    RAISE EXCEPTION 'CHAVE_CONFLITANTE';
  END IF;
  IF existente.lancamento_id IS NOT NULL THEN RETURN existente.lancamento_id; END IF;
  INSERT INTO public.agrotech_lcdpr_lancamentos(tenant_id,created_by,data_lancamento,descricao,tipo,valor_centavos)
    VALUES(p_tenant,ator,p_data,btrim(p_descricao),p_tipo,p_valor) RETURNING id INTO novo_id;
  INSERT INTO agrotech_fiscal_experimento.auditoria(tenant_id,ator_id,lancamento_id,acao)
    VALUES(p_tenant,ator,novo_id,'CRIAR');
  UPDATE agrotech_fiscal_experimento.requisicoes SET lancamento_id=novo_id WHERE tenant_id=p_tenant AND chave=p_chave;
  RETURN novo_id;
END $$;
REVOKE ALL ON FUNCTION agrotech_fiscal_experimento.criar_lancamento(uuid,uuid,date,text,text,bigint) FROM PUBLIC, anon, authenticated;
COMMIT;
