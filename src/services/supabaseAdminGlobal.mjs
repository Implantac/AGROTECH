// Preparação isolada: não expõe rota e não concede acesso a dados.
// Auth valida o JWT remotamente; RPC usa o mesmo JWT para verificar AAL2 e registro privado.
import {createSupabaseIdentity, IdentityError} from './supabaseIdentity.mjs';
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function createSupabaseAdminGlobal({url,publishableKey,fetchImpl=globalThis.fetch}) {
 createSupabaseIdentity({url,publishableKey,fetchImpl});
 const base=new URL(url);
 async function request(path,token,method) {
  let response;
  try { response=await fetchImpl(new URL(path,base),{method,headers:{apikey:publishableKey,Authorization:`Bearer ${token}`,Accept:'application/json',...(method==='POST'?{'Content-Type':'application/json'}:{})},...(method==='POST'?{body:'{}'}:{}),redirect:'error',signal:AbortSignal.timeout(5000)}); }
  catch {throw new IdentityError('SERVICO_INDISPONIVEL');}
  if(response.status===401 || response.status===403)throw new IdentityError('NAO_AUTENTICADO');
  if(!response.ok)throw new IdentityError('SERVICO_INDISPONIVEL');
  try {return await response.json();}catch {throw new IdentityError('RESPOSTA_INVALIDA');}
 }
 async function verificar(token) {
  if(typeof token!=='string' || token.length>8192 || !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token))throw new IdentityError('NAO_AUTENTICADO');
  const user=await request('/auth/v1/user',token,'GET');
  if(!user || typeof user.id!=='string' || !uuid.test(user.id))throw new IdentityError('RESPOSTA_INVALIDA');
  const permit=await request('/rest/v1/rpc/agrotech_eh_admin_global',token,'POST');
  if(typeof permit!=='boolean')throw new IdentityError('RESPOSTA_INVALIDA');
  if(!permit)throw new IdentityError('ACESSO_NEGADO');
  return {userId:user.id};
 }
 return Object.freeze({verificar});
}
