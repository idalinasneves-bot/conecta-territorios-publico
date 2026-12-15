import { criarRecorte, ESCOPOS_TERRITORIAIS } from '../dominio/filtros.js'

const GRUPOS = [
  { campo: 'comunidades', legenda: 'Comunidade' },
  { campo: 'tematicas', legenda: 'Temática' },
  { campo: 'escopos', legenda: 'Escopo Territorial' },
  { campo: 'situacoes', legenda: 'Situação da Demanda' },
  { campo: 'prioridades', legenda: 'Prioridade da Demanda' },
  { campo: 'orgaos', legenda: 'Órgão Responsável' }
]

const ROTULO_DO_ESCOPO = new Map(
  ESCOPOS_TERRITORIAIS.map((opcao) => [opcao.valor, opcao.rotulo])
)

/**
 * Trilha de navegação em texto legível para o recorte ativo, na mesma ordem
 * dos filtros da sidebar. Sem recorte ativo devolve string vazia.
 */
export function descreverRecorte(recorte) {
  const recorteAtivo = criarRecorte(recorte)
  const partes = [
    ...recorteAtivo.comunidades,
    ...recorteAtivo.tematicas,
    ...recorteAtivo.escopos.map((valor) => ROTULO_DO_ESCOPO.get(valor) ?? valor),
    ...recorteAtivo.situacoes,
    ...recorteAtivo.prioridades.map((valor) => `Prioridade ${valor}`),
    ...recorteAtivo.orgaos
  ]

  if (recorteAtivo.prazoVencido) partes.push('Prazo Vencido')

  return partes.join(' · ')
}

function criarOpcao(inicio, campo, opcao, selecionado) {
  const rotulo = inicio.createElement('label')
  rotulo.className = 'filtro__opcao'
  rotulo.dataset.filtro = campo
  rotulo.dataset.valor = opcao.valor

  const caixa = inicio.createElement('input')
  caixa.type = 'checkbox'
  caixa.name = campo
  caixa.value = opcao.valor
  caixa.checked = selecionado

  const texto = inicio.createElement('span')
  texto.className = 'filtro__rotulo'
  texto.textContent = opcao.rotulo

  const contagem = inicio.createElement('span')
  contagem.className = 'filtro__contagem'
  contagem.dataset.contagem = String(opcao.contagem)
  contagem.textContent = String(opcao.contagem)
  contagem.setAttribute('aria-label', `${opcao.contagem} Demandas`)

  rotulo.append(caixa, texto, contagem)
  return rotulo
}

function criarGrupo(inicio, { campo, legenda }, opcoes, recorte) {
  const grupo = inicio.createElement('fieldset')
  grupo.className = 'filtro'

  const tituloDoGrupo = inicio.createElement('legend')
  tituloDoGrupo.className = 'filtro__legenda'
  tituloDoGrupo.textContent = legenda
  grupo.append(tituloDoGrupo)

  for (const opcao of opcoes) {
    grupo.append(criarOpcao(inicio, campo, opcao, recorte[campo].includes(opcao.valor)))
  }

  return grupo
}

function criarGrupoDePrazo(inicio, faceta, recorte) {
  const grupo = inicio.createElement('fieldset')
  grupo.className = 'filtro'

  const tituloDoGrupo = inicio.createElement('legend')
  tituloDoGrupo.className = 'filtro__legenda'
  tituloDoGrupo.textContent = 'Prazo Esperado de Resposta'
  grupo.append(tituloDoGrupo)

  grupo.append(
    criarOpcao(
      inicio,
      'prazoVencido',
      { ...faceta, rotulo: 'Somente com Prazo Vencido' },
      recorte.prazoVencido
    )
  )

  return grupo
}

export function criarRegiaoDeFiltros(
  inicio = document,
  { aoMudarRecorte = () => {}, aoLimpar = () => {} } = {}
) {
  const elemento = inicio.createElement('aside')
  elemento.className = 'regiao-filtros'
  elemento.setAttribute('aria-label', 'Filtros de Demandas')

  const titulo = inicio.createElement('h2')
  titulo.className = 'regiao__titulo'
  titulo.textContent = 'Filtros'

  const corpo = inicio.createElement('div')
  corpo.className = 'filtros__corpo'

  const acoes = inicio.createElement('div')
  acoes.className = 'filtros__acoes'

  const limpar = inicio.createElement('button')
  limpar.type = 'button'
  limpar.className = 'botao'
  limpar.dataset.limpar = 'filtros'
  limpar.textContent = 'Limpar filtros'
  acoes.append(limpar)

  elemento.append(titulo, corpo, acoes)

  function lerRecorte() {
    const recorte = criarRecorte()

    for (const caixa of corpo.querySelectorAll('input[type="checkbox"]')) {
      if (!caixa.checked) continue

      const campo = caixa.closest('[data-filtro]')?.dataset.filtro
      if (campo === 'prazoVencido') recorte.prazoVencido = true
      else if (campo) recorte[campo].push(caixa.value)
    }

    return recorte
  }

  corpo.addEventListener('change', () => {
    const recorte = lerRecorte()
    Promise.resolve()
      .then(() => aoMudarRecorte(recorte))
      .catch((erro) => {
        console.error('Falha ao aplicar o recorte do painel', erro)
      })
  })

  limpar.addEventListener('click', () => {
    Promise.resolve()
      .then(() => aoLimpar())
      .catch((erro) => {
        console.error('Falha ao limpar o recorte do painel', erro)
      })
  })

  return {
    elemento,
    renderizar({ recorte, facetas }) {
      const recorteAtivo = criarRecorte(recorte)
      const grupos = GRUPOS.map((grupo) =>
        criarGrupo(inicio, grupo, facetas[grupo.campo] ?? [], recorteAtivo)
      )
      grupos.push(criarGrupoDePrazo(inicio, facetas.prazoVencido, recorteAtivo))

      corpo.replaceChildren(...grupos)
      limpar.disabled = descreverRecorte(recorteAtivo) === ''
    }
  }
}
