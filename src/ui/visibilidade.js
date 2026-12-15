import { podeAlterarVisibilidade } from '../dominio/visibilidade.js'
import {
  conectarEnvioDeFormulario,
  criarCampoDeFormulario,
  criarMensagemDeErro
} from './formulario.js'

/**
 * Selo e controles da Visibilidade da Demanda, compartilhados entre os cartões
 * da lista e a Ficha da Demanda.
 */
export function criarSeloVisibilidade(inicio, visibilidade) {
  const selo = inicio.createElement('span')
  selo.className = 'badge badge--visibilidade'
  selo.dataset.visibilidade = visibilidade
  selo.textContent = visibilidade
  return selo
}

function criarFormularioDePublicacao(inicio, demanda, aoPublicar) {
  const protocolo = demanda.protocolo

  const formulario = inicio.createElement('form')
  formulario.className = 'confirmacao-visibilidade'
  formulario.id = `confirmar-publicacao-${protocolo}`
  formulario.hidden = true
  formulario.setAttribute('aria-label', `Confirmar publicação da Demanda ${protocolo}`)

  const aviso = inicio.createElement('p')
  aviso.className = 'confirmacao-visibilidade__aviso'
  aviso.textContent = `Publicar a Demanda ${protocolo} deixa o relato visível fora da Comunidade.`

  const motivo = inicio.createElement('textarea')
  motivo.name = 'motivo'
  motivo.rows = 3
  motivo.setAttribute('aria-required', 'true')
  const campo = criarCampoDeFormulario(inicio, 'Motivo da publicação (obrigatório)', motivo)

  const erro = criarMensagemDeErro(inicio, 'confirmacao-visibilidade__erro')

  const confirmar = inicio.createElement('button')
  confirmar.type = 'submit'
  confirmar.className = 'botao botao--primario'
  confirmar.textContent = 'Confirmar publicação'

  const cancelar = inicio.createElement('button')
  cancelar.type = 'button'
  cancelar.className = 'botao'
  cancelar.textContent = 'Cancelar'

  const acoes = inicio.createElement('div')
  acoes.className = 'confirmacao-visibilidade__acoes'
  acoes.append(confirmar, cancelar)

  formulario.append(aviso, campo, erro, acoes)

  conectarEnvioDeFormulario(formulario, {
    erro,
    botaoEnviar: confirmar,
    lerDados: () => ({ motivo: motivo.value.trim() }),
    validar(dados) {
      return dados.motivo
        ? null
        : { mensagem: 'Informe o motivo para publicar a Demanda.', campo: motivo }
    },
    enviar: ({ motivo: textoDoMotivo }) => aoPublicar(protocolo, textoDoMotivo),
    mensagemDaFalha(falha) {
      console.error(`Falha ao publicar a Demanda ${protocolo}`, falha)
      return 'Não foi possível publicar a Demanda. Tente novamente.'
    }
  })

  return {
    formulario,
    abrir() {
      formulario.hidden = false
      motivo.focus()
    },
    fechar() {
      formulario.hidden = true
      motivo.value = ''
      erro.hidden = true
      erro.textContent = ''
      confirmar.disabled = false
    }
  }
}

export function criarControlesDeVisibilidade(inicio, demanda, contexto, aoPublicar) {
  if (!aoPublicar || !podeAlterarVisibilidade(demanda, contexto)) return null

  const abrir = inicio.createElement('button')
  abrir.type = 'button'
  abrir.className = 'botao demanda__acao'
  abrir.setAttribute('aria-expanded', 'false')
  abrir.setAttribute('aria-controls', `confirmar-publicacao-${demanda.protocolo}`)
  abrir.textContent = 'Tornar pública'

  const publicacao = criarFormularioDePublicacao(inicio, demanda, aoPublicar)

  abrir.addEventListener('click', () => {
    const expandido = abrir.getAttribute('aria-expanded') === 'true'
    abrir.setAttribute('aria-expanded', String(!expandido))
    if (expandido) publicacao.fechar()
    else publicacao.abrir()
  })

  publicacao.formulario
    .querySelector('button[type="button"]')
    .addEventListener('click', () => {
      publicacao.fechar()
      abrir.setAttribute('aria-expanded', 'false')
      abrir.focus()
    })

  return { abrir, publicacao }
}
