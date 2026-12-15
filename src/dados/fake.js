import {
  AUTOR_MODERADOR_COMUNITARIO,
  AUTOR_REGISTRADOR_COMUNITARIO,
  CAMPO_ANEXO,
  CAMPO_CRIACAO,
  CAMPO_DEVOLUTIVA,
  CAMPO_ENCAMINHAMENTO,
  CAMPO_ORIGEM,
  CAMPO_POSICAO,
  CAMPO_PRIORIDADE,
  CAMPO_REVISAO,
  CAMPO_SITUACAO,
  CAMPO_TEMATICAS,
  CAMPO_VISIBILIDADE,
  registrarMudancaNoHistorico
} from '../dominio/historico.js'
import {
  aplicarFiltros,
  ESCOPOS_TERRITORIAIS,
  PRIORIDADES
} from '../dominio/filtros.js'
import { sugerirFiltrosDoCatalogo } from '../dominio/busca-assistida.js'
import {
  descreverCoordenadas,
  mesmasCoordenadas,
  normalizarCoordenadasOpcionais
} from '../dominio/coordenadas.js'
import { gerarSugestaoConsultiva } from '../dominio/consultivo.js'
import { diaIsoLocal } from '../dominio/datas.js'
import { varrerDadosSensiveis } from '../dominio/privacidade.js'
import {
  calcularSituacao,
  RESULTADO_ATENDIDA,
  RESULTADOS_DEVOLUTIVA
} from '../dominio/situacao.js'
import {
  ACAO_ACEITAR,
  ACAO_REJEITAR,
  TIPO_ORGAO,
  TIPO_TEMATICA,
  criarDecisaoRevisao
} from '../dominio/revisao.js'
import {
  VISIBILIDADE_PUBLICA,
  VISIBILIDADE_RESTRITA,
  VISIBILIDADES,
  visibilidadeDa
} from '../dominio/visibilidade.js'
import {
  COMUNIDADES_DO_TERRITORIO,
  criarDemandasFicticias,
  criarEncaminhamento
} from './fixtures.js'

function textoLimpo(valor) {
  return typeof valor === 'string' ? valor.trim() : ''
}

function contemTextoSemCaso(lista, valor) {
  const alvo = textoLimpo(valor).toLowerCase()
  return lista.some((item) => textoLimpo(item).toLowerCase() === alvo)
}

function adicionarTematica(demanda, valor) {
  const texto = textoLimpo(valor)
  if (!texto) return
  if (!Array.isArray(demanda.tematicas)) demanda.tematicas = []
  if (!contemTextoSemCaso(demanda.tematicas, texto)) demanda.tematicas.push(texto)
}

function normalizarTematicas(tematicas) {
  const resultado = []

  for (const tematica of tematicas ?? []) {
    const texto = textoLimpo(tematica)
    if (!texto) continue
    if (!contemTextoSemCaso(resultado, texto)) resultado.push(texto)
  }

  return resultado
}

function normalizarListaTexto(lista) {
  const resultado = []
  for (const item of lista ?? []) {
    const texto = textoLimpo(item)
    if (!texto) continue
    if (!contemTextoSemCaso(resultado, texto)) resultado.push(texto)
  }
  return resultado
}

function mesmasTematicas(atuais, novas) {
  const normalizadasAtuais = normalizarTematicas(atuais)
  if (normalizadasAtuais.length !== novas.length) return false
  return novas.every((item) => contemTextoSemCaso(normalizadasAtuais, item))
}

function descreverOrigem(origem) {
  if (!origem || origem.tipo === 'Nova') return 'Nova'
  if (origem.tipo === 'PGTA') return textoLimpo(origem.referencia) || 'PGTA'
  return textoLimpo(origem.tipo) || 'Não informada'
}

