import { avaliarDelegacao } from './delegacaoFazenda.mjs';

// Adaptador experimental: dependências devem ser implementadas no servidor com
// Auth e consultas autorizadas; não expor ao navegador nem confiar em metadados
// alteráveis pelo usuário. Nenhuma implementação de produção é fornecida aqui.
// Este parecer isolado NÃO substitui uma operação atômica com verificação e
// auditoria no banco: revogação pode ocorrer após a consulta (TOCTOU).
export async function podeDelegarNoServidor(requisicao, fontes) {
  if (!requisicao || typeof requisicao !== 'object') return false;
  const { token, fazendaId, acao, papelConvidado, modulo } = requisicao;
  if (typeof token !== 'string' || !token.trim() || typeof fazendaId !== 'string' || !fazendaId.trim()) return false;
  if (!fontes || typeof fontes.validarSessao !== 'function' || typeof fontes.carregarAcesso !== 'function') return false;
  try {
    const sessao = await fontes.validarSessao(token);
    if (!sessao || sessao.valida !== true || typeof sessao.usuarioId !== 'string' || !sessao.usuarioId.trim()) return false;
    // MFA não é inferido de corpo, email, papel de frontend ou sessão não validada.
    const acesso = await fontes.carregarAcesso({ usuarioId: sessao.usuarioId, fazendaId, modulo });
    if (!acesso || acesso.fazendaId !== fazendaId) return false;
    if (acao === 'habilitar_tela' && acesso.moduloConsultado !== modulo) return false;
    return avaliarDelegacao({
      sessaoValidada: true, usuarioId: sessao.usuarioId, fazendaId,
      fazendaAtiva: acesso.fazendaAtiva, vinculoAtivo: acesso.vinculoAtivo,
      vinculoFazendaId: acesso.vinculoFazendaId, papelFazenda: acesso.papelFazenda,
      adminGlobalAtivo: acesso.adminGlobalAtivo, mfaVerificado: sessao.mfaVerificado,
      moduloHabilitadoFazenda: acesso.moduloHabilitadoFazenda,
      acao, papelConvidado, modulo,
    });
  } catch {
    // Não registrar token ou detalhes potencialmente sensíveis.
    return false;
  }
}
