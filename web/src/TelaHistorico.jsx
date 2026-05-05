import { useState, useEffect } from 'react';
import logo from './assets/logo.jpg';

export default function TelaHistorico({ voltar }) {
  const [ordens, setOrdens] = useState([]);
  const [busca, setBusca] = useState('');

  useEffect(() => {
    // Rota alterada para buscar o histórico completo (incluindo Finalizados)
    fetch('http://localhost:3000/historico-completo')
      .then((res) => res.json())
      .then((dados) => {
        if (Array.isArray(dados)) {
          setOrdens(dados);
        } else {
          setOrdens([]);
        }
      })
      .catch((err) => console.error("Erro ao buscar histórico:", err));
  }, []);

  // Filtrar ordens pelo que o usuário digita na busca (Cliente, Veículo ou Placa)
  const ordensFiltradas = ordens.filter((os) => {
    const termo = busca.toLowerCase();
    return (
      os.nome?.toLowerCase().includes(termo) ||
      os.modelo?.toLowerCase().includes(termo) ||
      os.placa?.toLowerCase().includes(termo)
    );
  });

  return (
    <div className="min-h-screen bg-gray-100 p-6 font-sans text-gray-800">
      <div className="max-w-6xl mx-auto">
        
        {/* Cabeçalho */}
        <div className="flex justify-between items-center bg-white p-4 rounded-2xl shadow-sm mb-6 border-b-4 border-green-600">
          <div className="flex items-center gap-4">
            <img src={logo} alt="Logo" className="w-12 h-12 rounded-xl" />
            <div>
              <h1 className="text-xl font-black text-green-900">Histórico de OS</h1>
              <p className="text-gray-400 text-xs uppercase font-bold">Todas as ordens de serviço registradas</p>
            </div>
          </div>
          <button onClick={voltar} className="text-gray-500 font-bold px-4 py-2 hover:bg-gray-100 rounded-xl transition">
            &larr; Voltar ao Painel
          </button>
        </div>

        {/* Barra de Busca */}
        <div className="bg-white p-4 rounded-2xl shadow-sm mb-6 flex gap-4">
          <input
            type="text"
            placeholder="Buscar por cliente, veículo ou placa..."
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            className="flex-1 border p-3 rounded-xl bg-gray-50 focus:outline-none focus:ring-2 focus:ring-green-500 font-bold text-sm"
          />
        </div>

        {/* Tabela Geral de Ordens de Serviço */}
        <div className="bg-white rounded-3xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="p-6 border-b border-gray-100 bg-gray-50">
            <h3 className="font-black text-gray-700 uppercase text-sm">📁 Registro Geral</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 text-gray-400 text-xs uppercase font-black border-b border-gray-100">
                  <th className="p-4">OS #</th>
                  <th className="p-4">Cliente</th>
                  <th className="p-4">Veículo</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Pagamento</th>
                  <th className="p-4 text-right">Valor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {ordensFiltradas.map((os) => {
                  const corStatus = {
                    "Em Análise": "bg-gray-100 text-gray-600",
                    "Aguardando Aprovação": "bg-orange-100 text-orange-600",
                    "Em Conserto": "bg-blue-100 text-blue-600",
                    "Pronto": "bg-green-100 text-green-600",
                    "Finalizado": "bg-green-600 text-white" // Nova cor para status finalizado
                  };
                  return (
                    <tr key={os.os_id} className="hover:bg-gray-50 transition">
                      <td className="p-4 font-black text-sm text-gray-400">#{os.os_id}</td>
                      <td className="p-4">
                        <p className="font-black text-gray-800 uppercase text-sm">{os.nome}</p>
                        <p className="text-xs text-gray-400 font-bold">{os.whatsapp}</p>
                      </td>
                      <td className="p-4">
                        <p className="font-bold text-gray-700 text-sm">{os.modelo}</p>
                        <p className="text-xs text-gray-400 font-bold uppercase">{os.placa}</p>
                      </td>
                      <td className="p-4">
                        <span className={`text-[10px] font-black uppercase px-2 py-1 rounded-lg ${corStatus[os.status] || 'bg-gray-100'}`}>
                          {os.status}
                        </span>
                      </td>
                      <td className="p-4">
                        {os.forma_pagamento ? (
                          <div>
                            <p className="font-black text-gray-800 text-[10px] uppercase">{os.forma_pagamento}</p>
                            <p className="text-[9px] text-gray-400 font-bold">{os.data_pagamento}</p>
                          </div>
                        ) : (
                          <span className="text-gray-300 italic text-[10px] uppercase font-bold">Pendente</span>
                        )}
                      </td>
                      <td className="p-4 text-right font-black text-gray-800 text-sm">
                        {os.orcamento > 0 ? `R$ ${os.orcamento.toFixed(2)}` : 'R$ 0,00'}
                      </td>
                    </tr>
                  );
                })}
                {ordensFiltradas.length === 0 && (
                  <tr>
                    <td colSpan="6" className="p-10 text-center text-gray-400 italic">
                      Nenhuma ordem de serviço encontrada.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>
  );
}