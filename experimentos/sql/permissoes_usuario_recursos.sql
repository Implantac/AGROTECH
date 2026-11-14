-- EXPERIMENTO LOCAL: não é migração de produção; não aplicar ao Supabase.
-- Depende da fundação de tenants e de recursos_fazenda_somente_leitura.sql.
BEGIN;
CREATE TABLE public.agrotech_usuario_recursos_experimento (
  tenant_id uuid NOT NULL,
  user_id uuid NOT NULL,
  recurso text NOT NULL,
  habilitado boolean NOT NULL DEFAULT false,
  PRIMARY KEY (tenant_id, user_id, recurso),
  FOREIGN KEY (tenant_id, user_id) REFERENCES public.agrotech_tenant_members(tenant_id, user_id) ON DELETE CASCADE,
  FOREIGN KEY (tenant_id, recurso) REFERENCES public.agrotech_recursos_fazenda_experimento(tenant_id, recurso) ON DELETE RESTRICT
);
ALTER TABLE public.agrotech_usuario_recursos_experimento ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.agrotech_usuario_recursos_experimento FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.agrotech_usuario_recursos_experimento TO authenticated;
CREATE POLICY agrotech_usuario_recursos_own_experimento
ON public.agrotech_usuario_recursos_experimento FOR SELECT TO authenticated
USING (user_id = (SELECT auth.uid()));
-- Tabela não autoriza nenhuma API nem escrita; conferir simultaneamente vínculo,
-- habilitação do usuário, habilitação da fazenda e papel antes de cada ação.
COMMIT;
