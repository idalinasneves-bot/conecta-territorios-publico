/**
 * Recorte do painel — filtros persistentes por Comunidade, Temática, Escopo
 * Territorial, Situação da Demanda, Prioridade da Demanda, Órgão Responsável e
 * Prazo Vencido. Os campos são independentes: combinam com E entre si e com OU
 * dentro da mesma lista.
 */
import { temPrazoVencido } from './prazo.js'
import { SITUACOES } from './situacao.js'

export const ESCOPOS_TERRITORIAIS = [
  { valor: 'uma', rotulo: 'Uma Comunidade' },
  { valor: 'varias', rotulo: 'Várias Comunidades' },
  { valor: 'todas', rotulo: 'Todas as Comunidades' }
]

export const PRIORIDADES = ['Alta', 'Média', 'Baixa']

export const TEMATICA_OUTROS = 'Outros'

export const CAMPOS_DO_RECORTE = [
  'comunidades',
  'tematicas',
  'escopos',
  'situacoes',
  'prioridades',
  'orgaos'
]

export function criarRecorte(parcial = {}) {
  return {
    comunidades: [...(parcial.comunidades ?? [])],
    tematicas: [...(parcial.tematicas ?? [])],
    escopos: [...(parcial.escopos ?? [])],
    situacoes: [...(parcial.situacoes ?? [])],
    prioridades: [...(parcial.prioridades ?? [])],
    orgaos: [...(parcial.orgaos ?? [])],
    prazoVencido: Boolean(parcial.prazoVencido)
  }
}

function correspondeAoRecorte(demanda, recorte, referencia) {
  const comunidades = demanda.escopo?.comunidades ?? []
  const tematicas = demanda.tematicas ?? []
  const orgaos = (demanda.encaminhamentos ?? []).map(
    (encaminhamento) => encaminhamento.orgao
  )

  return (
    (recorte.comunidades.length === 0 ||
      comunidades.some((comunidade) => recorte.comunidades.includes(comunidade))) &&
    (recorte.tematicas.length === 0 ||
      tematicas.some((tematica) => recorte.tematicas.includes(tematica))) &&
    (recorte.escopos.length === 0 || recorte.escopos.includes(demanda.escopo?.tipo)) &&
    (recorte.situacoes.length === 0 || recorte.situacoes.includes(demanda.situacao)) &&
    (recorte.prioridades.length === 0 ||
      recorte.prioridades.includes(demanda.prioridade)) &&
    (recorte.orgaos.length === 0 ||
      orgaos.some((orgao) => recorte.orgaos.includes(orgao))) &&
    (!recorte.prazoVencido || temPrazoVencido(demanda, referencia))
  )
}

export function aplicarFiltros(demandas, recorte = {}, referencia = new Date()) {
  const recorteNormalizado = criarRecorte(recorte)

  return (demandas ?? []).filter((demanda) =>
    correspondeAoRecorte(demanda, recorteNormalizado, referencia)
  )
}

function valoresDerivados(demandas, seletor) {
  const valores = []
  for (const demanda of demandas ?? []) {
    for (const valor of seletor(demanda)) {
      if (valor != null && !valores.includes(valor)) valores.push(valor)
    }
  }
  return valores
}

const obterOpcoesDoCampo = {
  comunidades(demandas) {
    return valoresDerivados(demandas, (demanda) => demanda.escopo?.comunidades ?? []).map(
      (valor) => ({ valor, rotulo: valor })
    )
  },

  tematicas(demandas) {
    const valores = valoresDerivados(demandas, (demanda) => demanda.tematicas ?? [])
    if (!valores.includes(TEMATICA_OUTROS)) valores.push(TEMATICA_OUTROS)
    return valores.map((valor) => ({
      valor,
      rotulo: valor
    }))
  },

  orgaos(demandas) {
    return valoresDerivados(demandas, (demanda) =>
      (demanda.encaminhamentos ?? []).map((encaminhamento) => encaminhamento.orgao)
    ).map((valor) => ({ valor, rotulo: valor }))
  },

  escopos() {
    return ESCOPOS_TERRITORIAIS.map((opcao) => ({ ...opcao }))
  },

  situacoes() {
    return SITUACOES.map((valor) => ({ valor, rotulo: valor }))
  },

  prioridades() {
    return PRIORIDADES.map((valor) => ({ valor, rotulo: valor }))
  }
}

function opcoesDoCampo(demandas, campo) {
  return obterOpcoesDoCampo[campo]?.(demandas) ?? []
}

/**
 * Contagem facetada: cada opção mostra quantas Demandas retornaria com os
 * demais filtros ativos, desconsiderando o próprio filtro.
 */
export function contarOpcoes(demandas, recorte = {}, referencia = new Date()) {
  const recorteNormalizado = criarRecorte(recorte)
  const facetas = {}

  for (const campo of CAMPOS_DO_RECORTE) {
    const base = aplicarFiltros(
      demandas,
      { ...recorteNormalizado, [campo]: [] },
      referencia
    )

    facetas[campo] = opcoesDoCampo(demandas, campo).map((opcao) => ({
      ...opcao,
      contagem: aplicarFiltros(base, { [campo]: [opcao.valor] }, referencia).length
    }))
  }

  const baseSemPrazo = aplicarFiltros(
    demandas,
    { ...recorteNormalizado, prazoVencido: false },
    referencia
  )

  facetas.prazoVencido = {
    valor: 'vencido',
    rotulo: 'Prazo Vencido',
    contagem: aplicarFiltros(baseSemPrazo, { prazoVencido: true }, referencia).length
  }

  return facetas
}
