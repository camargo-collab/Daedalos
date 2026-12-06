import { PersistedChecklistState } from '../types/checklist';
import { SCHEMA_VERSION } from '../utils/checklistEngine';

export function createSampleProcessState(): PersistedChecklistState {
  return {
    version: SCHEMA_VERSION,
    updatedAt: new Date().toISOString(),
    sobrietyMode: false,
    metadata: {
      numeroProcesso: '8512489-42.2026.8.06.0000',
      areaDemandante: 'Secretaria de Tecnologia da Informação (SETIN)',
      objetoResumido:
        'Registro de Preços para subscrição de solução de backup corporativo em nuvem e suporte técnico especializado (36 meses)',
    },
    triage: {
      rito: 'licitacao',
      objeto: 'tic',
      srp: true,
      vigenciaMaior12Meses: true,
      loteMenor80k: false,
    },
    responses: {
      'p1-abertura-segregacao': {
        status: 'S',
        docRef: 'fls. 001–006',
        observation: '',
      },
      'p1-dfd-pac': {
        status: 'S',
        docRef: 'fls. 007–012',
        observation: '',
      },
      'p1-etp-obrigatorio': {
        status: 'S',
        docRef: 'fls. 015–048',
        observation: '',
      },
      'p1-mapa-riscos': {
        status: 'EP',
        docRef: 'fls. 049–054',
        observation:
          'O preâmbulo do Mapa de Riscos ainda menciona número de processo anterior e não foi atualizado após a versão final do TR.',
      },
      'p1-pesquisa-precos-licitacao': {
        status: 'S',
        docRef: 'fls. 055–089',
        observation: '',
      },
      'p1-tr-recebimento-vigencia': {
        status: 'S',
        docRef: 'fls. 090–134',
        observation: '',
      },
      'p1-sancoes-manual-tjce': {
        status: 'N',
        docRef: 'fl. 126',
        observation:
          'Cláusula 14.2 do TR aplica multa moratória sobre o valor global da Ata de Registro de Preços. Ajustar para incidir sobre a parcela em atraso conforme Manual de Penalidades do TJCE.',
      },
      'p1-gestao-fiscalizacao-tr': {
        status: 'S',
        docRef: 'fls. 118–122',
        observation: '',
      },
      'p1-obj-tic-cnj468': {
        status: 'S',
        docRef: 'fls. 022–045',
        observation: '',
      },
      'p1-gatilho-vigencia-12m': {
        status: 'S',
        docRef: 'fls. 039–041',
        observation: '',
      },
      'p2-gatilho-srp-portaria': {
        status: 'N',
        docRef: 'fl. 168',
        observation:
          'Minuta da ARP ainda cita decreto federal revogado em vez da Portaria TJCE nº 320/2025 e carece de justificativa formal quanto à dispensa de IRP.',
      },
      'p2-qualificacao-pl': {
        status: 'S',
        docRef: 'fl. 151',
        observation: '',
      },
      'p2-criterio-julgamento': {
        status: 'S',
        docRef: 'fl. 142',
        observation: '',
      },
      'p2-minutas-revisao-formal': {
        status: 'EP',
        docRef: 'fls. 142–182',
        observation:
          'Rodapé da minuta de contrato apresenta numeração de pregão de exercício anterior; inserir prazo objetivo de resposta ao pedido de reequilíbrio (art. 92, XI).',
      },
      'p2-dotacao-lrf': {
        status: 'S',
        docRef: 'fl. 185',
        observation: '',
      },
      'p2-autorizacoes-competentes': {
        status: 'S',
        docRef: 'fls. 188–190',
        observation: '',
      },
      'p2-parecer-conjur': {
        status: null,
        docRef: '',
        observation: '',
      },
    },
  };
}
