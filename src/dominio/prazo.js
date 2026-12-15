import { diaIsoLocal, ordenarDevolutivas, ultimaDevolutiva } from './datas.js'
import { RESULTADO_ATENDIDA } from './situacao.js'

/**
 * Prazo Vencido — marca automática de um Encaminhamento que passou do Prazo
 * Esperado de Resposta e cuja Devolutiva mais recente não encerrou a cobrança
 * como Atendida. Não é uma Situação da Demanda: a lista e a ficha exibem a
 * marca, e o recorte do painel usa a mesma regra.
 *
 * Devolutiva com atraso / Atendida com atraso — marcas automáticas quando uma
 * Devolutiva é registrada após o Prazo Esperado de Resposta, preservando o
 * Resultado da Devolutiva e mantendo o filtro Prazo Vencido apenas para
 * cobranças ainda em aberto.
 */

const UM_DIA_EM_MILISSEGUNDOS = 24 * 60 * 60 * 1000

export const MARCA_DEVOLUTIVA_COM_ATRASO = 'Devolutiva com atraso'
export const MARCA_ATENDIDA_COM_ATRASO = 'Atendida com atraso'

function diaIsoParaUtcMs(iso) {
  const [ano, mes, dia] = iso.split('-').map(Number)
  return Date.UTC(ano, mes - 1, dia)
}

function diferencaDeDiasIso(inicioIso, fimIso) {
  if (!inicioIso || !fimIso || fimIso <= inicioIso) return 0
  return Math.round(
    (diaIsoParaUtcMs(fimIso) - diaIsoParaUtcMs(inicioIso)) / UM_DIA_EM_MILISSEGUNDOS
  )
}

/**
 * Calcula quantos dias após o Prazo Esperado de Resposta a Devolutiva foi
 * registrada. No próprio dia do prazo ou antes dele devolve 0.
 */
export function diasDeAtrasoDaDevolutiva(devolutiva, prazoEsperado) {
  const prazo = diaIsoLocal(prazoEsperado)
  const dataDevolutiva = diaIsoLocal(devolutiva?.data)
  return diferencaDeDiasIso(prazo, dataDevolutiva)
}

export function ehDevolutivaComAtraso(devolutiva, prazoEsperado) {
  return diasDeAtrasoDaDevolutiva(devolutiva, prazoEsperado) > 0
}

export function classificarDevolutivaNoPrazo(devolutiva, prazoEsperado) {
  const diasDeAtraso = diasDeAtrasoDaDevolutiva(devolutiva, prazoEsperado)
  const comAtraso = diasDeAtraso > 0
  const atendidaComAtraso = comAtraso && devolutiva?.resultado === RESULTADO_ATENDIDA
  let marca = null
  if (atendidaComAtraso) marca = MARCA_ATENDIDA_COM_ATRASO
  else if (comAtraso) marca = MARCA_DEVOLUTIVA_COM_ATRASO

  return {
    comAtraso,
    diasDeAtraso,
    atendidaComAtraso,
    marca
  }
}

/**
 * Resume a situação de prazo de um Encaminhamento para exibição na linha do
 * tempo. A cobrança encerra pelo Resultado da Devolutiva cronologicamente mais
 * recente: uma Parcial/Não Atendida posterior reabre a cobrança, mesmo que já
 * tenha havido uma Atendida antes.
 */
export function resumirPrazoDoEncaminhamento(encaminhamento, referencia = new Date()) {
  const prazo = diaIsoLocal(encaminhamento?.prazoEsperado)
  const hoje = diaIsoLocal(referencia)
  const devolutivas = ordenarDevolutivas(encaminhamento?.devolutivas ?? [])
  const vencido = estaVencido(encaminhamento, referencia)

  const devolutivasAvaliadas = devolutivas.map((devolutiva) => ({
    devolutiva,
    ...classificarDevolutivaNoPrazo(devolutiva, prazo)
  }))

  const devolutivasComAtraso = devolutivasAvaliadas.filter((item) => item.comAtraso)
  const ultimaAvaliada = devolutivasAvaliadas[devolutivasAvaliadas.length - 1] ?? null
  const atendida = ultimaAvaliada?.devolutiva?.resultado === RESULTADO_ATENDIDA
  const atendidaComAtraso = Boolean(atendida && ultimaAvaliada?.atendidaComAtraso)
  const atendidaNoPrazo = atendida && !atendidaComAtraso

  return {
    vencido,
    diasEmAbertoComAtraso: vencido && prazo && hoje ? diferencaDeDiasIso(prazo, hoje) : 0,
    atendida,
    atendidaNoPrazo,
    atendidaComAtraso,
    diasDeAtrasoNoAtendimento: atendida ? ultimaAvaliada.diasDeAtraso : 0,
    devolutivasComAtraso
  }
}

/**
 * Um Encaminhamento está vencido quando o Prazo Esperado de Resposta já passou
 * em relação à data de referência e a Devolutiva mais recente não encerrou a
 * cobrança como Atendida. O próprio dia do prazo ainda conta como dentro do
 * prazo.
 */
/**
 * Um Encaminhamento segue em aberto enquanto a Devolutiva cronologicamente
 * mais recente não tiver Resultado Atendida.
 */
export function encaminhamentoEmAberto(encaminhamento) {
  return ultimaDevolutiva(encaminhamento)?.resultado !== RESULTADO_ATENDIDA
}

export function estaVencido(encaminhamento, referencia = new Date()) {
  const prazo = diaIsoLocal(encaminhamento?.prazoEsperado)
  const hoje = diaIsoLocal(referencia)
  if (!prazo || !hoje) return false

  if (!encaminhamentoEmAberto(encaminhamento)) return false

  return prazo < hoje
}

/**
 * A Demanda tem Prazo Vencido quando qualquer um dos seus Encaminhamentos
 * está vencido.
 */
export function temPrazoVencido(demanda, referencia = new Date()) {
  return (demanda?.encaminhamentos ?? []).some((encaminhamento) =>
    estaVencido(encaminhamento, referencia)
  )
}
