import { calcularSituacao } from '../../dominio/situacao.js'
import { visibilidadeDa } from '../../dominio/visibilidade.js'
import { criarSeloVisibilidade } from '../visibilidade.js'

function textoOuVazio(valor) {
  return typeof valor === 'string' ? valor : ''
}

function descreverOrigem(origem) {
  if (!origem || origem.tipo === 'Nova') return 'Nova'
  if (origem.tipo === 'PGTA') return textoOuVazio(origem.referencia) || 'PGTA'
  return textoOuVazio(origem.tipo) || 'Não informada'
}

function descreverEscopo(escopo) {
  if (!escopo) return 'Não informado'
  if (escopo.tipo === 'todas') return 'Todas as Comunidades do Território'
  const comunidades = (escopo.comunidades ?? []).filter(
    (comunidade) => typeof comunidade === 'string' && comunidade.trim() !== ''
  )
  return comunidades.length > 0 ? comunidades.join(', ') : 'Não informado'
}

function criarCampo(inicio, rotulo, conteudo) {
  const campo = inicio.createElement('div')
  campo.className = 'ficha__campo'
  const termo = inicio.createElement('dt')
  termo.textContent = rotulo
  const descricao = inicio.createElement('dd')
  if (typeof conteudo === 'string') descricao.textContent = conteudo
  else descricao.append(conteudo)
  campo.append(termo, descricao)
  return campo
}

function criarTematicas(inicio, tematicas) {
  const lista = inicio.createElement('ul')
  lista.className = 'ficha__tematicas'
  lista.setAttribute('aria-label', 'Temáticas da Demanda')
  for (const tematica of tematicas ?? []) {
    const item = inicio.createElement('li')
    item.textContent = tematica
    lista.append(item)
  }
  return lista
}

function criarSeloSituacao(inicio, situacao) {
  const selo = inicio.createElement('span')
  selo.className = 'badge badge--situacao'
  selo.dataset.situacao = situacao
  selo.textContent = situacao
  return selo
}

export function criarCabecalhoDaFicha(inicio, demanda, protocolo, podeAgir) {
  const cabecalho = inicio.createElement('header')
  cabecalho.className = 'ficha__cabecalho'
  const titulo = inicio.createElement('h2')
  titulo.className = 'ficha__protocolo'
  titulo.textContent = `Demanda ${protocolo}`

  const situacaoAtual = demanda.situacao ?? calcularSituacao(demanda)
  const orgaosSugeridos = (demanda.orgaosSugeridos ?? []).filter(
    (orgao) => typeof orgao === 'string' && orgao.trim() !== ''
  )
  const campos = [
    criarCampo(inicio, 'Protocolo', protocolo),
    criarCampo(inicio, 'Situação da Demanda', criarSeloSituacao(inicio, situacaoAtual)),
    criarCampo(inicio, 'Origem da Demanda', descreverOrigem(demanda.origem)),
    criarCampo(inicio, 'Escopo Territorial', descreverEscopo(demanda.escopo)),
    criarCampo(inicio, 'Temáticas', criarTematicas(inicio, demanda.tematicas))
  ]
  if (podeAgir && orgaosSugeridos.length > 0) {
    campos.push(criarCampo(inicio, 'Órgãos Responsáveis indicados na revisão', orgaosSugeridos.join(', ')))
  }
  campos.push(
    criarCampo(inicio, 'Prioridade da Demanda', textoOuVazio(demanda.prioridade) || 'Não informada'),
    criarCampo(inicio, 'Visibilidade da Demanda', criarSeloVisibilidade(inicio, visibilidadeDa(demanda)))
  )
  const dados = inicio.createElement('dl')
  dados.className = 'ficha__dados'
  dados.append(...campos)
  cabecalho.append(titulo, dados)
  return { elemento: cabecalho, situacaoAtual }
}

export function criarSecaoRelato(inicio, relatoOriginal) {
  const relato = inicio.createElement('section')
  relato.className = 'ficha__secao ficha__secao--relato'
  const titulo = inicio.createElement('h2')
  titulo.className = 'ficha__secao-titulo'
  titulo.textContent = 'Relato Original'
  const texto = inicio.createElement('p')
  texto.className = 'ficha__relato'
  texto.textContent = textoOuVazio(relatoOriginal)
  relato.append(titulo, texto)
  return relato
}

export function criarSecaoAnexos(inicio, anexos = []) {
  const secao = inicio.createElement('section')
  secao.className = 'ficha__secao ficha__secao--anexos'
  secao.setAttribute('aria-label', 'Anexos da Demanda')
  const titulo = inicio.createElement('h2')
  titulo.className = 'ficha__secao-titulo'
  titulo.textContent = 'Anexos da Demanda'
  if (anexos.length === 0) {
    const vazio = inicio.createElement('p')
    vazio.className = 'estado estado--vazio ficha__anexos-vazio'
    vazio.textContent = 'Nenhum anexo registrado na Demanda.'
    secao.append(titulo, vazio)
    return secao
  }
  const lista = inicio.createElement('ul')
  lista.className = 'lista-anexos'
  for (const anexo of anexos) {
    const item = inicio.createElement('li')
    item.className = 'lista-anexos__item'
    item.textContent = anexo.nome
    lista.append(item)
  }
  secao.append(titulo, lista)
  return secao
}
