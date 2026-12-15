import { CATALOGO_TEMATICAS } from '../../dominio/consultivo.js'
import {
  FAIXAS_COORDENADAS,
  descreverCoordenadas,
  normalizarCoordenadasOpcionais
} from '../../dominio/coordenadas.js'
import { PRIORIDADES } from '../../dominio/filtros.js'
import {
  conectarEnvioDeFormulario,
  criarCampoDeFormulario,
  criarMensagemDeErro
} from '../formulario.js'

export function criarFormularioEncaminhamento(inicio, aoRegistrarEncaminhamento) {
  const formulario = inicio.createElement('form')
  formulario.className = 'acao-form acao-form--encaminhamento'
  formulario.setAttribute('aria-label', 'Registrar Encaminhamento')

  const titulo = inicio.createElement('h3')
  titulo.className = 'acao-form__titulo'
  titulo.textContent = 'Registrar Encaminhamento'

  const inputOrgao = inicio.createElement('input')
  inputOrgao.type = 'text'
  inputOrgao.name = 'orgao'
  const campoOrgao = criarCampoDeFormulario(inicio, 'Órgão Responsável', inputOrgao)

  const inputPrazo = inicio.createElement('input')
  inputPrazo.type = 'date'
  inputPrazo.name = 'prazoEsperado'
  const campoPrazo = criarCampoDeFormulario(inicio, 'Prazo Esperado de Resposta', inputPrazo)

  const erro = criarMensagemDeErro(inicio, 'acao-form__erro')

  const enviar = inicio.createElement('button')
  enviar.type = 'submit'
  enviar.className = 'botao botao--primario'
  enviar.textContent = 'Registrar Encaminhamento'

  formulario.append(titulo, campoOrgao, campoPrazo, erro, enviar)

  conectarEnvioDeFormulario(formulario, {
    erro,
    botaoEnviar: enviar,
    lerDados: () => ({
      orgao: inputOrgao.value.trim(),
      prazoEsperado: inputPrazo.value.trim()
    }),
    validar(dados) {
      if (!dados.orgao) {
        return {
          mensagem: 'Informe o Órgão Responsável pelo Encaminhamento.',
          campo: inputOrgao
        }
      }
      if (!dados.prazoEsperado) {
        return {
          mensagem: 'Informe o Prazo Esperado de Resposta.',
          campo: inputPrazo
        }
      }
      return null
    },
    enviar: aoRegistrarEncaminhamento,
    mensagemDaFalha: (falha) =>
      falha?.message || 'Não foi possível registrar o Encaminhamento.'
  })

  return formulario
}

export function criarFormularioAnexo(inicio, encaminhamentos, aoAnexarArquivo) {
  const formulario = inicio.createElement('form')
  formulario.className = 'acao-form acao-form--anexo'
  formulario.setAttribute('aria-label', 'Anexar arquivo')

  const titulo = inicio.createElement('h3')
  titulo.className = 'acao-form__titulo'
  titulo.textContent = 'Anexar arquivo'

  const selectDestino = inicio.createElement('select')
  selectDestino.name = 'destino'
  const campoDestino = criarCampoDeFormulario(inicio, 'Vincular anexo a', selectDestino)

  function preencherDestinos(lista = []) {
    const selecionado = selectDestino.value
    const opcoes = [
      { valor: '', rotulo: 'Demanda' },
      ...lista
        .filter((item) => item?.id)
        .map((item) => ({
          valor: item.id,
          rotulo: `Encaminhamento: ${item.orgao}`
        }))
    ]
    selectDestino.replaceChildren(
      ...opcoes.map(({ valor, rotulo }) => {
        const option = inicio.createElement('option')
        option.value = valor
        option.textContent = rotulo
        return option
      })
    )
    if (opcoes.some((opcao) => opcao.valor === selecionado)) {
      selectDestino.value = selecionado
    }
  }

  preencherDestinos(encaminhamentos)

  const inputArquivo = inicio.createElement('input')
  inputArquivo.type = 'file'
  inputArquivo.name = 'arquivo'
  const campoArquivo = criarCampoDeFormulario(inicio, 'Selecionar arquivo', inputArquivo)

  const erro = criarMensagemDeErro(inicio, 'acao-form__erro')

  const enviar = inicio.createElement('button')
  enviar.type = 'submit'
  enviar.className = 'botao'
  enviar.textContent = 'Anexar arquivo'

  formulario.append(titulo, campoDestino, campoArquivo, erro, enviar)

  conectarEnvioDeFormulario(formulario, {
    erro,
    botaoEnviar: enviar,
    lerDados: () => ({ arquivo: inputArquivo.files?.[0], destino: selectDestino.value }),
    validar(dados) {
      return dados.arquivo
        ? null
        : { mensagem: 'Selecione um arquivo para anexar.', campo: inputArquivo }
    },
    enviar: ({ arquivo, destino }) =>
      aoAnexarArquivo({
        nome: arquivo.name,
        tipo: arquivo.type ?? '',
        tamanho: arquivo.size ?? 0,
        encaminhamentoId: destino || null
      }),
    mensagemDaFalha: (falha) => falha?.message || 'Não foi possível anexar o arquivo.'
  })

  return { elemento: formulario, atualizarDestinos: preencherDestinos }
}

