import { ultimaDevolutiva } from './datas.js'

/**
 * Situação da Demanda — etapa atual do ciclo de vida de uma Demanda
 * Territorial Monitorada, calculada a partir dos seus Encaminhamentos.
 * A tela nunca oferece edição direta da Situação.
 */
export const SITUACOES = [
  'Aguardando revisão',
  'Publicada',
  'Encaminhada',
  'Com Devolutiva',
  'Concluída',
  'Arquivada'
]

export const RESULTADO_ATENDIDA = 'Atendida'
export const RESULTADO_PARCIAL = 'Parcial'
export const RESULTADO_NAO_ATENDIDA = 'Não Atendida'

export const RESULTADOS_DEVOLUTIVA = [
  RESULTADO_ATENDIDA,
  RESULTADO_PARCIAL,
  RESULTADO_NAO_ATENDIDA
]

/**
 * Regras da #3:
 * - Publicada: aprovada e ainda sem Encaminhamento.
 * - Encaminhada: existe Encaminhamento aguardando resposta (inclusive com
 *   Devolutiva Parcial ou Não Atendida, que mantêm a cobrança em aberto).
 * - Com Devolutiva: todos os Encaminhamentos foram atendidos, mas falta a
 *   confirmação da Comunidade (concluidaEm).
 * - Concluída: o Moderador Comunitário confirmou o atendimento.
 */
export function calcularSituacao(demanda) {
  if (demanda.arquivadaEm) return 'Arquivada'
  if (!demanda.publicadaEm) return 'Aguardando revisão'

  const encaminhamentos = demanda.encaminhamentos ?? []
  if (encaminhamentos.length === 0) return 'Publicada'

  const todasAtendidas = encaminhamentos.every(
    (encaminhamento) => ultimaDevolutiva(encaminhamento)?.resultado === RESULTADO_ATENDIDA
  )
  if (!todasAtendidas) return 'Encaminhada'
  if (demanda.concluidaEm) return 'Concluída'

  return 'Com Devolutiva'
}
