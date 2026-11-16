// Leitura defensiva de respostas remotas, limitada em bytes mesmo sem Content-Length.
// Não inclui dados recebidos nas mensagens de erro e não é validação do esquema.
export async function lerJsonLimitado(response, limiteBytes) {
  if (!Number.isSafeInteger(limiteBytes) || limiteBytes < 1 || !response?.body || typeof response.body.getReader !== 'function') throw new Error('RESPOSTA_INVALIDA');
  const declared = response.headers?.get('content-length');
  if (declared !== null && declared !== undefined && /^\d+$/.test(declared) && Number(declared) > limiteBytes) {
    void response.body.cancel().catch(() => {});
    throw new Error('RESPOSTA_INVALIDA');
  }
  const reader = response.body.getReader();
  const parts = []; let bytes = 0;
  try {
    while (true) {
      const {done, value} = await reader.read();
      if (done) break;
      if (!(value instanceof Uint8Array)) throw new Error('RESPOSTA_INVALIDA');
      bytes += value.byteLength;
      if (bytes > limiteBytes) throw new Error('RESPOSTA_INVALIDA');
      parts.push(value);
    }
    const buffer = new Uint8Array(bytes); let offset = 0;
    for (const part of parts) {buffer.set(part,offset);offset += part.byteLength;}
    return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(buffer));
  } catch {
    try { void reader.cancel().catch(() => {}); } catch { /* não incluir dados ou erro remoto */ }
    throw new Error('RESPOSTA_INVALIDA');
  } finally { reader.releaseLock(); }
}
