import { coordenadasParaMapa } from '../dominio/coordenadas.js'

const SVG_NS = 'http://www.w3.org/2000/svg'
const PROPORCAO_MAPA = 4 / 3

/**
 * Quadro geográfico público da Terra Indígena Piaçaguera (divisa Peruíbe/Itanhaém,
 * eixo da Rodovia Padre Manoel da Nóbrega SP-055 km 339, Glebas A e B, restinga e
 * cursos d'água principais — Decreto de Homologação de 29/04/2016, SIRGAS 2000).
 */
export const QUADRO_TI_PIACAGUERA = {
  latMin: -24.277,
  latMax: -24.225,
  lonMin: -46.96,
  lonMax: -46.9
}

const CAMADAS_MAPA = [
  {
    id: 'hibrido',
    rotulo: 'Satélite + nomes',
    ariaLabel: 'Camada Google Satélite com nomes de referência',
    lyrs: 'y'
  },
  {
    id: 'satelite',
    rotulo: 'Satélite',
    ariaLabel: 'Camada Google Satélite sem rótulos',
    lyrs: 's'
  },
  {
    id: 'esquematico',
    rotulo: 'Esquemático',
    ariaLabel: 'Camada esquemática leve sem imagens de satélite',
    lyrs: null
  }
]

function limitarLatitudeMercator(latitude) {
  return Math.max(-85.05112878, Math.min(85.05112878, latitude))
}

export function longitudeParaMercatorU(longitude) {
  return (longitude + 180) / 360
}

export function latitudeParaMercatorV(latitude) {
  const latRad = (limitarLatitudeMercator(latitude) * Math.PI) / 180
  return (1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2
}

export function mercatorUParaLongitude(u) {
  return u * 360 - 180
}

export function mercatorVParaLatitude(v) {
  const n = Math.PI - 2 * Math.PI * v
  return (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)))
}

function pontoPertoDePiacaguera({ latitude, longitude }) {
  return (
    latitude >= -24.36 &&
    latitude <= -24.16 &&
    longitude >= -47.06 &&
    longitude <= -46.82
  )
}

function calcularJanelaMercator(pontos, nivelZoomExtra = 0) {
  const usarBasePiacaguera =
    pontos.length === 0 ||
    pontos.some((ponto) => pontoPertoDePiacaguera(ponto.coordenadas))

  let latMin = usarBasePiacaguera ? QUADRO_TI_PIACAGUERA.latMin : Infinity
  let latMax = usarBasePiacaguera ? QUADRO_TI_PIACAGUERA.latMax : -Infinity
  let lonMin = usarBasePiacaguera ? QUADRO_TI_PIACAGUERA.lonMin : Infinity
  let lonMax = usarBasePiacaguera ? QUADRO_TI_PIACAGUERA.lonMax : -Infinity

  for (const { coordenadas } of pontos) {
    if (coordenadas.latitude < latMin) latMin = coordenadas.latitude
    if (coordenadas.latitude > latMax) latMax = coordenadas.latitude
    if (coordenadas.longitude < lonMin) lonMin = coordenadas.longitude
    if (coordenadas.longitude > lonMax) lonMax = coordenadas.longitude
  }

  const u0 = longitudeParaMercatorU(lonMin)
  const u1 = longitudeParaMercatorU(lonMax)
  const v0 = latitudeParaMercatorV(latMax)
  const v1 = latitudeParaMercatorV(latMin)

  const centroU = (u0 + u1) / 2
  const centroV = (v0 + v1) / 2

  const pisoMercator = 0.02 / 360
  let larguraU = Math.max((u1 - u0) * 1.22, pisoMercator)
  let alturaV = Math.max((v1 - v0) * 1.28, pisoMercator / PROPORCAO_MAPA)

  if (larguraU / alturaV < PROPORCAO_MAPA) {
    larguraU = alturaV * PROPORCAO_MAPA
  } else {
    alturaV = larguraU / PROPORCAO_MAPA
  }

  const escalaZoom = Math.pow(0.72, nivelZoomExtra)
  larguraU *= escalaZoom
  alturaV *= escalaZoom

  const zoomCalculado = Math.round(Math.log2(3.2 / larguraU))
  const zoom = Math.max(4, Math.min(18, zoomCalculado))

  return {
    uMin: centroU - larguraU / 2,
    uMax: centroU + larguraU / 2,
    vMin: centroV - alturaV / 2,
    vMax: centroV + alturaV / 2,
    larguraU,
    alturaV,
    zoom
  }
}

