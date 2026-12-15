import { formatarDataCurta } from './datas.js'
import { resumirPrazoDoEncaminhamento } from './prazo.js'
import { TIPO_ORGAO, TIPO_TEMATICA } from './revisao.js'
import {
  VISIBILIDADE_PUBLICA,
  visibilidadeDa
} from './visibilidade.js'

/**
 * Conteúdo consultivo da Sugestão Consultiva de IA: catálogo único de Órgãos
 * Responsáveis, Temáticas combináveis, Alerta de Semelhança / Recorrência e
 * Resumo Executivo coletivo. Nenhuma função daqui sugere Prioridade da Demanda
 * nem reescreve o Relato Original.
 */

export const TEMATICA_OUTROS = 'Outros'

/**
 * Temáticas de trabalho da Versão 1. Os eixos do PGTA são a referência
 * organizativa; a moderação pode combinar várias Temáticas e criar uma
 * categoria própria da Comunidade pelo fluxo de Editar.
 */
export const CATALOGO_TEMATICAS = [
  'Educação',
  'Saúde',
  'Infraestrutura',
  'Economia e Sustentabilidade',
  'Meio Ambiente',
  'Território e Cultura',
  'Fortalecimento das Mulheres',
  'Inclusão das Pessoas LGBTQIAPN+',
  TEMATICA_OUTROS
]

/**
 * Catálogo único de Órgãos Responsáveis citados no PGTA da Terra Indígena
 * Piaçaguera e nos encaminhamentos fictícios da Versão 1.
 */
export const CATALOGO_ORGAOS = [
  'Fundação Nacional dos Povos Indígenas (FUNAI)',
  'Ministério dos Povos Indígenas (MPI)',
  'Secretaria de Saúde Indígena (SESAI/MS)',
  'Distrito Sanitário Especial Indígena — Litoral Sul (DSEI Litoral Sul)',
  'Ministério da Educação (MEC) — Secadi',
  'Fundo Nacional de Desenvolvimento da Educação (FNDE)',
  'Polícia Federal (PF)',
  'Comitê Interministerial de Desintrusão de Terras Indígenas',
  'Ministério Público Federal (MPF)',
  'Instituto Brasileiro do Meio Ambiente e dos Recursos Naturais Renováveis (Ibama)',
  'Instituto Chico Mendes de Conservação da Biodiversidade (ICMBio)',
  'Fundação Florestal',
  'Agência Nacional de Mineração (ANM)',
  'Ministério do Desenvolvimento Agrário e Agricultura Familiar (MDA)',
  'Ministério do Turismo',
  'Ministério das Mulheres',
  'Secretaria da Educação do Estado de São Paulo (Seduc-SP)',
  'Secretaria de Segurança Pública do Estado de São Paulo (SSP-SP)',
  'Secretaria da Justiça e Cidadania do Estado de São Paulo (SJC-SP / CPPI)',
  'Núcleo de Ação Local (NAL)',
  'Secretaria de Meio Ambiente, Infraestrutura e Logística do Estado de São Paulo (Semil/SP)',
  'Companhia Ambiental do Estado de São Paulo (Cetesb)',
  'Coordenadoria de Assistência Técnica Integral (CATI/SP)',
  'Secretaria de Turismo do Estado de São Paulo',
  'Secretaria de Cultura e Economia Criativa do Estado de São Paulo (ProAC)',
  'Conselho Estadual dos Povos Indígenas de São Paulo (Cepisp)',
  'Prefeitura Municipal de Peruíbe',
  'Secretaria Municipal de Educação de Peruíbe',
  'Secretaria Municipal de Saúde de Peruíbe',
  'Secretaria Municipal de Obras de Peruíbe',
  'Secretaria Municipal de Agricultura e Pesca',
  'Secretaria Municipal de Turismo de Peruíbe',
  'Conselho de Alimentação Escolar (CAE) de Peruíbe',
  'Companhia de Saneamento Básico do Estado de São Paulo (Sabesp)',
  'Elektro Redes S.A.',
  'Comissão Pró-Índio de São Paulo (CPI-SP)',
  'Associação Cultive Resistência',
  'Associação Garupa',
  'Universidades',
  'Organizações do Movimento Indígena',
  'Organizações de Mulheres Indígenas',
  'Coletivos LGBTQIAPN+ Indígenas'
]

