import { COMUNIDADES_DO_TERRITORIO } from '../dados/fixtures.js'
import { CATALOGO_TEMATICAS } from '../dominio/consultivo.js'
import { normalizarCoordenadasOpcionais } from '../dominio/coordenadas.js'
import { ESCOPOS_TERRITORIAIS, PRIORIDADES } from '../dominio/filtros.js'
import { varrerDadosSensiveis } from '../dominio/privacidade.js'
import { PERFIL_MODERADOR, PERFIS_DA_COMUNIDADE } from '../dominio/visibilidade.js'
import {
  conectarEnvioDeFormulario,
  criarCampoDeFormulario,
  criarMensagemDeErro
} from './formulario.js'

function listaUnicaComunidades(extras = []) {
  const resultado = [...COMUNIDADES_DO_TERRITORIO]
  for (const item of extras) {
    const limpo = typeof item === 'string' ? item.trim() : ''
    if (limpo && !resultado.includes(limpo)) {
      resultado.push(limpo)
    }
  }
  return resultado
}

export function podeRegistrarNovaDemanda(contexto = {}, aoRegistrar = null) {
  if (typeof aoRegistrar !== 'function') return false
  const perfil = contexto?.perfil
  return PERFIS_DA_COMUNIDADE.includes(perfil)
}

