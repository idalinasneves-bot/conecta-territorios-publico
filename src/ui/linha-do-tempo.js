import {
  diaIsoLocal,
  formatarDataCurta,
  ordenarDevolutivas,
  ordenarPorData,
  ultimaDevolutiva
} from '../dominio/datas.js'
import {
  classificarDevolutivaNoPrazo,
  resumirPrazoDoEncaminhamento
} from '../dominio/prazo.js'
import { RESULTADOS_DEVOLUTIVA } from '../dominio/situacao.js'
import {
  conectarEnvioDeFormulario,
  criarCampoDeFormulario,
  criarMensagemDeErro
} from './formulario.js'

function textoOuPadrao(valor, padrao = '') {
  return typeof valor === 'string' && valor.trim() !== '' ? valor : padrao
}

function criarElementoData(inicio, valor) {
  const tempo = inicio.createElement('time')
  if (typeof valor === 'string' && valor.trim() !== '') {
    tempo.dateTime = valor.trim()
  }
  tempo.textContent = formatarDataCurta(valor, 'Não informada')
  return tempo
}

function textoDias(dias) {
  return dias === 1 ? '1 dia' : `${dias} dias`
}

function descreverCobranca(encaminhamento, resumo) {
  if (resumo.atendidaNoPrazo) return 'Atendida no prazo'
  if (resumo.atendidaComAtraso) {
    return `Atendida com atraso (${textoDias(resumo.diasDeAtrasoNoAtendimento)})`
  }

  const ultima = ultimaDevolutiva(encaminhamento)
  if (ultima?.resultado) return `Em cobrança (${ultima.resultado})`
  if ((encaminhamento?.devolutivas ?? []).length > 0) return 'Em cobrança'
  return 'Aguardando resposta'
}

function criarCartaoDevolutiva(inicio, devolutiva, prazoEsperado) {
  const item = inicio.createElement('li')
  item.className = 'linha-do-tempo__devolutiva'

  const cartao = inicio.createElement('article')
  cartao.className = 'devolutiva'

  const cabecalho = inicio.createElement('header')
  cabecalho.className = 'devolutiva__cabecalho'

  const data = criarElementoData(inicio, devolutiva?.data)
  data.className = 'devolutiva__data'

  const autor = inicio.createElement('span')
  autor.className = 'devolutiva__autor'
  autor.textContent = textoOuPadrao(devolutiva?.autor, 'Autor não informado')

  cabecalho.append(data, autor)

  if (typeof devolutiva?.resultado === 'string' && devolutiva.resultado.trim() !== '') {
    const resultado = inicio.createElement('span')
    resultado.className = 'badge badge--resultado'
    resultado.dataset.resultado = devolutiva.resultado
    resultado.textContent = devolutiva.resultado
    cabecalho.append(resultado)
  }

  const classificacao = classificarDevolutivaNoPrazo(devolutiva, prazoEsperado)
  if (classificacao.comAtraso) {
    const marca = inicio.createElement('span')
    marca.className = classificacao.atendidaComAtraso
      ? 'badge badge--atendida-com-atraso'
      : 'badge badge--devolutiva-atraso'
    marca.dataset.atrasoDias = String(classificacao.diasDeAtraso)
    if (classificacao.atendidaComAtraso) marca.dataset.atendidaComAtraso = 'true'
    marca.textContent = `${classificacao.marca} (${textoDias(classificacao.diasDeAtraso)})`
    cabecalho.append(marca)
  }

  const conteudo = inicio.createElement('p')
  conteudo.className = 'devolutiva__conteudo'
  conteudo.textContent = textoOuPadrao(devolutiva?.conteudo, '')

  cartao.append(cabecalho, conteudo)
  item.append(cartao)
  return item
}