function projetarCoordenadaNaJanela(coordenadas, janela) {
  const u = longitudeParaMercatorU(coordenadas.longitude)
  const v = latitudeParaMercatorV(coordenadas.latitude)
  return {
    x: ((u - janela.uMin) / janela.larguraU) * 100,
    y: ((v - janela.vMin) / janela.alturaV) * 100
  }
}

function criarGrade(inicio) {
  const grade = inicio.createElementNS(SVG_NS, 'svg')
  grade.setAttribute('class', 'mapa__grade')
  grade.setAttribute('viewBox', '0 0 100 75')
  grade.setAttribute('preserveAspectRatio', 'none')
  grade.setAttribute('aria-hidden', 'true')

  for (const x of [20, 40, 60, 80]) {
    const linha = inicio.createElementNS(SVG_NS, 'line')
    linha.setAttribute('x1', String(x))
    linha.setAttribute('x2', String(x))
    linha.setAttribute('y1', '0')
    linha.setAttribute('y2', '75')
    grade.append(linha)
  }
  for (const y of [15, 30, 45, 60]) {
    const linha = inicio.createElementNS(SVG_NS, 'line')
    linha.setAttribute('x1', '0')
    linha.setAttribute('x2', '100')
    linha.setAttribute('y1', String(y))
    linha.setAttribute('y2', String(y))
    grade.append(linha)
  }

  return grade
}

function urlBlocoGoogleSatelite(lyrs, z, x, y) {
  const servidor = Math.abs(x + y) % 4
  return `https://mt${servidor}.google.com/vt/lyrs=${lyrs}&hl=pt-BR&x=${x}&y=${y}&z=${z}`
}