export function criarRegiaoNovaDemanda(
  inicio = document,
  {
    contexto = {},
    aoRegistrar = null,
    aoAlternarSelecaoMapa = null,
    aoAtualizarRascunhoMapa = null,
    aoAbrirDemandaCriada = null
  } = {}
) {
  if (!podeRegistrarNovaDemanda(contexto, aoRegistrar)) {
    return null
  }

  let selecaoMapaAtiva = false
  let comunidadesDisponiveis = listaUnicaComunidades(
    contexto?.comunidade ? [contexto.comunidade] : []
  )

  const secao = inicio.createElement('section')
  secao.className = 'nova-demanda'
  secao.setAttribute('aria-label', 'Cadastro comunitário de Demanda')

  const barraTopo = inicio.createElement('div')
  barraTopo.className = 'nova-demanda__topo'

  const botaoAbrir = inicio.createElement('button')
  botaoAbrir.type = 'button'
  botaoAbrir.className = 'botao botao--primario nova-demanda__abrir'
  botaoAbrir.setAttribute('aria-expanded', 'false')
  botaoAbrir.setAttribute('aria-controls', 'formulario-nova-demanda')
  botaoAbrir.textContent = '+ Registrar nova Demanda'

  const textoApoio = inicio.createElement('p')
  textoApoio.className = 'nova-demanda__apoio'
  textoApoio.textContent =
    'Adicione uma nova Demanda coletiva da Comunidade. Ela inicia protegida como Restrita à Comunidade (Aguardando revisão).'

  barraTopo.append(botaoAbrir, textoApoio)

  const confirmacao = inicio.createElement('div')
  confirmacao.className = 'nova-demanda__confirmacao'
  confirmacao.setAttribute('role', 'status')
  confirmacao.hidden = true

  const formulario = inicio.createElement('form')
  formulario.className = 'acao-form nova-demanda__form'
  formulario.id = 'formulario-nova-demanda'
  formulario.setAttribute('aria-label', 'Registrar nova Demanda')
  formulario.hidden = true

  const titulo = inicio.createElement('h2')
  titulo.className = 'nova-demanda__titulo'
  titulo.textContent = 'Registrar nova Demanda Territorial'

  const avisoGovernanca = inicio.createElement('p')
  avisoGovernanca.className = 'acao-form__texto nova-demanda__aviso-governanca'
  avisoGovernanca.textContent =
    'Critérios do painel: registre apenas demandas coletivas (sem CPF, telefone, prontuário ou identificação individual de pacientes/moradores). O Relato Original será preservado exatamente como escrito.'

  // 1. Comunidade de origem e Escopo Territorial
  const gradeTerritorio = inicio.createElement('div')
  gradeTerritorio.className = 'nova-demanda__grade'

  const selectComunidade = inicio.createElement('select')
  selectComunidade.name = 'comunidade'
  if (contexto?.comunidade) {
    selectComunidade.disabled = true
  }
  const campoComunidade = criarCampoDeFormulario(
    inicio,
    contexto?.comunidade
      ? 'Comunidade de origem (vinculada ao perfil)'
      : 'Comunidade de origem',
    selectComunidade
  )

  const selectEscopo = inicio.createElement('select')
  selectEscopo.name = 'escopoTipo'
  for (const opcao of ESCOPOS_TERRITORIAIS) {
    const item = inicio.createElement('option')
    item.value = opcao.valor
    item.textContent = opcao.rotulo
    selectEscopo.append(item)
  }
  const campoEscopo = criarCampoDeFormulario(inicio, 'Escopo Territorial', selectEscopo)

  gradeTerritorio.append(campoComunidade, campoEscopo)

  const grupoVariasComunidades = inicio.createElement('fieldset')
  grupoVariasComunidades.className = 'campo campo--grupo nova-demanda__comunidades'
  grupoVariasComunidades.hidden = true
  const legendaVarias = inicio.createElement('legend')
  legendaVarias.className = 'campo__rotulo'
  legendaVarias.textContent = 'Comunidades abrangidas (marque ao menos duas)'
  const opcoesVariasComunidades = inicio.createElement('div')
  opcoesVariasComunidades.className = 'nova-demanda__opcoes-grade'
  grupoVariasComunidades.append(legendaVarias, opcoesVariasComunidades)

  function preencherOpcoesDeComunidade() {
    const valorAtual = contexto?.comunidade || selectComunidade.value || comunidadesDisponiveis[0]
    selectComunidade.replaceChildren(
      ...comunidadesDisponiveis.map((nome) => {
        const option = inicio.createElement('option')
        option.value = nome
        option.textContent = nome
        return option
      })
    )
    if (comunidadesDisponiveis.includes(valorAtual)) {
      selectComunidade.value = valorAtual
    }

    const marcadasAntes = new Set(
      [...opcoesVariasComunidades.querySelectorAll('input[type="checkbox"]:checked')].map(
        (input) => input.value
      )
    )
    opcoesVariasComunidades.replaceChildren(
      ...comunidadesDisponiveis.map((nome) => {
        const rotulo = inicio.createElement('label')
        rotulo.className = 'campo__opcao'
        const checkbox = inicio.createElement('input')
        checkbox.type = 'checkbox'
        checkbox.name = 'escopoComunidades'
        checkbox.value = nome
        const ehOrigem = nome === selectComunidade.value
        checkbox.checked = ehOrigem || marcadasAntes.has(nome)
        if (ehOrigem) checkbox.disabled = true
        const texto = inicio.createElement('span')
        texto.textContent = ehOrigem ? `${nome} (origem)` : nome
        rotulo.append(checkbox, texto)
        return rotulo
      })
    )
  }

  preencherOpcoesDeComunidade()

  selectComunidade.addEventListener('change', () => {
    preencherOpcoesDeComunidade()
  })

  selectEscopo.addEventListener('change', () => {
    const ehVarias = selectEscopo.value === 'varias'
    grupoVariasComunidades.hidden = !ehVarias
    if (ehVarias) preencherOpcoesDeComunidade()
  })

  // 2. Origem da Demanda (Nova ou PGTA) e Prioridade
  const gradeClassificacao = inicio.createElement('div')
  gradeClassificacao.className = 'nova-demanda__grade'

  const selectOrigem = inicio.createElement('select')
  selectOrigem.name = 'origemTipo'
  for (const opcao of [
    { valor: 'Nova', rotulo: 'Nova (registrada pela Comunidade)' },
    { valor: 'PGTA', rotulo: 'PGTA (Plano de Gestão Territorial e Ambiental)' }
  ]) {
    const item = inicio.createElement('option')
    item.value = opcao.valor
    item.textContent = opcao.rotulo
    selectOrigem.append(item)
  }
  const campoOrigem = criarCampoDeFormulario(inicio, 'Origem da Demanda', selectOrigem)

  // A Prioridade da Demanda é atribuída exclusivamente pelo Moderador
  // Comunitário (GLOSSARY.md). O Registrador registra a Demanda sem definir
  // urgência; a classificação fica para a revisão do Moderador.
  const podeDefinirPrioridade = contexto?.perfil === PERFIL_MODERADOR

  const selectPrioridade = inicio.createElement('select')
  selectPrioridade.name = 'prioridade'
  const rotulosPrioridade = {
    Alta: 'Alta — urgência coletiva ou bloqueio de serviço essencial',
    Média: 'Média — acompanhamento regular prioritário',
    Baixa: 'Baixa — planejamento de médio ou longo prazo'
  }
  for (const valor of PRIORIDADES) {
    const item = inicio.createElement('option')
    item.value = valor
    item.textContent = rotulosPrioridade[valor] ?? valor
    selectPrioridade.append(item)
  }
  selectPrioridade.value = 'Média'

  if (podeDefinirPrioridade) {
    const campoPrioridade = criarCampoDeFormulario(
      inicio,
      'Prioridade da Demanda',
      selectPrioridade
    )
    gradeClassificacao.append(campoOrigem, campoPrioridade)
  } else {
    const notaPrioridade = inicio.createElement('p')
    notaPrioridade.className = 'nova-demanda__nota-prioridade'
    notaPrioridade.textContent =
      'A Prioridade da Demanda será definida pelo Moderador Comunitário na revisão.'
    gradeClassificacao.append(campoOrigem, notaPrioridade)
  }

  const inputReferenciaPgta = inicio.createElement('input')
  inputReferenciaPgta.type = 'text'
  inputReferenciaPgta.name = 'origemReferencia'
  inputReferenciaPgta.placeholder = 'Ex.: PGTA da Terra Indígena Piaçaguera, p. 24'
  const campoReferenciaPgta = criarCampoDeFormulario(
    inicio,
    'Referência do PGTA (obrigatória quando a origem é PGTA)',
    inputReferenciaPgta
  )
  campoReferenciaPgta.hidden = true

  selectOrigem.addEventListener('change', () => {
    const ehPgta = selectOrigem.value === 'PGTA'
    campoReferenciaPgta.hidden = !ehPgta
    if (ehPgta) inputReferenciaPgta.focus()
  })

  // 3. Temáticas (catálogo fixo + categoria própria opcional da Comunidade)
  const grupoTematicas = inicio.createElement('fieldset')
  grupoTematicas.className = 'campo campo--grupo'
  const legendaTematicas = inicio.createElement('legend')
  legendaTematicas.className = 'campo__rotulo'
  legendaTematicas.textContent = 'Temáticas da Demanda (selecione ao menos uma)'
  const gradeTematicas = inicio.createElement('div')
  gradeTematicas.className = 'nova-demanda__opcoes-grade'

  const checkboxesTematicas = CATALOGO_TEMATICAS.map((tematica) => {
    const rotulo = inicio.createElement('label')
    rotulo.className = 'campo__opcao'
    const checkbox = inicio.createElement('input')
    checkbox.type = 'checkbox'
    checkbox.name = 'tematicas'
    checkbox.value = tematica
    const texto = inicio.createElement('span')
    texto.textContent = tematica
    rotulo.append(checkbox, texto)
    gradeTematicas.append(rotulo)
    return checkbox
  })
  grupoTematicas.append(legendaTematicas, gradeTematicas)

  const inputCategoriaPropria = inicio.createElement('input')
  inputCategoriaPropria.type = 'text'
  inputCategoriaPropria.name = 'categoriaPropria'
  inputCategoriaPropria.placeholder = 'Ex.: Saneamento na restinga, Mobilidade escolar (opcional)'
  const campoCategoriaPropria = criarCampoDeFormulario(
    inicio,
    'Categoria própria da Comunidade (opcional)',
    inputCategoriaPropria
  )

  // 4. Relato Original + Varredura local de privacidade
  const textareaRelato = inicio.createElement('textarea')
  textareaRelato.name = 'relatoOriginal'
  textareaRelato.rows = 4
  textareaRelato.placeholder =
    'Descreva com as palavras da Comunidade o que está acontecendo no território e o que é solicitado ao poder público.'
  const campoRelato = criarCampoDeFormulario(
    inicio,
    'Relato Original da Comunidade',
    textareaRelato
  )

  const blocoAlertaPrivacidade = inicio.createElement('div')
  blocoAlertaPrivacidade.className = 'revisao__alerta nova-demanda__alerta-privacidade'
  blocoAlertaPrivacidade.hidden = true

  const tituloAlertaPrivacidade = inicio.createElement('p')
  tituloAlertaPrivacidade.className = 'revisao__alerta-titulo'
  const listaAlertaPrivacidade = inicio.createElement('ul')
  listaAlertaPrivacidade.className = 'revisao__alerta-lista'

  const rotuloConfirmacaoColetiva = inicio.createElement('label')
  rotuloConfirmacaoColetiva.className = 'revisao__confirmacao'
  rotuloConfirmacaoColetiva.hidden = true
  const checkConfirmacaoColetiva = inicio.createElement('input')
  checkConfirmacaoColetiva.type = 'checkbox'
  checkConfirmacaoColetiva.name = 'confirmacaoRelatoColetivo'
  const textoConfirmacaoColetiva = inicio.createElement('span')
  textoConfirmacaoColetiva.textContent =
    'Confirmo que o relato descreve uma demanda coletiva da Comunidade e não identifica pacientes ou moradores individualmente.'
  rotuloConfirmacaoColetiva.append(checkConfirmacaoColetiva, textoConfirmacaoColetiva)

  blocoAlertaPrivacidade.append(
    tituloAlertaPrivacidade,
    listaAlertaPrivacidade,
    rotuloConfirmacaoColetiva
  )

  function atualizarVarreduraPrivacidade() {
    const achados = varrerDadosSensiveis(textareaRelato.value)
    if (achados.length === 0) {
      blocoAlertaPrivacidade.hidden = true
      rotuloConfirmacaoColetiva.hidden = true
      checkConfirmacaoColetiva.checked = false
      return achados
    }

    blocoAlertaPrivacidade.hidden = false
    const temIdentificadorDireto = achados.some(
      (item) => item.tipo !== 'Termo de saúde'
    )
    tituloAlertaPrivacidade.textContent = temIdentificadorDireto
      ? 'Atenção: remova dados pessoais identificáveis antes de salvar a Demanda:'
      : 'Aviso de proteção de dados de saúde:'
    listaAlertaPrivacidade.replaceChildren(
      ...achados.map((achado) => {
        const li = inicio.createElement('li')
        li.textContent = `${achado.tipo} detectado: "${achado.trecho}"`
        return li
      })
    )
    rotuloConfirmacaoColetiva.hidden = temIdentificadorDireto
    if (temIdentificadorDireto) {
      checkConfirmacaoColetiva.checked = false
    }
    return achados
  }

  textareaRelato.addEventListener('input', () => {
    atualizarVarreduraPrivacidade()
  })

  // 5. Localização de referência no mapa satélite (opcional)
  const grupoCoordenadas = inicio.createElement('fieldset')
  grupoCoordenadas.className = 'campo campo--grupo nova-demanda__coordenadas'
  const legendaCoordenadas = inicio.createElement('legend')
  legendaCoordenadas.className = 'campo__rotulo'
  legendaCoordenadas.textContent =
    'Posição de referência no território (opcional — se ficar em branco, recebe "Sem posição")'

  const notaCoordenadas = inicio.createElement('p')
  notaCoordenadas.className = 'acao-form__texto'
  notaCoordenadas.textContent =
    'Você pode clicar diretamente no mapa em Google Satélite ao lado para marcar um ponto coletivo (estrada, rio, escola, posto ou área de manejo) — nunca residências individuais.'

  const acoesCoordenadas = inicio.createElement('div')
  acoesCoordenadas.className = 'acao-form__botoes'

  const botaoSelecionarNoMapa = inicio.createElement('button')
  botaoSelecionarNoMapa.type = 'button'
  botaoSelecionarNoMapa.className = 'botao'
  botaoSelecionarNoMapa.setAttribute('aria-pressed', 'false')
  botaoSelecionarNoMapa.textContent = 'Marcar ponto no mapa satélite'

  const botaoLimparCoordenadas = inicio.createElement('button')
  botaoLimparCoordenadas.type = 'button'
  botaoLimparCoordenadas.className = 'botao'
  botaoLimparCoordenadas.textContent = 'Deixar sem posição'

  acoesCoordenadas.append(botaoSelecionarNoMapa, botaoLimparCoordenadas)

  const gradeLatLon = inicio.createElement('div')
  gradeLatLon.className = 'nova-demanda__grade'

  const inputLatitude = inicio.createElement('input')
  inputLatitude.type = 'number'
  inputLatitude.name = 'latitude'
  inputLatitude.step = 'any'
  inputLatitude.placeholder = 'Ex.: -24.2485'
  const campoLatitude = criarCampoDeFormulario(
    inicio,
    'Latitude (opcional)',
    inputLatitude
  )

  const inputLongitude = inicio.createElement('input')
  inputLongitude.type = 'number'
  inputLongitude.name = 'longitude'
  inputLongitude.step = 'any'
  inputLongitude.placeholder = 'Ex.: -46.9250'
  const campoLongitude = criarCampoDeFormulario(
    inicio,
    'Longitude (opcional)',
    inputLongitude
  )

  gradeLatLon.append(campoLatitude, campoLongitude)
  grupoCoordenadas.append(
    legendaCoordenadas,
    notaCoordenadas,
    acoesCoordenadas,
    gradeLatLon
  )

  function lerCoordenadasDigitadas() {
    const latTexto = inputLatitude.value.trim()
    const lonTexto = inputLongitude.value.trim()
    if (latTexto === '' && lonTexto === '') return null
    try {
      return normalizarCoordenadasOpcionais({
        latitude: latTexto,
        longitude: lonTexto
      })
    } catch {
      return { invalida: true }
    }
  }

  function sincronizarRascunhoNoMapa() {
    const lidas = lerCoordenadasDigitadas()
    aoAtualizarRascunhoMapa?.(lidas && !lidas.invalida ? lidas : null)
  }

  function definirSelecaoMapa(ativa) {
    selecaoMapaAtiva = Boolean(ativa)
    botaoSelecionarNoMapa.setAttribute('aria-pressed', String(selecaoMapaAtiva))
    botaoSelecionarNoMapa.textContent = selecaoMapaAtiva
      ? 'Clique no mapa satélite… (ativo)'
      : 'Marcar ponto no mapa satélite'
    const lidas = lerCoordenadasDigitadas()
    aoAlternarSelecaoMapa?.(selecaoMapaAtiva, {
      coordenadas: lidas && !lidas.invalida ? lidas : null,
      aoEscolher(coordenadas) {
        inputLatitude.value = String(coordenadas.latitude)
        inputLongitude.value = String(coordenadas.longitude)
      }
    })
  }

  botaoSelecionarNoMapa.addEventListener('click', () => {
    definirSelecaoMapa(!selecaoMapaAtiva)
  })

  botaoLimparCoordenadas.addEventListener('click', () => {
    inputLatitude.value = ''
    inputLongitude.value = ''
    aoAtualizarRascunhoMapa?.(null)
  })

  inputLatitude.addEventListener('input', sincronizarRascunhoNoMapa)
  inputLongitude.addEventListener('input', sincronizarRascunhoNoMapa)

  // Erro e botões de envio
  const erro = criarMensagemDeErro(inicio, 'acao-form__erro')

  const botaoSalvar = inicio.createElement('button')
  botaoSalvar.type = 'submit'
  botaoSalvar.className = 'botao botao--primario'
  botaoSalvar.textContent = 'Salvar nova Demanda'

  const botaoCancelar = inicio.createElement('button')
  botaoCancelar.type = 'button'
  botaoCancelar.className = 'botao'
  botaoCancelar.textContent = 'Cancelar'

  const botoesEnvio = inicio.createElement('div')
  botoesEnvio.className = 'acao-form__botoes'
  botoesEnvio.append(botaoSalvar, botaoCancelar)

  formulario.append(
    titulo,
    avisoGovernanca,
    gradeTerritorio,
    grupoVariasComunidades,
    gradeClassificacao,
    campoReferenciaPgta,
    grupoTematicas,
    campoCategoriaPropria,
    campoRelato,
    blocoAlertaPrivacidade,
    grupoCoordenadas,
    erro,
    botoesEnvio
  )

  function limparCampos() {
    selectEscopo.value = 'uma'
    grupoVariasComunidades.hidden = true
    selectOrigem.value = 'Nova'
    inputReferenciaPgta.value = ''
    campoReferenciaPgta.hidden = true
    selectPrioridade.value = 'Média'
    for (const checkbox of checkboxesTematicas) {
      checkbox.checked = false
    }
    inputCategoriaPropria.value = ''
    textareaRelato.value = ''
    inputLatitude.value = ''
    inputLongitude.value = ''
    blocoAlertaPrivacidade.hidden = true
    rotuloConfirmacaoColetiva.hidden = true
    checkConfirmacaoColetiva.checked = false
    erro.hidden = true
    erro.textContent = ''
    botaoSalvar.disabled = false
    preencherOpcoesDeComunidade()
  }

  function fecharFormulario() {
    formulario.hidden = true
    botaoAbrir.setAttribute('aria-expanded', 'false')
    definirSelecaoMapa(false)
    aoAtualizarRascunhoMapa?.(null)
  }

  function abrirFormulario() {
    confirmacao.hidden = true
    formulario.hidden = false
    botaoAbrir.setAttribute('aria-expanded', 'true')
    definirSelecaoMapa(true)
    if (!selectComunidade.disabled) {
      selectComunidade.focus()
    } else {
      textareaRelato.focus()
    }
  }

  botaoAbrir.addEventListener('click', () => {
    if (formulario.hidden) {
      abrirFormulario()
    } else {
      fecharFormulario()
    }
  })

  botaoCancelar.addEventListener('click', () => {
    limparCampos()
    fecharFormulario()
    botaoAbrir.focus()
  })

  function mostrarConfirmacaoCriacao(demandaCriada) {
    confirmacao.replaceChildren()
    confirmacao.hidden = false

    const texto = inicio.createElement('p')
    texto.className = 'nova-demanda__confirmacao-texto'
    texto.textContent = `Demanda ${demandaCriada.protocolo} registrada com sucesso como ${demandaCriada.visibilidade} (${demandaCriada.situacao}).`
    confirmacao.append(texto)

    if (aoAbrirDemandaCriada) {
      const botaoVer = inicio.createElement('button')
      botaoVer.type = 'button'
      botaoVer.className = 'botao'
      botaoVer.setAttribute(
        'aria-label',
        `Ver ficha da Demanda recém-registrada ${demandaCriada.protocolo}`
      )
      botaoVer.textContent = `Ver ficha de ${demandaCriada.protocolo}`
      botaoVer.addEventListener('click', () => {
        aoAbrirDemandaCriada(demandaCriada.protocolo)
      })
      confirmacao.append(botaoVer)
    }
  }

  conectarEnvioDeFormulario(formulario, {
    erro,
    botaoEnviar: botaoSalvar,
    lerDados() {
      const comunidade = contexto?.comunidade || selectComunidade.value.trim()
      const escopoTipo = selectEscopo.value
      const comunidadesMarcadas = [
        ...opcoesVariasComunidades.querySelectorAll('input[type="checkbox"]:checked')
      ].map((input) => input.value)

      const tematicas = checkboxesTematicas
        .filter((checkbox) => checkbox.checked)
        .map((checkbox) => checkbox.value)
      const propria = inputCategoriaPropria.value.trim()
      if (propria) tematicas.push(propria)

      const coordenadas = lerCoordenadasDigitadas()

      return {
        comunidade,
        escopo:
          escopoTipo === 'varias'
            ? { tipo: 'varias', comunidades: comunidadesMarcadas }
            : { tipo: escopoTipo },
        origem:
          selectOrigem.value === 'PGTA'
            ? { tipo: 'PGTA', referencia: inputReferenciaPgta.value.trim() }
            : { tipo: 'Nova' },
        tematicas,
        prioridade: podeDefinirPrioridade ? selectPrioridade.value : null,
        relatoOriginal: textareaRelato.value,
        coordenadas,
        confirmacaoRelatoColetivo: checkConfirmacaoColetiva.checked
      }
    },
    validar(dados) {
      if (!dados.comunidade) {
        return {
          mensagem: 'Informe a Comunidade de origem da Demanda.',
          campo: selectComunidade
        }
      }
      if (
        dados.escopo.tipo === 'varias' &&
        (dados.escopo.comunidades ?? []).length < 2
      ) {
        return {
          mensagem:
            'Selecione ao menos duas Comunidades para o Escopo Várias Comunidades.',
          campo: opcoesVariasComunidades.querySelector('input:not(:disabled)')
        }
      }
      if (dados.origem.tipo === 'PGTA' && !dados.origem.referencia) {
        return {
          mensagem: 'Informe a referência do PGTA para a Origem da Demanda.',
          campo: inputReferenciaPgta
        }
      }
      if (dados.tematicas.length === 0) {
        return {
          mensagem: 'Selecione ao menos uma Temática da Demanda.',
          campo: checkboxesTematicas[0]
        }
      }
      if (!dados.relatoOriginal.trim()) {
        return {
          mensagem: 'Escreva o Relato Original da Demanda.',
          campo: textareaRelato
        }
      }

      const achados = atualizarVarreduraPrivacidade()
      const temIdentificadorDireto = achados.some(
        (item) => item.tipo !== 'Termo de saúde'
      )
      if (temIdentificadorDireto) {
        return {
          mensagem:
            'Remova dados pessoais identificáveis (CPF, telefone ou e-mail) do Relato Original antes de salvar.',
          campo: textareaRelato
        }
      }
      if (achados.length > 0 && !dados.confirmacaoRelatoColetivo) {
        return {
          mensagem:
            'Confirme na caixa acima que o relato é coletivo e não identifica pacientes ou moradores.',
          campo: checkConfirmacaoColetiva
        }
      }

      if (dados.coordenadas?.invalida) {
        return {
          mensagem:
            'Informe Latitude (entre -90 e 90) e Longitude (entre -180 e 180) válidas, ou clique em "Deixar sem posição".',
          campo: inputLatitude
        }
      }

      return null
    },
    async enviar(dados) {
      const criada = await aoRegistrar({
        comunidade: dados.comunidade,
        escopo: dados.escopo,
        origem: dados.origem,
        tematicas: dados.tematicas,
        prioridade: dados.prioridade,
        relatoOriginal: dados.relatoOriginal,
        coordenadas: dados.coordenadas,
        confirmacaoRelatoColetivo: dados.confirmacaoRelatoColetivo
      })
      limparCampos()
      fecharFormulario()
      if (criada?.protocolo) {
        mostrarConfirmacaoCriacao(criada)
      }
    },
    mensagemDaFalha: (falha) =>
      falha?.message || 'Não foi possível registrar a nova Demanda.'
  })

  secao.append(barraTopo, confirmacao, formulario)

  return {
    elemento: secao,
    atualizarComunidades(lista = []) {
      comunidadesDisponiveis = listaUnicaComunidades([
        ...(contexto?.comunidade ? [contexto.comunidade] : []),
        ...lista
      ])
      preencherOpcoesDeComunidade()
    },
    preencherCoordenadas(coordenadas) {
      if (!coordenadas) return
      inputLatitude.value = String(coordenadas.latitude)
      inputLongitude.value = String(coordenadas.longitude)
    }
  }
}