function criarListaAnexosEncaminhamento(inicio, anexos = []) {
  if (anexos.length === 0) return null

  const bloco = inicio.createElement('div')
  bloco.className = 'encaminhamento__anexos'

  const rotulo = inicio.createElement('p')
  rotulo.className = 'encaminhamento__anexos-titulo'
  rotulo.textContent = 'Anexos do Encaminhamento'

  const lista = inicio.createElement('ul')
  lista.className = 'lista-anexos'
  for (const anexo of anexos) {
    const item = inicio.createElement('li')
    item.className = 'lista-anexos__item'
    item.textContent = anexo.nome
    lista.append(item)
  }

  bloco.append(rotulo, lista)
  return bloco
}

function criarFormularioDevolutiva(inicio, encaminhamento, referencia, aoRegistrarDevolutiva) {
  const container = inicio.createElement('div')
  container.className = 'encaminhamento__acoes'

  const abrir = inicio.createElement('button')
  abrir.type = 'button'
  abrir.className = 'botao encaminhamento__abrir-devolutiva'
  const idFormulario = `registrar-devolutiva-${encaminhamento.id}`
  abrir.setAttribute('aria-expanded', 'false')
  abrir.setAttribute('aria-controls', idFormulario)
  abrir.textContent = 'Registrar Devolutiva'

  const formulario = inicio.createElement('form')
  formulario.className = 'acao-form acao-form--devolutiva'
  formulario.id = idFormulario
  formulario.hidden = true
  formulario.setAttribute(
    'aria-label',
    `Registrar Devolutiva em ${textoOuPadrao(encaminhamento?.orgao, 'Encaminhamento')}`
  )

  const inputData = inicio.createElement('input')
  inputData.type = 'date'
  inputData.name = 'data'
  const hoje = new Date(referencia)
  if (!Number.isNaN(hoje.getTime())) {
    inputData.value = diaIsoLocal(hoje)
  }
  const campoData = criarCampoDeFormulario(inicio, 'Data da Devolutiva', inputData)

  const selectResultado = inicio.createElement('select')
  selectResultado.name = 'resultado'
  for (const [valor, texto] of [
    ['', 'Sem avaliação'],
    ...RESULTADOS_DEVOLUTIVA.map((item) => [item, item])
  ]) {
    const opcao = inicio.createElement('option')
    opcao.value = valor
    opcao.textContent = texto
    selectResultado.append(opcao)
  }
  const campoResultado = criarCampoDeFormulario(
    inicio,
    'Resultado da Devolutiva',
    selectResultado
  )

  const textareaConteudo = inicio.createElement('textarea')
  textareaConteudo.name = 'conteudo'
  textareaConteudo.rows = 3
  const campoConteudo = criarCampoDeFormulario(
    inicio,
    'Descrição da Devolutiva',
    textareaConteudo
  )

  const erro = criarMensagemDeErro(inicio, 'acao-form__erro')

  const salvar = inicio.createElement('button')
  salvar.type = 'submit'
  salvar.className = 'botao botao--primario'
  salvar.textContent = 'Salvar Devolutiva'

  const cancelar = inicio.createElement('button')
  cancelar.type = 'button'
  cancelar.className = 'botao'
  cancelar.textContent = 'Cancelar'

  const botoes = inicio.createElement('div')
  botoes.className = 'acao-form__botoes'
  botoes.append(salvar, cancelar)

  formulario.append(campoData, campoResultado, campoConteudo, erro, botoes)

  function fecharFormulario() {
    formulario.hidden = true
    abrir.setAttribute('aria-expanded', 'false')
    erro.hidden = true
    erro.textContent = ''
    textareaConteudo.value = ''
  }

  abrir.addEventListener('click', () => {
    if (!formulario.hidden) {
      fecharFormulario()
      return
    }
    abrir.setAttribute('aria-expanded', 'true')
    formulario.hidden = false
    textareaConteudo.focus()
  })

  cancelar.addEventListener('click', () => {
    fecharFormulario()
    abrir.focus()
  })

  conectarEnvioDeFormulario(formulario, {
    erro,
    botaoEnviar: salvar,
    lerDados: () => ({
      data: inputData.value,
      conteudo: textareaConteudo.value.trim(),
      resultado: selectResultado.value
    }),
    validar(dados) {
      return dados.conteudo
        ? null
        : { mensagem: 'Informe a descrição da Devolutiva.', campo: textareaConteudo }
    },
    enviar: (dados) => aoRegistrarDevolutiva(encaminhamento.id, dados),
    mensagemDaFalha: (falha) => falha?.message || 'Não foi possível registrar a Devolutiva.'
  })

  container.append(abrir, formulario)
  return container
}

