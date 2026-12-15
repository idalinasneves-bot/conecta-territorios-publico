import { varrerDadosSensiveis } from '../dominio/privacidade.js'
import { formatarDataCurta } from '../dominio/datas.js'
import {
  ACAO_ACEITAR,
  ACAO_EDITAR,
  ACAO_REJEITAR,
  TIPO_ORGAO,
  TIPO_TEMATICA,
  compararClassificacao
} from '../dominio/revisao.js'
import {
  PERFIL_MODERADOR,
  VISIBILIDADE_RESTRITA,
  visibilidadeDa
} from '../dominio/visibilidade.js'

const ROTULO_TIPO = {
  [TIPO_TEMATICA]: 'Temática',
  [TIPO_ORGAO]: 'Órgão Responsável'
}

function criarParagrafo(inicio, classe, texto) {
  const paragrafo = inicio.createElement('p')
  paragrafo.className = classe
  paragrafo.textContent = texto
  return paragrafo
}

function criarConfirmacao(inicio, { id, texto, marcado, aoMudar }) {
  const rotulo = inicio.createElement('label')
  rotulo.className = 'revisao__confirmacao'
  rotulo.htmlFor = id

  const entrada = inicio.createElement('input')
  entrada.type = 'checkbox'
  entrada.id = id
  entrada.checked = marcado
  entrada.addEventListener('change', () => aoMudar(entrada.checked))

  const descricao = inicio.createElement('span')
  descricao.textContent = texto

  rotulo.append(entrada, descricao)
  return rotulo
}

function criarGrupoDeDiff(inicio, rotulo, valores, atributo) {
  if (valores.length === 0) return null

  const grupo = inicio.createElement('div')
  grupo.className = 'revisao__diff-grupo'
  grupo.dataset.diff = atributo

  const titulo = inicio.createElement('h4')
  titulo.className = 'revisao__diff-titulo'
  titulo.textContent = rotulo

  const lista = inicio.createElement('ul')
  lista.className = 'revisao__diff-lista'
  for (const valor of valores) {
    const item = inicio.createElement('li')
    item.textContent = valor
    lista.append(item)
  }

  grupo.append(titulo, lista)
  return grupo
}

/**
 * Região lateral de revisão da Sugestão Consultiva de IA. O acionamento é
 * individual e exclusivo do Moderador Comunitário; a decisão é item a item e
 * nunca altera o Relato Original.
 */