/**
 * Termos do Relato Original associados a Temáticas e a Órgãos Responsáveis.
 * Vários grupos podem casar com o mesmo relato, produzindo Temáticas
 * combinadas e mais de uma possibilidade de Órgão Responsável.
 */
const SUGESTOES_POR_TERMO = [
  {
    termos: [
      'saúde',
      'posto de saúde',
      'enfermagem',
      'visita domiciliar',
      'médic',
      'vacina',
      'agente indígena de saúde',
      'aisan'
    ],
    tematicas: ['Saúde'],
    orgaos: [
      'Secretaria Municipal de Saúde de Peruíbe',
      'Secretaria de Saúde Indígena (SESAI/MS)',
      'Distrito Sanitário Especial Indígena — Litoral Sul (DSEI Litoral Sul)'
    ]
  },
  {
    termos: [
      'escola',
      'transporte escolar',
      'educação',
      'professor',
      'ano letivo',
      'merenda',
      'ensino médio',
      'material didático'
    ],
    tematicas: ['Educação'],
    orgaos: [
      'Secretaria Municipal de Educação de Peruíbe',
      'Secretaria da Educação do Estado de São Paulo (Seduc-SP)',
      'Fundo Nacional de Desenvolvimento da Educação (FNDE)',
      'Ministério da Educação (MEC) — Secadi'
    ]
  },
  {
    termos: [
      'estrada',
      'caminho',
      'drenagem',
      'alagad',
      'ônibus',
      'acesso',
      'energia',
      'luz elétrica',
      'abastecimento de água',
      'saneamento',
      'passarela',
      'sp-55'
    ],
    tematicas: ['Infraestrutura'],
    orgaos: [
      'Secretaria Municipal de Obras de Peruíbe',
      'Companhia de Saneamento Básico do Estado de São Paulo (Sabesp)',
      'Elektro Redes S.A.',
      'Secretaria de Meio Ambiente, Infraestrutura e Logística do Estado de São Paulo (Semil/SP)'
    ]
  },
  {
    termos: [
      'pescado',
      'feira',
      'renda',
      'artesanato',
      'comercializar',
      'turismo',
      'roça',
      'plantio',
      'piscicultura',
      'agricultura'
    ],
    tematicas: ['Economia e Sustentabilidade'],
    orgaos: [
      'Secretaria Municipal de Agricultura e Pesca',
      'Coordenadoria de Assistência Técnica Integral (CATI/SP)',
      'Ministério do Turismo',
      'Secretaria de Turismo do Estado de São Paulo'
    ]
  },
  {
    termos: [
      'restinga',
      'espécies exóticas',
      'meio ambiente',
      'frutos',
      'biodiversidade',
      'mata atlântica',
      'palmito',
      'mineração',
      'lixo'
    ],
    tematicas: ['Meio Ambiente'],
    orgaos: [
      'Instituto Chico Mendes de Conservação da Biodiversidade (ICMBio)',
      'Instituto Brasileiro do Meio Ambiente e dos Recursos Naturais Renováveis (Ibama)',
      'Companhia Ambiental do Estado de São Paulo (Cetesb)',
      'Secretaria de Meio Ambiente, Infraestrutura e Logística do Estado de São Paulo (Semil/SP)'
    ]
  },
  {
    termos: [
      'cultura',
      'guarani',
      'língua',
      'medicina tradicional',
      'mais velhos',
      'espiritual',
      'reza',
      'festa',
      'território',
      'invasão',
      'desintrusão',
      'limites'
    ],
    tematicas: ['Território e Cultura'],
    orgaos: [
      'Fundação Nacional dos Povos Indígenas (FUNAI)',
      'Ministério dos Povos Indígenas (MPI)',
      'Ministério Público Federal (MPF)',
      'Polícia Federal (PF)'
    ]
  },
  {
    termos: ['mulher', 'mulheres', 'gênero', 'pré-natal', 'parto', 'maternidade'],
    tematicas: ['Fortalecimento das Mulheres'],
    orgaos: [
      'Ministério das Mulheres',
      'Ministério dos Povos Indígenas (MPI)',
      'Fundação Nacional dos Povos Indígenas (FUNAI)'
    ]
  },
  {
    termos: ['lgbt', 'lgbtqia', 'diversidade', 'preconceito'],
    tematicas: ['Inclusão das Pessoas LGBTQIAPN+'],
    orgaos: [
      'Ministério dos Povos Indígenas (MPI)',
      'Fundação Nacional dos Povos Indígenas (FUNAI)',
      'Organizações do Movimento Indígena'
    ]
  }
]