function criarBlocoEncaminhamento(
  inicio,
  encaminhamento,
  referencia,
  aoRegistrarDevolutiva
) {
  const item = inicio.createElement('li')
  item.className = 'linha-do-tempo__item'

  const bloco = inicio.createElement('article')
  bloco.className = 'encaminhamento'
  if (encaminhamento?.id) bloco.dataset.encaminhamentoId = encaminhamento.id
  const orgaoTexto = textoOuPadrao(encaminhamento?.orgao, 'Órgão não informado')
  bloco.setAttribute('aria-label', `Encaminhamento para ${orgaoTexto}`)

  const cabecalho = inicio.createElement('header')
  cabecalho.className = 'encaminhamento__cabecalho'

  const titulo = inicio.createElement('h3')
  titulo.className = 'encaminhamento__orgao'
  titulo.textContent = orgaoTexto

  const resumo = resumirPrazoDoEncaminhamento(encaminhamento, referencia)

  const selos = inicio.createElement('div')
  selos.className = 'encaminhamento__selos'

  const cobranca = inicio.createElement('span')
  cobranca.className = 'badge badge--cobranca'
  cobranca.textContent = descreverCobranca(encaminhamento, resumo)
  selos.append(cobranca)

  if (resumo.vencido) {
    const vencido = inicio.createElement('span')
    vencido.className = 'badge badge--prazo-vencido'
    vencido.dataset.prazoVencido = 'true'
    vencido.textContent =
      resumo.diasEmAbertoComAtraso > 0
        ? `Prazo Vencido (${textoDias(resumo.diasEmAbertoComAtraso)})`
        : 'Prazo Vencido'
    selos.append(vencido)
  } else if (resumo.atendidaComAtraso) {
    const atendidaAtraso = inicio.createElement('span')
    atendidaAtraso.className = 'badge badge--atendida-com-atraso'
    atendidaAtraso.dataset.atendidaComAtraso = 'true'
    atendidaAtraso.textContent = `Atendida com atraso (${textoDias(resumo.diasDeAtrasoNoAtendimento)})`
    selos.append(atendidaAtraso)
  }

  cabecalho.append(titulo, selos)

  const metadados = inicio.createElement('dl')
  metadados.className = 'encaminhamento__meta'

  if (encaminhamento?.dataEncaminhamento) {
    const grupoData = inicio.createElement('div')
    grupoData.className = 'encaminhamento__campo'
    const termoData = inicio.createElement('dt')
    termoData.textContent = 'Data do Encaminhamento'
    const valorData = inicio.createElement('dd')
    valorData.append(criarElementoData(inicio, encaminhamento.dataEncaminhamento))
    grupoData.append(termoData, valorData)
    metadados.append(grupoData)
  }

  const grupoPrazo = inicio.createElement('div')
  grupoPrazo.className = 'encaminhamento__campo'
  const termoPrazo = inicio.createElement('dt')
  termoPrazo.textContent = 'Prazo Esperado de Resposta'
  const valorPrazo = inicio.createElement('dd')
  valorPrazo.className = 'encaminhamento__prazo'
  valorPrazo.append(criarElementoData(inicio, encaminhamento?.prazoEsperado))
  grupoPrazo.append(termoPrazo, valorPrazo)
  metadados.append(grupoPrazo)

  const devolutivasOrdenadas = ordenarDevolutivas(encaminhamento?.devolutivas ?? [])

  let corpoDevolutivas
  if (devolutivasOrdenadas.length === 0) {
    corpoDevolutivas = inicio.createElement('p')
    corpoDevolutivas.className = 'encaminhamento__sem-devolutiva'
    corpoDevolutivas.textContent = 'Nenhuma Devolutiva registrada até o momento.'
  } else {
    corpoDevolutivas = inicio.createElement('ol')
    corpoDevolutivas.className = 'encaminhamento__devolutivas'
    corpoDevolutivas.setAttribute(
      'aria-label',
      `Devolutivas do Encaminhamento para ${orgaoTexto}`
    )
    for (const devolutiva of devolutivasOrdenadas) {
      corpoDevolutivas.append(
        criarCartaoDevolutiva(inicio, devolutiva, encaminhamento?.prazoEsperado)
      )
    }
  }

  bloco.append(cabecalho, metadados, corpoDevolutivas)

  const listaAnexos = criarListaAnexosEncaminhamento(inicio, encaminhamento?.anexos ?? [])
  if (listaAnexos) bloco.append(listaAnexos)

  if (aoRegistrarDevolutiva && encaminhamento?.id) {
    bloco.append(
      criarFormularioDevolutiva(inicio, encaminhamento, referencia, aoRegistrarDevolutiva)
    )
  }

  item.append(bloco)
  return item
}

