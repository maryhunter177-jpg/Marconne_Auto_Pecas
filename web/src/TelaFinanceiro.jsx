import { useState, useEffect } from 'react';
import logo from './assets/logo.jpg';

export default function TelaFinanceiro({ voltar }) {
  const [dados, setDados] = useState({
    faturamento_total: 0,
    em_aberto: 0,
    total_servicos: 0,
    ultimos_recebimentos: []
  });

  useEffect(() => {
    fetch('http://localhost:3000/financeiro')
      .then(res => res.json())
      .then(setDados)
      .catch(err => console.error(err));
  }, []);

  return (
    <div className="min-h-screen bg-gray-100 p-6 font-sans text-gray-800">
      <div className="max-w-6xl mx-auto">
        
        {/* Cabeçalho */}
        <div className="flex justify-between items-center bg-white p-4 rounded-2xl shadow-sm mb-6 border-b-4 border-blue-600">
          <div className="flex items-center gap-4">
            <img src={logo} alt="Logo" className="w-12 h-12 rounded-xl" />
            <div>
              <h1 className="text-xl font-black text-blue-900">Financeiro & Faturamento</h1>
              <p className="text-gray-400 text-xs uppercase font-bold">Resumo de Caixa</p>
            </div>
          </div>
          <button onClick={voltar} className="text-gray-500 font-bold px-4 py-2 hover:bg-gray-100 rounded-xl transition">
            &larr; Voltar ao Painel
          </button>
        </div>

        {/* Cards de Resumo */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white p-6 rounded-3xl shadow-sm border border-green-100">
            <p className="text-green-600 text-xs font-black uppercase tracking-widest mb-2">💰 Faturamento Total</p>
            <h2 className="text-3xl font-black text-gray-800">R$ {dados.faturamento_total.toFixed(2)}</h2>
            <p className="text-gray-400 text-xs mt-2">Soma de todos os serviços concluídos</p>
          </div>

          <div className="bg-white p-6 rounded-3xl shadow-sm border border-orange-100">
            <p className="text-orange-600 text-xs font-black uppercase tracking-widest mb-2">⏳ Em Aberto</p>
            <h2 className="text-3xl font-black text-gray-800">R$ {dados.em_aberto.toFixed(2)}</h2>
            <p className="text-gray-400 text-xs mt-2">Valores em análise ou oficina</p>
          </div>

          <div className="bg-white p-6 rounded-3xl shadow-sm border border-blue-100">
            <p className="text-blue-600 text-xs font-black uppercase tracking-widest mb-2">🛠️ Total de Ordens</p>
            <h2 className="text-3xl font-black text-gray-800">{dados.total_servicos}</h2>
            <p className="text-gray-400 text-xs mt-2">Volume total de atendimentos</p>
          </div>
        </div>

        {/* Lista de Últimos Recebimentos */}
        <div className="bg-white rounded-3xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="p-6 border-b border-gray-100 bg-gray-50">
            <h3 className="font-black text-gray-700 uppercase text-sm">✅ Últimos Serviços Concluídos</h3>
          </div>
          <div className="divide-y divide-gray-100">
            {dados.ultimos_recebimentos.map((item, i) => (
              <div key={i} className="p-4 flex justify-between items-center hover:bg-gray-50 transition">
                <div>
                  <p className="font-black text-gray-800 uppercase">{item.nome}</p>
                  <p className="text-xs text-gray-500 font-bold">{item.modelo}</p>
                </div>
                <div className="text-right">
                  <p className="font-black text-green-600 text-lg">R$ {item.orcamento.toFixed(2)}</p>
                  <p className="text-[10px] text-gray-400 font-bold uppercase">Pago / Concluído</p>
                </div>
              </div>
            ))}
            {dados.ultimos_recebimentos.length === 0 && (
              <p className="p-10 text-center text-gray-400 italic">Nenhum recebimento registrado ainda.</p>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}