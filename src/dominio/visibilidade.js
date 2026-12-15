import { calcularSituacao } from './situacao.js'

/**
 * Visibilidade da Demanda — condição que define se uma Demanda Territorial
 * Monitorada é Pública ou Restrita à Comunidade. Restrita é o padrão: a
 * ausência de uma decisão explícita nunca publica o relato.
 */
export const VISIBILIDADE_RESTRITA = 'Restrita à Comunidade'
export const VISIBILIDADE_PUBLICA = 'Pública'

export const VISIBILIDADES = [VISIBILIDADE_RESTRITA, VISIBILIDADE_PUBLICA]

export const PERFIL_MODERADOR = 'moderador'
export const PERFIL_REGISTRADOR = 'registrador'
export const PERFIL_VISITANTE = 'visitante'

/**
 * Perfis com vínculo comunitário: enxergam as Demandas da própria Comunidade,
 * Públicas ou Restritas. O Visitante enxerga apenas as Públicas.
 */
export const PERFIS_DA_COMUNIDADE = [PERFIL_MODERADOR, PERFIL_REGISTRADOR]

export function visibilidadeDa(demanda) {
  return VISIBILIDADES.includes(demanda?.visibilidade)
    ? demanda.visibilidade
    : VISIBILIDADE_RESTRITA
}

function perfilDe(contexto = {}) {
  return contexto?.perfil ?? PERFIL_MODERADOR
}

function escopoIncluiComunidade(demanda, comunidade) {
  return (demanda?.escopo?.comunidades ?? []).includes(comunidade)
}

function pertenceAComunidadeDeOrigem(demanda, comunidade) {
  if (typeof demanda?.comunidade === 'string' && demanda.comunidade.trim() !== '') {
    return demanda.comunidade === comunidade
  }
  return escopoIncluiComunidade(demanda, comunidade)
}

function abrangeAComunidade(demanda, comunidade) {
  if (demanda?.comunidade === comunidade) return true
  return escopoIncluiComunidade(demanda, comunidade)
}

/**
 * Decisão P4 (issue #7): o Moderador Comunitário vê somente a própria
 * Comunidade; Demandas Públicas de outras Comunidades ficam para o Visitante,
 * e Demandas Restritas à Comunidade permanecem exclusivas da Comunidade que as
 * registrou (mesmo quando o Escopo Territorial cita mais de uma Comunidade).
 * Sem vínculo comunitário informado, o painel opera na visão do Território.
 */
export function podeVerDemanda(demanda, contexto = {}) {
  const perfil = perfilDe(contexto)
  const visibilidade = visibilidadeDa(demanda)

  if (perfil === PERFIL_VISITANTE) {
    return visibilidade === VISIBILIDADE_PUBLICA
  }

  if (!PERFIS_DA_COMUNIDADE.includes(perfil)) return false
  if (!contexto?.comunidade) return true

  if (visibilidade === VISIBILIDADE_RESTRITA) {
    return pertenceAComunidadeDeOrigem(demanda, contexto.comunidade)
  }

  return abrangeAComunidade(demanda, contexto.comunidade)
}

export function filtrarPorVisibilidade(demandas, contexto = {}) {
  return demandas.filter((demanda) => podeVerDemanda(demanda, contexto))
}

export function podeAlterarVisibilidade(demanda, contexto = {}) {
  if (perfilDe(contexto) !== PERFIL_MODERADOR) return false
  if (visibilidadeDa(demanda) !== VISIBILIDADE_RESTRITA) return false
  if (!contexto?.comunidade) return true
  return pertenceAComunidadeDeOrigem(demanda, contexto.comunidade)
}

/**
 * A conclusão confirma o atendimento perante a Comunidade. Só o Moderador
 * Comunitário pode concluir, apenas quando todos os Encaminhamentos foram
 * atendidos e, havendo vínculo comunitário, quando a Demanda é da própria
 * Comunidade de origem.
 */
export function podeConcluirDemanda(demanda, contexto = {}) {
  if (perfilDe(contexto) !== PERFIL_MODERADOR) return false
  if (calcularSituacao(demanda) !== 'Com Devolutiva') return false
  if (!contexto?.comunidade) return true
  return pertenceAComunidadeDeOrigem(demanda, contexto.comunidade)
}
