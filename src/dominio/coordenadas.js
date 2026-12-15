import { VISIBILIDADE_RESTRITA, visibilidadeDa } from './visibilidade.js'

export const FAIXAS_COORDENADAS = {
  latitude: { minimo: -90, maximo: 90 },
  longitude: { minimo: -180, maximo: 180 }
}

export function obterCoordenadas(demanda) {
  const latitude = demanda?.coordenadas?.latitude
  const longitude = demanda?.coordenadas?.longitude

  if (
    typeof latitude !== 'number' ||
    typeof longitude !== 'number' ||
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    return null
  }

  return { latitude, longitude }
}

function converterCoordenada(valor) {
  if (typeof valor === 'number') {
    return Number.isFinite(valor) ? valor : null
  }
  if (typeof valor === 'string' && valor.trim() !== '') {
    const numero = Number(valor)
    return Number.isFinite(numero) ? numero : null
  }
  return null
}

export function normalizarCoordenadasOpcionais(coordenadas) {
  if (coordenadas === null || coordenadas === undefined) return null
  if (typeof coordenadas !== 'object') {
    throw new Error(
      'Informe coordenadas geográficas válidas (latitude entre -90 e 90 e longitude entre -180 e 180).'
    )
  }

  const latitude = converterCoordenada(coordenadas.latitude)
  const longitude = converterCoordenada(coordenadas.longitude)
  const faixaLatitude = FAIXAS_COORDENADAS.latitude
  const faixaLongitude = FAIXAS_COORDENADAS.longitude

  if (
    latitude === null ||
    longitude === null ||
    latitude < faixaLatitude.minimo ||
    latitude > faixaLatitude.maximo ||
    longitude < faixaLongitude.minimo ||
    longitude > faixaLongitude.maximo ||
    (latitude === 0 && longitude === 0)
  ) {
    throw new Error(
      'Informe coordenadas geográficas válidas (latitude entre -90 e 90 e longitude entre -180 e 180).'
    )
  }

  return {
    latitude: Number(latitude.toFixed(5)),
    longitude: Number(longitude.toFixed(5))
  }
}

export function descreverCoordenadas(coordenadas) {
  const validas = obterCoordenadas({ coordenadas })
  if (!validas) return 'Sem posição'
  return `${validas.latitude.toFixed(5)}, ${validas.longitude.toFixed(5)}`
}

export function mesmasCoordenadas(primeiras, segundas) {
  const a = obterCoordenadas({ coordenadas: primeiras })
  const b = obterCoordenadas({ coordenadas: segundas })
  if (!a && !b) return true
  if (!a || !b) return false
  return a.latitude === b.latitude && a.longitude === b.longitude
}

export function coordenadasParaMapa(demanda) {
  const coordenadas = obterCoordenadas(demanda)
  if (!coordenadas) return null

  if (visibilidadeDa(demanda) !== VISIBILIDADE_RESTRITA) {
    return { ...coordenadas, aproximada: false }
  }

  return {
    latitude: Number(coordenadas.latitude.toFixed(2)),
    longitude: Number(coordenadas.longitude.toFixed(2)),
    aproximada: true
  }
}
