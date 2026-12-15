/**
 * Varredura local de dados pessoais ou de saúde identificáveis.
 *
 * Roda 100% no navegador, antes de qualquer consulta a uma IA externa, e é
 * apenas uma heurística de apoio: não substitui a revisão humana nem garante
 * anonimização. Quando o alerta for um falso positivo, o Moderador Comunitário
 * precisa declarar isso expressamente para liberar a consulta.
 */
const PADROES = [
  { tipo: 'CPF', expressao: /\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/ },
  { tipo: 'E-mail', expressao: /\b[\w.+-]+@[\w-]+\.[\w.-]{2,}\b/ },
  {
    tipo: 'Telefone',
    expressao: /(?:\+55\s?)?(?:\(\d{2}\)\s?|\d{2}\s?)\d{4,5}[-\s]\d{4}\b/
  }
]

/**
 * CPF e telefone digitados sem máscara são o caso mais comum no relato. A
 * checagem por dígitos verificadores evita bloquear números que apenas se
 * parecem com CPF; quando o texto nomeia o dado ("CPF", "telefone"), o alerta
 * vale mesmo que o número não seja válido.
 */
const DDD_VALIDOS = new Set([
  11, 12, 13, 14, 15, 16, 17, 18, 19,
  21, 22, 24,
  27, 28,
  31, 32, 33, 34, 35, 36, 37, 38,
  41, 42, 43, 44, 45, 46, 47, 48, 49,
  51, 53, 54, 55,
  61, 62, 63, 64, 65, 66, 67, 68, 69,
  71, 73, 74, 75, 77, 79,
  81, 82, 83, 84, 85, 86, 87, 88, 89,
  91, 92, 93, 94, 95, 96, 97, 98, 99
])

const CONTEXTO_CPF = /(?:cpf|documento|identidade)[^0-9]{0,12}$/i
const CONTEXTO_TELEFONE = /(?:telefone|tel|fone|celular|whatsapp)[^0-9]{0,12}$/i

function cpfValido(digitos) {
  if (!/^\d{11}$/.test(digitos)) return false
  if (/^(\d)\1{10}$/.test(digitos)) return false

  const digitoVerificador = (ate) => {
    let soma = 0
    for (let indice = 0; indice < ate; indice += 1) {
      soma += Number(digitos[indice]) * (ate + 1 - indice)
    }
    const resto = (soma * 10) % 11
    return resto === 10 ? 0 : resto
  }

  return (
    digitoVerificador(9) === Number(digitos[9]) &&
    digitoVerificador(10) === Number(digitos[10])
  )
}

function telefoneValido(digitos) {
  if (!/^\d{10,11}$/.test(digitos)) return false
  if (!DDD_VALIDOS.has(Number(digitos.slice(0, 2)))) return false

  const nonoDigito = digitos.length === 11 ? digitos[2] : null
  if (nonoDigito) return nonoDigito === '9'
  return '2345'.includes(digitos[2])
}

const TERMOS_DE_SAUDE = [
  'diagnóstico',
  'diagnostico',
  'prontuário',
  'prontuario',
  'laudo médico',
  'laudo medico',
  'medicação',
  'medicacao',
  'receita médica',
  'receita medica',
  'saúde mental',
  'saude mental',
  'hiv',
  'diabetes',
  'depressão',
  'depressao'
]

export function varrerDadosSensiveis(texto) {
  const conteudo = typeof texto === 'string' ? texto : ''
  if (conteudo.trim() === '') return []

  const achados = []

  for (const padrao of PADROES) {
    const expressao = new RegExp(padrao.expressao.source, 'gi')
    for (const encontrado of conteudo.match(expressao) ?? []) {
      achados.push({ tipo: padrao.tipo, trecho: encontrado })
    }
  }

  for (const encontrado of conteudo.matchAll(/\b\d{10,11}\b/g)) {
    const digitos = encontrado[0]
    const anterior = conteudo.slice(Math.max(0, encontrado.index - 24), encontrado.index)

    if (CONTEXTO_CPF.test(anterior) || cpfValido(digitos)) {
      achados.push({ tipo: 'CPF', trecho: digitos })
    } else if (CONTEXTO_TELEFONE.test(anterior) || telefoneValido(digitos)) {
      achados.push({ tipo: 'Telefone', trecho: digitos })
    }
  }

  const minusculo = conteudo.toLowerCase()
  for (const termo of TERMOS_DE_SAUDE) {
    if (minusculo.includes(termo)) {
      achados.push({ tipo: 'Termo de saúde', trecho: termo })
    }
  }

  const unicos = new Map()
  for (const achado of achados) {
    unicos.set(`${achado.tipo}:${achado.trecho.toLowerCase()}`, achado)
  }
  return [...unicos.values()]
}

export function temDadoSensivel(texto) {
  return varrerDadosSensiveis(texto).length > 0
}
