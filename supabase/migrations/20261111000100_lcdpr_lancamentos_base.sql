-- Estrutura inicial não integrada nem homologada para escrituração fiscal.
-- Revisar regras fiscais, acesso e integridade antes de aplicação remota.
BEGIN;
CREATE TABLE public.agrotech_lcdpr_lancamentos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.agrotech_tenants(id) ON DELETE RESTRICT,
  created_by uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE RESTRICT,
  data_lancamento date NOT NULL,
  descricao text NOT NULL CHECK (length(btrim(descricao)) BETWEEN 1 AND 500),
  tipo text NOT NULL CHECK (tipo IN ('receita', 'despesa')),
  valor_centavos bigint NOT NULL CHECK (valor_centavos BETWEEN 1 AND 9007199254740991),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX agrotech_lcdpr_tenant_data_idx ON public.agrotech_lcdpr_lancamentos (tenant_id, data_lancamento, id);
ALTER TABLE public.agrotech_lcdpr_lancamentos ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.agrotech_lcdpr_lancamentos FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.agrotech_lcdpr_lancamentos TO authenticated;
-- O cliente não pode definir autor, ID, timestamp ou alterar o tenant.
GRANT INSERT (tenant_id, data_lancamento, descricao, tipo, valor_centavos)
  ON public.agrotech_lcdpr_lancamentos TO authenticated;
GRANT UPDATE (data_lancamento, descricao, tipo, valor_centavos)
  ON public.agrotech_lcdpr_lancamentos TO authenticated;
CREATE POLICY agrotech_lcdpr_read ON public.agrotech_lcdpr_lancamentos
  FOR SELECT TO authenticated USING (
    EXISTS (SELECT 1 FROM public.agrotech_tenant_members m
      WHERE m.tenant_id = agrotech_lcdpr_lancamentos.tenant_id
        AND m.user_id = (SELECT auth.uid())
        AND m.papel IN ('proprietario', 'gestor', 'contador'))
  );
CREATE POLICY agrotech_lcdpr_insert ON public.agrotech_lcdpr_lancamentos
  FOR INSERT TO authenticated WITH CHECK (
    created_by = (SELECT auth.uid()) AND EXISTS (
      SELECT 1 FROM public.agrotech_tenant_members m
      WHERE m.tenant_id = agrotech_lcdpr_lancamentos.tenant_id
        AND m.user_id = (SELECT auth.uid()) AND m.papel IN ('proprietario', 'gestor'))
  );
CREATE POLICY agrotech_lcdpr_update ON public.agrotech_lcdpr_lancamentos
  FOR UPDATE TO authenticated USING (
    EXISTS (SELECT 1 FROM public.agrotech_tenant_members m
      WHERE m.tenant_id = agrotech_lcdpr_lancamentos.tenant_id
        AND m.user_id = (SELECT auth.uid()) AND m.papel IN ('proprietario', 'gestor'))
  ) WITH CHECK (
    EXISTS (SELECT 1 FROM public.agrotech_tenant_members m
      WHERE m.tenant_id = agrotech_lcdpr_lancamentos.tenant_id
        AND m.user_id = (SELECT auth.uid()) AND m.papel IN ('proprietario', 'gestor'))
  );
COMMIT;
