/** Lê JSON de uma resposta em streaming, limitado em bytes e com UTF-8 estrito. */
export function lerJsonLimitado(response: Response, limiteBytes: number): Promise<unknown>;
