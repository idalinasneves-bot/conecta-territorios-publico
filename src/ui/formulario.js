export function criarCampoDeFormulario(inicio, rotulo, controle) {
  const campo = inicio.createElement('label')
  campo.className = 'campo'

  const texto = inicio.createElement('span')
  texto.className = 'campo__rotulo'
  texto.textContent = rotulo

  campo.append(texto, controle)
  return campo
}

export function criarMensagemDeErro(inicio, classe) {
  const erro = inicio.createElement('p')
  erro.className = classe
  erro.setAttribute('role', 'alert')
  erro.hidden = true
  return erro
}

export function conectarEnvioDeFormulario(
  formulario,
  { erro, botaoEnviar, lerDados, validar, enviar, mensagemDaFalha }
) {
  formulario.addEventListener('submit', async (evento) => {
    evento.preventDefault()

    const dados = lerDados()
    const problema = validar(dados)
    if (problema) {
      erro.textContent = problema.mensagem
      erro.hidden = false
      problema.campo?.focus()
      return
    }

    erro.hidden = true
    botaoEnviar.disabled = true

    try {
      await enviar(dados)
    } catch (falha) {
      erro.textContent = mensagemDaFalha(falha)
      erro.hidden = false
      botaoEnviar.disabled = false
    }
  })
}
