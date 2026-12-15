import {
  PERFIL_MODERADOR,
  PERFIL_REGISTRADOR,
  PERFIL_VISITANTE,
  VISIBILIDADE_RESTRITA,
  visibilidadeDa
} from '../dominio/visibilidade.js'
import { obterCoordenadas } from '../dominio/coordenadas.js'
import { ORDENACAO_PADRAO, ORDENACOES } from '../dominio/ordenacao.js'
import { temPrazoVencido } from '../dominio/prazo.js'
import { criarFichaDaDemanda } from './ficha.js'
import {
  criarControlesDeVisibilidade,
  criarSeloVisibilidade
} from './visibilidade.js'

const ROTULO_DO_PERFIL = {
  [PERFIL_MODERADOR]: 'Moderador Comunitário',
  [PERFIL_REGISTRADOR]: 'Registrador da Comunidade',
  [PERFIL_VISITANTE]: 'Visitante / Representante Institucional'
}

function criarArtigoDemanda(
  inicio,
  demanda,
  contexto,
  referencia,
  aoPublicar,
  aoAbrir
) {
  const item = inicio.createElement('li')
  item.className = 'lista-demandas__item'

  const artigo = inicio.createElement('article')
  artigo.className = 'demanda'

  const protocolo = inicio.createElement('h2')
  protocolo.className = 'demanda__protocolo'

  const abrir = inicio.createElement('button')
  abrir.type = 'button'
  abrir.className = 'demanda__abrir'
  abrir.dataset.protocolo = demanda.protocolo
  abrir.setAttribute('aria-label', `Abrir Demanda ${demanda.protocolo}`)
  abrir.textContent = demanda.protocolo
  protocolo.append(abrir)

  if (aoAbrir) {
    artigo.classList.add('demanda--clicavel')
    abrir.addEventListener('click', () => aoAbrir(demanda.protocolo))
    artigo.addEventListener('click', (evento) => {
      if (evento.target.closest('button, a, form, input, textarea, select')) return
      aoAbrir(demanda.protocolo)
    })
  }

  const tematicas = inicio.createElement('ul')
  tematicas.className = 'demanda__tematicas'
  tematicas.setAttribute('aria-label', `Temáticas da Demanda ${demanda.protocolo}`)
  for (const tematica of demanda.tematicas) {
    const itemTematica = inicio.createElement('li')
    itemTematica.textContent = tematica
    tematicas.append(itemTematica)
  }

  const situacao = inicio.createElement('span')
  situacao.className = 'badge badge--situacao'
  situacao.dataset.situacao = demanda.situacao
  situacao.textContent = demanda.situacao

  const meta = inicio.createElement('div')
  meta.className = 'demanda__meta'
  meta.append(situacao)

  if (temPrazoVencido(demanda, referencia)) {
    const vencido = inicio.createElement('span')
    vencido.className = 'badge badge--prazo-vencido'
    vencido.dataset.prazoVencido = 'true'
    vencido.textContent = 'Prazo Vencido'
    meta.append(vencido)
  }

  const visibilidade = visibilidadeDa(demanda)
  if (visibilidade === VISIBILIDADE_RESTRITA) {
    meta.append(criarSeloVisibilidade(inicio, visibilidade))
  }

  if (!obterCoordenadas(demanda)) {
    const semPosicao = inicio.createElement('span')
    semPosicao.className = 'badge badge--sem-posicao'
    semPosicao.textContent = 'Sem posição'
    meta.append(semPosicao)
  }

  const controles = criarControlesDeVisibilidade(inicio, demanda, contexto, aoPublicar)
  if (controles) meta.append(controles.abrir)

  artigo.setAttribute('aria-label', `Demanda ${demanda.protocolo}`)
  artigo.append(protocolo, tematicas, meta)
  if (controles) artigo.append(controles.publicacao.formulario)

  item.append(artigo)
  return item
}

