export type VinculoPreview = {tenantId: string; papel: 'proprietario' | 'gestor' | 'operador' | 'contador'};
export type GerenciadorPreview = {
  entrar(email:string, senha:string): Promise<VinculoPreview[]>;
  sair(): Promise<void>;
  listarFazendas(): VinculoPreview[];
  selecionar(tenantId:string): {tenantId:string;accessToken:string};
  inscrever(callback:()=>void): ()=>void;
};
export function criarSessaoPreview(options: {url:string;publishableKey:string}): GerenciadorPreview;