export function criarControleConclusao(
  inicio,
  situacaoAtual,
  protocolo,
  aoConcluir
) {
  if (situacaoAtual !== 'Com Devolutiva' || !aoConcluir) return null

  const bloco = inicio.createElement('div')
  bloco.className = 'acao-conclusao'

  const abrir = inicio.createElement('button')
  abrir.type = 'button'
  abrir.className = 'botao botao--primario ficha__concluir'
  abrir.setAttribute('aria-expanded', 'false')
  abrir.setAttribute('aria-controls', `concluir-demanda-${protocolo}`)
  abrir.textContent = 'Concluir Demanda'

  const formulario = inicio.createElement('form')
  formulario.className = 'acao-form acao-form--concluir'
  formulario.id = `concluir-demanda-${protocolo}`
  formulario.hidden = true
  formulario.setAttribute('aria-label', 'Concluir Demanda')

  const explicacao = inicio.createElement('p')
  explicacao.className = 'acao-form__texto'
  explicacao.textContent =
    'Confirme a conclusão somente depois que a Comunidade validar o atendimento. A mudança fica registrada no Histórico da Demanda.'

  const erro = criarMensagemDeErro(inicio, 'acao-form__erro')

  const confirmar = inicio.createElement('button')
  confirmar.type = 'submit'
  confirmar.className = 'botao botao--primario'
  confirmar.textContent = 'Confirmar conclusão'

  const cancelar = inicio.createElement('button')
  cancelar.type = 'button'
  cancelar.className = 'botao'
  cancelar.textContent = 'Cancelar'

  const botoes = inicio.createElement('div')
  botoes.className = 'acao-form__botoes'
  botoes.append(confirmar, cancelar)

  formulario.append(explicacao, erro, botoes)

  function fecharFormulario() {
    formulario.hidden = true
    abrir.setAttribute('aria-expanded', 'false')
    erro.hidden = true
    erro.textContent = ''
  }

  abrir.addEventListener('click', () => {
    if (!formulario.hidden) {
      fecharFormulario()
      return
    }
    abrir.setAttribute('aria-expanded', 'true')
    formulario.hidden = false
    confirmar.focus()
  })

  cancelar.addEventListener('click', () => {
    fecharFormulario()
    abrir.focus()
  })

  conectarEnvioDeFormulario(formulario, {
    erro,
    botaoEnviar: confirmar,
    lerDados: () => ({}),
    validar: () => null,
    enviar: () => aoConcluir(),
    mensagemDaFalha: (falha) =>
      falha?.message || 'Não foi possível concluir a Demanda.'
  })

  bloco.append(abrir, formulario)
  return bloco
}