function normalizarOrigem(origem) {
  if (!origem || typeof origem !== 'object') {
    throw new Error('Informe a Origem da Demanda.')
  }

  const tipo = textoLimpo(origem.tipo)

  if (tipo === 'Nova') return { tipo: 'Nova' }

  if (tipo === 'PGTA') {
    const referencia = textoLimpo(origem.referencia)
    if (!referencia) {
      throw new Error('Informe a referência do PGTA para a Origem da Demanda.')
    }
    return { tipo: 'PGTA', referencia }
  }

  throw new Error('Origem da Demanda inválida. Use Nova ou PGTA.')
}

function normalizarEscopo(escopo, comunidadeOrigem, todasComunidades) {
  const tiposValidos = ESCOPOS_TERRITORIAIS.map((item) => item.valor)
  const tipo = textoLimpo(escopo?.tipo || 'uma')

  if (!tiposValidos.includes(tipo)) {
    throw new Error('Escopo Territorial inválido. Use Uma, Várias ou Todas as Comunidades.')
  }

  if (tipo === 'uma') {
    return { tipo: 'uma', comunidades: [comunidadeOrigem] }
  }

  if (tipo === 'todas') {
    return {
      tipo: 'todas',
      comunidades: normalizarListaTexto([
        ...todasComunidades,
        comunidadeOrigem,
        ...(escopo?.comunidades ?? [])
      ])
    }
  }

  const selecionadas = normalizarListaTexto([
    comunidadeOrigem,
    ...(escopo?.comunidades ?? [])
  ])
  if (selecionadas.length < 2) {
    throw new Error(
      'Selecione ao menos duas Comunidades para o Escopo Várias Comunidades.'
    )
  }

  return { tipo: 'varias', comunidades: selecionadas }
}

