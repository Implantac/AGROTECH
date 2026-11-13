// A configuração é publicável e só entregue à prévia explicitamente habilitada.
// Não disponibiliza service_role ou quaisquer credenciais de servidor.
import { createSupabaseIdentity } from '../src/services/supabaseIdentity.mjs';
function send(res,status,body) {
  res.statusCode=status;
  res.setHeader('Content-Type','application/json; charset=utf-8');
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.end(JSON.stringify(body));
}
export function createConfigPreviewHandler({enabled,url,publishableKey}) {
  return async (req,res) => {
    if(!enabled) return send(res,503,{sucesso:false,codigo:'API_INDISPONIVEL'});
    if(req.method!=='GET') { res.setHeader('Allow','GET'); return send(res,405,{sucesso:false,codigo:'METODO_NAO_PERMITIDO'}); }
    try { createSupabaseIdentity({url,publishableKey}); }
    catch { return send(res,503,{sucesso:false,codigo:'SERVICO_INDISPONIVEL'}); }
    return send(res,200,{sucesso:true,url:new URL(url).origin,publishableKey});
  };
}
export default function handler(req,res) {
 return createConfigPreviewHandler({enabled:process.env.VERCEL_ENV==='preview' && process.env.AGROTECH_FISCAL_PREVIEW==='1',url:process.env.SUPABASE_URL,publishableKey:process.env.SUPABASE_PUBLISHABLE_KEY})(req,res);
}
