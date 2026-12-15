import { PERFIL_MODERADOR, podeConcluirDemanda } from '../dominio/visibilidade.js'
import { criarHistoricoDaDemanda } from './historico.js'
import { criarLinhaDoTempo } from './linha-do-tempo.js'
import { criarControlesDeVisibilidade } from './visibilidade.js'
import {
  criarControleArquivamento,
  criarControleConclusao,
  criarControleEdicao,
  criarControlePosicao,
  criarFormularioAnexo,
  criarFormularioEncaminhamento
} from './ficha/acoes.js'
import {
  criarCabecalhoDaFicha,
  criarSecaoAnexos,
  criarSecaoRelato
} from './ficha/secoes.js'

/**
 * Ficha da Demanda Territorial Monitorada. O cabeçalho apresenta os dados
 * permanentes da Demanda; o Relato Original é sempre escrito com textContent,
 * sem qualquer transformação textual.
 */
export function criarFichaDaDemanda(
  inicio,
  {
    demanda,
    protocolo,
    referencia = new Date(),
    contexto = {},
    aoVoltar,
    aoPublicar = null,
    aoEditarDemanda = null,
    aoEditarPosicao = null,
    aoRegistrarEncaminhamento = null,
    aoRegistrarDevolutiva = null,
    aoAnexarArquivo = null,
    aoConcluir = null,
    aoArquivar = null,
    aoReabrir = null
  }
) {
  const protocoloDaDemanda = demanda?.protocolo ?? protocolo ?? ''
  const podeAgir = (contexto?.perfil ?? PERFIL_MODERADOR) === PERFIL_MODERADOR
  const secao = inicio.createElement('section')
  secao.className = 'ficha'
  secao.setAttribute('aria-label', `Ficha da Demanda ${protocoloDaDemanda}`)
  secao.tabIndex = -1

  const voltar = inicio.createElement('button')
  voltar.type = 'button'
  voltar.className = 'botao ficha__voltar'
  voltar.textContent = 'Voltar para a lista'
  voltar.addEventListener('click', () => aoVoltar?.())

  if (!demanda) {
    const aviso = inicio.createElement('p')
    aviso.className = 'estado estado--vazio ficha__indisponivel'
    aviso.setAttribute('role', 'status')
    aviso.textContent = protocoloDaDemanda
      ? `Demanda ${protocoloDaDemanda} não encontrada ou não está mais disponível.`
      : 'Demanda não encontrada ou não está mais disponível.'

    secao.append(voltar, aviso)

    return {
      elemento: secao,
      focar() {
        secao.focus()
      },
      atualizarLinhaDoTempo() {}
    }
  }

  const podeConcluir = podeConcluirDemanda(demanda, contexto)
  const { elemento: cabecalho, situacaoAtual } = criarCabecalhoDaFicha(
    inicio,
    demanda,
    protocoloDaDemanda,
    podeAgir
  )
  const relato = criarSecaoRelato(inicio, demanda.relatoOriginal)

  const secaoAnexos = criarSecaoAnexos(inicio, demanda.anexos ?? [])

  const linhaDoTempo = criarLinhaDoTempo(inicio, {
    encaminhamentos: demanda.encaminhamentos ?? [],
    referencia,
    aoRegistrarDevolutiva: podeAgir ? aoRegistrarDevolutiva : null
  })

  const controlesVisibilidade = podeAgir
    ? criarControlesDeVisibilidade(inicio, demanda, contexto, aoPublicar)
    : null

  let controleAnexo = null
  let secaoAcoes = null
  if (
    podeAgir &&
    (controlesVisibilidade ||
      aoEditarDemanda ||
      aoEditarPosicao ||
      aoRegistrarEncaminhamento ||
      aoAnexarArquivo ||
      aoConcluir ||
      aoArquivar ||
      aoReabrir)
  ) {
    secaoAcoes = inicio.createElement('section')
    secaoAcoes.className = 'ficha__secao ficha__secao--acoes'
    secaoAcoes.setAttribute('aria-label', 'Ações na Demanda')

    const tituloAcoes = inicio.createElement('h2')
    tituloAcoes.className = 'ficha__secao-titulo'
    tituloAcoes.textContent = 'Ações na Demanda'
    secaoAcoes.append(tituloAcoes)

    if (controlesVisibilidade) {
      const blocoVisibilidade = inicio.createElement('div')
      blocoVisibilidade.className = 'acao-visibilidade'
      blocoVisibilidade.append(
        controlesVisibilidade.abrir,
        controlesVisibilidade.publicacao.formulario
      )
      secaoAcoes.append(blocoVisibilidade)
    }
    if (aoEditarPosicao) {
      const controlePosicao = criarControlePosicao(inicio, demanda, aoEditarPosicao)
      if (controlePosicao) secaoAcoes.append(controlePosicao)
    }
    if (aoEditarDemanda) {
      const controleEdicao = criarControleEdicao(inicio, demanda, aoEditarDemanda)
      if (controleEdicao) secaoAcoes.append(controleEdicao)
    }
    if (aoRegistrarEncaminhamento) {
      secaoAcoes.append(criarFormularioEncaminhamento(inicio, aoRegistrarEncaminhamento))
    }
    if (aoAnexarArquivo) {
      controleAnexo = criarFormularioAnexo(
        inicio,
        demanda.encaminhamentos ?? [],
        aoAnexarArquivo
      )
      secaoAcoes.append(controleAnexo.elemento)
    }
    const controleConclusao = criarControleConclusao(
      inicio,
      situacaoAtual,
      protocoloDaDemanda,
      podeConcluir ? aoConcluir : null
    )
    if (controleConclusao) secaoAcoes.append(controleConclusao)
    const controleArquivamento = criarControleArquivamento(
      inicio,
      situacaoAtual,
      protocoloDaDemanda,
      aoArquivar,
      aoReabrir
    )
    if (controleArquivamento) secaoAcoes.append(controleArquivamento)
  }

  const historico = criarHistoricoDaDemanda(inicio, {
    historico: demanda.historico ?? []
  })

  const blocos = [voltar, cabecalho, relato, secaoAnexos]
  if (secaoAcoes) blocos.push(secaoAcoes)
  blocos.push(linhaDoTempo.elemento, historico.elemento)
  secao.append(...blocos)

  return {
    elemento: secao,
    focar() {
      secao.focus()
    },
    atualizarLinhaDoTempo(encaminhamentos, novaReferencia = referencia) {
      linhaDoTempo.atualizar(encaminhamentos, novaReferencia)
      controleAnexo?.atualizarDestinos(encaminhamentos)
    }
  }
}
