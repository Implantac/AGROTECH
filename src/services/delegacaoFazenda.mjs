// Contrato experimental de decisão server-side. Não conecta rotas nem concede acesso.
// O chamador deve obter cada campo de fonte confiável no servidor, jamais do corpo
// da requisição: Auth validado, vínculo atual, MFA e habilitação do recurso no banco.
const ACOES = new Set(['convidar_usuario', 'habilitar_tela']);
const PAPEIS_CONVIDAVEIS = new Set(['gestor', 'operador', 'contador']);
const MODULOS = new Set(['FISCAL', 'CREDITO', 'OEE_FROTAS']);

export function avaliarDelegacao(ctx) {
  if (!ctx || typeof ctx !== 'object' || !ACOES.has(ctx.acao)) return false;
  if (ctx.sessaoValidada !== true || typeof ctx.usuarioId !== 'string' || !ctx.usuarioId.trim()) return false;
  if (typeof ctx.fazendaId !== 'string' || !ctx.fazendaId.trim() || ctx.fazendaAtiva !== true) return false;

  // Somente identidade e MFA apurados no servidor podem satisfazer esta condição.
  const global = ctx.adminGlobalAtivo === true && ctx.mfaVerificado === true;
  const local = ctx.vinculoAtivo === true && ctx.papelFazenda === 'proprietario'
    && ctx.vinculoFazendaId === ctx.fazendaId;
  if (!global && !local) return false;

  if (ctx.acao === 'convidar_usuario') {
    // Provisionamento de proprietários e administradores exige fluxo próprio.
    return PAPEIS_CONVIDAVEIS.has(ctx.papelConvidado);
  }
  // Nunca autorizar recurso não contratado, inativo ou fora do escopo do piloto.
  return MODULOS.has(ctx.modulo) && ctx.moduloHabilitadoFazenda === true;
}