function normalizar(valor) {
  return typeof valor === 'string' ? valor.trim().toLowerCase() : ''
}

function textoDoRelato(demanda) {
  return typeof demanda?.relatoOriginal === 'string' ? demanda.relatoOriginal : ''
}

/**
 * Recorta uma expressão original do relato para citar no Resumo Executivo ou
 * no alerta. O texto devolvido é sempre um trecho literal do relato (sem
 * correção, reescrita ou resumo da fala).
 */
export function extrairExpressaoOriginal(relato, limite = 140) {
  const texto = typeof relato === 'string' ? relato.replace(/\s+/g, ' ').trim() : ''
  if (!texto) return ''

  const frase = texto.split(/(?<=[.!?])\s+/)[0] ?? texto
  if (frase.length <= limite) return frase

  const corte = frase.slice(0, limite)
  const ultimoEspaco = corte.lastIndexOf(' ')
  return `${(ultimoEspaco > 40 ? corte.slice(0, ultimoEspaco) : corte).trim()}…`
}

/**
 * Uma Demanda Restrita à Comunidade só pode aparecer em conteúdo consultivo da
 * própria Comunidade que a registrou. Demandas Públicas podem aparecer em
 * qualquer revisão.
 */
export function podeCompartilharCom(demandaAtual, outra) {
  if (!outra) return false
  if (outra.protocolo && outra.protocolo === demandaAtual?.protocolo) return true
  if (visibilidadeDa(outra) === VISIBILIDADE_PUBLICA) return true

  // Restrita sem Comunidade informada não pode ser presumida da mesma
  // Comunidade: sem vínculo explícito, a resposta segura é não compartilhar.
  const comunidadeAtual = normalizar(demandaAtual?.comunidade)
  const comunidadeOutra = normalizar(outra.comunidade)
  return comunidadeAtual !== '' && comunidadeAtual === comunidadeOutra
}

function orgaosDaDemanda(demanda) {
  return [
    ...(demanda?.encaminhamentos ?? []).map((item) => item.orgao),
    ...(demanda?.orgaosSugeridos ?? [])
  ].filter(Boolean)
}

function descreverMotivo(temasComuns, orgaosComuns, mesmaComunidade) {
  const partes = []
  if (temasComuns.length > 0) {
    partes.push(`compartilha a Temática ${temasComuns.join(', ')}`)
  }
  if (orgaosComuns.length > 0) {
    partes.push(`já teve contato com ${orgaosComuns.join(', ')}`)
  }
  if (mesmaComunidade) {
    partes.push('é da mesma Comunidade')
  }

  if (partes.length === 0) return ''
  const texto = partes.join('; ')
  return `${texto.charAt(0).toUpperCase()}${texto.slice(1)}.`
}

/**
 * Alerta de Semelhança / Recorrência: aponta Demandas próximas por Temática
 * ou Órgão Responsável, no Território e no tempo. É somente um sinal de
 * reincidência — não funde, não arquiva e não apaga Demandas.
 */
