// Rota restrita a prévia explícita; produção permanece fechada por desenho.
import { createSupabaseFiscal } from '../src/services/supabaseFiscal.mjs';

function send(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type','application/json; charset=utf-8');
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.end(JSON.stringify(body));
}
export function createFiscalPreviewHandler({ enabled, service }) {
  return async (req,res) => {
    if (!enabled) return send(res,503,{sucesso:false,codigo:'API_INDISPONIVEL'});
    if (req.method !== 'GET') {
      res.setHeader('Allow','GET');
      return send(res,405,{sucesso:false,codigo:'METODO_NAO_PERMITIDO'});
    }
    const auth = req.headers.authorization;
    const match = typeof auth === 'string' ? /^Bearer ([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/.exec(auth) : null;
    if (!match || match[1].length > 8192) return send(res,401,{sucesso:false,codigo:'NAO_AUTENTICADO'});
    let params;
    try { params = new URL(req.url,'http://localhost').searchParams; } catch { return send(res,400,{sucesso:false,codigo:'REQUISICAO_INVALIDA'}); }
    const ids = params.getAll('tenant_id'), datas = params.getAll('cursor_data'), cursores = params.getAll('cursor_id');
    if (ids.length !== 1 || [...params.keys()].some(key=>!['tenant_id','cursor_data','cursor_id'].includes(key)) ||
        datas.length > 1 || cursores.length > 1 || datas.length !== cursores.length)
      return send(res,400,{sucesso:false,codigo:'REQUISICAO_INVALIDA'});
    const cursor = datas.length === 1 ? {data:datas[0],id:cursores[0]} : undefined;
    try {
      const result = await service.listar({token:match[1],tenantId:ids[0],cursor});
      return send(res,200,{sucesso:true,...result});
    } catch (err) {
      const codes = {NAO_AUTENTICADO:401, ACESSO_NEGADO:403, REQUISICAO_INVALIDA:400};
      const status = Object.hasOwn(codes, err?.code) ? codes[err.code] : 503;
      const code = status === 503 ? 'SERVICO_INDISPONIVEL' : err.code;
      return send(res,status,{sucesso:false,codigo:code});
    }
  };
}
export default async function handler(req,res) {
  const enabled = process.env.VERCEL_ENV === 'preview' && process.env.AGROTECH_FISCAL_PREVIEW === '1';
  if (!enabled) return createFiscalPreviewHandler({enabled:false})(req,res);
  try {
    const service = createSupabaseFiscal({url:process.env.SUPABASE_URL,publishableKey:process.env.SUPABASE_PUBLISHABLE_KEY});
    return await createFiscalPreviewHandler({enabled:true,service})(req,res);
  } catch { return send(res,503,{sucesso:false,codigo:'SERVICO_INDISPONIVEL'}); }
}
