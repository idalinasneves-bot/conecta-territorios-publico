import { diaIsoLocal } from '../dominio/datas.js'

const UM_DIA_EM_MILISSEGUNDOS = 24 * 60 * 60 * 1000

export const COMUNIDADES_DO_TERRITORIO = [
  'Aldeia Piaçaguera',
  'Aldeia Itapuã',
  'Aldeia Guaviraty',
  'Comunidade Caiçara do Una'
]

function dataRelativa(referencia, dias) {
  return diaIsoLocal(new Date(referencia.getTime() + dias * UM_DIA_EM_MILISSEGUNDOS))
}

export function criarEncaminhamento({
  id,
  orgao,
  dataEncaminhamento = null,
  prazoEsperado,
  devolutivas = [],
  anexos = []
}) {
  return { id, orgao, dataEncaminhamento, prazoEsperado, devolutivas, anexos }
}

/**
 * Dataset de demonstração da Versão 1 — concentra as seis Situações da Demanda,
 * Encaminhamentos paralelos, Prazo Vencido e Demandas Restritas à Comunidade.
 * As coordenadas correspondem a referências regionais públicas da Terra Indígena
 * Piaçaguera (divisa Peruíbe/Itanhaém, eixo da SP-055 e faixa de restinga), sem
 * apontar para moradias individuais.
 */
