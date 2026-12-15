import { CATALOGO_TEMATICAS } from './consultivo.js'

/**
 * Vocabulário público de conceitos do PGTA usado pela Busca Assistida.
 * Somente este catálogo e o termo digitado compõem a solicitação da porta de
 * busca; relatos e Demandas permanecem no navegador.
 */
export const CATALOGO_PUBLICO_BUSCA = [
  {
    campo: 'tematicas',
    valor: 'Educação',
    termos: ['educação', 'escola', 'ensino', 'transporte escolar', 'ônibus escolar']
  },
  {
    campo: 'tematicas',
    valor: 'Saúde',
    termos: ['saúde', 'posto de saúde', 'atendimento', 'enfermagem']
  },
  {
    campo: 'tematicas',
    valor: 'Infraestrutura',
    termos: ['infraestrutura', 'estrada', 'caminho', 'drenagem', 'alagamento', 'acesso']
  },
  {
    campo: 'tematicas',
    valor: 'Meio Ambiente',
    termos: ['meio ambiente', 'restinga', 'espécies exóticas', 'conservação']
  },
  {
    campo: 'tematicas',
    valor: 'Território e Cultura',
    termos: ['território', 'cultura', 'língua', 'guarani', 'coleta tradicional']
  },
  {
    campo: 'tematicas',
    valor: 'Economia e Sustentabilidade',
    termos: ['economia', 'sustentabilidade', 'pesca', 'agricultura', 'renda', 'produção']
  },
  {
    campo: 'tematicas',
    valor: 'Fortalecimento das Mulheres',
    termos: ['mulheres', 'fortalecimento das mulheres']
  },
  {
    campo: 'tematicas',
    valor: 'Inclusão das Pessoas LGBTQIAPN+',
    termos: ['inclusão', 'lgbtqiapn']
  },
  { campo: 'tematicas', valor: 'Outros', termos: ['outro', 'outros', 'diversos'] }
]

function normalizar(texto) {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR')
    .trim()
}
const PALAVRAS_DE_LIGACAO = new Set(['a', 'ao', 'com', 'da', 'das', 'de', 'do', 'dos', 'e', 'na', 'no', 'para'])

function palavrasDo(texto) {
  return normalizar(texto)
    .split(/[^a-z0-9]+/)
    .filter((palavra) => palavra && !PALAVRAS_DE_LIGACAO.has(palavra))
}

/** Limita a consulta a palavras já presentes no vocabulário público. */
export function termoPertenceAoCatalogoPublico(termo, catalogo = CATALOGO_PUBLICO_BUSCA) {
  const palavras = palavrasDo(typeof termo === 'string' ? termo : '')
  if (palavras.length === 0) return false

  const permitidas = new Set(
    catalogo.flatMap(({ valor, termos = [] }) => [valor, ...termos])
      .flatMap((conceito) => normalizar(conceito).split(/[^a-z0-9]+/))
      .filter(Boolean)
  )
  return palavras.every((palavra) => permitidas.has(palavra))
}

/** Cria o único conteúdo permitido para a porta de Busca Assistida. */
export function criarConsultaBuscaAssistida(termo) {
  const texto = typeof termo === 'string' ? termo.trim() : ''
  return {
    termo: texto,
    catalogo: CATALOGO_PUBLICO_BUSCA.map(({ campo, valor, termos }) => ({
      campo,
      valor,
      termos: [...termos]
    }))
  }
}

/** Sugestão determinística para a porta fictícia e para uso sem IA externa. */
export function sugerirFiltrosDoCatalogo(termo, catalogo = CATALOGO_PUBLICO_BUSCA) {
  const palavrasBuscadas = palavrasDo(typeof termo === 'string' ? termo : '')
  if (palavrasBuscadas.length === 0) return []

  return catalogo
    .filter(({ campo, valor, termos = [] }) =>
      campo === 'tematicas' &&
      CATALOGO_TEMATICAS.includes(valor) &&
      palavrasBuscadas.some((palavra) =>
        [valor, ...termos].some((conceito) => palavrasDo(conceito).includes(palavra))
      )
    )
    .map(({ campo, valor }) => ({ campo, valor }))
    .filter(
      (sugestao, indice, todas) =>
        todas.findIndex(
          (outra) => outra.campo === sugestao.campo && outra.valor === sugestao.valor
        ) === indice
    )
}
