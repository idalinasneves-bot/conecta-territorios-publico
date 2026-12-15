import {
  aplicarFiltros,
  contarOpcoes,
  criarRecorte
} from './dominio/filtros.js'
import {
  CATALOGO_PUBLICO_BUSCA,
  criarConsultaBuscaAssistida,
  termoPertenceAoCatalogoPublico,
  sugerirFiltrosDoCatalogo
} from './dominio/busca-assistida.js'
import {
  AUTOR_MODERADOR_COMUNITARIO,
  AUTOR_REGISTRADOR_COMUNITARIO
} from './dominio/historico.js'
import { ORDENACAO_PADRAO, ordenarDemandas } from './dominio/ordenacao.js'
import { temDadoSensivel } from './dominio/privacidade.js'
import {
  filtrarPorVisibilidade,
  PERFIL_MODERADOR,
  PERFIL_REGISTRADOR,
  VISIBILIDADE_PUBLICA
} from './dominio/visibilidade.js'
import { criarRegiaoDeFiltros, descreverRecorte } from './ui/filtros.js'
import { criarRegiaoDeBusca } from './ui/busca.js'
import { criarRegiaoDeLista } from './ui/lista.js'
import { criarRegiaoDeMapa } from './ui/mapa.js'
import { criarRegiaoNovaDemanda } from './ui/nova-demanda.js'
import { criarRegiaoDeRevisao } from './ui/revisao.js'

function detectarCapacidadesDaPorta(portaDeDados) {
  return {
    registrarDemanda: typeof portaDeDados.registrarDemanda === 'function',
    alterarVisibilidade: typeof portaDeDados.alterarVisibilidade === 'function',
    obterSugestaoConsultiva: typeof portaDeDados.obterSugestaoConsultiva === 'function',
    registrarRevisao: typeof portaDeDados.registrarRevisao === 'function',
    carregarLinhaDoTempo: typeof portaDeDados.carregarLinhaDoTempo === 'function',
    sugerirBuscaAssistida: typeof portaDeDados.sugerirBuscaAssistida === 'function',
    editarDemanda: typeof portaDeDados.editarDemanda === 'function',
    registrarEncaminhamento: typeof portaDeDados.registrarEncaminhamento === 'function',
    registrarDevolutiva: typeof portaDeDados.registrarDevolutiva === 'function',
    anexarArquivo: typeof portaDeDados.anexarArquivo === 'function',
    concluirDemanda: typeof portaDeDados.concluirDemanda === 'function',
    arquivarDemanda: typeof portaDeDados.arquivarDemanda === 'function',
    reabrirDemanda: typeof portaDeDados.reabrirDemanda === 'function'
  }
}

