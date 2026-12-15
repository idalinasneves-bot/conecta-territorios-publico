import { diaIsoLocal } from './datas.js'
import { PRIORIDADES } from './filtros.js'
import { encaminhamentoEmAberto } from './prazo.js'

/**
 * Ordenação da lista de Demandas Territoriais Monitoradas. A ordenação é
 * apenas de apresentação: não altera o recorte, a Situação da Demanda nem
 * qualquer dado persistido.
 */
export const ORDENACAO_PADRAO = 'padrao'
export const ORDENACAO_PRIORIDADE = 'prioridade'
export const ORDENACAO_PRAZO = 'prazo'

export const ORDENACOES = [
  { valor: ORDENACAO_PADRAO, rotulo: 'Ordem padrão' },
  { valor: ORDENACAO_PRIORIDADE, rotulo: 'Prioridade da Demanda' },
  { valor: ORDENACAO_PRAZO, rotulo: 'Prazo mais próximo' }
]

const PESO_DA_PRIORIDADE = Object.fromEntries(
  PRIORIDADES.map((prioridade, indice) => [prioridade, indice])
)

function pesoDaPrioridade(demanda) {
  return PESO_DA_PRIORIDADE[demanda?.prioridade] ?? PRIORIDADES.length
}

/**
 * Menor Prazo Esperado de Resposta entre os Encaminhamentos ainda em aberto.
 * Um Encaminhamento encerra a cobrança quando a Devolutiva mais recente tem
 * Resultado Atendida; os demais continuam contando para a ordenação. O prazo
 * vencido entra antes dos prazos futuros, porque é a cobrança mais urgente.
 */
function prazoEmAbertoDaDemanda(demanda) {
  let menorPrazo = null

  for (const encaminhamento of demanda?.encaminhamentos ?? []) {
    if (!encaminhamentoEmAberto(encaminhamento)) continue

    const prazo = diaIsoLocal(encaminhamento?.prazoEsperado)
    if (prazo === null) continue
    if (menorPrazo === null || prazo < menorPrazo) menorPrazo = prazo
  }

  return menorPrazo
}

function compararProtocolo(a, b) {
  return String(a?.protocolo ?? '').localeCompare(String(b?.protocolo ?? ''), 'pt-BR')
}

/**
 * Devolve uma nova lista ordenada. A ordenação padrão preserva a ordem
 * recebida; as demais usam o Protocolo como desempate para que a ordem seja
 * sempre determinística.
 */
export function ordenarDemandas(demandas, ordenacao = ORDENACAO_PADRAO) {
  const lista = [...(demandas ?? [])]

  if (ordenacao === ORDENACAO_PRIORIDADE) {
    return lista.sort(
      (a, b) => pesoDaPrioridade(a) - pesoDaPrioridade(b) || compararProtocolo(a, b)
    )
  }

  if (ordenacao === ORDENACAO_PRAZO) {
    return lista.sort((a, b) => {
      const prazoA = prazoEmAbertoDaDemanda(a)
      const prazoB = prazoEmAbertoDaDemanda(b)

      if (prazoA !== null && prazoB !== null && prazoA !== prazoB) {
        return prazoA < prazoB ? -1 : 1
      }
      if (prazoA !== null && prazoB === null) return -1
      if (prazoA === null && prazoB !== null) return 1
      return compararProtocolo(a, b)
    })
  }

  return lista
}
