# Maturidade dos módulos — AGROTECH

Gerado em 18/12/2026 por análise estática dos componentes `src/components/*Module.tsx`.
Detecção: uso de `agroApiService`, `fetch(` ou `/api/v1` indica ligação com a API; import de `mockAgroData` indica dados demonstrativos.
Classificação automática: confira manualmente antes de prometer um módulo a cliente, pois cálculo local pode ser funcionalidade completa e chamada de API pode ser parcial.

Total de módulos analisados: **132**

| Categoria | Quantidade |
|---|---:|
| Ligado à API | 7 |
| API + dados demonstrativos (mock) | 6 |
| Só dados demonstrativos (mock) | 15 |
| Cálculo/interface local (sem API nem mock) | 104 |

## Ligado à API (7)

Chama a API do servidor (agroApiService, fetch ou /api/v1) e não importa mockAgroData.

- `BovinoculturaSisbovRfidModule.tsx`
- `CreditoRuralFinanciamentosModule.tsx`
- `LogisticaFretesModule.tsx`
- `NR31SegurancaTrabalhoModule.tsx`
- `OEMTelematicsGatewayModule.tsx`
- `RenovabioCalculadoraCbioModule.tsx`
- `SilosArmazenagemModule.tsx`

## API + dados demonstrativos (mock) (6)

Chama a API, mas também importa mockAgroData: parte do fluxo é real, parte é demonstração.

- `AgriculturaPrecisaoModule.tsx`
- `ComercializacaoBarterModule.tsx`
- `FiscalLCDPRModule.tsx`
- `IrrigacaoPivoModule.tsx`
- `ReceituarioAgronomicoModule.tsx`
- `RomaneioColheitaModule.tsx`

## Só dados demonstrativos (mock) (15)

Importa mockAgroData e não chama a API: interface demonstrativa, sem persistência no servidor.

- `AlmoxarifadoModule.tsx`
- `ArrendamentosContratosModule.tsx`
- `CarbonoAgroModule.tsx`
- `CopilotSafraModule.tsx`
- `DRECombustivelComboioModule.tsx`
- `DronePulverizacaoAereaModule.tsx`
- `ESGConformidadeEUDRModule.tsx`
- `MIPManejoPragasModule.tsx`
- `ManutencaoOficinaModule.tsx`
- `NutricaoFoliarSoloModule.tsx`
- `RelatorioSafraModule.tsx`
- `SementesVigorTSIModule.tsx`
- `SensibilidadeSafraModule.tsx`
- `TelemetriaFrotaModule.tsx`
- `ZootecniaModule.tsx`

## Cálculo/interface local (sem API nem mock) (104)

Não chama a API nem importa mock: cálculo, simulação ou interface executados no navegador.

