import { criarPortaFake } from './dados/fake.js'
import { montarPainel } from './painel.js'

const raizDoPainel = document.getElementById('painel')
const parametros = new URLSearchParams(window.location.search)
const contexto = {}

if (parametros.get('perfil')) {
  contexto.perfil = parametros.get('perfil')
}
if (parametros.get('comunidade')) {
  contexto.comunidade = parametros.get('comunidade')
}

montarPainel(raizDoPainel, criarPortaFake(), contexto).catch((erro) => {
  console.error('Falha ao montar o painel', erro)
})