export function encontrarRecorrencias(demandaAtual, demandas = []) {
  if (!demandaAtual?.protocolo) return []

  const temasAtuais = new Set(
    (demandaAtual.tematicas ?? [])
      .map(normalizar)
      .filter((tema) => tema && tema !== normalizar(TEMATICA_OUTROS))
  )
  const orgaosAtuais = new Set(orgaosDaDemanda(demandaAtual).map(normalizar).filter(Boolean))
  const comunidadeAtual = normalizar(demandaAtual.comunidade)

  return demandas
    .filter((outra) => outra?.protocolo && outra.protocolo !== demandaAtual.protocolo)
    .filter((outra) => podeCompartilharCom(demandaAtual, outra))
    .map((outra) => {
      const temasComuns = (outra.tematicas ?? []).filter((tema) => {
        const normalizado = normalizar(tema)
        return (
          normalizado &&
          normalizado !== normalizar(TEMATICA_OUTROS) &&
          temasAtuais.has(normalizado)
        )
      })
      const orgaosComuns = [
        ...new Set(
          orgaosDaDemanda(outra).filter((orgao) => orgaosAtuais.has(normalizar(orgao)))
        )
      ]
      const mesmaComunidade =
        comunidadeAtual !== '' && normalizar(outra.comunidade) === comunidadeAtual
      const peso = temasComuns.length * 2 + orgaosComuns.length + (mesmaComunidade ? 1 : 0)

      return { outra, temasComuns, orgaosComuns, mesmaComunidade, peso }
    })
    .filter(
      ({ temasComuns, orgaosComuns }) => temasComuns.length > 0 || orgaosComuns.length > 0
    )
    .sort(
      (a, b) =>
        b.peso - a.peso ||
        String(b.outra.publicadaEm ?? '').localeCompare(String(a.outra.publicadaEm ?? ''))
    )
    .slice(0, 5)
    .map(({ outra, temasComuns, orgaosComuns, mesmaComunidade }) => ({
      protocolo: outra.protocolo,
      comunidade: outra.comunidade ?? '',
      data: outra.publicadaEm ?? outra.arquivadaEm ?? null,
      situacao: outra.situacao ?? null,
      trecho: extrairExpressaoOriginal(outra.relatoOriginal),
      tematicasComuns: temasComuns,
      orgaosComuns,
      motivo: descreverMotivo(temasComuns, orgaosComuns, mesmaComunidade)
    }))
}

/**
 * Contabiliza os prazos dos Encaminhamentos de uma Demanda para o Resumo
 * Executivo. "Atendida com atraso" é um subitem de "Atendida": a Devolutiva
 * mais recente encerrou a cobrança como Atendida, mas fora do Prazo Esperado
 * de Resposta. Reutiliza a regra de prazo já usada na linha do tempo.
 */
export function resumirPrazosDaDemanda(demanda, referencia = new Date()) {
  const resumos = (demanda?.encaminhamentos ?? []).map((encaminhamento) =>
    resumirPrazoDoEncaminhamento(encaminhamento, referencia)
  )

  return {
    totalEncaminhamentos: resumos.length,
    atendidas: resumos.filter((item) => item.atendida).length,
    atendidasNoPrazo: resumos.filter((item) => item.atendidaNoPrazo).length,
    atendidasComAtraso: resumos.filter((item) => item.atendidaComAtraso).length,
    diasDeAtrasoNoAtendimento: resumos.reduce(
      (total, item) => total + (item.atendida ? item.diasDeAtrasoNoAtendimento : 0),
      0
    ),
    devolutivasComAtraso: resumos.reduce(
      (total, item) =>
        total + item.devolutivasComAtraso.filter((devolutiva) => !devolutiva.atendidaComAtraso).length,
      0
    ),
    vencidos: resumos.filter((item) => item.vencido).length,
    diasEmAbertoComAtraso: resumos.reduce(
      (total, item) => total + item.diasEmAbertoComAtraso,
      0
    )
  }
}

function pluralDias(dias) {
  return `${dias} ${dias === 1 ? 'dia' : 'dias'}`
}

