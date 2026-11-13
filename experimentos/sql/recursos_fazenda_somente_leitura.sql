-- EXPERIMENTO LOCAL: não é migração de implantação. Não aplicar remotamente.
-- Configuração de disponibilidade por fazenda; não concede acesso individual.
BEGIN;
CREATE TABLE public.agrotech_recursos_fazenda_experimento (
  tenant_id uuid NOT NULL REFERENCES public.agrotech_tenants(id) ON DELETE RESTRICT,
  recurso text NOT NULL CHECK (recurso IN ('FISCAL', 'CREDITO', 'OEE_FROTAS')),
  habilitado boolean NOT NULL DEFAULT false,
  PRIMARY KEY (tenant_id, recurso)
);
ALTER TABLE public.agrotech_recursos_fazenda_experimento ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.agrotech_recursos_fazenda_experimento FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.agrotech_recursos_fazenda_experimento TO authenticated;
CREATE POLICY recursos_fazenda_membros_leitura_experimento
ON public.agrotech_recursos_fazenda_experimento FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.agrotech_tenant_members m
  WHERE m.tenant_id = agrotech_recursos_fazenda_experimento.tenant_id
  AND m.user_id = (SELECT auth.uid())));
COMMIT;
