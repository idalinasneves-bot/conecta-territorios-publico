/**
 * Revisão de Sugestão Consultiva de IA — a decisão é sempre humana e emitida
 * item a item, com forma fixa. Nenhuma decisão altera o Relato Original.
 */
export const ACAO_ACEITAR = 'aceitar'
export const ACAO_EDITAR = 'editar'
export const ACAO_REJEITAR = 'rejeitar'

export const ACOES_REVISAO = [ACAO_ACEITAR, ACAO_EDITAR, ACAO_REJEITAR]

export const TIPO_TEMATICA = 'tematica'
export const TIPO_ORGAO = 'orgao'

function textoLimpo(valor) {
  return typeof valor === 'string' ? valor.trim() : ''
}

/**
 * Valida e devolve a decisão com exatamente as três chaves do contrato:
 * `{ acao, textoFinal, justificativa }`.
 *
 * - aceitar: aplica o valor sugerido, sem justificativa.
 * - editar: aplica o texto final informado, com justificativa.
 * - rejeitar: descarta a sugestão, com justificativa.
 */
export function criarDecisaoRevisao({ acao, textoFinal = '', justificativa = '' } = {}) {
  if (!ACOES_REVISAO.includes(acao)) {
    throw new Error('Ação de revisão inválida. Use aceitar, editar ou rejeitar.')
  }

  const texto = textoLimpo(textoFinal)
  const motivo = textoLimpo(justificativa)

  if (acao !== ACAO_REJEITAR && !texto) {
    throw new Error('Informe o texto final da decisão.')
  }

  if (acao !== ACAO_ACEITAR && !motivo) {
    throw new Error('Informe a justificativa da decisão.')
  }

  return { acao, textoFinal: texto, justificativa: motivo }
}

/**
 * Compara a classificação atual da Demanda com a sugerida pela IA. O diff é
 * somente leitura: aceitar uma sugestão acrescenta itens, nunca remove a
 * classificação que a Comunidade já registrou.
 */
export function compararClassificacao(atual = [], sugerida = []) {
  const atuais = [...new Set((atual ?? []).map(textoLimpo).filter(Boolean))]
  const sugeridas = [...new Set((sugerida ?? []).map(textoLimpo).filter(Boolean))]
  const normalizar = (valor) => valor.toLowerCase()
  const atuaisNormalizados = new Set(atuais.map(normalizar))
  const sugeridasNormalizadas = new Set(sugeridas.map(normalizar))

  return {
    entram: sugeridas.filter((valor) => !atuaisNormalizados.has(normalizar(valor))),
    permanecem: sugeridas.filter((valor) => atuaisNormalizados.has(normalizar(valor))),
    foraDaSugestao: atuais.filter((valor) => !sugeridasNormalizadas.has(normalizar(valor)))
  }
}