/**
 * Descreve a contabilização de prazos em linguagem simples, com Atendida com
 * atraso apresentada como subitem de Atendida.
 */
export function descreverPrazosDaDemanda(prazos) {
  if (!prazos || prazos.totalEncaminhamentos === 0) {
    return 'Prazos: sem Encaminhamento registrado.'
  }

  const partes = []

  if (prazos.atendidas > 0) {
    const detalhe =
      prazos.atendidasComAtraso > 0
        ? ` (sendo ${prazos.atendidasComAtraso} Atendida com atraso: ${pluralDias(
            prazos.diasDeAtrasoNoAtendimento
          )})`
        : ''
    partes.push(`Atendida: ${prazos.atendidas}${detalhe}`)
  }
  if (prazos.devolutivasComAtraso > 0) {
    partes.push(`Devolutiva com atraso: ${prazos.devolutivasComAtraso}`)
  }
  if (prazos.vencidos > 0) {
    partes.push(
      `Prazo Vencido: ${prazos.vencidos} (${pluralDias(prazos.diasEmAbertoComAtraso)} em aberto)`
    )
  }

  if (partes.length === 0) {
    return 'Prazos: nenhuma Devolutiva registrada.'
  }

  return `Prazos: ${partes.join('; ')}.`
}

/**
 * Resumo Executivo coletivo e editável. Cita o Protocolo de cada Demanda
 * incluída, preserva uma expressão original entre aspas e contabiliza os dias
 * de atraso das Devolutivas. Demandas Restritas de outra Comunidade ficam de
 * fora, mesmo que tenham sido passadas por engano.
 */
export function gerarResumoExecutivo(demandaAtual, demandas = [], referencia = new Date()) {
  const incluidas = []
  const vistos = new Set()

  for (const candidata of [demandaAtual, ...(demandas ?? [])]) {
    if (!candidata?.protocolo || vistos.has(candidata.protocolo)) continue
    if (!podeCompartilharCom(demandaAtual, candidata)) continue
    vistos.add(candidata.protocolo)
    incluidas.push(candidata)
  }

  const linhas = [
    'Rascunho gerado com apoio de IA — exige revisão da moderação comunitária.',
    ''
  ]

  for (const [indice, demanda] of incluidas.entries()) {
    const protocolo = `[${demanda.protocolo}]`
    const comunidade = demanda.comunidade
      ? `, da Comunidade ${demanda.comunidade}`
      : ''
    const data = demanda.publicadaEm
      ? `, registrada em ${formatarDataCurta(demanda.publicadaEm)}`
      : ''
    const trecho = extrairExpressaoOriginal(demanda.relatoOriginal)
    const citacao = trecho ? ` "${trecho}"` : ''
    const abertura = indice === 0 ? 'A Demanda' : 'Reincidência: a Demanda'

    linhas.push(`${abertura} ${protocolo}${comunidade}${data} registra:${citacao}`)
    linhas.push(descreverPrazosDaDemanda(resumirPrazosDaDemanda(demanda, referencia)))
    linhas.push('')
  }

  const protocolos = incluidas.map((demanda) => demanda.protocolo)
  linhas.push(`Protocolos citados: ${protocolos.map((protocolo) => `[${protocolo}]`).join(', ')}.`)

  const protocolosRestritos = incluidas
    .filter((demanda) => visibilidadeDa(demanda) !== VISIBILIDADE_PUBLICA)
    .map((demanda) => demanda.protocolo)

  if (protocolosRestritos.length > 0) {
    linhas.push(
      `Atenção: ${protocolosRestritos.map((protocolo) => `[${protocolo}]`).join(', ')} ${
        protocolosRestritos.length === 1 ? 'é Demanda Restrita' : 'são Demandas Restritas'
      } à Comunidade. Este rascunho é de uso interno e não deve ser enviado a Órgão externo sem remover ${
        protocolosRestritos.length === 1 ? 'essa Demanda' : 'essas Demandas'
      }.`
    )
  }

  return {
    aviso: 'Rascunho gerado com apoio de IA — exige revisão da moderação comunitária.',
    texto: linhas.join('\n').trim(),
    protocolos,
    incluidas: protocolos,
    protocolosRestritos,
    prazosPorProtocolo: Object.fromEntries(
      incluidas.map((demanda) => [
        demanda.protocolo,
        resumirPrazosDaDemanda(demanda, referencia)
      ])
    ),
    coletivo: incluidas.length > 1,
    contemRestrita: protocolosRestritos.length > 0
  }
}

