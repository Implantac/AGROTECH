REVOKE INSERT (tenant_id, data_lancamento, descricao, tipo, valor_centavos) ON public.agrotech_lcdpr_lancamentos FROM authenticated;
REVOKE UPDATE (data_lancamento, descricao, tipo, valor_centavos) ON public.agrotech_lcdpr_lancamentos FROM authenticated;