export function criarRegiaoDeMapa(
  inicio = document,
  { aoAbrir = () => {}, aoSelecionarCoordenadas = null } = {}
) {
  let camadaAtiva = 'hibrido'
  let nivelZoomExtra = 0
  let ultimasDemandas = []
  let janelaAtual = calcularJanelaMercator([], 0)
  let selecionandoNoMapa = false
  let rascunhoCoordenadas = null
  let callbackSelecaoTemporario = null

  const elemento = inicio.createElement('section')
  elemento.className = 'mapa'
  elemento.setAttribute('aria-label', 'Mapa das Demandas')

  const cabecalho = inicio.createElement('div')
  cabecalho.className = 'mapa__cabecalho'

  const titulo = inicio.createElement('h2')
  titulo.className = 'mapa__titulo'
  titulo.textContent = 'Mapa territorial — TI Piaçaguera'

  const controles = inicio.createElement('div')
  controles.className = 'mapa__controles'
  controles.setAttribute('role', 'group')
  controles.setAttribute('aria-label', ' Visualização do mapa territorial')

  const botoesCamada = new Map()
  for (const camada of CAMADAS_MAPA) {
    const botao = inicio.createElement('button')
    botao.type = 'button'
    botao.className = 'mapa__controle'
    botao.dataset.camada = camada.id
    botao.setAttribute('aria-label', camada.ariaLabel)
    botao.setAttribute('aria-pressed', String(camada.id === camadaAtiva))
    botao.textContent = camada.rotulo
    botao.addEventListener('click', () => {
      camadaAtiva = camada.id
      atualizarEstadoBotoesCamada()
      renderizarCena()
    })
    botoesCamada.set(camada.id, botao)
    controles.append(botao)
  }

  const aproximar = inicio.createElement('button')
  aproximar.type = 'button'
  aproximar.className = 'mapa__controle mapa__controle--zoom'
  aproximar.setAttribute('aria-label', 'Aproximar visualização do mapa')
  aproximar.textContent = '+'
  aproximar.addEventListener('click', () => {
    nivelZoomExtra = Math.min(4, nivelZoomExtra + 1)
    renderizarCena()
  })

  const afastar = inicio.createElement('button')
  afastar.type = 'button'
  afastar.className = 'mapa__controle mapa__controle--zoom'
  afastar.setAttribute('aria-label', 'Afastar visualização do mapa')
  afastar.textContent = '−'
  afastar.addEventListener('click', () => {
    nivelZoomExtra = Math.max(-2, nivelZoomExtra - 1)
    renderizarCena()
  })

  const reenquadrar = inicio.createElement('button')
  reenquadrar.type = 'button'
  reenquadrar.className = 'mapa__controle'
  reenquadrar.setAttribute('aria-label', 'Enquadrar Terra Indígena Piaçaguera')
  reenquadrar.textContent = 'Enquadrar'
  reenquadrar.addEventListener('click', () => {
    nivelZoomExtra = 0
    renderizarCena()
  })

  controles.append(aproximar, afastar, reenquadrar)
  cabecalho.append(titulo, controles)

  const nota = inicio.createElement('p')
  nota.className = 'mapa__nota'
  nota.textContent =
    'Vista em Google Satélite centrada na Terra Indígena Piaçaguera (Peruíbe/Itanhaém, SP-055). Pontos indicam referências coletivas; Demandas restritas aparecem com posição aproximada.'

  const avisoSelecao = inicio.createElement('p')
  avisoSelecao.className = 'mapa__aviso-selecao'
  avisoSelecao.setAttribute('role', 'status')
  avisoSelecao.hidden = true

  const area = inicio.createElement('div')
  area.className = 'mapa__area'
  area.dataset.camada = camadaAtiva
  area.setAttribute('role', 'group')
  area.setAttribute('aria-label', 'Pontos das Demandas no mapa territorial em satélite')

  const camadaSatelite = inicio.createElement('div')
  camadaSatelite.className = 'mapa__satelite'
  camadaSatelite.setAttribute('aria-hidden', 'true')

  const grade = criarGrade(inicio)

  const marcadores = inicio.createElement('div')
  marcadores.className = 'mapa__marcadores'

  const atribuicao = inicio.createElement('span')
  atribuicao.className = 'mapa__atribuicao'
  atribuicao.setAttribute('aria-hidden', 'true')
  atribuicao.textContent = 'Imagens © Google Satélite · SIRGAS 2000 / TI Piaçaguera'

  area.append(camadaSatelite, grade, marcadores, atribuicao)

  area.addEventListener('click', (evento) => {
    if (!selecionandoNoMapa) return
    if (evento.target.closest('button.mapa__ponto')) return

    const retangulo = area.getBoundingClientRect()
    const proporcaoX =
      retangulo.width > 0
        ? Math.max(0, Math.min(1, (evento.clientX - retangulo.left) / retangulo.width))
        : 0.5
    const proporcaoY =
      retangulo.height > 0
        ? Math.max(0, Math.min(1, (evento.clientY - retangulo.top) / retangulo.height))
        : 0.5

    const u = janelaAtual.uMin + proporcaoX * janelaAtual.larguraU
    const v = janelaAtual.vMin + proporcaoY * janelaAtual.alturaV
    const coordenadasClicadas = {
      latitude: Number(mercatorVParaLatitude(v).toFixed(5)),
      longitude: Number(mercatorUParaLongitude(u).toFixed(5))
    }

    rascunhoCoordenadas = coordenadasClicadas
    renderizarCena()
    callbackSelecaoTemporario?.(coordenadasClicadas)
    aoSelecionarCoordenadas?.(coordenadasClicadas)
  })

  const rodape = inicio.createElement('p')
  rodape.className = 'mapa__rodape'
  const linkExterno = inicio.createElement('a')
  linkExterno.className = 'mapa__link-externo'
  linkExterno.href =
    'https://www.google.com/maps/@-24.2485,-46.925,6500m/data=!3m1!1e3'
  linkExterno.target = '_blank'
  linkExterno.rel = 'noopener noreferrer'
  linkExterno.textContent = 'Abrir região da TI Piaçaguera no Google Maps (Satélite)'
  rodape.append(linkExterno)

  const vazio = inicio.createElement('p')
  vazio.className = 'mapa__vazio'
  vazio.textContent = 'Nenhuma Demanda com posição conhecida neste recorte.'
  vazio.setAttribute('role', 'status')
  vazio.hidden = true

  const estado = inicio.createElement('p')
  estado.className = 'mapa__estado'
  estado.setAttribute('role', 'status')
  estado.textContent = 'Carregando Demandas…'

  elemento.append(cabecalho, nota, avisoSelecao, area, rodape, estado, vazio)

  function atualizarEstadoBotoesCamada() {
    area.dataset.camada = camadaAtiva
    for (const [id, botao] of botoesCamada.entries()) {
      botao.setAttribute('aria-pressed', String(id === camadaAtiva))
    }
  }

  function renderizarBlocosSatelite(janela) {
    camadaSatelite.replaceChildren()
    const definicaoCamada = CAMADAS_MAPA.find((item) => item.id === camadaAtiva)
    if (!definicaoCamada?.lyrs) {
      atribuicao.textContent = 'Modo esquemático leve · TI Piaçaguera'
      return
    }

    atribuicao.textContent = 'Imagens © Google Satélite · TI Piaçaguera (SP-055)'
    const n = Math.pow(2, janela.zoom)
    const x0 = janela.uMin * n
    const x1 = janela.uMax * n
    const y0 = janela.vMin * n
    const y1 = janela.vMax * n
    const dX = x1 - x0
    const dY = y1 - y0

    const txInicio = Math.floor(x0)
    const txFim = Math.floor(x1)
    const tyInicio = Math.floor(y0)
    const tyFim = Math.floor(y1)

    let totalBlocos = 0
    let falhasBlocos = 0

    for (let ty = tyInicio; ty <= tyFim; ty += 1) {
      if (ty < 0 || ty >= n) continue
      for (let tx = txInicio; tx <= txFim; tx += 1) {
        const txNormalizado = ((tx % n) + n) % n
        totalBlocos += 1

        const img = inicio.createElement('img')
        img.className = 'mapa__bloco-satelite'
        img.alt = ''
        img.decoding = 'async'
        img.referrerPolicy = 'no-referrer'
        img.src = urlBlocoGoogleSatelite(
          definicaoCamada.lyrs,
          janela.zoom,
          txNormalizado,
          ty
        )
        img.style.left = `${((tx - x0) / dX) * 100}%`
        img.style.top = `${((ty - y0) / dY) * 100}%`
        img.style.width = `${(1 / dX) * 100 + 0.15}%`
        img.style.height = `${(1 / dY) * 100 + 0.15}%`
        img.addEventListener('error', () => {
          img.hidden = true
          falhasBlocos += 1
          if (
            falhasBlocos >= totalBlocos &&
            totalBlocos > 0 &&
            camadaAtiva !== 'esquematico'
          ) {
            camadaAtiva = 'esquematico'
            atualizarEstadoBotoesCamada()
            atribuicao.textContent = 'Sem conexão com satélite · Grade esquemática ativa'
          }
        })
        camadaSatelite.append(img)
      }
    }
  }

  function extrairPontosValidos(demandas) {
    return (demandas ?? []).flatMap((demanda) => {
      const coordenadas = coordenadasParaMapa(demanda)
      return coordenadas ? [{ demanda, coordenadas }] : []
    })
  }

  function renderizarCena() {
    const pontos = extrairPontosValidos(ultimasDemandas)
    const pontosParaEnquadrar = rascunhoCoordenadas
      ? [...pontos, { demanda: null, coordenadas: rascunhoCoordenadas }]
      : pontos

    janelaAtual = calcularJanelaMercator(pontosParaEnquadrar, nivelZoomExtra)
    renderizarBlocosSatelite(janelaAtual)
    marcadores.replaceChildren()

    pontos.forEach(({ demanda, coordenadas }, indice) => {
      const { x, y } = projetarCoordenadaNaJanela(coordenadas, janelaAtual)
      const marcador = inicio.createElement('button')
      marcador.type = 'button'
      marcador.className = coordenadas.aproximada
        ? 'mapa__ponto mapa__ponto--aproximado'
        : 'mapa__ponto'
      marcador.dataset.protocolo = demanda.protocolo
      marcador.setAttribute(
        'aria-label',
        `Abrir Demanda ${demanda.protocolo} no mapa${coordenadas.aproximada ? ', localização aproximada' : ''}`
      )
      marcador.style.left = `${x}%`
      marcador.style.top = `${y}%`
      const identificador = inicio.createElement('span')
      identificador.setAttribute('aria-hidden', 'true')
      identificador.textContent =
        demanda.protocolo.split('-').at(-1) || String(indice + 1)
      marcador.append(identificador)
      marcador.addEventListener('click', () => aoAbrir(demanda.protocolo))
      marcadores.append(marcador)
    })

    if (rascunhoCoordenadas) {
      const { x, y } = projetarCoordenadaNaJanela(rascunhoCoordenadas, janelaAtual)
      const pinoNovo = inicio.createElement('span')
      pinoNovo.className = 'mapa__ponto mapa__ponto--novo'
      pinoNovo.dataset.rascunho = 'true'
      pinoNovo.setAttribute('role', 'img')
      pinoNovo.setAttribute(
        'aria-label',
        `Posição selecionada para a nova Demanda (${rascunhoCoordenadas.latitude.toFixed(4)}, ${rascunhoCoordenadas.longitude.toFixed(4)})`
      )
      pinoNovo.style.left = `${x}%`
      pinoNovo.style.top = `${y}%`
      pinoNovo.textContent = 'Nova'
      marcadores.append(pinoNovo)
    }
  }

  return {
    elemento,
    definirModoSelecao(ativo, { aoEscolher = null, coordenadas = undefined } = {}) {
      selecionandoNoMapa = Boolean(ativo)
      callbackSelecaoTemporario = selecionandoNoMapa ? aoEscolher : null
      if (coordenadas !== undefined) {
        rascunhoCoordenadas = coordenadas
      }
      if (!selecionandoNoMapa && coordenadas === null) {
        rascunhoCoordenadas = null
      }
      area.classList.toggle('mapa__area--selecionando', selecionandoNoMapa)
      avisoSelecao.hidden = !selecionandoNoMapa
      avisoSelecao.textContent = selecionandoNoMapa
        ? 'Clique em um ponto coletivo de referência no mapa satélite (estrada, escola, posto, rio ou área comunitária) para preencher a posição da nova Demanda, ou informe Latitude e Longitude nos campos do formulário.'
        : ''
      renderizarCena()
    },
    atualizarRascunho(coordenadas) {
      rascunhoCoordenadas = coordenadas
      renderizarCena()
    },
    mostrarCarregando() {
      ultimasDemandas = []
      marcadores.replaceChildren()
      vazio.hidden = true
      vazio.textContent = ''
      estado.hidden = false
      estado.setAttribute('role', 'status')
      estado.textContent = 'Carregando Demandas…'
    },
    mostrarErro() {
      ultimasDemandas = []
      marcadores.replaceChildren()
      camadaSatelite.replaceChildren()
      vazio.hidden = true
      vazio.textContent = ''
      estado.hidden = false
      estado.setAttribute('role', 'alert')
      estado.textContent = 'Não foi possível carregar o mapa. Tente novamente.'
    },
    mostrarDemandas(demandas) {
      ultimasDemandas = Array.isArray(demandas) ? demandas : []
      const pontos = extrairPontosValidos(ultimasDemandas)
      estado.hidden = true
      estado.textContent = ''
      vazio.hidden = pontos.length > 0
      vazio.textContent =
        pontos.length > 0
          ? ''
          : 'Nenhuma Demanda com posição conhecida neste recorte.'
      renderizarCena()
    }
  }
}