/**
 * Gera o conteúdo consultivo completo de uma Demanda. A saída não contém
 * Prioridade da Demanda e o Relato Original é devolvido sem transformação.
 */
export function gerarSugestaoConsultiva(demanda, demandas = [], referencia = new Date()) {
  const relato = textoDoRelato(demanda)
  const relatoMinusculo = relato.toLowerCase()
  const tematicas = []
  const orgaos = []
  const justificativas = new Map()

  for (const grupo of SUGESTOES_POR_TERMO) {
    const termo = grupo.termos.find((item) => relatoMinusculo.includes(item))
    if (!termo) continue

    for (const tematica of grupo.tematicas) {
      if (!CATALOGO_TEMATICAS.includes(tematica) || tematicas.includes(tematica)) continue
      tematicas.push(tematica)
      justificativas.set(
        `tematica:${tematica}`,
        `O relato cita "${termo}", expressão associada à Temática ${tematica}.`
      )
    }

    for (const orgao of grupo.orgaos) {
      if (!CATALOGO_ORGAOS.includes(orgao) || orgaos.includes(orgao)) continue
      orgaos.push(orgao)
      justificativas.set(
        `orgao:${orgao}`,
        `O relato cita "${termo}", assunto atendido por este Órgão Responsável no catálogo.`
      )
    }
  }

  if (tematicas.length === 0) {
    tematicas.push(TEMATICA_OUTROS)
    const expressao = extrairExpressaoOriginal(relato, 80)
    justificativas.set(
      `tematica:${TEMATICA_OUTROS}`,
      `O relato não se encaixa claramente nos eixos do PGTA. Expressão da Comunidade: "${expressao}". A moderação pode criar uma categoria própria.`
    )
  }

  if (orgaos.length === 0) {
    const orgaoPadrao = 'Fundação Nacional dos Povos Indígenas (FUNAI)'
    orgaos.push(orgaoPadrao)
    justificativas.set(
      `orgao:${orgaoPadrao}`,
      'Órgão de referência para demandas territoriais sem correspondência direta no catálogo.'
    )
  }

  const relacionadas = encontrarRecorrencias(demanda, demandas)
  const protocolosRelacionados = new Set(relacionadas.map((item) => item.protocolo))
  const demandasDoResumo = (demandas ?? []).filter((outra) =>
    protocolosRelacionados.has(outra.protocolo)
  )

  return {
    protocolo: demanda.protocolo,
    relatoOriginal: relato,
    classificacaoAtual: {
      tematicas: [...(demanda.tematicas ?? [])],
      orgaos: [...new Set(orgaosDaDemanda(demanda))]
    },
    itens: [
      ...tematicas.map((valor, indice) => ({
        id: `SUG-TEM-${indice + 1}`,
        tipo: TIPO_TEMATICA,
        valor,
        justificativa: justificativas.get(`tematica:${valor}`)
      })),
      ...orgaos.map((valor, indice) => ({
        id: `SUG-ORG-${indice + 1}`,
        tipo: TIPO_ORGAO,
        valor,
        justificativa: justificativas.get(`orgao:${valor}`)
      }))
    ],
    alertaRecorrencia: {
      titulo: 'Alerta de Semelhança / Recorrência',
      nota:
        'Reincidência no Território e no tempo é peso político de cobrança. O alerta não funde nem apaga Demandas.',
      demandas: relacionadas
    },
    resumoExecutivo: gerarResumoExecutivo(demanda, demandasDoResumo, referencia)
  }
}