export async function montarPainel(raiz, portaDeDados, contexto = {}) {
  const capacidades = detectarCapacidadesDaPorta(portaDeDados)
  raiz.classList.add('painel')

  const contextoResolvido = {
    ...contexto,
    perfil: contexto.perfil ?? PERFIL_MODERADOR
  }
  const autorDoContexto =
    contextoResolvido.perfil === PERFIL_REGISTRADOR
      ? AUTOR_REGISTRADOR_COMUNITARIO
      : AUTOR_MODERADOR_COMUNITARIO

  const referencia = portaDeDados.referencia ?? new Date()

  let recorte = criarRecorte(
    contexto.comunidade ? { comunidades: [contexto.comunidade] } : {}
  )
  let universo = []
  let protocoloAberto = null
  let protocoloBusca = null
  let ordenacao = ORDENACAO_PADRAO
  const linhasDoTempoCarregadas = new Map()

  const filtros = criarRegiaoDeFiltros(document, {
    aoMudarRecorte: mudarRecorte,
    aoLimpar: limparRecorte
  })
  const lista = criarRegiaoDeLista(document, {
    contexto: contextoResolvido,
    referencia,
    aoMudarOrdenacao: mudarOrdenacao,
    aoPublicar: capacidades.alterarVisibilidade ? publicarDemanda : null,
    aoAbrir: abrirDemanda
  })
  const busca = criarRegiaoDeBusca(document, {
    aoBuscarProtocolo: buscarProtocolo,
    aoBuscarAssistida: buscarAssistida,
    aoAceitarSugestao: aceitarSugestaoDeBusca,
    buscaAssistidaDisponivel: contextoResolvido.perfil === PERFIL_MODERADOR
  })
  const mapa = criarRegiaoDeMapa(document, { aoAbrir: abrirDemanda })
  const novaDemanda = criarRegiaoNovaDemanda(document, {
    contexto: contextoResolvido,
    aoRegistrar: capacidades.registrarDemanda ? registrarNovaDemanda : null,
    aoAlternarSelecaoMapa: (ativo, opcoes) => mapa.definirModoSelecao(ativo, opcoes),
    aoAtualizarRascunhoMapa: (coordenadas) => mapa.atualizarRascunho(coordenadas),
    aoAbrirDemandaCriada: abrirDemanda
  })

  const colunasDeConteudo = document.createElement('div')
  colunasDeConteudo.className = 'regiao-conteudo__colunas'
  colunasDeConteudo.append(lista.elemento.querySelector('.regiao__corpo'), mapa.elemento)
  lista.elemento.append(colunasDeConteudo)
  if (novaDemanda) {
    lista.elemento.insertBefore(novaDemanda.elemento, colunasDeConteudo)
  }
  lista.elemento.insertBefore(busca.elemento, colunasDeConteudo)

  const revisaoDisponivel =
    capacidades.obterSugestaoConsultiva && capacidades.registrarRevisao

  const revisao = criarRegiaoDeRevisao(document, {
    contexto: contextoResolvido,
    aoSolicitarSugestao: revisaoDisponivel
      ? (protocolo) => portaDeDados.obterSugestaoConsultiva(protocolo)
      : null,
    aoRegistrarDecisao: revisaoDisponivel
      ? (protocolo, itemId, decisao) =>
          executarAcaoNaDemanda(protocolo, () =>
            portaDeDados.registrarRevisao(protocolo, itemId, decisao, {
              autor: AUTOR_MODERADOR_COMUNITARIO
            })
          )
      : null
  })

  raiz.replaceChildren(filtros.elemento, lista.elemento, revisao.elemento)

  async function registrarNovaDemanda(dados) {
    const criada = await portaDeDados.registrarDemanda({
      ...dados,
      autor: autorDoContexto
    })
    protocoloBusca = null
    busca.limparRetorno()
    await carregarDemandas({ mostrarCarregando: false })
    return criada
  }

  async function carregarLinhaDoTempoDaDemanda(protocolo) {
    if (!capacidades.carregarLinhaDoTempo) return

    const demanda = universo.find((item) => item.protocolo === protocolo)
    if (!demanda) return

    try {
      const encaminhamentos = await portaDeDados.carregarLinhaDoTempo(protocolo)
      if (!Array.isArray(encaminhamentos)) return
      if (encaminhamentos.length === 0 && (demanda.encaminhamentos ?? []).length > 0) {
        return
      }

      linhasDoTempoCarregadas.set(protocolo, encaminhamentos)
      if (protocoloAberto === protocolo) {
        lista.atualizarLinhaDoTempo(encaminhamentos, referencia)
      }
    } catch (erro) {
      console.error(`Falha ao carregar a linha do tempo da Demanda ${protocolo}`, erro)
    }
  }

  function abrirDemanda(protocolo) {
    protocoloAberto = protocolo
    renderizar()
    void carregarLinhaDoTempoDaDemanda(protocolo)
  }

  function voltarParaLista() {
    const protocolo = protocoloAberto
    protocoloAberto = null
    renderizar()
    lista.focarDemanda(protocolo)
  }

  function mudarRecorte(novoRecorte) {
    recorte = criarRecorte(novoRecorte)
    return carregarDemandas({ mostrarCarregando: false })
  }

  function limparRecorte() {
    recorte = criarRecorte()
    return carregarDemandas({ mostrarCarregando: false })
  }

  function mudarOrdenacao(novaOrdenacao) {
    ordenacao = novaOrdenacao
    renderizar()
  }

  function buscarProtocolo(protocolo) {
    if (!protocolo) {
      protocoloBusca = null
      busca.limparRetorno()
      return renderizar()
    }

    protocoloBusca = protocolo
    const encontrou = aplicarFiltros(universo, recorte, referencia).some(
      (demanda) => demanda.protocolo.toLocaleLowerCase('pt-BR') === protocolo.toLocaleLowerCase('pt-BR')
    )
    busca.mostrarResultadoProtocolo(protocolo, encontrou)
    renderizar()
  }

  async function buscarAssistida(termo) {
    if (contextoResolvido.perfil !== PERFIL_MODERADOR) return null
    if (!termo) {
      busca.mostrarTermoInvalido()
      return null
    }
    if (temDadoSensivel(termo)) {
      busca.mostrarAlertaPrivacidade()
      return null
    }
    if (!termoPertenceAoCatalogoPublico(termo)) {
      return { termo, sugestoes: [] }
    }

    const consulta = criarConsultaBuscaAssistida(termo)
    const resposta =
      capacidades.sugerirBuscaAssistida
        ? await portaDeDados.sugerirBuscaAssistida(consulta)
        : { sugestoes: sugerirFiltrosDoCatalogo(consulta.termo, consulta.catalogo) }
    const sugestoes = (Array.isArray(resposta?.sugestoes) ? resposta.sugestoes : []).filter(
      (sugestao) =>
        CATALOGO_PUBLICO_BUSCA.some(
          (conceito) =>
            conceito.campo === sugestao.campo && conceito.valor === sugestao.valor
        )
    )
    return { termo: consulta.termo, sugestoes }
  }

  function aceitarSugestaoDeBusca(sugestoes) {
    const proximoRecorte = criarRecorte(recorte)
    for (const { campo, valor } of sugestoes) {
      if (campo === 'tematicas' && !proximoRecorte.tematicas.includes(valor)) {
        proximoRecorte.tematicas.push(valor)
      }
    }
    recorte = proximoRecorte
    protocoloBusca = null
    return carregarDemandas({ mostrarCarregando: false })
  }

  async function executarAcaoNaDemanda(protocolo, acao) {
    await acao()
    linhasDoTempoCarregadas.delete(protocolo)
    await carregarDemandas({ mostrarCarregando: false })
    await carregarLinhaDoTempoDaDemanda(protocolo)
  }

  function acoesDaFicha(protocolo) {
    return {
      aoPublicar:
        capacidades.alterarVisibilidade
          ? (protocoloAlvo, motivo) =>
              executarAcaoNaDemanda(protocoloAlvo, () =>
                portaDeDados.alterarVisibilidade(protocoloAlvo, {
                  visibilidade: VISIBILIDADE_PUBLICA,
                  motivo,
                  autor: AUTOR_MODERADOR_COMUNITARIO
                })
              )
          : null,
      aoEditarDemanda:
        capacidades.editarDemanda
          ? (dados) =>
              executarAcaoNaDemanda(protocolo, () =>
                portaDeDados.editarDemanda(protocolo, {
                  ...dados,
                  autor: AUTOR_MODERADOR_COMUNITARIO
                })
              )
          : null,
      aoEditarPosicao:
        capacidades.editarDemanda
          ? (dados) =>
              executarAcaoNaDemanda(protocolo, () =>
                portaDeDados.editarDemanda(protocolo, {
                  coordenadas: dados.coordenadas,
                  autor: AUTOR_MODERADOR_COMUNITARIO
                })
              )
          : null,
      aoRegistrarEncaminhamento:
        capacidades.registrarEncaminhamento
          ? (dados) =>
              executarAcaoNaDemanda(protocolo, () =>
                portaDeDados.registrarEncaminhamento(protocolo, {
                  ...dados,
                  autor: AUTOR_MODERADOR_COMUNITARIO
                })
              )
          : null,
      aoRegistrarDevolutiva:
        capacidades.registrarDevolutiva
          ? (encaminhamentoId, dados) =>
              executarAcaoNaDemanda(protocolo, () =>
                portaDeDados.registrarDevolutiva(protocolo, encaminhamentoId, {
                  ...dados,
                  autor: AUTOR_MODERADOR_COMUNITARIO
                })
              )
          : null,
      aoAnexarArquivo:
        capacidades.anexarArquivo
          ? (dados) =>
              executarAcaoNaDemanda(protocolo, () =>
                portaDeDados.anexarArquivo(protocolo, {
                  ...dados,
                  autor: AUTOR_MODERADOR_COMUNITARIO
                })
              )
          : null,
      aoArquivar:
        capacidades.arquivarDemanda
          ? (dados) =>
              executarAcaoNaDemanda(protocolo, () =>
                portaDeDados.arquivarDemanda(protocolo, {
                  ...dados,
                  autor: AUTOR_MODERADOR_COMUNITARIO
                })
              )
          : null,
      aoConcluir:
        capacidades.concluirDemanda
          ? () =>
              executarAcaoNaDemanda(protocolo, () =>
                portaDeDados.concluirDemanda(protocolo, {
                  autor: AUTOR_MODERADOR_COMUNITARIO
                })
              )
          : null,
      aoReabrir:
        capacidades.reabrirDemanda
          ? () =>
              executarAcaoNaDemanda(protocolo, () =>
                portaDeDados.reabrirDemanda(protocolo, {
                  autor: AUTOR_MODERADOR_COMUNITARIO
                })
              )
          : null
    }
  }

  async function publicarDemanda(protocolo, motivo) {
    await portaDeDados.alterarVisibilidade(protocolo, {
      visibilidade: VISIBILIDADE_PUBLICA,
      motivo,
      autor: AUTOR_MODERADOR_COMUNITARIO
    })
    await carregarDemandas({ mostrarCarregando: false })
  }

  function renderizar() {
    novaDemanda?.atualizarComunidades(
      universo.flatMap((item) => [
        item.comunidade,
        ...(item.escopo?.comunidades ?? [])
      ])
    )
    const facetas = contarOpcoes(universo, recorte, referencia)
    filtros.renderizar({ recorte, facetas })
    lista.mostrarTrilha(descreverRecorte(recorte))

    const demandasFiltradas = aplicarFiltros(universo, recorte, referencia)
    const demandasDoRecorte = protocoloBusca
      ? demandasFiltradas.filter(
          (demanda) =>
            demanda.protocolo.toLocaleLowerCase('pt-BR') ===
            protocoloBusca.toLocaleLowerCase('pt-BR')
        )
      : demandasFiltradas
    const demandas = ordenarDemandas(demandasDoRecorte, ordenacao)
    mapa.mostrarDemandas(demandas)

    if (protocoloAberto !== null) {
      const demanda = universo.find((item) => item.protocolo === protocoloAberto)
      const encaminhamentos =
        linhasDoTempoCarregadas.get(protocoloAberto) ?? demanda?.encaminhamentos ?? []
      const demandaParaFicha = demanda ? { ...demanda, encaminhamentos } : demanda
      lista.mostrarFicha(demandaParaFicha, {
        protocolo: protocoloAberto,
        referencia,
        aoVoltar: voltarParaLista,
        ...acoesDaFicha(protocoloAberto)
      })
      revisao.mostrar(demandaParaFicha)
      return
    }

    revisao.limpar()

    if (demandas.length === 0) {
      lista.mostrarVazio(
        protocoloBusca
          ? `Protocolo ${protocoloBusca} não encontrado entre as Demandas visíveis com os filtros atuais.`
          : undefined
      )
      return
    }

    lista.mostrarDemandas(demandas)
  }

  async function carregarDemandas({ mostrarCarregando = true } = {}) {
    if (mostrarCarregando) {
      lista.mostrarCarregando()
      mapa.mostrarCarregando()
    }

    try {
      const recebidas = await portaDeDados.listarDemandas({})
      universo = filtrarPorVisibilidade(recebidas, contextoResolvido)
    } catch (erro) {
      console.error('Falha ao carregar as Demandas Territoriais Monitoradas', erro)
      mapa.mostrarErro()
      lista.mostrarErro()
      return
    }

    renderizar()
  }

  await carregarDemandas()

  return { abrirDemanda, voltarParaLista }
}