export function criarRegiaoDeLista(
  inicio = document,
  {
    contexto = {},
    referencia = new Date(),
    aoMudarOrdenacao = null,
    aoPublicar = null,
    aoAbrir = null
  } = {}
) {
  const elemento = inicio.createElement('main')
  elemento.className = 'regiao-conteudo'
  elemento.id = 'conteudo-principal'
  elemento.tabIndex = -1
  elemento.setAttribute('aria-label', 'Demandas Territoriais Monitoradas')

  const titulo = inicio.createElement('h1')
  titulo.className = 'regiao__titulo'
  titulo.textContent = 'Demandas Territoriais Monitoradas'

  const perfil = contexto?.perfil ?? PERFIL_MODERADOR
  const rotuloPerfil = ROTULO_DO_PERFIL[perfil] ?? perfil
  const identificacaoDoPerfil = inicio.createElement('p')
  identificacaoDoPerfil.className = 'regiao__perfil'
  identificacaoDoPerfil.dataset.perfil = perfil
  if (contexto?.comunidade) {
    identificacaoDoPerfil.dataset.comunidade = contexto.comunidade
    identificacaoDoPerfil.textContent = `Perfil: ${rotuloPerfil} · ${contexto.comunidade}`
  } else {
    identificacaoDoPerfil.textContent = `Perfil: ${rotuloPerfil}`
  }

  const corpo = inicio.createElement('div')
  corpo.className = 'regiao__corpo'

  const barra = inicio.createElement('div')
  barra.className = 'regiao__barra'

  const resultado = inicio.createElement('p')
  resultado.className = 'regiao__resultado'
  resultado.setAttribute('role', 'status')
  resultado.dataset.total = '0'

  const ordenacao = inicio.createElement('label')
  ordenacao.className = 'regiao__ordenacao'

  const rotuloOrdenacao = inicio.createElement('span')
  rotuloOrdenacao.className = 'campo__rotulo'
  rotuloOrdenacao.textContent = 'Ordenar por'

  const selectOrdenacao = inicio.createElement('select')
  selectOrdenacao.name = 'ordenacao'
  selectOrdenacao.setAttribute('aria-label', 'Ordenar a lista de Demandas')
  for (const opcao of ORDENACOES) {
    const item = inicio.createElement('option')
    item.value = opcao.valor
    item.textContent = opcao.rotulo
    selectOrdenacao.append(item)
  }
  selectOrdenacao.value = ORDENACAO_PADRAO
  selectOrdenacao.addEventListener('change', () => {
    aoMudarOrdenacao?.(selectOrdenacao.value)
  })

  ordenacao.append(rotuloOrdenacao, selectOrdenacao)
  barra.append(resultado, ordenacao)

  function atualizarContagem(total) {
    resultado.textContent =
      total === 1 ? '1 Demanda no recorte atual' : `${total} Demandas no recorte atual`
    resultado.dataset.total = String(total)
  }

  const trilha = inicio.createElement('nav')
  trilha.className = 'trilha'
  trilha.setAttribute('aria-label', 'Filtros aplicados')
  trilha.hidden = true

  const trilhaTexto = inicio.createElement('p')
  trilhaTexto.className = 'trilha__texto'
  trilha.append(trilhaTexto)

  elemento.append(titulo, identificacaoDoPerfil, trilha, corpo)

  let fichaAtiva = null

  return {
    elemento,
    mostrarTrilha(texto) {
      const descricao = typeof texto === 'string' ? texto.trim() : ''
      trilhaTexto.textContent = descricao
      trilha.hidden = descricao === ''
    },
    mostrarCarregando() {
      fichaAtiva = null
      const mensagem = inicio.createElement('p')
      mensagem.className = 'estado estado--carregando'
      mensagem.setAttribute('role', 'status')
      mensagem.textContent = 'Carregando Demandas Territoriais Monitoradas…'
      corpo.replaceChildren(mensagem)
    },
    mostrarVazio(texto = 'Nenhuma Demanda Territorial Monitorada encontrada para este recorte.') {
      fichaAtiva = null
      atualizarContagem(0)
      const mensagem = inicio.createElement('p')
      mensagem.className = 'estado estado--vazio'
      mensagem.textContent = texto
      corpo.replaceChildren(barra, mensagem)
    },
    mostrarErro() {
      fichaAtiva = null
      const mensagem = inicio.createElement('p')
      mensagem.className = 'estado estado--erro'
      mensagem.setAttribute('role', 'alert')
      mensagem.textContent =
        'Não foi possível carregar as Demandas Territoriais Monitoradas. Tente novamente.'
      corpo.replaceChildren(mensagem)
    },
    mostrarDemandas(demandas) {
      fichaAtiva = null
      atualizarContagem(demandas.length)

      const lista = inicio.createElement('ul')
      lista.className = 'lista-demandas'
      for (const demanda of demandas) {
        lista.append(
          criarArtigoDemanda(
            inicio,
            demanda,
            contexto,
            referencia,
            aoPublicar,
            aoAbrir
          )
        )
      }
      corpo.replaceChildren(barra, lista)
    },
    mostrarFicha(
      demanda,
      {
        protocolo,
        referencia,
        aoVoltar,
        aoPublicar: aoPublicarNaFicha = null,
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
      fichaAtiva = criarFichaDaDemanda(inicio, {
        demanda,
        protocolo,
        referencia,
        contexto,
        aoVoltar,
        aoPublicar: aoPublicarNaFicha,
        aoEditarDemanda,
        aoEditarPosicao,
        aoRegistrarEncaminhamento,
        aoRegistrarDevolutiva,
        aoAnexarArquivo,
        aoConcluir,
        aoArquivar,
        aoReabrir
      })
      corpo.replaceChildren(fichaAtiva.elemento)
      fichaAtiva.focar()
    },
    atualizarLinhaDoTempo(encaminhamentos, referencia) {
      fichaAtiva?.atualizarLinhaDoTempo(encaminhamentos, referencia)
    },
    focarDemanda(protocolo) {
      const botao = [...corpo.querySelectorAll('button[data-protocolo]')].find(
        (elemento) => elemento.dataset.protocolo === protocolo
      )
      botao?.focus()
    }
  }
}
