const CAMPOS_PERMITIDOS = new Set(['tematicas'])

function textoSeguro(inicio, seletor, valor) {
  const elemento = inicio.createElement(seletor)
  elemento.textContent = valor
  return elemento
}

export function criarRegiaoDeBusca(
  inicio = document,
  {
    aoBuscarProtocolo = () => {},
    aoBuscarAssistida = () => {},
    aoAceitarSugestao = () => {},
    buscaAssistidaDisponivel = true
  } = {}
) {
  const elemento = inicio.createElement('section')
  elemento.className = 'busca'
  elemento.setAttribute('aria-label', 'Busca de Demandas')

  const titulo = textoSeguro(inicio, 'h2', 'Buscar Demandas')
  titulo.className = 'regiao__titulo'

  const formularioProtocolo = inicio.createElement('form')
  formularioProtocolo.className = 'busca__formulario'
  formularioProtocolo.setAttribute('aria-label', 'Buscar por Protocolo')
  const rotuloProtocolo = textoSeguro(inicio, 'label', 'Protocolo exato')
  rotuloProtocolo.className = 'campo__rotulo'
  rotuloProtocolo.htmlFor = 'busca-protocolo'
  const campoProtocolo = inicio.createElement('input')
  campoProtocolo.id = 'busca-protocolo'
  campoProtocolo.name = 'protocolo'
  campoProtocolo.type = 'search'
  campoProtocolo.autocomplete = 'off'
  campoProtocolo.placeholder = 'Ex.: CT-2026-0001'
  campoProtocolo.setAttribute('aria-describedby', 'busca-protocolo-ajuda')
  const ajudaProtocolo = textoSeguro(inicio, 'small', 'Digite o identificador completo da Demanda.')
  ajudaProtocolo.id = 'busca-protocolo-ajuda'
  const botaoProtocolo = textoSeguro(inicio, 'button', 'Buscar Protocolo')
  botaoProtocolo.type = 'submit'
  botaoProtocolo.className = 'botao botao--primario'
  formularioProtocolo.append(rotuloProtocolo, campoProtocolo, ajudaProtocolo, botaoProtocolo)

  const formularioAssistida = inicio.createElement('form')
  formularioAssistida.className = 'busca__formulario'
  formularioAssistida.setAttribute('aria-label', 'Busca Assistida')
  const rotuloAssistida = textoSeguro(inicio, 'label', 'Tema ou conceito do PGTA')
  rotuloAssistida.className = 'campo__rotulo'
  rotuloAssistida.htmlFor = 'busca-assistida'
  const campoAssistida = inicio.createElement('input')
  campoAssistida.id = 'busca-assistida'
  campoAssistida.name = 'termo'
  campoAssistida.type = 'search'
  campoAssistida.autocomplete = 'off'
  campoAssistida.placeholder = 'Ex.: transporte escolar'
  campoAssistida.setAttribute('aria-describedby', 'busca-assistida-ajuda')
  const ajudaAssistida = textoSeguro(
    inicio,
    'small',
    'Use apenas um tema ou termo do PGTA. Não digite relatos, nomes, contatos ou Protocolos.'
  )
  ajudaAssistida.id = 'busca-assistida-ajuda'
  const botaoAssistida = textoSeguro(inicio, 'button', 'Sugerir filtros')
  botaoAssistida.type = 'submit'
  botaoAssistida.className = 'botao'
  formularioAssistida.append(rotuloAssistida, campoAssistida, ajudaAssistida, botaoAssistida)

  const retorno = inicio.createElement('div')
  retorno.className = 'busca__retorno'
  retorno.setAttribute('aria-live', 'polite')
  retorno.setAttribute('aria-atomic', 'true')
  elemento.append(titulo, formularioProtocolo)
  if (buscaAssistidaDisponivel) elemento.append(formularioAssistida)
  elemento.append(retorno)

  formularioProtocolo.addEventListener('submit', (evento) => {
    evento.preventDefault()
    retorno.replaceChildren()
    aoBuscarProtocolo(campoProtocolo.value.trim())
  })

  formularioAssistida.addEventListener('submit', async (evento) => {
    evento.preventDefault()
    const termo = campoAssistida.value.trim()
    retorno.replaceChildren(textoSeguro(inicio, 'p', 'Consultando o vocabulário público…'))
    try {
      const resultado = await aoBuscarAssistida(termo)
      if (!resultado) return
      mostrarSugestao(resultado)
    } catch {
      retorno.replaceChildren(
        textoSeguro(inicio, 'p', 'Não foi possível preparar sugestões agora. Tente novamente.')
      )
    }
  })

  function mostrarSugestao(resultado) {
    const sugestoes = (Array.isArray(resultado?.sugestoes) ? resultado.sugestoes : [])
      .filter(({ campo, valor }) => CAMPOS_PERMITIDOS.has(campo) && typeof valor === 'string')
    const grupo = inicio.createElement('div')
    grupo.className = 'busca__sugestao'
    grupo.append(textoSeguro(inicio, 'p', `Sugestão consultiva para “${resultado?.termo ?? ''}”`))
    if (sugestoes.length === 0) {
      grupo.append(textoSeguro(inicio, 'p', 'Nenhum filtro equivalente foi encontrado no vocabulário público.'))
      retorno.replaceChildren(grupo)
      return
    }

    const lista = inicio.createElement('ul')
    for (const sugestao of sugestoes) {
      const item = textoSeguro(inicio, 'li', sugestao.valor)
      lista.append(item)
    }
    const acoes = inicio.createElement('div')
    acoes.className = 'busca__acoes'
    const aceitar = textoSeguro(inicio, 'button', 'Aplicar filtros sugeridos')
    aceitar.type = 'button'
    aceitar.className = 'botao botao--primario'
    aceitar.addEventListener('click', async () => {
      aceitar.disabled = true
      try {
        await aoAceitarSugestao(sugestoes)
      } finally {
        aceitar.disabled = false
      }
      retorno.replaceChildren()
    })
    const ignorar = textoSeguro(inicio, 'button', 'Ignorar')
    ignorar.type = 'button'
    ignorar.className = 'botao'
    ignorar.addEventListener('click', () => retorno.replaceChildren())
    acoes.append(aceitar, ignorar)
    grupo.append(lista, textoSeguro(inicio, 'small', 'Revise a sugestão antes de aplicá-la.'), acoes)
    retorno.replaceChildren(grupo)
  }

  return {
    elemento,
    mostrarResultadoProtocolo(protocolo, encontrado) {
      retorno.replaceChildren(
        textoSeguro(
          inicio,
          'p',
          encontrado
            ? `Protocolo ${protocolo} encontrado no recorte atual.`
            : `Protocolo ${protocolo} não encontrado entre as Demandas visíveis com os filtros atuais.`
        )
      )
    },
    mostrarTermoInvalido() {
      retorno.replaceChildren(textoSeguro(inicio, 'p', 'Digite um tema ou conceito para buscar.'))
    },
    limparRetorno() {
      retorno.replaceChildren()
    },
    mostrarAlertaPrivacidade() {
      retorno.replaceChildren(
        textoSeguro(inicio, 'p', 'O termo parece conter dado sensível. Revise e use somente um conceito público do PGTA.')
      )
    }
  }
}
