// Autorização de teste, sem acesso a dados, escrita ou provisionamento.
import {createSupabaseAdminGlobal} from '../src/services/supabaseAdminGlobal.mjs';
function send(res,status,body) {
 res.statusCode=status;res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.end(JSON.stringify(body));
}
export function createAdminPreviewHandler({enabled,service}) {
 return async (req,res)=>{
  if(!enabled)return send(res,503,{sucesso:false,codigo:'API_INDISPONIVEL'});
  if(req.method!=='GET'){res.setHeader('Allow','GET');return send(res,405,{sucesso:false,codigo:'METODO_NAO_PERMITIDO'});}
  const auth=req.headers.authorization;
  const match=typeof auth==='string'?/^Bearer ([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/.exec(auth):null;
  if(!match || match[1].length>8192)return send(res,401,{sucesso:false,codigo:'NAO_AUTENTICADO'});
  let params;try{params=new URL(req.url,'http://localhost').searchParams;}catch{return send(res,400,{sucesso:false,codigo:'REQUISICAO_INVALIDA'});}
  if([...params.keys()].length)return send(res,400,{sucesso:false,codigo:'REQUISICAO_INVALIDA'});
  try {await service.verificar(match[1]);return send(res,200,{sucesso:true,autorizado:true});}
  catch(err){const codes={NAO_AUTENTICADO:401,ACESSO_NEGADO:403};const status=Object.hasOwn(codes,err?.code)?codes[err.code]:503;
    return send(res,status,{sucesso:false,codigo:status===503?'SERVICO_INDISPONIVEL':err.code});}
 };
}
export default async function handler(req,res) {
 const enabled=process.env.VERCEL_ENV==='preview' && process.env.AGROTECH_ADMIN_PREVIEW==='1';
 if(!enabled)return createAdminPreviewHandler({enabled:false})(req,res);
 try {const service=createSupabaseAdminGlobal({url:process.env.SUPABASE_URL,publishableKey:process.env.SUPABASE_PUBLISHABLE_KEY});return await createAdminPreviewHandler({enabled:true,service})(req,res);}
 catch{return send(res,503,{sucesso:false,codigo:'SERVICO_INDISPONIVEL'});}
}