export function criarControleArquivamento(
  inicio,
  situacaoAtual,
  protocolo,
  aoArquivar,
  aoReabrir
) {
  const bloco = inicio.createElement('div')
  bloco.className = 'acao-arquivamento'

  if (situacaoAtual === 'Arquivada') {
    if (!aoReabrir) return null
    const reabrir = inicio.createElement('button')
    reabrir.type = 'button'
    reabrir.className = 'botao botao--primario ficha__reabrir'
    reabrir.textContent = 'Reabrir Demanda'
    reabrir.addEventListener('click', async () => {
      reabrir.disabled = true
      try {
        await aoReabrir()
      } catch {
        reabrir.disabled = false
      }
    })
    bloco.append(reabrir)
    return bloco
  }

  if (!aoArquivar) return null

  const abrir = inicio.createElement('button')
  abrir.type = 'button'
  abrir.className = 'botao ficha__arquivar'
  abrir.setAttribute('aria-expanded', 'false')
  abrir.setAttribute('aria-controls', `arquivar-demanda-${protocolo}`)
  abrir.textContent = 'Arquivar Demanda'

  const formulario = inicio.createElement('form')
  formulario.className = 'acao-form acao-form--arquivar'
  formulario.id = `arquivar-demanda-${protocolo}`
  formulario.hidden = true
  formulario.setAttribute('aria-label', 'Arquivar Demanda')

  const inputMotivo = inicio.createElement('textarea')
  inputMotivo.name = 'motivo'
  inputMotivo.rows = 3
  const campoMotivo = criarCampoDeFormulario(
    inicio,
    'Motivo do arquivamento (obrigatório)',
    inputMotivo
  )

  const erro = criarMensagemDeErro(inicio, 'acao-form__erro')

  const confirmar = inicio.createElement('button')
  confirmar.type = 'submit'
  confirmar.className = 'botao botao--primario'
  confirmar.textContent = 'Confirmar arquivamento'

  const cancelar = inicio.createElement('button')
  cancelar.type = 'button'
  cancelar.className = 'botao'
  cancelar.textContent = 'Cancelar'

  const botoes = inicio.createElement('div')
  botoes.className = 'acao-form__botoes'
  botoes.append(confirmar, cancelar)

  formulario.append(campoMotivo, erro, botoes)

  function fecharFormulario() {
    formulario.hidden = true
    abrir.setAttribute('aria-expanded', 'false')
    erro.hidden = true
    erro.textContent = ''
    inputMotivo.value = ''
  }

  abrir.addEventListener('click', () => {
    if (!formulario.hidden) {
      fecharFormulario()
      return
    }
    abrir.setAttribute('aria-expanded', 'true')
    formulario.hidden = false
    inputMotivo.focus()
  })

  cancelar.addEventListener('click', () => {
    fecharFormulario()
    abrir.focus()
  })

  conectarEnvioDeFormulario(formulario, {
    erro,
    botaoEnviar: confirmar,
    lerDados: () => ({ motivo: inputMotivo.value.trim() }),
    validar(dados) {
      return dados.motivo
        ? null
        : { mensagem: 'Informe o motivo para arquivar a Demanda.', campo: inputMotivo }
    },
    enviar: aoArquivar,
    mensagemDaFalha: (falha) => falha?.message || 'Não foi possível arquivar a Demanda.'
  })

  bloco.append(abrir, formulario)
  return bloco
}

/**
 * Edição da classificação da Demanda. Altera apenas Origem da Demanda,
 * Temáticas e Prioridade da Demanda: o Relato Original nunca entra no
 * formulário e permanece exatamente como foi registrado.
 */
