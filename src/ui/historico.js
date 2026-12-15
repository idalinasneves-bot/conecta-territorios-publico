import { formatarDataCurta } from '../dominio/datas.js'

function criarItemHistorico(inicio, entrada) {
  const item = inicio.createElement('li')
  item.className = 'historico__item'

  const cabecalho = inicio.createElement('div')
  cabecalho.className = 'historico__cabecalho'

  const data = inicio.createElement('time')
  data.className = 'historico__data'
  if (typeof entrada?.em === 'string' && entrada.em.trim() !== '') {
    data.dateTime = entrada.em.trim()
  }
  data.textContent = formatarDataCurta(entrada?.em, 'Data não informada')

  const autor = inicio.createElement('span')
  autor.className = 'historico__autor'
  autor.textContent = entrada?.autor || 'Autor não informado'

  const campo = inicio.createElement('span')
  campo.className = 'historico__campo'
  campo.textContent = entrada?.campo || 'Registro'

  cabecalho.append(data, autor, campo)

  const mudanca = inicio.createElement('p')
  mudanca.className = 'historico__mudanca'

  const anterior = inicio.createElement('span')
  anterior.className = 'historico__anterior'
  anterior.textContent = entrada?.valorAnterior ?? '—'

  const seta = inicio.createElement('span')
  seta.className = 'historico__seta'
  seta.setAttribute('aria-hidden', 'true')
  seta.textContent = ' → '

  const novo = inicio.createElement('span')
  novo.className = 'historico__novo'
  novo.textContent = entrada?.valorNovo ?? '—'

  mudanca.append(anterior, seta, novo)
  item.append(cabecalho, mudanca)

  if (typeof entrada?.motivo === 'string' && entrada.motivo.trim() !== '') {
    const motivo = inicio.createElement('p')
    motivo.className = 'historico__motivo'
    motivo.textContent = `Motivo: ${entrada.motivo}`
    item.append(motivo)
  }

  return item
}

/**
 * Histórico da Demanda — registro automático e somente leitura (sem exclusão)
 * de todas as mudanças relevantes, exibindo autor, data, valor anterior e novo.
 */
export function criarHistoricoDaDemanda(inicio = document, { historico = [] } = {}) {
  const secao = inicio.createElement('section')
  secao.className = 'ficha__secao ficha__secao--historico'
  secao.setAttribute('aria-label', 'Histórico da Demanda')

  const titulo = inicio.createElement('h2')
  titulo.className = 'ficha__secao-titulo'
  titulo.textContent = 'Histórico da Demanda'

  const conteudo = inicio.createElement('div')
  conteudo.className = 'historico__conteudo'

  if (historico.length === 0) {
    const vazio = inicio.createElement('p')
    vazio.className = 'estado estado--vazio historico__vazio'
    vazio.textContent = 'Nenhuma alteração registrada no Histórico da Demanda.'
    conteudo.replaceChildren(vazio)
  } else {
    const lista = inicio.createElement('ol')
    lista.className = 'historico__lista'
    for (const entrada of historico) {
      lista.append(criarItemHistorico(inicio, entrada))
    }
    conteudo.replaceChildren(lista)
  }

  secao.append(titulo, conteudo)

  return { elemento: secao }
}
