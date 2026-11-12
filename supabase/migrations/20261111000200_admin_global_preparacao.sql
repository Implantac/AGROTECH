-- EXPERIMENTAL: não aplicar em produção sem revisão, backup e testes reais.
-- Registro isolado; não cria contas, não concede acesso e não altera políticas RLS.
BEGIN;
CREATE SCHEMA agrotech_privado;
REVOKE ALL ON SCHEMA agrotech_privado FROM PUBLIC, anon, authenticated;
CREATE TABLE agrotech_privado.administradores_globais (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE RESTRICT,
  ativo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE agrotech_privado.administradores_globais ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON agrotech_privado.administradores_globais FROM PUBLIC, anon, authenticated;
-- Sem políticas, funções públicas, permissões de navegador ou vínculo automático.
-- A autorização efetiva e a auditoria de alterações serão implementadas depois.
COMMIT;