export function criarControleEdicao(inicio, demanda, aoEditarDemanda) {
  if (!aoEditarDemanda) return null

  const bloco = inicio.createElement('div')
  bloco.className = 'acao-edicao'

  const abrir = inicio.createElement('button')
  abrir.type = 'button'
  abrir.className = 'botao ficha__editar'
  abrir.setAttribute('aria-expanded', 'false')
  abrir.setAttribute('aria-controls', `editar-demanda-${demanda.protocolo}`)
  abrir.textContent = 'Editar classificação da Demanda'

  const formulario = inicio.createElement('form')
  formulario.className = 'acao-form acao-form--edicao'
  formulario.id = `editar-demanda-${demanda.protocolo}`
  formulario.hidden = true
  formulario.setAttribute('aria-label', 'Editar classificação da Demanda')

  const titulo = inicio.createElement('h3')
  titulo.className = 'acao-form__titulo'
  titulo.textContent = 'Alterar classificação da Demanda'

  const explicacao = inicio.createElement('p')
  explicacao.className = 'acao-form__texto'
  explicacao.textContent =
    'O Relato Original não é alterado. Cada mudança fica registrada no Histórico da Demanda.'

  const selectOrigem = inicio.createElement('select')
  selectOrigem.name = 'origemTipo'
  for (const origem of [
    { valor: 'Nova', rotulo: 'Nova' },
    { valor: 'PGTA', rotulo: 'PGTA' }
  ]) {
    const opcao = inicio.createElement('option')
    opcao.value = origem.valor
    opcao.textContent = origem.rotulo
    selectOrigem.append(opcao)
  }
  const campoOrigem = criarCampoDeFormulario(inicio, 'Origem da Demanda', selectOrigem)

  const inputReferencia = inicio.createElement('input')
  inputReferencia.type = 'text'
  inputReferencia.name = 'origemReferencia'
  const campoReferencia = criarCampoDeFormulario(
    inicio,
    'Referência do PGTA',
    inputReferencia
  )

  const origemAtual = demanda.origem ?? { tipo: 'Nova' }
  const origemEhPgta = origemAtual.tipo === 'PGTA'
  selectOrigem.value = origemEhPgta ? 'PGTA' : 'Nova'
  inputReferencia.value = origemEhPgta ? origemAtual.referencia ?? '' : ''
  campoReferencia.hidden = !origemEhPgta

  selectOrigem.addEventListener('change', () => {
    const ehPgta = selectOrigem.value === 'PGTA'
    campoReferencia.hidden = !ehPgta
    if (ehPgta) inputReferencia.focus()
  })

  const grupoTematicas = inicio.createElement('fieldset')
  grupoTematicas.className = 'campo campo--grupo'

  const legendaTematicas = inicio.createElement('legend')
  legendaTematicas.className = 'campo__rotulo'
  legendaTematicas.textContent = 'Temáticas'
  grupoTematicas.append(legendaTematicas)

  const tematicasAtuais = new Set(
    (demanda.tematicas ?? []).map((tematica) => tematica.toLowerCase())
  )
  const opcoesTematicas = [...CATALOGO_TEMATICAS]
  for (const tematica of demanda.tematicas ?? []) {
    const jaExiste = opcoesTematicas.some(
      (opcao) => opcao.toLowerCase() === tematica.toLowerCase()
    )
    if (!jaExiste) opcoesTematicas.push(tematica)
  }

  const caixasTematicas = []
  for (const tematica of opcoesTematicas) {
    const rotulo = inicio.createElement('label')
    rotulo.className = 'campo__opcao'

    const caixa = inicio.createElement('input')
    caixa.type = 'checkbox'
    caixa.name = 'tematicas'
    caixa.value = tematica
    caixa.checked = tematicasAtuais.has(tematica.toLowerCase())

    const texto = inicio.createElement('span')
    texto.textContent = tematica

    rotulo.append(caixa, texto)
    grupoTematicas.append(rotulo)
    caixasTematicas.push(caixa)
  }

  const selectPrioridade = inicio.createElement('select')
  selectPrioridade.name = 'prioridade'

  const prioridadeValida = PRIORIDADES.includes(demanda.prioridade)
  if (!prioridadeValida) {
    const placeholder = inicio.createElement('option')
    placeholder.value = ''
    placeholder.textContent = 'Selecione a Prioridade da Demanda'
    placeholder.disabled = true
    selectPrioridade.append(placeholder)
  }

  for (const prioridade of PRIORIDADES) {
    const opcao = inicio.createElement('option')
    opcao.value = prioridade
    opcao.textContent = prioridade
    selectPrioridade.append(opcao)
  }
  selectPrioridade.value = prioridadeValida ? demanda.prioridade : ''

  const campoPrioridade = criarCampoDeFormulario(
    inicio,
    'Prioridade da Demanda',
    selectPrioridade
  )

  const erro = criarMensagemDeErro(inicio, 'acao-form__erro')

  const salvar = inicio.createElement('button')
  salvar.type = 'submit'
  salvar.className = 'botao botao--primario'
  salvar.textContent = 'Salvar alterações'

  const cancelar = inicio.createElement('button')
  cancelar.type = 'button'
  cancelar.className = 'botao'
  cancelar.textContent = 'Cancelar'

  const botoes = inicio.createElement('div')
  botoes.className = 'acao-form__botoes'
  botoes.append(salvar, cancelar)

  formulario.append(
    titulo,
    explicacao,
    campoOrigem,
    campoReferencia,
    grupoTematicas,
    campoPrioridade,
    erro,
    botoes
  )

  function restaurarCampos() {
    selectOrigem.value = origemEhPgta ? 'PGTA' : 'Nova'
    inputReferencia.value = origemEhPgta ? origemAtual.referencia ?? '' : ''
    campoReferencia.hidden = !origemEhPgta
    for (const caixa of caixasTematicas) {
      caixa.checked = tematicasAtuais.has(caixa.value.toLowerCase())
    }
    selectPrioridade.value = prioridadeValida ? demanda.prioridade : ''
  }

  function fecharFormulario() {
    restaurarCampos()
    formulario.hidden = true
    abrir.setAttribute('aria-expanded', 'false')
    erro.hidden = true
    erro.textContent = ''
  }

  abrir.addEventListener('click', () => {
    if (!formulario.hidden) {
      fecharFormulario()
      return
    }
    abrir.setAttribute('aria-expanded', 'true')
    formulario.hidden = false
    selectOrigem.focus()
  })

  cancelar.addEventListener('click', () => {
    fecharFormulario()
    abrir.focus()
  })

  conectarEnvioDeFormulario(formulario, {
    erro,
    botaoEnviar: salvar,
    lerDados: () => ({
      origem: {
        tipo: selectOrigem.value,
        referencia:
          selectOrigem.value === 'PGTA' ? inputReferencia.value.trim() : ''
      },
      tematicas: caixasTematicas
        .filter((caixa) => caixa.checked)
        .map((caixa) => caixa.value),
      prioridade: selectPrioridade.value
    }),
    validar(dados) {
      if (dados.tematicas.length === 0) {
        return {
          mensagem: 'Selecione ao menos uma Temática da Demanda.',
          campo: caixasTematicas[0]
        }
      }
      if (!dados.prioridade) {
        return {
          mensagem: 'Selecione a Prioridade da Demanda.',
          campo: selectPrioridade
        }
      }
      if (dados.origem.tipo === 'PGTA' && !dados.origem.referencia) {
        return {
          mensagem: 'Informe a referência do PGTA para a Origem da Demanda.',
          campo: inputReferencia
        }
      }
      return null
    },
    enviar: (dados) =>
      aoEditarDemanda({
        origem: dados.origem,
        tematicas: dados.tematicas,
        prioridade: dados.prioridade
      }),
    mensagemDaFalha: (falha) =>
      falha?.message || 'Não foi possível alterar a classificação da Demanda.'
  })

  bloco.append(abrir, formulario)
  return bloco
}

