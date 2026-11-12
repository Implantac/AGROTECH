import React from 'react';
import { createRoot } from 'react-dom/client';
import { FiscalAcessoExperimental } from '../../src/components/FiscalAcessoExperimental';
import { criarSessaoPreview } from '../../src/services/supabaseSessaoPreview.mjs';
const A='10000000-0000-4000-8000-000000000001', B='10000000-0000-4000-8000-000000000002', user='20000000-0000-4000-8000-000000000001';
// O SDK é simulado nesta página de teste; nenhuma rede de autenticação é usada.
const createClientImpl = () => ({
 auth: {
  async signInWithPassword({email,password}: {email:string;password:string}) {
   if (email !== 'teste@example.com' || password !== 'teste-sintetico') return {data:null,error:{message:'erro'}};
   return {data:{session:{access_token:'header.payload.signature',expires_at:Math.floor(Date.now()/1000)+60,user:{id:user}}},error:null};
  },
  async signOut() {},
 },
 from() { return {select() {return this},eq() {return this},async limit() {return {data:[{tenant_id:A,user_id:user,papel:'contador'},{tenant_id:B,user_id:user,papel:'operador'}],error:null}}}; },
});
const gerenciador = criarSessaoPreview({url:'https://test.supabase.co',publishableKey:'sb_publishable_test',createClientImpl});
createRoot(document.getElementById('root')!).render(<><button onClick={()=>void gerenciador.sair()}>Simular expiração</button><FiscalAcessoExperimental gerenciador={gerenciador}/></>);
