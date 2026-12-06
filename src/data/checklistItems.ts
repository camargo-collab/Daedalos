import { ChecklistItem } from '../types/checklist';

export const CHECKLIST_ITEMS: ChecklistItem[] = [
  // =========================================================================
  // PORTÃO 1: PLANEJAMENTO
  // =========================================================================
  {
    id: 'p1-abertura-segregacao',
    gate: 1,
    section: 'Abertura e Governança',
    title: 'Abertura de processo administrativo eletrônico e designação de agentes com segregação de funções',
    priority: 'CRITICO',
    isTrap: false,
    rito: 'ambos',
    objetos: 'todos',
    gatilhos: [],
    howToCheck:
      'Confirme a autuação eletrônica regular (CPA/SEI), a portaria ou ato formal de designação da equipe de planejamento/agente de contratação e verifique que o mesmo servidor não acumula funções incompatíveis (ex.: elaborar o TR, conduzir a licitação/aprovar pesquisa e fiscalizar/ordenar despesa sem segregação).',
    legalBasis: 'Lei nº 14.133/2021, arts. 5º, 7º (§1º — princípio da segregação de funções), 8º e 12, VI.',
    defaultDiligenceText:
      'Juntar o ato formal de designação da equipe de planejamento e/ou ajustar a composição dos responsáveis para assegurar a efetiva segregação de funções prevista no art. 7º, § 1º, da Lei nº 14.133/2021.',
  },
  {
    id: 'p1-dfd-pac',
    gate: 1,
    section: 'DFD e Planejamento Estratégico',
    title: 'DFD alinhado ao Planejamento Estratégico e ao PAC, com código/item idêntico nas autorizações',
    priority: 'CRITICO',
    isTrap: true,
    rito: 'ambos',
    objetos: 'todos',
    gatilhos: [],
    howToCheck:
      'Verifique se o Documento de Formalização da Demanda (DFD) contém justificativa da necessidade, estimativa preliminar, data pretendida e vinculação ao Plano Anual de Contratações (PAC) e ao Planejamento Estratégico do TJCE.',
    trapAlert:
      'Pegadinha clássica no TJCE: confira dígito a dígito se o código/item do PAC citado no DFD é rigorosamente idêntico ao constante na autorização do Secretário da área e na autorização do Presidente. Divergência de código do PAC gera devolução imediata.',
    legalBasis: 'Lei nº 14.133/2021, art. 12, VII, e art. 18, caput e §1º, II; Normativos internos do PAC/TJCE.',
    defaultDiligenceText:
      'Compatibilizar a indicação do código/item do PAC entre o DFD, a autorização do Secretário da área e o expediente submetido à Presidência (ou providenciar a prévia inclusão/retificação no PAC).',
  },
  {
    id: 'p1-etp-obrigatorio',
    gate: 1,
    section: 'Estudo Técnico Preliminar (ETP)',
    title: 'ETP com elementos mínimos obrigatórios ou justificativa formal fundamentada de sua ausência',
    priority: 'CRITICO',
    isTrap: false,
    rito: 'ambos',
    objetos: 'todos',
    gatilhos: [],
    howToCheck:
      'Confira a presença dos 5 elementos obrigatórios do art. 18, §2º: (1) descrição da necessidade; (2) estimativa das quantidades com memórias de cálculo; (3) estimativa do valor da contratação; (4) justificativa para o parcelamento ou não da solução; e (5) posicionamento conclusivo sobre a adequação da contratação. Para os demais incisos do §1º não contemplados, verifique se há justificativa expressa.',
    legalBasis: 'Lei nº 14.133/2021, art. 18, I, §§1º e 2º; art. 72, I (contratação direta).',
    defaultDiligenceText:
      'Complementar o Estudo Técnico Preliminar (ETP) para contemplar expressamente todos os elementos obrigatórios do art. 18, § 2º, da Lei nº 14.133/2021 (memória de cálculo dos quantitativos, parcelamento e posicionamento conclusivo) e justificar eventuais itens facultativos não aplicáveis.',
  },
  {
    id: 'p1-mapa-riscos',
    gate: 1,
    section: 'Gerenciamento de Riscos',
    title: 'Mapa de Gerenciamento de Riscos elaborado na fase preparatória e atualizado após o TR',
    priority: 'CRITICO',
    isTrap: true,
    rito: 'ambos',
    objetos: 'todos',
    gatilhos: [],
    howToCheck:
      'Verifique se o Mapa de Riscos cobre planejamento, seleção do fornecedor e gestão contratual, com probabilidade, impacto, ações preventivas/de contingência e responsáveis definidos, além de versão atualizada após a consolidação do Termo de Referência.',
    trapAlert:
      'Pegadinha recorrente de "copia e cola": confira sempre o preâmbulo da Matriz/Mapa de Riscos — número do processo administrativo, descrição exata do objeto e regime de execução devem bater exatamente com o TR atual.',
    legalBasis: 'Lei nº 14.133/2021, art. 18, X, e art. 72, I.',
    defaultDiligenceText:
      'Atualizar o Mapa de Gerenciamento de Riscos após a versão final do TR e corrigir os dados do preâmbulo (nº do processo, objeto e regime de execução) para completa aderência aos autos.',
  },
  {
    id: 'p1-pesquisa-precos-licitacao',
    gate: 1,
    section: 'Pesquisa de Preços',
    title: 'Pesquisa de Preços conforme art. 23: bancos públicos (< 1 ano), mín. 3 preços, metodologia e cotações válidas',
    priority: 'CRITICO',
    isTrap: true,
    rito: 'licitacao',
    objetos: 'todos',
    gatilhos: [],
    howToCheck:
      'Verifique: (a) priorização dos incisos I e II do art. 23, §1º (PNCP, Painel de Preços, contratações similares de outros órgãos com menos de 1 ano); (b) mínimo de 3 preços válidos ou justificativa formal de impossibilidade; (c) análise crítica (exclusão de inexequíveis/excessivos) e justificativa da metodologia (média, mediana ou menor preço); (d) orçamentos diretos com fornecedores datados de no máximo 6 meses.',
    trapAlert:
      'Atenção redobrada nas cotações diretas com fornecedores: é obrigatório anexar a justificativa de escolha dos fornecedores consultados E a comprovação integral dos e-mails de solicitação enviados e das respostas recebidas (inclusive sem resposta, quando houver).',
    legalBasis: 'Lei nº 14.133/2021, art. 23, §§1º e 2º; IN SEGES/ME nº 65/2021 (referência técnica).',
    defaultDiligenceText:
      'Saneamento da Pesquisa de Preços: priorizar bancos públicos/contratações similares (< 1 ano), justificar o critério estatístico adotado (média/mediana), renovar cotações com mais de 6 meses e juntar os comprovantes dos e-mails de solicitação e resposta dos fornecedores.',
  },
  {
    id: 'p1-tr-recebimento-vigencia',
    gate: 1,
    section: 'Termo de Referência (TR)',
    title: 'TR — Prazo de recebimento provisório/definitivo compatível com o prazo de vigência e execução',
    priority: 'CRITICO',
    isTrap: true,
    rito: 'ambos',
    objetos: 'todos',
    gatilhos: [],
    howToCheck:
      'Some o prazo de entrega/execução + prazo de recebimento provisório + prazo de recebimento definitivo (e eventual correção de pendências) + prazo de liquidação/pagamento e compare com a vigência contratual prevista no TR e na minuta de contrato.',
    trapAlert:
      'Pegadinha que trava a CONJUR: com frequência o TR fixa entrega em 30 dias, recebimento definitivo em 15 dias e vigência total de apenas 30 dias — o recebimento definitivo precisa caber integralmente dentro do prazo de vigência contratual.',
    legalBasis: 'Lei nº 14.133/2021, art. 6º, XXIII, "e" e "g", art. 105 e art. 140.',
    defaultDiligenceText:
      'Compatibilizar no TR e na minuta contratual os prazos de execução/entrega, recebimento provisório, recebimento definitivo e pagamento, garantindo que todo o ciclo de recebimento definitivo ocorra dentro da vigência do contrato.',
  },
  {
    id: 'p1-sancoes-manual-tjce',
    gate: 1,
    section: 'Termo de Referência (TR)',
    title: 'Sanções Administrativas alinhadas ao Manual de Penalidades do TJCE (base de cálculo da multa correta)',
    priority: 'CRITICO',
    isTrap: true,
    rito: 'ambos',
    objetos: 'todos',
    gatilhos: [],
    howToCheck:
      'Confira se a gradação das penalidades (advertência, multa moratória/compensatória, impedimento e inidoneidade) está aderente aos arts. 155 a 163 da Lei nº 14.133/2021 (multa entre 0,5% e 30%) e às faixas do Manual de Penalidades do TJCE.',
    trapAlert:
      'Pegadinha clássica no TJCE: o percentual de multa moratória deve incidir sobre o valor da PARCELA EM ATRASO (ou obrigação inadimplida) conforme o Manual de Penalidades do TJCE — NUNCA sobre o valor total da Ata de Registro de Preços (ARP).',
    legalBasis: 'Lei nº 14.133/2021, arts. 155 a 163 (esp. art. 156, §3º); Manual de Penalidades do TJCE.',
    defaultDiligenceText:
      'Retificar a cláusula de sanções administrativas no TR e na minuta para adequá-la ao Manual de Penalidades do TJCE, definindo expressamente a incidência da multa moratória sobre a parcela em atraso/inadimplida e jamais sobre o valor global da ARP.',
  },
  {
    id: 'p1-gestao-fiscalizacao-tr',
    gate: 1,
    section: 'Termo de Referência (TR)',
    title: 'Modelo de gestão e fiscalização do contrato com critérios objetivos de medição e pagamento',
    priority: 'PADRAO',
    isTrap: false,
    rito: 'ambos',
    objetos: 'todos',
    gatilhos: [],
    howToCheck:
      'Verifique se o TR identifica a unidade/cargo responsável pela gestão e fiscalização técnica e administrativa, estabelece rotinas de comunicação formal com a contratada, critérios objetivos de aceitação e prazos claros de ateste e pagamento.',
    legalBasis: 'Lei nº 14.133/2021, art. 6º, XXIII, "f" e "g", e art. 117.',
    defaultDiligenceText:
      'Detalhar no TR o modelo de gestão e fiscalização contratual (atribuições do gestor e do fiscal, mecanismos de comunicação e critérios objetivos de medição e pagamento).',
  },
  {
    id: 'p1-obj-bens-comum-icms',
    gate: 1,
    section: 'Módulo de Objeto: Fornecimento (Bens)',
    title: 'Declaração de bem comum (não luxo), ICMS, validade, garantia/assistência técnica e regras de amostras',
    priority: 'CRITICO',
    isTrap: true,
    rito: 'ambos',
    objetos: ['bens'],
    gatilhos: [],
    howToCheck:
      'Verifique no TR/ETP: (1) enquadramento expresso como bem de qualidade comum (vedação a artigo de luxo — art. 20); (2) verificação da incidência/isenção de ICMS para materiais; (3) prazo mínimo de validade na data da entrega, se perecível/consumível; (4) prazo de garantia e assistência técnica; (5) regras objetivas, prazo e critérios de avaliação caso exija amostras ou catálogos (somente do licitante provisoriamente vencedor).',
    trapAlert:
      'Pegadinha de instrumento contratual: se houver garantia estendida com prestação de serviços de manutenção/assistência técnica continuada, NÃO substitua o contrato por mera Nota de Empenho — exija formalização de termo de contrato (art. 95, II).',
    legalBasis: 'Lei nº 14.133/2021, arts. 17 (§3º), 20, 40 (§1º, III), 41 e 95.',
    defaultDiligenceText:
      'Complementar o TR de fornecimento de bens com declaração de não enquadramento como artigo de luxo, tratamento tributário de ICMS, regras objetivas de garantia/amostras e previsão de termo de contrato caso haja obrigação futura de manutenção/assistência técnica.',
  },
  {
    id: 'p1-obj-servicos-comuns-imr',
    gate: 1,
    section: 'Módulo de Objeto: Serviços Comuns',
    title: 'Unidade de medida por resultado (IMR) e confirmação de ausência de dedicação exclusiva de mão de obra',
    priority: 'PADRAO',
    isTrap: false,
    rito: 'ambos',
    objetos: ['servicos_comuns'],
    gatilhos: [],
    howToCheck:
      'Confirme que o TR adota critérios objetivos de medição vinculados a resultados ou entregas (Instrumento de Medição de Resultado — IMR / níveis mínimos de serviço), evitando pagamento por mera disponibilidade sem justificativa, e atesta não se tratar de serviço com DEMO.',
    legalBasis: 'Lei nº 14.133/2021, art. 6º, XIII, art. 47 e art. 144.',
    defaultDiligenceText:
      'Incluir ou aprimorar o Instrumento de Medição de Resultado (IMR) no TR com indicadores objetivos e faixas de glosa, confirmando a natureza de serviço comum sem dedicação exclusiva de mão de obra.',
  },
  {
    id: 'p1-obj-demo-planilha',
    gate: 1,
    section: 'Módulo de Objeto: Serviços com DEMO',
    title: 'Planilha de custos, conta vinculada ou fato gerador, reserva de vagas e cláusulas padrão de DEMO',
    priority: 'CRITICO',
    isTrap: false,
    rito: 'ambos',
    objetos: ['demo'],
    gatilhos: [],
    howToCheck:
      'Verifique: (1) Planilha de Custos e Formação de Preços baseada em CCT/ACT vigente da categoria; (2) adoção explícita de conta-depósito vinculada bloqueada para movimentação ou pagamento pelo fato gerador (art. 121, §3º); (3) previsão de reserva de vagas (egressos do sistema prisional e mulheres em situação de violência doméstica — art. 25, §9º e Res. CNJ); (4) cláusulas obrigatórias de repactuação, fiscalização trabalhista e responsabilidade subsidiária no Edital e Contrato.',
    legalBasis: 'Lei nº 14.133/2021, arts. 25 (§9º), 50, 92 (XVI), 121 (§3º) e 135; Resoluções CNJ nº 307/2019 e nº 497/2023.',
    defaultDiligenceText:
      'Adequação do processo de DEMO: juntar planilha de custos atualizada pela CCT vigente, definir controle por conta-depósito vinculada ou fato gerador, incluir cláusula de reserva de vagas (CNJ/art. 25, §9º) e revisar as cláusulas padrão de repactuação no Edital e Contrato.',
  },
  {
    id: 'p1-obj-obras-engenharia',
    gate: 1,
    section: 'Módulo de Objeto: Obras e Engenharia',
    title: 'ART/RRT/TRT, BDI, encargos sociais, orçamento sintético/analítico, cronograma, titularidade, BIM e Anexo 3',
    priority: 'CRITICO',
    isTrap: true,
    rito: 'ambos',
    objetos: ['obras'],
    gatilhos: [],
    howToCheck:
      'Confira: (1) ART/RRT/TRT de todos os projetos, especificações e orçamentos; (2) composição analítica de BDI (normal e diferenciado para equipamentos) e encargos sociais; (3) orçamento sintético e analítico referenciado em SINAPI/SICRO/SEINFRA; (4) cronograma físico-financeiro; (5) comprovação de titularidade/regularidade do imóvel; (6) adoção da modelagem BIM ou justificativa técnica expressa (art. 19, §3º).',
    trapAlert:
      'Pegadinha recorrente em Engenharia no TJCE: confira se todos os modelos de planilhas, declarações técnicas e anexos de engenharia foram efetivamente inseridos no Anexo 3 do Edital, evitando divergência entre o Projeto Básico e o corpo do Edital.',
    legalBasis: 'Lei nº 14.133/2021, arts. 19 (§3º — BIM), 23 (§2º), 45 e 46; Decreto nº 7.983/2013 (referência SINAPI/BDI).',
    defaultDiligenceText:
      'Complementar a instrução de engenharia com ART/RRT/TRT das peças técnicas, composições de BDI e encargos sociais, orçamento sintético/analítico, cronograma físico-financeiro, comprovação da titularidade do imóvel, manifestação sobre BIM (art. 19, §3º) e inserção integral dos modelos no Anexo 3 do Edital.',
  },
  {
    id: 'p1-obj-tic-cnj468',
    gate: 1,
    section: 'Módulo de Objeto: Soluções de TIC',
    title: 'PDTIC e Res. CNJ nº 468/2022, análise comparativa, TCO, padrões (ePing/eMag/ICP/e-ARQ), SegInfo e PoC',
    priority: 'CRITICO',
    isTrap: false,
    rito: 'ambos',
    objetos: ['tic'],
    gatilhos: [],
    howToCheck:
      'Verifique no ETP/TR de TIC: (1) alinhamento expresso ao PDTIC do TJCE e cumprimento integral do rito da Resolução CNJ nº 468/2022 (DOD, ETP-TIC, Análise de Riscos, TR-TIC); (2) estudo comparativo de soluções incluindo software livre/público e soluções de outros tribunais; (3) cálculo do Custo Total de Propriedade (TCO); (4) aderência aos padrões de interoperabilidade/acessibilidade/assinatura/gestão documental (ePing, eMag, ICP-Brasil, e-ARQ Brasil); (5) requisitos de Segurança da Informação e LGPD; (6) se houver Prova de Conceito (PoC), critérios objetivos de aprovação/reprovação.',
    legalBasis: 'Resolução CNJ nº 468/2022 (Guia de Contratações de STIC do Poder Judiciário); Lei nº 14.133/2021, art. 18 e art. 41.',
    defaultDiligenceText:
      'Adequação à Resolução CNJ nº 468/2022: comprovar alinhamento ao PDTIC, incluir comparativo com software livre/público e outros órgãos, demonstrar TCO, declarar aderência a ePing/eMag/ICP-Brasil/e-ARQ Brasil, inserir requisitos de Segurança da Informação e objetivar critérios de PoC (se aplicável).',
  },
  {
    id: 'p1-gatilho-vigencia-12m',
    gate: 1,
    section: 'Gatilho: Vigência > 12 Meses',
    title: 'Justificativa plurianual (art. 106, I), cálculo anual de garantia/PL e compatibilidade com o PPA',
    priority: 'CRITICO',
    isTrap: true,
    rito: 'ambos',
    objetos: 'todos',
    gatilhos: ['vigenciaMaior12Meses'],
    howToCheck:
      'Verifique: (1) caracterização formal como serviço ou fornecimento contínuo; (2) atesto motivado da maior vantagem econômica da contratação plurianual pela autoridade competente (art. 106, I); (3) previsão de verificação anual da existência de créditos orçamentários e vantajosidade (art. 106, II); (4) compatibilidade com o Plano Plurianual (PPA).',
    trapAlert:
      'Pegadinha matemática frequente: em contratos com vigência superior a 12 meses, o percentual da garantia contratual (até 5% — art. 98, parágrafo único) e a exigência de Patrimônio Líquido DEVEM ser calculados sobre o VALOR ANUAL do contrato, jamais sobre o valor plurianual acumulado.',
    legalBasis: 'Lei nº 14.133/2021, arts. 98 (parágrafo único), 106 (I, II e III) e 107; CF/88, art. 167, §1º (PPA).',
    defaultDiligenceText:
      'Juntar justificativa expressa de serviço/fornecimento contínuo e maior vantagem econômica plurianual (art. 106, I), atestar compatibilidade com o PPA e recalcular garantia contratual (até 5%) e Patrimônio Líquido sobre o valor ANUAL da contratação.',
  },

  // =========================================================================
  // PORTÃO 2: EDITAL, MINUTAS E JURÍDICO
  // =========================================================================
  {
    id: 'p2-gatilho-srp-portaria',
    gate: 2,
    section: 'Gatilho: Sistema de Registro de Preços (SRP)',
    title: 'Citação da Portaria TJCE nº 320/2025 na minuta da ARP, justificativa de IRP e regras de adesão',
    priority: 'CRITICO',
    isTrap: true,
    rito: 'ambos',
    objetos: 'todos',
    gatilhos: ['srp'],
    howToCheck:
      'Verifique: (1) enquadramento motivado nas hipóteses de cabimento do SRP; (2) realização da Intenção de Registro de Preços (IRP) ou justificativa formal de sua dispensa quando o TJCE for o único contratante (art. 86, §1º); (3) regras claras sobre permissão ou vedação de adesão ("carona") e limites de 50% por órgão / dobro do quantitativo total (art. 86, §§4º e 5º); (4) possibilidade de prorrogação da ARP por mais 1 ano (art. 84) e se haverá renovação de quantitativos.',
    trapAlert:
      'Pegadinha TJCE: confira se a minuta da Ata de Registro de Preços cita expressamente a Portaria TJCE nº 320/2025 (e não decretos federais antigos ou normativos revogados da Lei nº 8.666/93).',
    legalBasis: 'Lei nº 14.133/2021, arts. 82 a 86; Portaria TJCE nº 320/2025.',
    defaultDiligenceText:
      'Atualizar a minuta da ARP para referenciar expressamente a Portaria TJCE nº 320/2025, juntar justificativa quanto à dispensa/realização de IRP (art. 86, §1º) e definir objetivamente as regras e limites de adesão.',
  },
  {
    id: 'p2-gatilho-me-epp-80k',
    gate: 2,
    section: 'Gatilho: Lote/Item < R$ 80 mil (ME/EPP)',
    title: 'Exclusividade ME/EPP (ou cota reservada até 25%), observando limite anual em vigência > 12m, ou justificativa',
    priority: 'CRITICO',
    isTrap: true,
    rito: 'licitacao',
    objetos: 'todos',
    gatilhos: ['loteMenor80k'],
    howToCheck:
      'Confirme no Edital e no TR se os itens/lotes cujo valor estimado seja de até R$ 80.000,00 estão destinados exclusivamente à participação de ME/EPP (LC nº 123/2006, art. 48, I) e, para aquisição de bens divisíveis acima de R$ 80 mil, se há cota reservada de até 25% (art. 48, III), ou se consta justificativa técnica/econômica formal enquadrada no art. 49 da LC nº 123/2006.',
    trapAlert:
      'Pegadinha de cálculo anual: quando o contrato tiver vigência superior a 12 meses, o teto de R$ 80.000,00 para exclusividade ME/EPP deve ser aferido pelo valor ANUAL (12 meses), e não pelo valor plurianual total (art. 4º, §3º, da Lei nº 14.133/2021).',
    legalBasis: 'LC nº 123/2006, arts. 48 (I e III) e 49; Lei nº 14.133/2021, art. 4º (esp. §§1º a 3º).',
    defaultDiligenceText:
      'Adequar o Edital/TR para prever participação exclusiva de ME/EPP nos itens/lotes até R$ 80 mil (aferido pelo valor anual em contratos > 12 meses) e cota reservada de até 25% para bens divisíveis, ou apresentar justificativa formal com base no art. 49 da LC nº 123/2006.',
  },
  {
    id: 'p2-qualificacao-pl',
    gate: 2,
    section: 'Edital — Habilitação Econômica',
    title: 'Qualificação Econômico-Financeira — Patrimônio Líquido entre 5% e 10% por lote (e base anual se > 12m)',
    priority: 'PADRAO',
    isTrap: true,
    rito: 'licitacao',
    objetos: 'todos',
    gatilhos: [],
    howToCheck:
      'Verifique se a exigência de capital mínimo ou patrimônio líquido mínimo no Edital respeita o teto legal de 10% (prática padrão TJCE entre 5% e 10%) e se está claramente vinculada a cada lote disputado, com regra de somatório quando o licitante arrematar mais de um lote.',
    trapAlert:
      'Pegadinha dupla: (1) exigir patrimônio líquido sobre o valor global somado de todos os lotes restringe a competitividade — o cálculo deve ser POR LOTE; (2) em contratos com vigência superior a 12 meses, calcular obrigatoriamente sobre o valor ANUAL.',
    legalBasis: 'Lei nº 14.133/2021, art. 69, §4º; Jurisprudência consolidada do TCU.',
    defaultDiligenceText:
      'Retificar a cláusula de qualificação econômico-financeira no Edital para fixar a exigência de Patrimônio Líquido entre 5% e 10% calculado individualmente POR LOTE (e sobre o valor anual, caso a vigência supere 12 meses).',
  },
  {
    id: 'p2-criterio-julgamento',
    gate: 2,
    section: 'Edital — Critério de Julgamento',
    title: 'Critério de julgamento corretamente redigido no preâmbulo e cláusulas do Edital',
    priority: 'PADRAO',
    isTrap: true,
    rito: 'licitacao',
    objetos: 'todos',
    gatilhos: [],
    howToCheck:
      'Confira a coerência entre o parcelamento definido no ETP/TR (por item, por lote/grupo ou lote único) e o critério de julgamento declarado no preâmbulo do Edital, no corpo das cláusulas e no cadastro do sistema Banco do Brasil.',
    trapAlert:
      'Pegadinha clássica de redação no TJCE: quando a licitação possuir LOTE ÚNICO, utilize exatamente "Menor preço global" — NUNCA use "Menor preço global por lote" se houver apenas um lote.',
    legalBasis: 'Lei nº 14.133/2021, arts. 33 e 34.',
    defaultDiligenceText:
      'Corrigir a redação do critério de julgamento no preâmbulo e nas cláusulas do Edital (utilizando "Menor preço global" em caso de lote único, compatibilizando integralmente com o TR).',
  },
  {
    id: 'p2-minutas-revisao-formal',
    gate: 2,
    section: 'Minutas — Revisão Formal',
    title: 'Revisão formal das minutas: rodapé, numeração sequencial e prazo de resposta ao reequilíbrio',
    priority: 'PADRAO',
    isTrap: true,
    rito: 'ambos',
    objetos: 'todos',
    gatilhos: [],
    howToCheck:
      'Faça conferência de acabamento em todas as minutas (Edital, Contrato e/ou ARP): verifique numeração sequencial de cláusulas e anexos, remissões internas cruzadas, datas/índices de reajuste em sentido estrito (IPCA/INPC/ICT) e previsão obrigatória de prazo para a Administração responder a pedidos de restabelecimento do equilíbrio econômico-financeiro.',
    trapAlert:
      'Pegadinha de minutas reaproveitadas: sempre confira o RODAPÉ do Edital e do Contrato (número de pregão/processo errado de outro certame), a numeração sequencial das minutas e a presença expressa da cláusula de prazo de resposta para pedido de reequilíbrio (art. 92, XI).',
    legalBasis: 'Lei nº 14.133/2021, art. 25 e art. 92 (esp. incisos V, X e XI).',
    defaultDiligenceText:
      'Realizar revisão formal das minutas para corrigir rodapés, alinhar a numeração sequencial de cláusulas/anexos e inserir/conferir a cláusula de prazo máximo de resposta da Administração para pedidos de reequilíbrio econômico-financeiro (art. 92, XI).',
  },
  {
    id: 'p2-dotacao-lrf',
    gate: 2,
    section: 'Orçamento e LRF',
    title: 'Indicação de dotação orçamentária, disponibilidade financeira e declarações da LRF (arts. 16 e 17)',
    priority: 'CRITICO',
    isTrap: false,
    rito: 'ambos',
    objetos: 'todos',
    gatilhos: [],
    howToCheck:
      'Verifique a manifestação da Secretaria de Finanças/Orçamento confirmando a classificação orçamentária (dotação, elemento de despesa e fonte), a existência de saldo disponível (ressalvada a licitação por SRP, que exige indicação apenas antes da contratação, embora a adequação planejada deva constar) e, quando houver criação/expansão de despesa, a estimativa de impacto e declaração do ordenador (art. 16 da LRF).',
    legalBasis: 'Lei nº 14.133/2021, arts. 18 (caput), 72 (IV) e 150; LC nº 101/2000 (LRF), arts. 16 e 17.',
    defaultDiligenceText:
      'Solicitar à unidade financeira a indicação da dotação orçamentária compatível com o valor estimado atualizado e, sendo o caso, a declaração do ordenador de despesa conforme os arts. 16 e 17 da LRF.',
  },
  {
    id: 'p2-autorizacoes-competentes',
    gate: 2,
    section: 'Autorizações Administrativas',
    title: 'Autorizações do Secretário da área e da Presidência coerentes com valor estimado, objeto e PAC',
    priority: 'CRITICO',
    isTrap: true,
    rito: 'ambos',
    objetos: 'todos',
    gatilhos: [],
    howToCheck:
      'Confira as aprovações formais das autoridades competentes (aprovação do ETP/TR pelo Secretário da área demandante e autorização para instauração do procedimento pela Presidência/Ordenador de Despesas), verificando assinatura eletrônica válida.',
    trapAlert:
      'Pegadinha de atualização tardia: se a pesquisa de preços ou o objeto sofreram alteração relevante após a autorização inicial, o valor e a descrição autorizados pela Presidência ficam desatualizados e exigem nova ratificação antes da fase externa.',
    legalBasis: 'Lei nº 14.133/2021, arts. 18 e 72 (VIII); Regimento e delegações internas do TJCE.',
    defaultDiligenceText:
      'Juntar ou ratificar as autorizações do Secretário da área e da Presidência para refletir exatamente o objeto, o código do PAC e o valor estimado consolidado nos autos.',
  },
  {
    id: 'p2-parecer-conjur',
    gate: 2,
    section: 'Controle Prévio de Legalidade (CONJUR)',
    title: 'Encaminhamento à CONJUR, Parecer Jurídico emitido e cumprimento comprovado de todas as ressalvas',
    priority: 'CRITICO',
    isTrap: false,
    rito: 'ambos',
    objetos: 'todos',
    gatilhos: [],
    howToCheck:
      'Verifique se o processo foi submetido ao controle prévio de legalidade da Consultoria Jurídica (CONJUR), se o Parecer Jurídico está juntado aos autos (ou enquadrado em parecer referencial aplicável com lista de verificação assinada) e, havendo recomendações ou ressalvas condicionantes, se há despacho ou documento comprovando o atendimento item a item.',
    legalBasis: 'Lei nº 14.133/2021, art. 53 (caput, §§1º, 4º e 5º) e art. 72, III.',
    defaultDiligenceText:
      'Encaminhar os autos à CONJUR para controle prévio de legalidade (art. 53) ou juntar manifestação objetiva comprovando o integral cumprimento de cada ressalva e recomendação constante no Parecer Jurídico.',
  },

  // =========================================================================
  // PORTÃO 3: FASE EXTERNA / ENCERRAMENTO — LICITAÇÃO
  // =========================================================================
  {
    id: 'p3-lic-divulgacao-pncp',
    gate: 3,
    section: 'Publicidade e Prazos (Licitação)',
    title: 'Divulgação obrigatória no PNCP, Portal do TJCE e sistema BB, respeitando prazos mínimos do art. 55',
    priority: 'CRITICO',
    isTrap: false,
    rito: 'licitacao',
    objetos: 'todos',
    gatilhos: [],
    howToCheck:
      'Confirme a publicação integral do Edital e anexos no PNCP (condição de eficácia), no Portal de Transparência do TJCE, no Diário da Justiça Eletrônico (extrato) e no sistema Licitações-e do Banco do Brasil (BB). Valide o prazo mínimo entre divulgação e abertura de propostas: 8 dias úteis (bens), 10 dias úteis (serviços comuns e obras/serviços comuns de engenharia), 15 dias úteis (critério técnica/maior retorno), 25 dias úteis (serviços/obras especiais) ou 35 dias úteis (contratação integrada).',
    legalBasis: 'Lei nº 14.133/2021, arts. 54 (caput e §1º), 55 e 94.',
    defaultDiligenceText:
      'Juntar os comprovantes de divulgação integral do Edital e anexos no PNCP, no Portal do TJCE e no sistema do Banco do Brasil (BB), certificando o cumprimento integral do prazo mínimo do art. 55 da Lei nº 14.133/2021.',
  },
  {
    id: 'p3-lic-impugnacoes-esclarecimentos',
    gate: 3,
    section: 'Esclarecimentos e Impugnações',
    title: 'Tratamento tempestivo de esclarecimentos e impugnações (com reabertura de prazo se afetar proposta)',
    priority: 'PADRAO',
    isTrap: false,
    rito: 'licitacao',
    objetos: 'todos',
    gatilhos: [],
    howToCheck:
      'Verifique se todos os pedidos de esclarecimento e impugnações (protocolados até 3 dias úteis antes da abertura) foram respondidos e divulgados no sítio oficial em até 3 dias úteis (limitado ao último dia útil anterior à abertura). Caso tenha havido retificação do Edital que afete a formulação das propostas, confirme a republicação e reabertura integral do prazo.',
    legalBasis: 'Lei nº 14.133/2021, art. 55, §1º, e art. 164.',
    defaultDiligenceText:
      'Juntar as respostas aos pedidos de esclarecimento/impugnações e comprovar sua divulgação no PNCP/BB (ou certificar nos autos a inexistência de questionamentos), verificando a necessidade de reabertura de prazo caso o Edital tenha sido alterado.',
  },
  {
    id: 'p3-lic-sessao-negociacao-bb',
    gate: 3,
    section: 'Sessão Pública e Julgamento',
    title: 'Negociação com melhor classificado, empate ficto (LC 123/2006) e aderência proposta BB × Edital × catálogos',
    priority: 'CRITICO',
    isTrap: false,
    rito: 'licitacao',
    objetos: 'todos',
    gatilhos: [],
    howToCheck:
      'Verifique na ata da sessão do BB: (1) tentativa efetiva de negociação de condições mais vantajosas com o primeiro colocado (art. 61); (2) verificação e aplicação do empate ficto/direito de preferência para ME/EPP (5% no pregão / 10% na concorrência); (3) conferência técnica da proposta ajustada ao último lance contra as especificações do Edital/TR, catálogos/fichas técnicas e valor estimado máximo aceitável.',
    legalBasis: 'Lei nº 14.133/2021, arts. 59, 60 e 61; LC nº 123/2006, arts. 44 e 45.',
    defaultDiligenceText:
      'Juntar a ata completa da sessão no BB comprovando a negociação (art. 61), a verificação de preferência ME/EPP, o parecer técnico de aceitabilidade da proposta/catálogos e a proposta final readequada ao lance vencedor.',
  },
  {
    id: 'p3-lic-habilitacao-cadastros',
    gate: 3,
    section: 'Habilitação e Cadastros Impeditivos',
    title: 'Habilitação completa: regularidade fiscal/trabalhista, declarações, atestado técnico e CEIS/CNEP/CNJ/TCU',
    priority: 'CRITICO',
    isTrap: false,
    rito: 'licitacao',
    objetos: 'todos',
    gatilhos: [],
    howToCheck:
      'Confira a vigência e autenticidade de todas as certidões (Federal/PGFN, Estadual, Municipal, FGTS, CNDT), balanço/PL exigido, declarações obrigatórias (art. 63, I e IV; art. 7º, XXXIII CF), atestado(s) de capacidade técnica compatível(is) com o TR e a consulta consolidada de idoneidade/impedimentos (CEIS, CNEP, CNJ — Improbidade e TCU — Inidôneos) em nome da licitante e de seu sócio majoritário.',
    legalBasis: 'Lei nº 14.133/2021, arts. 62 a 70 e art. 91, §4º.',
    defaultDiligenceText:
      'Complementar os autos com as certidões de regularidade fiscal/trabalhista válidas, declarações do edital, análise técnica dos atestados de capacidade e consultas atualizadas no CEIS, CNEP, CNJ e TCU (incluindo sócio majoritário).',
  },
  {
    id: 'p3-lic-fase-recursal',
    gate: 3,
    section: 'Fase Recursal (Art. 165)',
    title: 'Fase recursal rigorosamente conforme art. 165 (intenção sem mérito + prazos 3/3/3/10 dias úteis)',
    priority: 'CRITICO',
    isTrap: true,
    rito: 'licitacao',
    objetos: 'todos',
    gatilhos: [],
    howToCheck:
      'Confirme o registro da fase recursal única (ou por fase, se invertida) na ata: (1) manifestação imediata da intenção de recorrer; (2) prazo de 3 dias úteis para apresentação das razões recursais; (3) 3 dias úteis para contrarrazões; (4) 3 dias úteis para o agente de contratação/pregoeiro reconsiderar ou encaminhar; (5) até 10 dias úteis para decisão fundamentada da autoridade superior.',
    trapAlert:
      'Pegadinha gravíssima na Lei nº 14.133/2021: diferentemente da Lei do Pregão antiga, a manifestação da intenção de recorrer NÃO exige motivação prévia para admissibilidade — o pregoeiro NÃO pode rejeitar a intenção analisando o mérito do recurso na sessão (apenas tempestividade/legitimidade).',
    legalBasis: 'Lei nº 14.133/2021, art. 165, I, §§1º e 2º.',
    defaultDiligenceText:
      'Certificar a regularidade da fase recursal nos moldes do art. 165 da Lei nº 14.133/2021, observando a ausência de juízo de mérito na admissibilidade da intenção de recurso e o estrito cumprimento dos prazos de 3/3/3/10 dias úteis.',
  },
  {
    id: 'p3-lic-adjudicacao-homologacao',
    gate: 3,
    section: 'Encerramento da Licitação',
    title: 'Adjudicação e Homologação pela autoridade superior (art. 71, IV), assinadas e registradas no BB e PNCP',
    priority: 'CRITICO',
    isTrap: false,
    rito: 'licitacao',
    objetos: 'todos',
    gatilhos: [],
    howToCheck:
      'Verifique se tanto a Adjudicação do objeto quanto a Homologação do certame foram praticadas pela autoridade superior competente (na Lei nº 14.133/2021, o pregoeiro não adjudica — ambos os atos são da autoridade superior, art. 71, IV), devidamente assinadas nos autos e registradas no sistema BB e no PNCP.',
    legalBasis: 'Lei nº 14.133/2021, art. 71, IV, e art. 94.',
    defaultDiligenceText:
      'Providenciar a emissão e assinatura do Termo de Adjudicação e Homologação pela autoridade superior competente (art. 71, IV) e juntar os comprovantes de registro no sistema BB e no PNCP.',
  },

  // =========================================================================
  // PORTÃO 3: ENCERRAMENTO — INEXIGIBILIDADE (CONTRATAÇÃO DIRETA)
  // =========================================================================
  {
    id: 'p3-inex-enquadramento-art74',
    gate: 3,
    section: 'Fundamentação da Inexigibilidade',
    title: 'Caracterização técnica da inviabilidade de competição (art. 74: I, II, III ou V) e risco de dependência (TIC)',
    priority: 'CRITICO',
    isTrap: false,
    rito: 'inexigibilidade',
    objetos: 'todos',
    gatilhos: [],
    howToCheck:
      'Verifique o enquadramento preciso no art. 74: (Inc. I — Exclusividade) carta/atestado de exclusividade idôneo acompanhado de diligência real da Administração para confirmar sua veracidade; (Inc. II — Artista) consagração e contrato de exclusividade permanente do empresário (não apenas para a data); (Inc. III — Serviços técnicos especializados) natureza predominantemente intelectual, notória especialização comprovada e vedação expressa à subcontratação; (Inc. V — Imóvel) laudo de avaliação prévia, certificação de inexistência de imóvel público vago e justificativa da singularidade de localização/instalações. Se TIC, avaliar risco de dependência tecnológica (lock-in).',
    legalBasis: 'Lei nº 14.133/2021, art. 72, V e VI, e art. 74 (incisos I, II, III e V, §§1º a 5º); Res. CNJ nº 468/2022 (se TIC).',
    defaultDiligenceText:
      'Fortalecer a justificativa técnica de inviabilidade de competição no inciso específico do art. 74 (incluindo diligência de veracidade da carta de exclusividade, vedação à subcontratação no inc. III ou certificação de inexistência de imóvel público no inc. V, e mitigação de lock-in se for TIC).',
  },
  {
    id: 'p3-inex-justificativa-preco',
    gate: 3,
    section: 'Justificativa de Preço (Art. 23, §4º)',
    title: 'Justificativa de preço via notas fiscais ou contratos do próprio fornecedor nos últimos 12 meses',
    priority: 'CRITICO',
    isTrap: true,
    rito: 'inexigibilidade',
    objetos: 'todos',
    gatilhos: [],
    howToCheck:
      'Verifique se o preço proposto está demonstrado mediante notas fiscais emitidas pelo próprio contratado para outros órgãos públicos ou clientes privados, ou contratos/empenhos vigentes celebrados nos últimos 12 meses para objeto de mesma natureza ou similar, demonstrando compatibilidade com os valores de mercado praticados pelo fornecedor.',
    trapAlert:
      'Pegadinha recorrente em Inexigibilidade: não tente "forçar" 3 orçamentos de concorrentes (o que contradiz a própria inviabilidade de competição!). A prova correta é a do art. 23, §4º: notas fiscais/contratos do PRÓPRIO fornecedor nos últimos 12 meses (ou tabela pública oficial).',
    legalBasis: 'Lei nº 14.133/2021, art. 23, §4º, e art. 72, VII.',
    defaultDiligenceText:
      'Instruir a justificativa de preço nos exatos termos do art. 23, § 4º, da Lei nº 14.133/2021, juntando notas fiscais ou contratos recentes (últimos 12 meses) celebrados pelo próprio fornecedor com outros contratantes para objeto similar.',
  },
  {
    id: 'p3-inex-habilitacao-orcamento',
    gate: 3,
    section: 'Habilitação e Compatibilidade',
    title: 'Habilitação completa do contratado, regularidade fiscal/trabalhista, CEIS/CNEP/CADIN e dotação',
    priority: 'CRITICO',
    isTrap: false,
    rito: 'inexigibilidade',
    objetos: 'todos',
    gatilhos: [],
    howToCheck:
      'Confira a juntada dos documentos de habilitação jurídica, qualificação técnica pertinente, certidões válidas de regularidade fiscal (Federal, Estadual, Municipal), FGTS e CNDT, consultas atualizadas de ausência de impedimentos (CEIS, CNEP, CNJ, TCU e CADIN) e confirmação da reserva/disponibilidade orçamentária para a contratação direta.',
    legalBasis: 'Lei nº 14.133/2021, art. 72, IV e V, arts. 62 a 68 e art. 91, §4º.',
    defaultDiligenceText:
      'Juntar documentação atualizada de habilitação jurídica e regularidade fiscal/trabalhista do contratado, bem como consultas negativas no CEIS, CNEP, CNJ/TCU e CADIN e a demonstração de compatibilidade orçamentária.',
  },
  {
    id: 'p3-inex-autorizacao-pncp',
    gate: 3,
    section: 'Autorização e Publicidade (Art. 72)',
    title: 'Autorização da Autoridade Competente (art. 72, VIII) e divulgação obrigatória no PNCP e Portal TJCE',
    priority: 'CRITICO',
    isTrap: true,
    rito: 'inexigibilidade',
    objetos: 'todos',
    gatilhos: [],
    howToCheck:
      'Verifique a emissão do Ato de Autorização da contratação direta pela Autoridade Competente (art. 72, VIII) e a disponibilização obrigatória do ato que autoriza a contratação direta ou o extrato decorrente do contrato no PNCP e no Portal do TJCE (art. 72, parágrafo único, e art. 94, II — prazo de 10 dias úteis para contratos de contratação direta).',
    trapAlert:
      'Pegadinha de nomenclatura frequente: na Contratação Direta sob a Lei nº 14.133/2021, NÃO utilize "Termo de Ratificação" (Lei 8.666) nem "Termo de Homologação de licitação" — o ato jurídico correto é a "Autorização da Autoridade Competente" (art. 72, VIII).',
    legalBasis: 'Lei nº 14.133/2021, art. 72 (VIII e parágrafo único) e art. 94, II.',
    defaultDiligenceText:
      'Emitir o Ato de Autorização da Autoridade Competente nos termos do art. 72, VIII, da Lei nº 14.133/2021 (substituindo eventual denominação inadequada de homologação/ratificação) e comprovar a divulgação no PNCP e no Portal do TJCE.',
  },
];