/**
 * Edição da posição geográfica da Demanda. A alteração entra no Histórico da
 * Demanda com autor, data, valor anterior e valor novo; Demandas Restritas
 * continuam com posição aproximada no mapa.
 */
export function criarControlePosicao(inicio, demanda, aoEditarPosicao) {
  if (!aoEditarPosicao) return null

  const protocolo = demanda?.protocolo ?? ''
  const atuais = demanda?.coordenadas ?? null
  const bloco = inicio.createElement('div')
  bloco.className = 'acao-edicao acao-posicao'

  const abrir = inicio.createElement('button')
  abrir.type = 'button'
  abrir.className = 'botao ficha__editar-posicao'
  abrir.setAttribute('aria-expanded', 'false')
  abrir.setAttribute('aria-controls', `editar-posicao-${protocolo}`)
  abrir.textContent = atuais
    ? 'Editar posição da Demanda'
    : 'Informar posição da Demanda'

  const formulario = inicio.createElement('form')
  formulario.className = 'acao-form acao-form--posicao'
  formulario.id = `editar-posicao-${protocolo}`
  formulario.hidden = true
  formulario.setAttribute('aria-label', 'Editar posição da Demanda')

  const titulo = inicio.createElement('h3')
  titulo.className = 'acao-form__titulo'
  titulo.textContent = 'Posição da Demanda'

  const explicacao = inicio.createElement('p')
  explicacao.className = 'acao-form__texto'
  explicacao.textContent = `Posição atual: ${descreverCoordenadas(atuais)}. A alteração fica registrada no Histórico da Demanda; Demandas Restritas aparecem com posição aproximada no mapa.`

  const inputLatitude = inicio.createElement('input')
  inputLatitude.type = 'number'
  inputLatitude.name = 'latitude'
  inputLatitude.step = 'any'
  inputLatitude.placeholder = 'Ex.: -24.2485'
  inputLatitude.value = atuais ? String(atuais.latitude) : ''
  const campoLatitude = criarCampoDeFormulario(
    inicio,
    'Latitude',
    inputLatitude
  )

  const inputLongitude = inicio.createElement('input')
  inputLongitude.type = 'number'
  inputLongitude.name = 'longitude'
  inputLongitude.step = 'any'
  inputLongitude.placeholder = 'Ex.: -46.9250'
  inputLongitude.value = atuais ? String(atuais.longitude) : ''
  const campoLongitude = criarCampoDeFormulario(
    inicio,
    'Longitude',
    inputLongitude
  )

  const erro = criarMensagemDeErro(inicio, 'acao-form__erro')

  const salvar = inicio.createElement('button')
  salvar.type = 'submit'
  salvar.className = 'botao botao--primario'
  salvar.textContent = 'Salvar posição'

  const remover = inicio.createElement('button')
  remover.type = 'button'
  remover.className = 'botao ficha__remover-posicao'
  remover.textContent = 'Remover posição'
  remover.hidden = !atuais

  const cancelar = inicio.createElement('button')
  cancelar.type = 'button'
  cancelar.className = 'botao'
  cancelar.textContent = 'Cancelar'

  const botoes = inicio.createElement('div')
  botoes.className = 'acao-form__botoes'
  botoes.append(salvar, remover, cancelar)

  formulario.append(
    titulo,
    explicacao,
    campoLatitude,
    campoLongitude,
    erro,
    botoes
  )

  function restaurarCampos() {
    inputLatitude.value = atuais ? String(atuais.latitude) : ''
    inputLongitude.value = atuais ? String(atuais.longitude) : ''
  }

  function fecharFormulario() {
    restaurarCampos()
    formulario.hidden = true
    abrir.setAttribute('aria-expanded', 'false')
    erro.hidden = true
    erro.textContent = ''
  }

  abrir.addEventListener('click', () => {
    if (!formulario.hidden) {
      fecharFormulario()
      return
    }
    abrir.setAttribute('aria-expanded', 'true')
    formulario.hidden = false
    inputLatitude.focus()
  })

  cancelar.addEventListener('click', () => {
    fecharFormulario()
    abrir.focus()
  })

  remover.addEventListener('click', async () => {
    erro.hidden = true
    remover.disabled = true
    try {
      await aoEditarPosicao({ coordenadas: null })
    } catch (falha) {
      erro.textContent =
        falha?.message || 'Não foi possível remover a posição da Demanda.'
      erro.hidden = false
      remover.disabled = false
    }
  })

  conectarEnvioDeFormulario(formulario, {
    erro,
    botaoEnviar: salvar,
    lerDados: () => ({
      latitude: inputLatitude.value.trim(),
      longitude: inputLongitude.value.trim()
    }),
    validar(dados) {
      if (!dados.latitude) {
        return {
          mensagem:
            'Informe a Latitude para salvar a posição, ou use "Remover posição".',
          campo: inputLatitude
        }
      }
      if (!dados.longitude) {
        return {
          mensagem:
            'Informe a Longitude para salvar a posição, ou use "Remover posição".',
          campo: inputLongitude
        }
      }

      const latitude = Number(dados.latitude)
      const longitude = Number(dados.longitude)
      const faixaLatitude = FAIXAS_COORDENADAS.latitude
      const faixaLongitude = FAIXAS_COORDENADAS.longitude

      if (
        !Number.isFinite(latitude) ||
        latitude < faixaLatitude.minimo ||
        latitude > faixaLatitude.maximo
      ) {
        return {
          mensagem: `Informe uma Latitude válida (entre ${faixaLatitude.minimo} e ${faixaLatitude.maximo}).`,
          campo: inputLatitude
        }
      }
      if (
        !Number.isFinite(longitude) ||
        longitude < faixaLongitude.minimo ||
        longitude > faixaLongitude.maximo
      ) {
        return {
          mensagem: `Informe uma Longitude válida (entre ${faixaLongitude.minimo} e ${faixaLongitude.maximo}).`,
          campo: inputLongitude
        }
      }

      try {
        normalizarCoordenadasOpcionais(dados)
      } catch (falha) {
        return { mensagem: falha.message, campo: inputLatitude }
      }
      return null
    },
    enviar: (dados) =>
      aoEditarPosicao({
        coordenadas: normalizarCoordenadasOpcionais(dados)
      }),
    mensagemDaFalha: (falha) =>
      falha?.message || 'Não foi possível alterar a posição da Demanda.'
  })

  bloco.append(abrir, formulario)
  return bloco
}