function chaveDoEncaminhamento(encaminhamento) {
  if (encaminhamento?.dataEncaminhamento) return encaminhamento.dataEncaminhamento
  if (encaminhamento?.prazoEsperado) return encaminhamento.prazoEsperado
  const devolutivas = ordenarDevolutivas(encaminhamento?.devolutivas ?? [])
  return devolutivas[0]?.data ?? null
}

/**
 * Linha do tempo vertical de Encaminhamentos e Devolutivas da Demanda.
 * Encaminhamentos paralelos são exibidos em blocos independentes, ordenados
 * cronologicamente, com Devolutivas em série dentro do seu Encaminhamento.
 */
export function criarLinhaDoTempo(
  inicio = document,
  {
    encaminhamentos = [],
    referencia = new Date(),
    aoRegistrarDevolutiva = null
  } = {}
) {
  const secao = inicio.createElement('section')
  secao.className = 'ficha__secao ficha__secao--linha-do-tempo'
  secao.setAttribute('aria-label', 'Linha do tempo de Encaminhamentos e Devolutivas')

  const titulo = inicio.createElement('h2')
  titulo.className = 'ficha__secao-titulo'
  titulo.textContent = 'Linha do tempo de Encaminhamentos e Devolutivas'

  const conteudo = inicio.createElement('div')
  conteudo.className = 'linha-do-tempo__conteudo'

  secao.append(titulo, conteudo)

  function renderizar(lista, dataReferencia = referencia) {
    const ordenados = ordenarPorData(lista, chaveDoEncaminhamento)
    if (ordenados.length === 0) {
      const vazio = inicio.createElement('p')
      vazio.className = 'estado estado--vazio linha-do-tempo__vazio'
      vazio.textContent = 'Nenhum Encaminhamento registrado até o momento.'
      conteudo.replaceChildren(vazio)
      return
    }

    const listaVertical = inicio.createElement('ol')
    listaVertical.className = 'linha-do-tempo'
    for (const encaminhamento of ordenados) {
      listaVertical.append(
        criarBlocoEncaminhamento(
          inicio,
          encaminhamento,
          dataReferencia,
          aoRegistrarDevolutiva
        )
      )
    }
    conteudo.replaceChildren(listaVertical)
  }

  renderizar(encaminhamentos, referencia)

  return {
    elemento: secao,
    atualizar(novosEncaminhamentos, novaReferencia = referencia) {
      renderizar(novosEncaminhamentos, novaReferencia)
    }
  }
}
