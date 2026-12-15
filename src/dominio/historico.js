/**
 * Histórico da Demanda — registro automático e não apagável de cada mudança
 * relevante de uma Demanda Territorial Monitorada, com autor, data, valor
 * anterior e valor novo.
 */
export const CAMPO_CRIACAO = 'Registro da Demanda'
export const CAMPO_VISIBILIDADE = 'Visibilidade da Demanda'
export const CAMPO_SITUACAO = 'Situação da Demanda'
export const CAMPO_ORIGEM = 'Origem da Demanda'
export const CAMPO_TEMATICAS = 'Temáticas'
export const CAMPO_PRIORIDADE = 'Prioridade da Demanda'
export const CAMPO_POSICAO = 'Posição da Demanda'
export const CAMPO_ENCAMINHAMENTO = 'Encaminhamento'
export const CAMPO_DEVOLUTIVA = 'Devolutiva'
export const CAMPO_ANEXO = 'Anexo'
export const CAMPO_REVISAO = 'Revisão de Sugestão Consultiva de IA'

export const AUTOR_MODERADOR_COMUNITARIO = 'Moderador Comunitário'
export const AUTOR_REGISTRADOR_COMUNITARIO = 'Registrador da Comunidade'

export function criarEntradaHistorico({
  em = new Date().toISOString(),
  autor,
  campo,
  valorAnterior,
  valorNovo,
  motivo = null
}) {
  return { em, autor, campo, valorAnterior, valorNovo, motivo }
}

export function registrarMudancaNoHistorico(demanda, entrada) {
  if (!Array.isArray(demanda.historico)) {
    demanda.historico = []
  }
  const registro = criarEntradaHistorico(entrada)
  demanda.historico.push(registro)
  return registro
}
