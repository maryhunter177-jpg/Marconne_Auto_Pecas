import { useState, useEffect } from 'react';
import logo from './assets/logo.jpg';

export default function CadastroClientes({ voltar }) {
  const [clientes, setClientes] = useState([]);
  
  // Estados para o Modal de Perfil do Cliente
  const [modalAberto, setModalAberto] = useState(false);
  const [abaAtiva, setAbaAtiva] = useState('dados'); // abas: 'dados', 'veiculos', 'historico'
  const [detalhes, setDetalhes] = useState(null); // Vai guardar tudo que vier do banco

  // Estados para edição dos dados do cliente
  const [nomeEdicao, setNomeEdicao] = useState('');
  const [whatsappEdicao, setWhatsappEdicao] = useState('');
  const [cpfEdicao, setCpfEdicao] = useState('');
  const [enderecoEdicao, setEnderecoEdicao] = useState('');

  useEffect(() => {
    buscarClientes();
  }, []);

  const buscarClientes = () => {
    fetch('http://localhost:3000/clientes')
      .then(res => res.json())
      .then(dados => setClientes(dados))
      .catch(err => console.error("Erro ao buscar clientes:", err));
  };

  const chamarNoZap = (zap) => {
    const numeroLimpo = zap.replace(/\D/g, '');
    window.open(`https://wa.me/55${numeroLimpo}`, '_blank');
  };

  // Função para abrir o Perfil Completo
  const abrirPerfil = async (clienteId) => {
    try {
      const res = await fetch(`http://localhost:3000/cliente/${clienteId}`);
      const dados = await res.json();
      
      setDetalhes(dados);
      
      // Preenche os campos de edição com os dados atuais
      setNomeEdicao(dados.cliente.nome);
      setWhatsappEdicao(dados.cliente.whatsapp);
      setCpfEdicao(dados.cliente.cpf || '');
      setEnderecoEdicao(dados.cliente.endereco || '');
      
      setAbaAtiva('dados'); // Sempre abre na aba de dados
      setModalAberto(true);
    } catch (erro) {
      alert("Erro ao buscar detalhes do cliente.");
    }
  };

  // Função para salvar a edição dos dados do cliente
  const salvarDadosCliente = async () => {
    try {
      const res = await fetch(`http://localhost:3000/cliente/${detalhes.cliente.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nome: nomeEdicao,
          whatsapp: whatsappEdicao,
          cpf: cpfEdicao,
          endereco: enderecoEdicao
        })
      });
      const resultado = await res.json();
      
      if (resultado.sucesso) {
        alert("✅ " + resultado.mensagem);
        buscarClientes(); // Atualiza a lista lá de trás
        setModalAberto(false); // Fecha a janela
      }
    } catch (erro) {
      alert("❌ Erro ao atualizar dados.");
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 p-6 font-sans text-gray-800">
      <div className="max-w-6xl mx-auto">
        
        {/* Cabeçalho */}
        <div className="flex justify-between items-center bg-white p-4 rounded-2xl shadow-sm mb-6">
          <div className="flex items-center gap-4">
            <img src={logo} alt="Logo" className="w-12 h-12 rounded-xl" />
            <div>
              <h1 className="text-xl font-black text-blue-900">Carteira de Clientes</h1>
              <p className="text-gray-400 text-xs uppercase font-bold tracking-widest">Marcone Auto Peças</p>
            </div>
          </div>
          <button onClick={voltar} className="text-gray-500 font-bold px-4 py-2 hover:bg-gray-100 rounded-xl transition">
            &larr; Voltar ao Painel
          </button>
        </div>

        {/* Lista de Clientes em Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {clientes.map(cliente => (
            <div key={cliente.id} className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm hover:shadow-md transition">
              <h2 className="font-black text-xl text-gray-800 uppercase mb-1">{cliente.nome}</h2>
              <p className="text-sm text-gray-500 mb-4 font-medium">📱 {cliente.whatsapp}</p>
              
              <div className="mb-6">
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Veículos Vinculados:</p>
                <p className="text-sm font-black text-blue-700 bg-blue-50 border border-blue-100 p-3 rounded-xl inline-block w-full line-clamp-1">
                  {cliente.carros ? cliente.carros : 'Nenhum veículo'}
                </p>
              </div>

              {/* Botões do Card */}
              <div className="flex gap-2">
                <button 
                  onClick={() => chamarNoZap(cliente.whatsapp)}
                  className="flex-1 bg-green-500 text-white font-bold py-3 rounded-xl shadow-sm hover:bg-green-600 transition flex justify-center items-center gap-2"
                >
                  💬 Zap
                </button>
                <button 
                  onClick={() => abrirPerfil(cliente.id)}
                  className="flex-1 bg-blue-100 text-blue-700 font-bold py-3 rounded-xl shadow-sm hover:bg-blue-200 transition flex justify-center items-center gap-2"
                >
                  🔍 Detalhes
                </button>
              </div>
            </div>
          ))}
          
          {clientes.length === 0 && (
            <div className="col-span-full text-center py-12 bg-white rounded-2xl border border-gray-200">
              <p className="text-gray-400 font-bold">Nenhum cliente cadastrado ainda.</p>
            </div>
          )}
        </div>

      </div>

      {/* MODAL DE PERFIL DO CLIENTE (CRM) */}
      {modalAberto && detalhes && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            
            {/* Cabeçalho do Modal */}
            <div className="bg-blue-900 p-6 text-white flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-black uppercase">{detalhes.cliente.nome}</h2>
                <p className="text-blue-200 text-sm">Ficha Completa do Cliente</p>
              </div>
              <button onClick={() => setModalAberto(false)} className="text-white hover:text-red-300 font-black text-xl">X</button>
            </div>

            {/* Menu de Abas */}
            <div className="flex border-b border-gray-200 bg-gray-50">
              <button onClick={() => setAbaAtiva('dados')} className={`flex-1 py-4 font-bold text-sm uppercase ${abaAtiva === 'dados' ? 'text-blue-600 border-b-4 border-blue-600' : 'text-gray-500 hover:text-gray-700'}`}>
                Dados Pessoais
              </button>
              <button onClick={() => setAbaAtiva('veiculos')} className={`flex-1 py-4 font-bold text-sm uppercase ${abaAtiva === 'veiculos' ? 'text-blue-600 border-b-4 border-blue-600' : 'text-gray-500 hover:text-gray-700'}`}>
                Veículos ({detalhes.veiculos.length})
              </button>
              <button onClick={() => setAbaAtiva('historico')} className={`flex-1 py-4 font-bold text-sm uppercase ${abaAtiva === 'historico' ? 'text-blue-600 border-b-4 border-blue-600' : 'text-gray-500 hover:text-gray-700'}`}>
                Histórico de OS ({detalhes.ordens.length})
              </button>
            </div>

            {/* Conteúdo das Abas (Rolável) */}
            <div className="p-6 overflow-y-auto flex-1 bg-white">
              
              {/* ABA: DADOS */}
              {abaAtiva === 'dados' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-gray-500 mb-1">Nome Completo</label>
                      <input type="text" value={nomeEdicao} onChange={e => setNomeEdicao(e.target.value)} className="w-full border rounded-xl p-3 bg-gray-50 focus:ring-2 focus:ring-blue-500 outline-none" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-500 mb-1">WhatsApp</label>
                      <input type="text" value={whatsappEdicao} onChange={e => setWhatsappEdicao(e.target.value)} className="w-full border rounded-xl p-3 bg-gray-50 focus:ring-2 focus:ring-blue-500 outline-none" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-gray-500 mb-1">CPF</label>
                      <input type="text" value={cpfEdicao} onChange={e => setCpfEdicao(e.target.value)} className="w-full border rounded-xl p-3 bg-gray-50 focus:ring-2 focus:ring-blue-500 outline-none" placeholder="Opcional" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-500 mb-1">Endereço</label>
                      <input type="text" value={enderecoEdicao} onChange={e => setEnderecoEdicao(e.target.value)} className="w-full border rounded-xl p-3 bg-gray-50 focus:ring-2 focus:ring-blue-500 outline-none" placeholder="Opcional" />
                    </div>
                  </div>
                  <button onClick={salvarDadosCliente} className="w-full bg-blue-600 text-white font-bold py-4 rounded-xl shadow-md hover:bg-blue-700 transition mt-4">
                    Salvar Alterações
                  </button>
                </div>
              )}

              {/* ABA: VEÍCULOS */}
              {abaAtiva === 'veiculos' && (
                <div className="space-y-3">
                  {detalhes.veiculos.map(v => (
                    <div key={v.id} className="bg-gray-50 p-4 rounded-xl border border-gray-200 flex justify-between items-center">
                      <div>
                        <p className="font-black text-gray-800 uppercase text-lg">{v.modelo}</p>
                        <p className="text-gray-500 font-bold uppercase text-sm">Placa: {v.placa}</p>
                      </div>
                    </div>
                  ))}
                  {detalhes.veiculos.length === 0 && <p className="text-center text-gray-400">Nenhum veículo cadastrado.</p>}
                  
                  {/* Botão para o futuro (Adicionar Veículo pela tela de perfil) */}
                  <button onClick={() => alert('Em breve: Adicionar carro direto pelo perfil!')} className="w-full mt-4 border-2 border-dashed border-gray-300 text-gray-500 font-bold py-3 rounded-xl hover:bg-gray-50 transition">
                    + Adicionar Novo Veículo
                  </button>
                </div>
              )}

              {/* ABA: HISTÓRICO */}
              {abaAtiva === 'historico' && (
                <div className="space-y-4">
                  {detalhes.ordens.map(os => (
                    <div key={os.id} className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm relative overflow-hidden">
                      <div className={`absolute top-0 left-0 w-2 h-full ${os.status === 'Pronto' ? 'bg-green-500' : 'bg-orange-500'}`}></div>
                      <div className="flex justify-between items-start pl-2">
                        <div>
                          <p className="text-xs font-bold text-gray-400 mb-1">OS #{os.id} • {os.modelo} ({os.placa})</p>
                          <p className="font-bold text-gray-800">{os.problema}</p>
                        </div>
                        <div className="text-right">
                          <span className={`text-[10px] font-black uppercase px-2 py-1 rounded-md ${os.status === 'Pronto' ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'}`}>
                            {os.status}
                          </span>
                          <p className="font-black text-blue-600 mt-2">R$ {os.orcamento.toFixed(2)}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                  {detalhes.ordens.length === 0 && <p className="text-center text-gray-400">Nenhum histórico de consertos.</p>}
                </div>
              )}

            </div>
          </div>
        </div>
      )}

    </div>
  );
}