export function criarPortaFake({ referencia = new Date() } = {}) {
  const demandas = criarDemandasFicticias(referencia)
  const sugestoesPendentes = new Map()
  let proximoIdEncaminhamento = 1
  let proximoIdAnexo = 1

  function dataHojeIso() {
    return diaIsoLocal(new Date(referencia))
  }

  function instanteAtualIso() {
    return new Date(referencia).toISOString()
  }

  function gerarProximoProtocolo() {
    const ano = new Date(referencia).getUTCFullYear()
    let maiorNumero = 0
    for (const item of demandas) {
      const correspondencia = /^CT-\d{4}-(\d+)$/.exec(item.protocolo ?? '')
      if (correspondencia) {
        const numero = Number(correspondencia[1])
        if (numero > maiorNumero) maiorNumero = numero
      }
    }
    return `CT-${ano}-${String(maiorNumero + 1).padStart(4, '0')}`
  }

  function comunidadesConhecidas() {
    return normalizarListaTexto([
      ...COMUNIDADES_DO_TERRITORIO,
      ...demandas.flatMap((item) => [
        item.comunidade,
        ...(item.escopo?.comunidades ?? [])
      ])
    ])
  }

  function localizarDemanda(protocolo) {
    const demanda = demandas.find((item) => item.protocolo === protocolo)
    if (!demanda) {
      throw new Error(`Demanda ${protocolo} não encontrada`)
    }
    return demanda
  }

  function registrarSituacaoSeMudou(demanda, situacaoAnterior, autor) {
    const situacaoNova = calcularSituacao(demanda)
    if (situacaoNova !== situacaoAnterior) {
      registrarMudancaNoHistorico(demanda, {
        em: instanteAtualIso(),
        autor,
        campo: CAMPO_SITUACAO,
        valorAnterior: situacaoAnterior,
        valorNovo: situacaoNova
      })
    }
  }

  function demandaDerivada(demanda) {
    return {
      ...structuredClone(demanda),
      anexos: structuredClone(demanda.anexos ?? []),
      visibilidade: visibilidadeDa(demanda),
      situacao: calcularSituacao(demanda)
    }
  }

  return {
    referencia,

    async sugerirBuscaAssistida({ termo, catalogo } = {}) {
      return { sugestoes: sugerirFiltrosDoCatalogo(termo, catalogo) }
    },

    async listarDemandas(recorte = {}) {
      return aplicarFiltros(demandas, recorte, referencia).map(demandaDerivada)
    },

    async carregarLinhaDoTempo(protocolo) {
      const demanda = demandas.find((item) => item.protocolo === protocolo)
      return structuredClone(demanda?.encaminhamentos ?? [])
    },

    async registrarDemanda({
      comunidade,
      escopo = { tipo: 'uma' },
      origem = { tipo: 'Nova' },
      tematicas = [],
      prioridade = null,
      relatoOriginal = '',
      coordenadas = null,
      confirmacaoRelatoColetivo = false,
      autor = AUTOR_REGISTRADOR_COMUNITARIO
    } = {}) {
      const comunidadeNormalizada = textoLimpo(comunidade)
      if (!comunidadeNormalizada) {
        throw new Error('Informe a Comunidade de origem da Demanda.')
      }

      const escopoNormalizado = normalizarEscopo(
        escopo,
        comunidadeNormalizada,
        comunidadesConhecidas()
      )
      const origemNormalizada = normalizarOrigem(origem)
      const tematicasNormalizadas = normalizarTematicas(tematicas)
      if (tematicasNormalizadas.length === 0) {
        throw new Error('Informe ao menos uma Temática da Demanda.')
      }

      const autorNormalizado = textoLimpo(autor) || AUTOR_REGISTRADOR_COMUNITARIO

      const prioridadeNormalizada =
        prioridade === null || prioridade === undefined ? null : textoLimpo(prioridade)
      if (prioridadeNormalizada && !PRIORIDADES.includes(prioridadeNormalizada)) {
        throw new Error('Prioridade da Demanda inválida. Use Alta, Média ou Baixa.')
      }
      if (
        prioridadeNormalizada &&
        autorNormalizado === AUTOR_REGISTRADOR_COMUNITARIO
      ) {
        throw new Error(
          'Somente o Moderador Comunitário pode definir a Prioridade da Demanda.'
        )
      }

      const relatoTexto = typeof relatoOriginal === 'string' ? relatoOriginal : ''
      if (!relatoTexto.trim()) {
        throw new Error('Informe o Relato Original da Demanda.')
      }

      const achadosSensiveis = varrerDadosSensiveis(relatoTexto)
      const identificadoresDiretos = achadosSensiveis.filter(
        (achado) => achado.tipo !== 'Termo de saúde'
      )
      if (identificadoresDiretos.length > 0) {
        throw new Error(
          'Remova dados pessoais identificáveis (CPF, telefone ou e-mail) do Relato Original antes de registrar a Demanda.'
        )
      }
      if (achadosSensiveis.length > 0 && !confirmacaoRelatoColetivo) {
        throw new Error(
          'O relato menciona termo de saúde. Confirme que se trata de uma demanda coletiva sem identificar pacientes ou moradores.'
        )
      }

      const coordenadasNormalizadas = normalizarCoordenadasOpcionais(coordenadas)

      const novaDemanda = {
        protocolo: gerarProximoProtocolo(),
        ...(coordenadasNormalizadas ? { coordenadas: coordenadasNormalizadas } : {}),
        comunidade: comunidadeNormalizada,
        escopo: escopoNormalizado,
        origem: origemNormalizada,
        tematicas: tematicasNormalizadas,
        prioridade: prioridadeNormalizada || null,
        visibilidade: VISIBILIDADE_RESTRITA,
        relatoOriginal: relatoTexto,
        publicadaEm: null,
        arquivadaEm: null,
        encaminhamentos: [],
        anexos: [],
        historico: []
      }

      registrarMudancaNoHistorico(novaDemanda, {
        em: instanteAtualIso(),
        autor: autorNormalizado,
        campo: CAMPO_CRIACAO,
        valorAnterior: '—',
        valorNovo: `${VISIBILIDADE_RESTRITA} · Aguardando revisão`
      })

      demandas.push(novaDemanda)
      return demandaDerivada(novaDemanda)
    },

    async obterSugestaoConsultiva(protocolo) {
      const demanda = localizarDemanda(protocolo)
      const demandasDerivadas = demandas.map(demandaDerivada)
      const sugestao = {
        ...gerarSugestaoConsultiva(demanda, demandasDerivadas, referencia),
        geradaEm: instanteAtualIso()
      }
      sugestoesPendentes.set(protocolo, structuredClone(sugestao))
      return structuredClone(sugestao)
    },

    async alterarVisibilidade(protocolo, { visibilidade, motivo, autor } = {}) {
      const demanda = localizarDemanda(protocolo)

      if (!VISIBILIDADES.includes(visibilidade)) {
        throw new Error(`Visibilidade inválida: ${visibilidade}`)
      }

      if (!autor) {
        throw new Error('Informe o autor da mudança de Visibilidade da Demanda')
      }

      const textoDoMotivo = typeof motivo === 'string' ? motivo.trim() : ''
      if (!textoDoMotivo) {
        throw new Error('Informe o motivo para alterar a Visibilidade da Demanda')
      }

      const situacaoAnterior = calcularSituacao(demanda)
      const valorAnterior = visibilidadeDa(demanda)
      if (valorAnterior === visibilidade) return

      demanda.visibilidade = visibilidade
      if (!demanda.publicadaEm && visibilidade === VISIBILIDADE_PUBLICA) {
        demanda.publicadaEm = dataHojeIso()
      }
      registrarMudancaNoHistorico(demanda, {
        em: instanteAtualIso(),
        autor,
        campo: CAMPO_VISIBILIDADE,
        valorAnterior,
        valorNovo: visibilidade,
        motivo: textoDoMotivo
      })
      registrarSituacaoSeMudou(demanda, situacaoAnterior, autor)
    },

    async registrarEncaminhamento(
      protocolo,
      { orgao, prazoEsperado, dataEncaminhamento, autor = AUTOR_MODERADOR_COMUNITARIO } = {}
    ) {
      const demanda = localizarDemanda(protocolo)
      const textoOrgao = typeof orgao === 'string' ? orgao.trim() : ''
      if (!textoOrgao) {
        throw new Error('Informe o Órgão Responsável pelo Encaminhamento.')
      }

      const textoPrazo = typeof prazoEsperado === 'string' ? prazoEsperado.trim() : ''
      if (!textoPrazo || Number.isNaN(new Date(textoPrazo).getTime())) {
        throw new Error('Informe um Prazo Esperado de Resposta válido.')
      }

      const situacaoAnterior = calcularSituacao(demanda)
      const novoEncaminhamento = criarEncaminhamento({
        id: `ENC-NOVO-${proximoIdEncaminhamento++}`,
        orgao: textoOrgao,
        dataEncaminhamento: dataEncaminhamento || dataHojeIso(),
        prazoEsperado: textoPrazo
      })

      if (!demanda.publicadaEm) {
        demanda.publicadaEm = dataHojeIso()
      }
      delete demanda.concluidaEm
      demanda.encaminhamentos.push(novoEncaminhamento)
      registrarMudancaNoHistorico(demanda, {
        em: instanteAtualIso(),
        autor,
        campo: CAMPO_ENCAMINHAMENTO,
        valorAnterior: '—',
        valorNovo: `${textoOrgao} (prazo ${textoPrazo})`
      })
      registrarSituacaoSeMudou(demanda, situacaoAnterior, autor)

      return demandaDerivada(demanda)
    },

    async registrarDevolutiva(
      protocolo,
      encaminhamentoId,
      {
        data,
        autor = AUTOR_MODERADOR_COMUNITARIO,
        conteudo,
        resultado = ''
      } = {}
    ) {
      const demanda = localizarDemanda(protocolo)
      const encaminhamento = (demanda.encaminhamentos ?? []).find(
        (item) => item.id === encaminhamentoId
      )
      if (!encaminhamento) {
        throw new Error(`Encaminhamento ${encaminhamentoId} não encontrado.`)
      }

      const textoConteudo = typeof conteudo === 'string' ? conteudo.trim() : ''
      if (!textoConteudo) {
        throw new Error('Informe a descrição da Devolutiva.')
      }

      const textoResultado = typeof resultado === 'string' ? resultado.trim() : ''
      if (textoResultado && !RESULTADOS_DEVOLUTIVA.includes(textoResultado)) {
        throw new Error(`Resultado da Devolutiva inválido: ${textoResultado}`)
      }

      const situacaoAnterior = calcularSituacao(demanda)
      const novaDevolutiva = {
        data: data || dataHojeIso(),
        autor,
        conteudo: textoConteudo,
        ...(textoResultado ? { resultado: textoResultado } : {})
      }

      if (textoResultado !== RESULTADO_ATENDIDA) {
        delete demanda.concluidaEm
      }
      encaminhamento.devolutivas.push(novaDevolutiva)
      registrarMudancaNoHistorico(demanda, {
        em: instanteAtualIso(),
        autor,
        campo: CAMPO_DEVOLUTIVA,
        valorAnterior: encaminhamento.orgao,
        valorNovo: textoResultado
          ? `${encaminhamento.orgao}: ${textoResultado}`
          : `${encaminhamento.orgao}: Devolutiva registrada`
      })
      registrarSituacaoSeMudou(demanda, situacaoAnterior, autor)

      return demandaDerivada(demanda)
    },

    async anexarArquivo(
      protocolo,
      {
        nome,
        tipo = '',
        tamanho = 0,
        encaminhamentoId = null,
        autor = AUTOR_MODERADOR_COMUNITARIO
      } = {}
    ) {
      const demanda = localizarDemanda(protocolo)
      const nomeArquivo = typeof nome === 'string' ? nome.trim() : ''
      if (!nomeArquivo) {
        throw new Error('Selecione um arquivo para anexar.')
      }

      let destinoDescricao = 'Demanda'
      let alvo = demanda
      if (encaminhamentoId) {
        const encaminhamento = (demanda.encaminhamentos ?? []).find(
          (item) => item.id === encaminhamentoId
        )
        if (!encaminhamento) {
          throw new Error(`Encaminhamento ${encaminhamentoId} não encontrado.`)
        }
        alvo = encaminhamento
        destinoDescricao = encaminhamento.orgao
      }

      if (!Array.isArray(alvo.anexos)) alvo.anexos = []
      alvo.anexos.push({
        id: `ANX-${proximoIdAnexo++}`,
        nome: nomeArquivo,
        tipo,
        tamanho,
        anexadoEm: dataHojeIso(),
        autor
      })

      registrarMudancaNoHistorico(demanda, {
        em: instanteAtualIso(),
        autor,
        campo: CAMPO_ANEXO,
        valorAnterior: '—',
        valorNovo: `${nomeArquivo} (${destinoDescricao})`
      })

      return demandaDerivada(demanda)
    },

    async arquivarDemanda(
      protocolo,
      { motivo, autor = AUTOR_MODERADOR_COMUNITARIO } = {}
    ) {
      const demanda = localizarDemanda(protocolo)
      const textoMotivo = typeof motivo === 'string' ? motivo.trim() : ''
      if (!textoMotivo) {
        throw new Error('Informe o motivo para arquivar a Demanda.')
      }

      const situacaoAnterior = calcularSituacao(demanda)
      demanda.arquivadaEm = dataHojeIso()
      registrarMudancaNoHistorico(demanda, {
        em: instanteAtualIso(),
        autor,
        campo: CAMPO_SITUACAO,
        valorAnterior: situacaoAnterior,
        valorNovo: 'Arquivada',
        motivo: textoMotivo
      })

      return demandaDerivada(demanda)
    },

    async reabrirDemanda(
      protocolo,
      {
        motivo = 'Demanda reaberta pelo Moderador Comunitário.',
        autor = AUTOR_MODERADOR_COMUNITARIO
      } = {}
    ) {
      const demanda = localizarDemanda(protocolo)
      if (!demanda.arquivadaEm) return demandaDerivada(demanda)

      const situacaoAnterior = calcularSituacao(demanda)
      demanda.arquivadaEm = null
      const situacaoNova = calcularSituacao(demanda)
      const textoMotivo =
        typeof motivo === 'string' && motivo.trim() !== ''
          ? motivo.trim()
          : 'Demanda reaberta pelo Moderador Comunitário.'

      registrarMudancaNoHistorico(demanda, {
        em: instanteAtualIso(),
        autor,
        campo: CAMPO_SITUACAO,
        valorAnterior: situacaoAnterior,
        valorNovo: situacaoNova,
        motivo: textoMotivo
      })

      return demandaDerivada(demanda)
    },

    async concluirDemanda(
      protocolo,
      { autor = AUTOR_MODERADOR_COMUNITARIO } = {}
    ) {
      const demanda = localizarDemanda(protocolo)
      const situacaoAnterior = calcularSituacao(demanda)

      if (situacaoAnterior === 'Concluída') return demandaDerivada(demanda)
      if (demanda.arquivadaEm) {
        throw new Error('Reabra a Demanda antes de concluí-la.')
      }
      if (situacaoAnterior !== 'Com Devolutiva') {
        throw new Error(
          'A Demanda só pode ser concluída quando todos os Encaminhamentos tiverem Devolutiva Atendida.'
        )
      }

      demanda.concluidaEm = dataHojeIso()
      registrarMudancaNoHistorico(demanda, {
        em: instanteAtualIso(),
        autor,
        campo: CAMPO_SITUACAO,
        valorAnterior: situacaoAnterior,
        valorNovo: 'Concluída',
        motivo: 'Atendimento confirmado pela Comunidade.'
      })

      return demandaDerivada(demanda)
    },

    async editarDemanda(
      protocolo,
      {
        origem,
        tematicas,
        prioridade,
        coordenadas,
        autor = AUTOR_MODERADOR_COMUNITARIO
      } = {}
    ) {
      const demanda = localizarDemanda(protocolo)
      const textoAutor = textoLimpo(autor)
      if (!textoAutor) {
        throw new Error('Informe o autor da alteração da Demanda.')
      }

      const temOrigem = origem !== undefined
      const temTematicas = tematicas !== undefined
      const temPrioridade = prioridade !== undefined
      const temCoordenadas = coordenadas !== undefined

      const origemNormalizada = temOrigem ? normalizarOrigem(origem) : null
      const tematicasNormalizadas = temTematicas ? normalizarTematicas(tematicas) : null
      if (temTematicas && tematicasNormalizadas.length === 0) {
        throw new Error('Informe ao menos uma Temática da Demanda.')
      }

      const prioridadeNormalizada = temPrioridade ? textoLimpo(prioridade) : null
      if (temPrioridade && !PRIORIDADES.includes(prioridadeNormalizada)) {
        throw new Error('Prioridade da Demanda inválida. Use Alta, Média ou Baixa.')
      }

      const coordenadasNormalizadas = temCoordenadas
        ? normalizarCoordenadasOpcionais(coordenadas)
        : null

      const situacaoAnterior = calcularSituacao(demanda)
      const registrarAlteracao = (campo, valorAnterior, valorNovo) => {
        registrarMudancaNoHistorico(demanda, {
          em: instanteAtualIso(),
          autor: textoAutor,
          campo,
          valorAnterior,
          valorNovo
        })
      }

      if (temOrigem) {
        const valorAnterior = descreverOrigem(demanda.origem)
        const valorNovo = descreverOrigem(origemNormalizada)
        if (valorAnterior !== valorNovo) {
          demanda.origem = origemNormalizada
          registrarAlteracao(CAMPO_ORIGEM, valorAnterior, valorNovo)
        }
      }

      if (temTematicas && !mesmasTematicas(demanda.tematicas ?? [], tematicasNormalizadas)) {
        const valorAnterior = (demanda.tematicas ?? []).join(', ')
        const valorNovo = tematicasNormalizadas.join(', ')
        demanda.tematicas = tematicasNormalizadas
        registrarAlteracao(CAMPO_TEMATICAS, valorAnterior, valorNovo)
      }

      if (temPrioridade && demanda.prioridade !== prioridadeNormalizada) {
        const valorAnterior = demanda.prioridade || 'Não informada'
        demanda.prioridade = prioridadeNormalizada
        registrarAlteracao(CAMPO_PRIORIDADE, valorAnterior, prioridadeNormalizada)
      }

      if (temCoordenadas && !mesmasCoordenadas(demanda.coordenadas, coordenadasNormalizadas)) {
        const valorAnterior = descreverCoordenadas(demanda.coordenadas)
        const valorNovo = descreverCoordenadas(coordenadasNormalizadas)
        if (coordenadasNormalizadas) {
          demanda.coordenadas = coordenadasNormalizadas
        } else {
          delete demanda.coordenadas
        }
        registrarAlteracao(CAMPO_POSICAO, valorAnterior, valorNovo)
      }

      registrarSituacaoSeMudou(demanda, situacaoAnterior, textoAutor)

      return demandaDerivada(demanda)
    },

    async registrarRevisao(
      protocolo,
      itemId,
      decisaoRecebida = {},
      { autor = AUTOR_MODERADOR_COMUNITARIO } = {}
    ) {
      const demanda = localizarDemanda(protocolo)
      const sugestao = sugestoesPendentes.get(protocolo)
      if (!sugestao) {
        throw new Error('Gere uma Sugestão Consultiva antes de registrar a decisão.')
      }

      const item = sugestao.itens.find((candidato) => candidato.id === itemId)
      if (!item) {
        throw new Error(`Item de revisão ${itemId} não encontrado na Sugestão Consultiva.`)
      }

      const decisao = criarDecisaoRevisao(decisaoRecebida)
      const rotulo = item.tipo === TIPO_TEMATICA ? 'Temática' : 'Órgão Responsável'
      const genero = item.tipo === TIPO_TEMATICA ? 'a' : 'o'
      const valorAplicado = decisao.acao === ACAO_ACEITAR ? item.valor : decisao.textoFinal

      if (item.tipo === TIPO_TEMATICA && decisao.acao !== ACAO_REJEITAR) {
        adicionarTematica(demanda, valorAplicado)
      }

      if (item.tipo === TIPO_ORGAO && decisao.acao !== ACAO_REJEITAR) {
        if (!Array.isArray(demanda.orgaosSugeridos)) demanda.orgaosSugeridos = []
        const jaIndicado = demanda.orgaosSugeridos.some(
          (orgao) => orgao.toLowerCase() === valorAplicado.toLowerCase()
        )
        if (!jaIndicado) demanda.orgaosSugeridos.push(valorAplicado)
      }

      registrarMudancaNoHistorico(demanda, {
        em: instanteAtualIso(),
        autor,
        campo: CAMPO_REVISAO,
        valorAnterior: `${rotulo} sugerid${genero}: ${item.valor}`,
        valorNovo:
          decisao.acao === ACAO_REJEITAR
            ? `Descartad${genero}`
            : `${rotulo} ${decisao.acao === ACAO_ACEITAR ? `aceit${genero}` : `editad${genero}`}: ${valorAplicado}`,
        motivo: decisao.justificativa || null
      })

      sugestao.itens = sugestao.itens.filter((candidato) => candidato.id !== itemId)
      if (sugestao.itens.length === 0) sugestoesPendentes.delete(protocolo)

      return demandaDerivada(demanda)
    }
  }
}
