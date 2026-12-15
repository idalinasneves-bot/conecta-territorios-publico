/**
 * Funções puras de ordenação cronológica e formatação de datas (dd/mm/aaaa),
 * compartilhadas entre as regras de domínio e a interface do painel.
 */

function chaveCronologica(data) {
  if (typeof data !== 'string' || data.trim() === '') return null
  const instante = new Date(data)
  if (Number.isNaN(instante.getTime())) return null
  return instante.getTime()
}

export function ordenarPorData(itens, obterData) {
  return [...(itens ?? [])]
    .map((item, indice) => ({
      item,
      indice,
      chave: chaveCronologica(obterData(item))
    }))
    .sort((a, b) => {
      if (a.chave !== null && b.chave !== null && a.chave !== b.chave) {
        return a.chave - b.chave
      }
      if (a.chave !== null && b.chave === null) return -1
      if (a.chave === null && b.chave !== null) return 1
      return a.indice - b.indice
    })
    .map(({ item }) => item)
}

export function ordenarDevolutivas(devolutivas) {
  return ordenarPorData(devolutivas, (devolutiva) => devolutiva?.data)
}

export function ultimaDevolutiva(encaminhamento) {
  const ordenadas = ordenarDevolutivas(encaminhamento?.devolutivas ?? [])
  return ordenadas[ordenadas.length - 1] ?? null
}

/**
 * Converte um valor de data para o dia no calendário local (AAAA-MM-DD).
 * Datas simples (AAAA-MM-DD) são mantidas como estão; timestamps são
 * convertidos para o fuso do computador, evitando o deslocamento de um dia
 * que o UTC provoca à noite.
 */
export function diaIsoLocal(valor) {
  if (valor == null) return null

  if (typeof valor === 'string') {
    const texto = valor.trim()
    if (/^\d{4}-\d{2}-\d{2}$/.test(texto)) return texto
  }

  const instante = valor instanceof Date ? valor : new Date(valor)
  if (Number.isNaN(instante.getTime())) return null

  const ano = instante.getFullYear()
  const mes = String(instante.getMonth() + 1).padStart(2, '0')
  const dia = String(instante.getDate()).padStart(2, '0')
  return `${ano}-${mes}-${dia}`
}

export function formatarDataCurta(valor, textoQuandoVazia = 'Não informada') {
  if (typeof valor !== 'string' || valor.trim() === '') return textoQuandoVazia

  const texto = valor.trim()
  const dataSimples = texto.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (dataSimples) return `${dataSimples[3]}/${dataSimples[2]}/${dataSimples[1]}`

  const instante = new Date(texto)
  if (Number.isNaN(instante.getTime())) return valor

  const dia = String(instante.getDate()).padStart(2, '0')
  const mes = String(instante.getMonth() + 1).padStart(2, '0')
  return `${dia}/${mes}/${instante.getFullYear()}`
}