export function criarRegiaoDeRevisao(inicio = document, opcoes = {}) {
  const {
    contexto = {},
    aoSolicitarSugestao = null,
    aoRegistrarDecisao = null
  } = opcoes

  const elemento = inicio.createElement('aside')
  elemento.className = 'regiao-revisao'
  elemento.setAttribute('aria-label', 'Revisão da sugestão da IA')

  const titulo = inicio.createElement('h2')
  titulo.className = 'regiao__titulo'
  titulo.textContent = 'Revisão da sugestão da IA'

  const conteudo = inicio.createElement('div')
  conteudo.className = 'regiao-revisao__conteudo'
  conteudo.setAttribute('aria-live', 'polite')

  elemento.append(titulo, conteudo)

  let demandaAtual = null
  let sugestao = null
  let carregando = false
  let erro = ''
  let confirmacaoRestrita = false
  let falsoPositivo = false
  let editandoItemId = null
  let descartandoItemId = null
  let sessaoRevisao = 0
  let resumoEditado = null
  const decisoes = new Map()
  const itensEnviando = new Set()
  const rascunhos = new Map()

  function podeRevisar() {
    return (contexto?.perfil ?? PERFIL_MODERADOR) === PERFIL_MODERADOR
  }

  function podeGerar(alertas) {
    const precisaConfirmarRestrita =
      visibilidadeDa(demandaAtual) === VISIBILIDADE_RESTRITA && !confirmacaoRestrita
    const precisaDeclararFalsoPositivo = alertas.length > 0 && !falsoPositivo
    return !precisaConfirmarRestrita && !precisaDeclararFalsoPositivo
  }

  function limpar() {
    sessaoRevisao += 1
    demandaAtual = null
    sugestao = null
    carregando = false
    erro = ''
    confirmacaoRestrita = false
    falsoPositivo = false
    editandoItemId = null
    descartandoItemId = null
    decisoes.clear()
    itensEnviando.clear()
    rascunhos.clear()
    resumoEditado = null
    renderizar()
  }

  function mostrar(demanda) {
    const protocoloNovo = demanda?.protocolo ?? null
    const protocoloAtual = demandaAtual?.protocolo ?? null

    if (protocoloNovo !== protocoloAtual) {
      sessaoRevisao += 1
      sugestao = null
      carregando = false
      erro = ''
      confirmacaoRestrita = false
      falsoPositivo = false
      editandoItemId = null
      descartandoItemId = null
      decisoes.clear()
      itensEnviando.clear()
      rascunhos.clear()
      resumoEditado = null
    }

    demandaAtual = demanda ?? null
    renderizar()
  }

  async function solicitar() {
    if (!demandaAtual || !aoSolicitarSugestao) return
    const protocolo = demandaAtual.protocolo
    const sessao = sessaoRevisao

    carregando = true
    erro = ''
    sugestao = null
    decisoes.clear()
    resumoEditado = null
    renderizar()

    try {
      const recebida = await aoSolicitarSugestao(protocolo)
      if (sessao !== sessaoRevisao || demandaAtual?.protocolo !== protocolo) return
      if (!recebida) {
        erro = 'A consulta não retornou uma sugestão da IA.'
      } else {
        sugestao = recebida
      }
    } catch (falha) {
      if (sessao !== sessaoRevisao || demandaAtual?.protocolo !== protocolo) return
      erro = falha?.message || 'Não foi possível gerar a sugestão da IA.'
    } finally {
      if (sessao === sessaoRevisao && demandaAtual?.protocolo === protocolo) {
        carregando = false
        renderizar()
      }
    }
  }

  async function decidir(item, decisao) {
    if (!demandaAtual || !aoRegistrarDecisao) return
    if (itensEnviando.has(item.id)) return

    const protocolo = demandaAtual.protocolo
    const itemId = item.id
    const sessao = sessaoRevisao

    erro = ''
    itensEnviando.add(itemId)
    renderizar()

    try {
      await aoRegistrarDecisao(protocolo, itemId, decisao)
      if (sessao !== sessaoRevisao || demandaAtual?.protocolo !== protocolo) return
      decisoes.set(itemId, decisao)
      rascunhos.delete(itemId)
      editandoItemId = null
      descartandoItemId = null
    } catch (falha) {
      if (sessao !== sessaoRevisao || demandaAtual?.protocolo !== protocolo) return
      erro = falha?.message || 'Não foi possível registrar a decisão da revisão.'
    } finally {
      if (sessao === sessaoRevisao && demandaAtual?.protocolo === protocolo) {
        itensEnviando.delete(itemId)
        renderizar()
      }
    }
  }

  function salvarRascunho(itemId, campo, valor) {
    const atual = rascunhos.get(itemId) ?? {}
    rascunhos.set(itemId, { ...atual, [campo]: valor })
  }

  function criarFormularioDeDecisao(item, acao) {
    const editando = acao === ACAO_EDITAR
    const rascunho = rascunhos.get(item.id) ?? {}
    const formulario = inicio.createElement('form')
    formulario.className = 'revisao__form'

    let campoTexto = null
    if (editando) {
      const rotuloTexto = inicio.createElement('label')
      rotuloTexto.className = 'campo'
      const tituloTexto = inicio.createElement('span')
      tituloTexto.className = 'campo__rotulo'
      tituloTexto.textContent = `Texto final da ${ROTULO_TIPO[item.tipo]}`
      campoTexto = inicio.createElement('input')
      campoTexto.type = 'text'
      campoTexto.className = 'revisao__texto-final'
      campoTexto.value = rascunho.textoFinal ?? item.valor
      campoTexto.addEventListener('input', () =>
        salvarRascunho(item.id, 'textoFinal', campoTexto.value)
      )
      rotuloTexto.append(tituloTexto, campoTexto)
      formulario.append(rotuloTexto)
    }

    const rotuloJustificativa = inicio.createElement('label')
    rotuloJustificativa.className = 'campo'
    const tituloJustificativa = inicio.createElement('span')
    tituloJustificativa.className = 'campo__rotulo'
    tituloJustificativa.textContent = 'Justificativa (obrigatória)'
    const justificativa = inicio.createElement('textarea')
    justificativa.className = 'revisao__justificativa'
    justificativa.rows = 3
    justificativa.value = rascunho.justificativa ?? ''
    justificativa.addEventListener('input', () =>
      salvarRascunho(item.id, 'justificativa', justificativa.value)
    )
    rotuloJustificativa.append(tituloJustificativa, justificativa)

    const erroLocal = criarParagrafo(inicio, 'acao-form__erro', '')
    erroLocal.hidden = true

    const confirmar = inicio.createElement('button')
    confirmar.type = 'submit'
    confirmar.className = 'botao botao--primario revisao__confirmar'
    confirmar.textContent = editando ? 'Confirmar edição' : 'Confirmar descarte'

    const cancelar = inicio.createElement('button')
    cancelar.type = 'button'
    cancelar.className = 'botao revisao__cancelar'
    cancelar.textContent = 'Cancelar'
    cancelar.addEventListener('click', () => {
      rascunhos.delete(item.id)
      editandoItemId = null
      descartandoItemId = null
      renderizar()
    })

    const acoes = inicio.createElement('div')
    acoes.className = 'revisao__form-acoes'
    acoes.append(confirmar, cancelar)

    formulario.append(rotuloJustificativa, erroLocal, acoes)

    formulario.addEventListener('submit', async (evento) => {
      evento.preventDefault()
      const textoFinal = editando ? campoTexto.value.trim() : ''
      const motivo = justificativa.value.trim()

      if (editando && !textoFinal) {
        erroLocal.textContent = 'Informe o texto final da decisão.'
        erroLocal.hidden = false
        campoTexto.focus()
        return
      }
      if (!motivo) {
        erroLocal.textContent = 'Informe a justificativa da decisão.'
        erroLocal.hidden = false
        justificativa.focus()
        return
      }

      erroLocal.hidden = true
      confirmar.disabled = true
      await decidir(item, {
        acao,
        textoFinal: editando ? textoFinal : '',
        justificativa: motivo
      })
    })

    return formulario
  }

  function criarItemDaSugestao(item) {
    const artigo = inicio.createElement('article')
    artigo.className = 'revisao__item'
    artigo.dataset.itemId = item.id
    artigo.dataset.tipo = item.tipo

    const cabecalho = inicio.createElement('div')
    cabecalho.className = 'revisao__item-cabecalho'

    const tipo = inicio.createElement('span')
    tipo.className = 'revisao__item-tipo'
    tipo.textContent = ROTULO_TIPO[item.tipo] ?? 'Item'

    const valor = inicio.createElement('strong')
    valor.className = 'revisao__item-valor'
    valor.textContent = item.valor

    cabecalho.append(tipo, valor)
    artigo.append(cabecalho)

    if (item.justificativa) {
      artigo.append(
        criarParagrafo(inicio, 'revisao__item-justificativa', item.justificativa)
      )
    }

    const decisao = decisoes.get(item.id)
    if (decisao) {
      const rotulo = inicio.createElement('p')
      rotulo.className = 'revisao__status'
      rotulo.dataset.acao = decisao.acao
      rotulo.textContent =
        decisao.acao === ACAO_ACEITAR
          ? 'Aceita'
          : decisao.acao === ACAO_EDITAR
            ? `Editada para: ${decisao.textoFinal}`
            : 'Descartada'
      artigo.append(rotulo)
      return artigo
    }

    if (itensEnviando.has(item.id)) {
      const enviando = criarParagrafo(
        inicio,
        'revisao__status',
        'Registrando decisão...'
      )
      enviando.dataset.acao = 'enviando'
      enviando.setAttribute('role', 'status')
      artigo.append(enviando)
      return artigo
    }

    if (editandoItemId === item.id) {
      artigo.append(criarFormularioDeDecisao(item, ACAO_EDITAR))
      return artigo
    }

    if (descartandoItemId === item.id) {
      artigo.append(criarFormularioDeDecisao(item, ACAO_REJEITAR))
      return artigo
    }

    const acoes = inicio.createElement('div')
    acoes.className = 'revisao__acoes'

    const aceitar = inicio.createElement('button')
    aceitar.type = 'button'
    aceitar.className = 'botao revisao__aceitar'
    aceitar.textContent = 'Aceitar'
    aceitar.addEventListener('click', () => {
      aceitar.disabled = true
      void decidir(item, {
        acao: ACAO_ACEITAR,
        textoFinal: item.valor,
        justificativa: ''
      })
    })

    const editar = inicio.createElement('button')
    editar.type = 'button'
    editar.className = 'botao revisao__editar'
    editar.textContent = 'Editar'
    editar.addEventListener('click', () => {
      editandoItemId = item.id
      descartandoItemId = null
      renderizar()
    })

    const descartar = inicio.createElement('button')
    descartar.type = 'button'
    descartar.className = 'botao revisao__descartar'
    descartar.textContent = 'Descartar'
    descartar.addEventListener('click', () => {
      descartandoItemId = item.id
      editandoItemId = null
      renderizar()
    })

    acoes.append(aceitar, editar, descartar)
    artigo.append(acoes)
    return artigo
  }

  function criarBlocosDoDiff() {
    const tematicasSugeridas = sugestao.itens
      .filter((item) => item.tipo === TIPO_TEMATICA)
      .map((item) => item.valor)
    const orgaosSugeridos = sugestao.itens
      .filter((item) => item.tipo === TIPO_ORGAO)
      .map((item) => item.valor)

    const orgaosAtuais = [
      ...new Set([
        ...(demandaAtual.encaminhamentos ?? []).map((item) => item.orgao),
        ...(demandaAtual.orgaosSugeridos ?? [])
      ])
    ].filter(Boolean)

    const diffTematicas = compararClassificacao(
      demandaAtual.tematicas ?? [],
      tematicasSugeridas
    )
    const diffOrgaos = compararClassificacao(orgaosAtuais, orgaosSugeridos)

    const secao = inicio.createElement('section')
    secao.className = 'revisao__diff'
    secao.setAttribute('aria-label', 'O que mudou na classificação')

    const titulo = inicio.createElement('h3')
    titulo.className = 'revisao__subtitulo'
    titulo.textContent = 'O que mudou na classificação'
    secao.append(titulo)

    const nota = criarParagrafo(
      inicio,
      'revisao__nota',
      'A sugestão só acrescenta itens. Nada será removido da classificação atual.'
    )
    secao.append(nota)

    const grupos = [
      criarGrupoDeDiff(inicio, 'Temáticas que entram', diffTematicas.entram, 'entram'),
      criarGrupoDeDiff(
        inicio,
        'Temáticas que já estavam',
        diffTematicas.permanecem,
        'permanecem'
      ),
      criarGrupoDeDiff(
        inicio,
        'Temáticas fora da sugestão (permanecem na Demanda)',
        diffTematicas.foraDaSugestao,
        'fora'
      ),
      criarGrupoDeDiff(
        inicio,
        'Órgãos Responsáveis que entram',
        diffOrgaos.entram,
        'orgaos-entram'
      ),
      criarGrupoDeDiff(
        inicio,
        'Órgãos Responsáveis já considerados',
        diffOrgaos.permanecem,
        'orgaos-permanecem'
      ),
      criarGrupoDeDiff(
        inicio,
        'Órgãos Responsáveis fora da sugestão (permanecem na Demanda)',
        diffOrgaos.foraDaSugestao,
        'orgaos-fora'
      )
    ].filter(Boolean)

    if (grupos.length === 0) {
      secao.append(
        criarParagrafo(inicio, 'estado estado--vazio', 'Nenhuma mudança na classificação.')
      )
    } else {
      secao.append(...grupos)
    }

    return secao
  }

  function criarBlocoDeRecorrencia() {
    const alerta = sugestao.alertaRecorrencia
    if (!alerta) return null

    const secao = inicio.createElement('section')
    secao.className = 'revisao__secao revisao__recorrencia'
    secao.setAttribute('aria-label', 'Demandas parecidas')

    const titulo = inicio.createElement('h3')
    titulo.className = 'revisao__subtitulo'
    titulo.textContent = 'Demandas parecidas'

    const nota = criarParagrafo(
      inicio,
      'revisao__nota',
      'Demandas parecidas no mesmo Território ou em datas próximas podem ajudar na cobrança. Este aviso não junta nem apaga Demandas.'
    )
    secao.append(titulo, nota)

    const relacionadas = Array.isArray(alerta.demandas) ? alerta.demandas : []
    if (relacionadas.length === 0) {
      secao.append(
        criarParagrafo(
          inicio,
          'estado estado--vazio',
          'Nenhuma Demanda parecida está disponível nesta revisão.'
        )
      )
      return secao
    }

    const lista = inicio.createElement('ul')
    lista.className = 'revisao__recorrencia-lista'
    for (const item of relacionadas) {
      const linha = inicio.createElement('li')
      linha.className = 'revisao__recorrencia-item'
      linha.dataset.protocolo = item.protocolo

      const cabecalho = inicio.createElement('p')
      cabecalho.className = 'revisao__recorrencia-cabecalho'
      const protocolo = inicio.createElement('strong')
      protocolo.textContent = item.protocolo
      const meta = inicio.createElement('span')
      meta.textContent = [
        item.comunidade,
        formatarDataCurta(item.data, ''),
        item.situacao
      ]
        .filter(Boolean)
        .join(' · ')
      cabecalho.append(protocolo, meta)
      linha.append(cabecalho)

      if (item.trecho) {
        linha.append(
          criarParagrafo(inicio, 'revisao__recorrencia-trecho', `"${item.trecho}"`)
        )
      }
      if (item.motivo) {
        linha.append(criarParagrafo(inicio, 'revisao__recorrencia-motivo', item.motivo))
      }

      lista.append(linha)
    }

    secao.append(lista)
    return secao
  }

  function criarBlocoDoResumo() {
    const resumo = sugestao.resumoExecutivo
    if (!resumo) return null

    const secao = inicio.createElement('section')
    secao.className = 'revisao__secao revisao__resumo-secao'
    secao.setAttribute('aria-label', 'Resumo Executivo editável')

    const titulo = inicio.createElement('h3')
    titulo.className = 'revisao__subtitulo'
    titulo.textContent = 'Resumo Executivo'

    const aviso = criarParagrafo(
      inicio,
      'revisao__aviso',
      resumo.aviso ?? 'Rascunho gerado com apoio de IA — exige revisão da moderação comunitária.'
    )

    const notaColetiva =
      resumo.coletivo === false
        ? criarParagrafo(
            inicio,
            'revisao__nota',
            'Não há outras Demandas visíveis para compor um resumo coletivo; este rascunho cobre apenas a Demanda atual e não substitui o Relato Original.'
          )
        : null

    const restritos = Array.isArray(resumo.protocolosRestritos)
      ? resumo.protocolosRestritos
      : []
    const avisoRestrita =
      resumo.contemRestrita || restritos.length > 0
        ? criarParagrafo(
            inicio,
            'revisao__aviso revisao__aviso--restrita',
            `Este rascunho contém Demanda Restrita à Comunidade${
              restritos.length > 0
                ? ` (${restritos.map((protocolo) => `[${protocolo}]`).join(', ')})`
                : ''
            }. Use apenas internamente; para uso externo, remova as Demandas Restritas.`
          )
        : null

    const rotulo = inicio.createElement('label')
    rotulo.className = 'campo'
    const rotuloTexto = inicio.createElement('span')
    rotuloTexto.className = 'campo__rotulo'
    rotuloTexto.textContent = 'Rascunho editável do Resumo Executivo'
    const area = inicio.createElement('textarea')
    area.className = 'revisao__resumo'
    area.rows = 10
    area.value = resumoEditado ?? resumo.texto ?? ''
    area.addEventListener('input', () => {
      resumoEditado = area.value
    })
    rotulo.append(rotuloTexto, area)

    secao.append(
      titulo,
      aviso,
      ...(avisoRestrita ? [avisoRestrita] : []),
      ...(notaColetiva ? [notaColetiva] : []),
      rotulo
    )
    return secao
  }

  function criarBlocosDaSugestao() {
    const blocos = []

    const identificacao = criarParagrafo(
      inicio,
      'revisao__protocolo',
      `Demanda ${demandaAtual.protocolo}`
    )
    blocos.push(identificacao)

    const secaoRelato = inicio.createElement('section')
    secaoRelato.className = 'revisao__secao'
    const tituloRelato = inicio.createElement('h3')
    tituloRelato.className = 'revisao__subtitulo'
    tituloRelato.textContent = 'Relato Original'
    const relato = criarParagrafo(inicio, 'revisao__relato', sugestao.relatoOriginal ?? '')
    secaoRelato.append(tituloRelato, relato)
    blocos.push(secaoRelato)

    const secaoSugestao = inicio.createElement('section')
    secaoSugestao.className = 'revisao__secao'
    const tituloSugestao = inicio.createElement('h3')
    tituloSugestao.className = 'revisao__subtitulo'
    tituloSugestao.textContent = 'Sugestão da IA'

    const selo = inicio.createElement('span')
    selo.className = 'badge badge--consultiva'
    selo.textContent = 'Consultiva'

    const nota = criarParagrafo(
      inicio,
      'revisao__nota',
      'A IA não altera o Relato Original e não sugere Prioridade da Demanda.'
    )
    const notaTematicas = criarParagrafo(
      inicio,
      'revisao__nota',
      'A sugestão pode combinar várias Temáticas e incluir "Outros". Em Editar, você pode criar uma categoria própria da Comunidade.'
    )
    secaoSugestao.append(tituloSugestao, selo, nota, notaTematicas)
    blocos.push(secaoSugestao)

    blocos.push(criarBlocosDoDiff())

    const recorrencia = criarBlocoDeRecorrencia()
    if (recorrencia) blocos.push(recorrencia)

    const lista = inicio.createElement('div')
    lista.className = 'revisao__itens'
    for (const item of sugestao.itens) {
      lista.append(criarItemDaSugestao(item))
    }
    blocos.push(lista)

    const resumo = criarBlocoDoResumo()
    if (resumo) blocos.push(resumo)

    if (sugestao.itens.length > 0 && decisoes.size === sugestao.itens.length) {
      const concluida = criarParagrafo(
        inicio,
        'revisao__concluida',
        'Revisão concluída. As decisões foram registradas no Histórico da Demanda.'
      )
      concluida.setAttribute('role', 'status')

      const nova = inicio.createElement('button')
      nova.type = 'button'
      nova.className = 'botao revisao__nova'
      nova.textContent = 'Gerar nova sugestão'
      nova.addEventListener('click', () => {
        sessaoRevisao += 1
        sugestao = null
        decisoes.clear()
        itensEnviando.clear()
        rascunhos.clear()
        resumoEditado = null
        erro = ''
        confirmacaoRestrita = false
        falsoPositivo = false
        renderizar()
      })

      blocos.push(concluida, nova)
    }

    if (erro) {
      const falha = criarParagrafo(inicio, 'estado estado--erro', erro)
      falha.setAttribute('role', 'alert')
      blocos.push(falha)
    }

    return blocos
  }

  function criarBlocosDoAcionamento() {
    const blocos = []

    blocos.push(
      criarParagrafo(
        inicio,
        'revisao__protocolo',
        `Demanda ${demandaAtual.protocolo}`
      )
    )
    blocos.push(
      criarParagrafo(
        inicio,
        'revisao__nota',
        'A sugestão só é criada quando solicitada e só a moderação pode vê-la.'
      )
    )

    const alertas = varrerDadosSensiveis(demandaAtual.relatoOriginal)

    if (visibilidadeDa(demandaAtual) === VISIBILIDADE_RESTRITA) {
      blocos.push(
        criarConfirmacao(inicio, {
          id: 'revisao-confirmacao-restrita',
          texto:
            'Revisei o relato e confirmo que não há dados pessoais ou de saúde identificáveis nem conteúdo sigiloso interno antes de consultar a IA.',
          marcado: confirmacaoRestrita,
          aoMudar: (marcado) => {
            confirmacaoRestrita = marcado
            atualizarBotaoGerar()
          }
        })
      )
    }

    if (alertas.length > 0) {
      const alerta = inicio.createElement('div')
      alerta.className = 'revisao__alerta'
      alerta.setAttribute('role', 'alert')

      const tituloAlerta = inicio.createElement('p')
      tituloAlerta.className = 'revisao__alerta-titulo'
      tituloAlerta.textContent =
        'A varredura local encontrou possível dado pessoal ou de saúde:'

      const lista = inicio.createElement('ul')
      lista.className = 'revisao__alerta-lista'
      for (const achado of alertas) {
        const item = inicio.createElement('li')
        item.textContent = `${achado.tipo}: ${achado.trecho}`
        lista.append(item)
      }

      alerta.append(tituloAlerta, lista)
      blocos.push(alerta)

      blocos.push(
        criarConfirmacao(inicio, {
          id: 'revisao-falso-positivo',
          texto:
            'Declaro que o alerta local é um falso positivo: não há dado pessoal ou de saúde real no relato.',
          marcado: falsoPositivo,
          aoMudar: (marcado) => {
            falsoPositivo = marcado
            atualizarBotaoGerar()
          }
        })
      )
    }

    const gerar = inicio.createElement('button')
    gerar.type = 'button'
    gerar.className = 'botao botao--primario revisao__gerar'
    gerar.textContent = 'Gerar sugestão da IA'
    gerar.disabled = !podeGerar(alertas)
    gerar.addEventListener('click', () => {
      void solicitar()
    })
    blocos.push(gerar)

    if (erro) {
      const falha = criarParagrafo(inicio, 'estado estado--erro', erro)
      falha.setAttribute('role', 'alert')
      blocos.push(falha)
    }

    return blocos
  }

  function atualizarBotaoGerar() {
    const botao = conteudo.querySelector('.revisao__gerar')
    if (!botao || !demandaAtual) return
    botao.disabled = !podeGerar(varrerDadosSensiveis(demandaAtual.relatoOriginal))
  }

  function renderizar() {
    if (!podeRevisar()) {
      conteudo.replaceChildren(
        criarParagrafo(
          inicio,
          'estado estado--vazio',
          'A revisão da sugestão da IA só está disponível para o Moderador Comunitário.'
        )
      )
      return
    }

    if (!demandaAtual) {
      conteudo.replaceChildren(
        criarParagrafo(
          inicio,
          'estado estado--vazio',
          'Abra uma Demanda para revisar a sugestão da IA.'
        )
      )
      return
    }

    if (!aoSolicitarSugestao || !aoRegistrarDecisao) {
      conteudo.replaceChildren(
        criarParagrafo(
          inicio,
          'estado estado--vazio',
          'A revisão da sugestão da IA não está disponível neste painel.'
        )
      )
      return
    }

    if (carregando) {
      const carregandoTexto = criarParagrafo(
        inicio,
        'revisao__carregando',
        'Gerando sugestão da IA...'
      )
      carregandoTexto.setAttribute('role', 'status')
      conteudo.replaceChildren(carregandoTexto)
      return
    }

    if (sugestao) {
      conteudo.replaceChildren(...criarBlocosDaSugestao())
      return
    }

    conteudo.replaceChildren(...criarBlocosDoAcionamento())
  }

  renderizar()

  return { elemento, mostrar, limpar }
}