- `AcaiTerraFirmeModule.tsx`
- `AgrometeorologiaModule.tsx`
- `AlgodaoHVIQualidadeModule.tsx`
- `AlgodaoHviClassificacaoModule.tsx`
- `AlgotecnologiaMicroalgasModule.tsx`
- `ApiculturaPolinizacaoModule.tsx`
- `ArmazenagemTermometriaOrvalhoModule.tsx`
- `AviculturaClimatizadaModule.tsx`
- `AviculturaPosturaOvosModule.tsx`
- `AzeitonasDeMesaProcessamentoModule.tsx`
- `BananiculturaClimatizadaModule.tsx`
- `BarterMultiCommodityCprModule.tsx`
- `BataticulturaChipsModule.tsx`
- `BioanaliseSoloModule.tsx`
- `BiodigestorBiometanoModule.tsx`
- `BiofabricaManejoOnFarmModule.tsx`
- `BovinoculturaLeiteModule.tsx`
- `BubalinoculturaQueijoModule.tsx`
- `CacauFinoFermentacaoModule.tsx`
- `CacauliculturaCabrucaModule.tsx`
- `CafeiculturaEspecialModule.tsx`
- `CajuculturaBeneficiamentoModule.tsx`
- `CanadeAcucarATRModule.tsx`
- `CaprinoculturaQueijosMaturadosModule.tsx`
- `CaprinoculturaQueijosModule.tsx`
- `CarbonoAzulMarinhoModule.tsx`
- `CarciniculturaBioflocosModule.tsx`
- `CastanhaBrasilExtrativismoModule.tsx`
- `CebolaAlhoCuraModule.tsx`
- `CitriculturaPrecisaoModule.tsx`
- `CompactacaoSoloModule.tsx`
- `CompostagemCircularModule.tsx`
- `ConfinamentoBovinoModule.tsx`
- `ConfinamentoCordeirosModule.tsx`
- `CultivoProtegidoHidroponiaModule.tsx`
- `CuniculturaIndustrialModule.tsx`
- `DaninhasResistentesModule.tsx`
- `DejetosLiquidosSuinosModule.tsx`
- `DendeiculturaRspoModule.tsx`
- `DescontaminacaoPulverizadorModule.tsx`
- `DistribuicaoAduboModule.tsx`
- `EnergiaSolarIrrigacaoModule.tsx`
- `EnsaioVariedadesModule.tsx`
- `EquinoculturaManejoModule.tsx`
- `ErvaMateSapecoModule.tsx`
- `FazendasVerticaisAeroponiaModule.tsx`
- `FertilizantesOrganomineraisModule.tsx`
- `FertirrigacaoInjecaoMulticanalModule.tsx`
- `FertirrigacaoPivoModule.tsx`
- `FixacaoBiologicaNitrogenioModule.tsx`
- `FloriculturaFloresNobresModule.tsx`
- `FungicidasManejoModule.tsx`
- `FungiculturaCogumelosModule.tsx`
- `GergelimSegundaSafraModule.tsx`
- `GuaraniculturaAmazoniaModule.tsx`
- `HedgeCambialNDFModule.tsx`
- `HeliciculturaEscargotModule.tsx`
- `HeveiculturaBorrachaModule.tsx`
- `ILPFManejoRotacionadoModule.tsx`
- `InpevLogisticaReversaModule.tsx`
- `InteligenciaBasisPortuarioModule.tsx`
- `LupuliculturaCervejeiraModule.tsx`
- `MacadamiaProcessamentoModule.tsx`
- `MandioculturaAmidoModule.tsx`
- `MariculturaOstrasModule.tsx`
- `MeliponiculturaAsfModule.tsx`
- `MercadoCarbonoSBCEModule.tsx`
- `MicorrizasBioinsumosModule.tsx`
- `MinhoculturaHumusModule.tsx`
- `MoendaDifusorCanaExtracaoModule.tsx`
- `MonitoramentoFilaTerminaisModule.tsx`
- `NematoidesManejoModule.tsx`
- `NozPecanPomaresModule.tsx`
- `OEEFrotasAgricolasModule.tsx`
- `OlericulturaHFModule.tsx`
- `OliviculturaAzeiteModule.tsx`
- `OriziculturaArrozModule.tsx`
- `OrquestradorAutonomo40Module.tsx`
- `OvinoculturaCaprinosModule.tsx`
- `PalmaForrageiraSemiAridoModule.tsx`
- `PerdasColheitaModule.tsx`
- `PimentaDoReinoQualidadeModule.tsx`
- `PisciculturaAquiculturaModule.tsx`
- `PitaiaculturaPrecisaoModule.tsx`
- `PlantasCoberturaBiomassaModule.tsx`
- `PontasPulverizacaoModule.tsx`
- `ProdutividadePreditivaModule.tsx`
- `RaniculturaSustentavelModule.tsx`
- `ReguladoresCrescimentoModule.tsx`
- `RemineralizadoresRochagemModule.tsx`
- `RenovabioCBIOModule.tsx`
- `SefazGeoAuditorModule.tsx`
- `SeguroAgricolaSinistrosModule.tsx`
- `SericiculturaSedaModule.tsx`
- `SilagemForragemModule.tsx`
- `SilviculturaManejoFlorestalModule.tsx`
- `SuinoculturaMaternidadeModule.tsx`
- `SuinoculturaPrecisaoModule.tsx`
- `TainhaAquiculturaEstuarinaModule.tsx`
- `TorreControleLogisticoCocModule.tsx`
- `UniformidadePlantioModule.tsx`
- `VinhosFinosDuplaPodaModule.tsx`
- `VitiviniculturaPrecisaoModule.tsx`
- `ZoneamentoRiscoZarcModule.tsx`
