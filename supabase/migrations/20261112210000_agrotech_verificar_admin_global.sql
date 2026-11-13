-- EXPERIMENTAL: não aplicada em produção. Não concede acesso global aos dados.
-- Retorna exclusivamente o status do usuário do JWT autenticado com MFA (AAL2).
BEGIN;
CREATE FUNCTION public.agrotech_eh_admin_global()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog
AS $$
  SELECT COALESCE((SELECT auth.jwt() ->> 'aal') = 'aal2', false)
    AND EXISTS (
      SELECT 1 FROM agrotech_privado.administradores_globais a
      WHERE a.user_id = (SELECT auth.uid()) AND a.ativo = true
    );
$$;
REVOKE ALL ON FUNCTION public.agrotech_eh_admin_global() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.agrotech_eh_admin_global() TO authenticated;
COMMIT;
