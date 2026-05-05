import { useState } from 'react'
import logo from './assets/logo.jpg'
import TelaCliente from './TelaCliente'
import PainelAdmin from './PainelAdmin'
import CadastroClientes from './CadastroClientes'
import TelaEstoque from './TelaEstoque' 
import TelaFinanceiro from './TelaFinanceiro' 
import TelaHistorico from "./TelaHistorico";

function App() {
  const urlParams = new URLSearchParams(window.location.search)
  const linkDeCliente = urlParams.get('os')

  const [telaAtual, setTelaAtual] = useState(linkDeCliente ? 'cliente' : 'admin')

  // Estados para o formulário de Cadastro
  const [nome, setNome] = useState('')
  const [whatsapp, setWhatsapp] = useState('')
  const [cpf, setCpf] = useState('')
  const [endereco, setEndereco] = useState('')
  const [placa, setPlaca] = useState('')
  const [modelo, setModelo] = useState('')
  const [problema, setProblema] = useState('')

  const salvarAtendimento = async () => {
    if (!nome || !whatsapp || !placa) {
      alert('Nome, WhatsApp e Placa são obrigatórios!')
      return
    }

    const dadosCompletos = { nome, whatsapp, cpf, endereco, placa, modelo, problema }

    try {
      const resposta = await fetch('http://localhost:3000/nova-os', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dadosCompletos)
      })
      const resultado = await resposta.json()

      if (resultado.sucesso) {
        alert('✅ ' + resultado.mensagem)
        setNome(''); setWhatsapp(''); setCpf(''); setEndereco('');
        setPlaca(''); setModelo(''); setProblema('');
        setTelaAtual('admin')
      }
    } catch (erro) {
      alert('❌ Erro ao salvar. O servidor está ligado?')
    }
  }

  // --- ROTEAMENTO ---

  if (telaAtual === 'cliente') {
    return <TelaCliente voltar={linkDeCliente ? null : () => setTelaAtual('admin')} />
  }

  if (telaAtual === 'clientes_lista') {
    return <CadastroClientes voltar={() => setTelaAtual('admin')} />
  }

  if (telaAtual === 'estoque_lista') {
    return <TelaEstoque voltar={() => setTelaAtual('admin')} />
  }

  if (telaAtual === 'financeiro_lista') {
    return <TelaFinanceiro voltar={() => setTelaAtual('admin')} />
  }

  // NOVA ROTA: Histórico
  if (telaAtual === 'historico_lista') {
    return <TelaHistorico voltar={() => setTelaAtual('admin')} />
  }
  
  if (telaAtual === 'admin') {
    return (
      <PainelAdmin 
        irParaCadastro={() => setTelaAtual('cadastro')} 
        irParaClientes={() => setTelaAtual('clientes_lista')} 
        irParaEstoque={() => setTelaAtual('estoque_lista')}
        irParaFinanceiro={() => setTelaAtual('financeiro_lista')}
        irParaHistorico={() => setTelaAtual('historico_lista')} // Conectando histórico
      />
    )
  }

  // TELA DE CADASTRO (O que sobra do return padrão)
  return (
    <div className="min-h-screen bg-gray-100 p-4 md:p-8 flex items-center justify-center font-sans text-gray-800">
      <div className="w-full max-w-3xl bg-white p-6 rounded-2xl shadow-xl border border-gray-200 relative">
        <button onClick={() => setTelaAtual('admin')} className="absolute top-6 left-6 text-gray-400 hover:text-gray-600 font-bold">
          &larr; Voltar
        </button>

        <div className="text-center mb-8 flex flex-col items-center mt-4">
          <img src={logo} alt="Logo" className="w-20 h-20 object-contain mb-3 rounded-lg" />
          <h1 className="text-2xl font-black">Nova Entrada de Veículo</h1>
          <p className="text-gray-400 text-sm">Preencha os dados do cliente e do veículo</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-4">
            <h2 className="font-bold text-blue-600 border-b pb-1 text-sm uppercase">Dados do Cliente</h2>
            <div>
              <label className="block text-xs font-bold mb-1">Nome Completo</label>
              <input type="text" value={nome} onChange={(e) => setNome(e.target.value)} className="w-full border rounded-lg p-2.5 bg-gray-50 focus:ring-2 focus:ring-blue-500 outline-none" placeholder="Nome do cliente" />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">WhatsApp</label>
              <input type="text" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} className="w-full border rounded-lg p-2.5 bg-gray-50 focus:ring-2 focus:ring-blue-500 outline-none" placeholder="(00) 00000-0000" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-bold mb-1 text-gray-400">CPF (Opcional)</label>
                <input type="text" value={cpf} onChange={(e) => setCpf(e.target.value)} className="w-full border rounded-lg p-2.5 bg-gray-50 outline-none" />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1 text-gray-400">Endereço (Opcional)</label>
                <input type="text" value={endereco} onChange={(e) => setEndereco(e.target.value)} className="w-full border rounded-lg p-2.5 bg-gray-50 outline-none" />
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h2 className="font-bold text-blue-600 border-b pb-1 text-sm uppercase">Dados do Veículo</h2>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-bold mb-1">Placa</label>
                <input type="text" value={placa} onChange={(e) => setPlaca(e.target.value)} className="w-full border rounded-lg p-2.5 bg-gray-50 uppercase outline-none focus:ring-2 focus:ring-blue-500" placeholder="ABC-1234" />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Modelo</label>
                <input type="text" value={modelo} onChange={(e) => setModelo(e.target.value)} className="w-full border rounded-lg p-2.5 bg-gray-50 outline-none focus:ring-2 focus:ring-blue-500" placeholder="Ex: Gol Bolinha" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Problema Relatado</label>
              <textarea value={problema} onChange={(e) => setProblema(e.target.value)} className="w-full border rounded-lg p-2.5 bg-gray-50 outline-none focus:ring-2 focus:ring-blue-500" rows="4" placeholder="Descreva o que o cliente relatou..."></textarea>
            </div>
          </div>
        </div>

        <button 
          onClick={salvarAtendimento}
          className="w-full bg-blue-600 text-white font-black text-lg py-4 rounded-xl hover:bg-blue-700 transition shadow-lg mt-8"
        >
          Finalizar Cadastro
        </button>
      </div>
    </div>
  )
}

export default App