export function criarDemandasFicticias(referencia) {
  return [
    {
      protocolo: 'CT-2026-0001',
      coordenadas: { latitude: -24.2485, longitude: -46.925 },
      comunidade: 'Aldeia Piaçaguera',
      escopo: { tipo: 'uma', comunidades: ['Aldeia Piaçaguera'] },
      origem: { tipo: 'Nova' },
      tematicas: ['Educação'],
      prioridade: 'Alta',
      relatoOriginal:
        'Falta transporte escolar para as crianças da aldeia no período da tarde. As famílias pedem que a Prefeitura informe se haverá ônibus no próximo ano letivo.',
      publicadaEm: null,
      arquivadaEm: null,
      encaminhamentos: [],
      historico: []
    },
    {
      protocolo: 'CT-2026-0002',
      coordenadas: { latitude: -24.2425, longitude: -46.9151 },
      comunidade: 'Aldeia Itapuã',
      escopo: { tipo: 'uma', comunidades: ['Aldeia Itapuã'] },
      origem: { tipo: 'PGTA', referencia: 'PGTA da Terra Indígena Piaçaguera, p. 24' },
      tematicas: ['Saúde', 'Outros'],
      prioridade: 'Média',
      visibilidade: 'Pública',
      relatoOriginal:
        'A comunidade pede que o posto de saúde informe os horários de atendimento da equipe de enfermagem e como solicitar visita domiciliar.',
      publicadaEm: dataRelativa(referencia, -60),
      arquivadaEm: null,
      encaminhamentos: [],
      historico: []
    },
    {
      protocolo: 'CT-2026-0003',
      comunidade: 'Aldeia Guaviraty',
      escopo: { tipo: 'varias', comunidades: ['Aldeia Piaçaguera', 'Aldeia Guaviraty'] },
      origem: { tipo: 'PGTA', referencia: 'PGTA da Terra Indígena Piaçaguera, p. 51' },
      tematicas: ['Infraestrutura'],
      prioridade: 'Alta',
      relatoOriginal:
        'O caminho de acesso à aldeia fica alagado na época das chuvas e o ônibus escolar não consegue passar. Pedimos avaliação técnica para drenagem da via.',
      publicadaEm: dataRelativa(referencia, -45),
      arquivadaEm: null,
      encaminhamentos: [
        criarEncaminhamento({
          id: 'ENC-003-1',
          orgao: 'Secretaria Municipal de Obras de Peruíbe',
          dataEncaminhamento: dataRelativa(referencia, -40),
          prazoEsperado: dataRelativa(referencia, -5)
        }),
        criarEncaminhamento({
          id: 'ENC-003-2',
          orgao: 'Fundação Nacional dos Povos Indígenas (FUNAI)',
          dataEncaminhamento: dataRelativa(referencia, -35),
          prazoEsperado: dataRelativa(referencia, 30)
        })
      ],
      historico: []
    },
    {
      protocolo: 'CT-2026-0004',
      coordenadas: { latitude: -24.2635, longitude: -46.931 },
      comunidade: 'Aldeia Piaçaguera',
      escopo: { tipo: 'todas', comunidades: COMUNIDADES_DO_TERRITORIO },
      origem: { tipo: 'PGTA', referencia: 'PGTA da Terra Indígena Piaçaguera, p. 33' },
      tematicas: ['Meio Ambiente', 'Território e Cultura'],
      prioridade: 'Alta',
      visibilidade: 'Pública',
      relatoOriginal:
        'A comunidade solicita apoio para conter o avanço de espécies exóticas na área de restinga usada na coleta de frutos e na prática de medicina tradicional.',
      publicadaEm: dataRelativa(referencia, -90),
      arquivadaEm: null,
      encaminhamentos: [
        criarEncaminhamento({
          id: 'ENC-004-1',
          orgao: 'Instituto Chico Mendes de Conservação da Biodiversidade (ICMBio)',
          dataEncaminhamento: dataRelativa(referencia, -85),
          prazoEsperado: dataRelativa(referencia, -20)
        }),
        criarEncaminhamento({
          id: 'ENC-004-2',
          orgao: 'Fundação Florestal',
          dataEncaminhamento: dataRelativa(referencia, -80),
          prazoEsperado: dataRelativa(referencia, 15),
          devolutivas: [
            {
              data: dataRelativa(referencia, -5),
              autor: 'Moderador Comunitário',
              conteudo:
                'Comunicado recebido informando que a visita técnica está prevista para dezembro.',
              resultado: 'Parcial'
            }
          ]
        })
      ],
      historico: []
    },
    {
      protocolo: 'CT-2026-0005',
      comunidade: 'Aldeia Itapuã',
      escopo: { tipo: 'uma', comunidades: ['Aldeia Itapuã'] },
      origem: { tipo: 'Nova' },
      tematicas: ['Educação', 'Território e Cultura'],
      prioridade: 'Média',
      relatoOriginal:
        'Pedimos que a escola da aldeia inclua atividades de língua guarani no calendário do ano que vem, com participação dos mais velhos.',
      publicadaEm: dataRelativa(referencia, -120),
      arquivadaEm: null,
      encaminhamentos: [
        criarEncaminhamento({
          id: 'ENC-005-1',
          orgao: 'Secretaria Municipal de Educação de Peruíbe',
          dataEncaminhamento: dataRelativa(referencia, -110),
          prazoEsperado: dataRelativa(referencia, -60),
          devolutivas: [
            {
              data: dataRelativa(referencia, -70),
              autor: 'Moderador Comunitário',
              conteudo:
                'A escola informou que avaliaria a proposta durante o planejamento anual.',
              resultado: 'Parcial'
            },
            {
              data: dataRelativa(referencia, -30),
              autor: 'Moderador Comunitário',
              conteudo:
                'O projeto pedagógico passou a incluir duas atividades de língua guarani por mês.',
              resultado: 'Atendida'
            }
          ]
        })
      ],
      historico: []
    },
    {
      protocolo: 'CT-2026-0006',
      coordenadas: { latitude: -24.2712, longitude: -46.9385 },
      comunidade: 'Comunidade Caiçara do Una',
      escopo: { tipo: 'uma', comunidades: ['Comunidade Caiçara do Una'] },
      origem: { tipo: 'Nova' },
      tematicas: ['Economia e Sustentabilidade'],
      prioridade: 'Baixa',
      visibilidade: 'Restrita à Comunidade',
      relatoOriginal:
        'Pedido de apoio para comercializar pescado na feira municipal. A comunidade decidiu suspender o pedido até a próxima assembleia.',
      publicadaEm: dataRelativa(referencia, -150),
      arquivadaEm: dataRelativa(referencia, -20),
      encaminhamentos: [
        criarEncaminhamento({
          id: 'ENC-006-1',
          orgao: 'Secretaria Municipal de Agricultura e Pesca',
          dataEncaminhamento: dataRelativa(referencia, -140),
          prazoEsperado: dataRelativa(referencia, -40),
          devolutivas: [
            {
              data: dataRelativa(referencia, -100),
              autor: 'Moderador Comunitário',
              conteudo:
                'A Secretaria informou que não há vaga na feira neste semestre.',
              resultado: 'Não Atendida'
            }
          ]
        })
      ],
      historico: []
    },
    {
      protocolo: 'CT-2026-0007',
      coordenadas: { latitude: -24.2333, longitude: -46.946 },
      comunidade: 'Aldeia Itapuã',
      escopo: { tipo: 'uma', comunidades: ['Aldeia Itapuã'] },
      origem: { tipo: 'PGTA', referencia: 'PGTA da Terra Indígena Piaçaguera, p. 40' },
      tematicas: ['Saúde'],
      prioridade: 'Média',
      relatoOriginal:
        'A comunidade pediu que a equipe de enfermagem divulgasse os horários de atendimento e o caminho para solicitar visita domiciliar.',
      publicadaEm: dataRelativa(referencia, -180),
      concluidaEm: dataRelativa(referencia, -10),
      arquivadaEm: null,
      encaminhamentos: [
        criarEncaminhamento({
          id: 'ENC-007-1',
          orgao: 'Secretaria Municipal de Saúde de Peruíbe',
          dataEncaminhamento: dataRelativa(referencia, -170),
          prazoEsperado: dataRelativa(referencia, -90),
          devolutivas: [
            {
              data: dataRelativa(referencia, -20),
              autor: 'Moderador Comunitário',
              conteudo:
                'A Secretaria confirmou a divulgação dos horários na unidade e o fluxo de visita domiciliar.',
              resultado: 'Atendida'
            }
          ]
        })
      ],
      historico: []
    }
  ]
}
