-- Fundação isolada. Aplicar somente após revisão e testes em ambiente separado.
-- A criação e gestão de vínculos é exclusivamente administrativa; esta migração
-- não concede escrita ao navegador nem implementa provisionamento de contas.
BEGIN;
CREATE TABLE public.agrotech_tenants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nome text NOT NULL CHECK (length(btrim(nome)) BETWEEN 1 AND 150),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.agrotech_tenant_members (
  tenant_id uuid NOT NULL REFERENCES public.agrotech_tenants(id) ON DELETE RESTRICT,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  papel text NOT NULL CHECK (papel IN ('proprietario', 'gestor', 'operador', 'contador')),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (tenant_id, user_id)
);
CREATE INDEX agrotech_tenant_members_user_idx ON public.agrotech_tenant_members (user_id, tenant_id);
ALTER TABLE public.agrotech_tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agrotech_tenant_members ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.agrotech_tenants, public.agrotech_tenant_members FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.agrotech_tenants, public.agrotech_tenant_members TO authenticated;
CREATE POLICY agrotech_members_read_own ON public.agrotech_tenant_members
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY agrotech_tenants_read_member ON public.agrotech_tenants
  FOR SELECT TO authenticated USING (
    EXISTS (SELECT 1 FROM public.agrotech_tenant_members m
            WHERE m.tenant_id = agrotech_tenants.id AND m.user_id = (SELECT auth.uid()))
  );
COMMIT;
