import { useState, useEffect } from 'react';
import logo from './assets/logo.jpg';

export default function TelaEstoque({ voltar }) {
  const [pecas, setPecas] = useState([]);
  
  // Estados para Adicionar
  const [nome, setNome] = useState('');
  const [quantidade, setQuantidade] = useState('');
  const [preco, setPreco] = useState('');

  // Estados para o Modal de Edição
  const [modalEditAberto, setModalEditAberto] = useState(false);
  const [pecaEditando, setPecaEditando] = useState(null);
  const [editNome, setEditNome] = useState('');
  const [editQuantidade, setEditQuantidade] = useState('');
  const [editPreco, setEditPreco] = useState('');

  useEffect(() => {
    buscarPecas();
  }, []);

  const buscarPecas = () => {
    fetch('http://localhost:3000/estoque')
      .then((res) => res.json())
      .then(setPecas)
      .catch((err) => console.error("Erro ao buscar peças:", err));
  };

  const salvarPeca = async (e) => {
    e.preventDefault();
    if (!nome || !quantidade || !preco) {
      alert("Preencha todos os campos!");
      return;
    }

    try {
      await fetch('http://localhost:3000/nova-peca', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nome,
          quantidade: parseInt(quantidade),
          preco: parseFloat(preco.replace(',', '.'))
        })
      });
      setNome('');
      setQuantidade('');
      setPreco('');
      buscarPecas();
    } catch (err) {
      alert("Erro ao salvar peça.");
    }
  };

  const excluirPeca = async (id, nomePeca) => {
    if (window.confirm(`⚠️ Tem certeza que deseja excluir "${nomePeca}" do estoque? Essa ação não pode ser desfeita.`)) {
      try {
        await fetch(`http://localhost:3000/excluir-peca/${id}`, { method: 'DELETE' });
        buscarPecas();
      } catch (err) {
        alert("Erro ao excluir peça.");
      }
    }
  };

  const abrirModalEdicao = (peca) => {
    setPecaEditando(peca);
    setEditNome(peca.nome);
    setEditQuantidade(peca.quantidade);
    setEditPreco(peca.preco);
    setModalEditAberto(true);
  };

  const salvarEdicao = async () => {
    if (!editNome || editQuantidade === '' || editPreco === '') {
      alert("Preencha todos os campos para editar!");
      return;
    }

    try {
      await fetch(`http://localhost:3000/atualizar-peca/${pecaEditando.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nome: editNome,
          quantidade: parseInt(editQuantidade),
          preco: parseFloat(String(editPreco).replace(',', '.'))
        })
      });
      setModalEditAberto(false);
      buscarPecas();
    } catch (err) {
      alert("Erro ao editar peça.");
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 p-6 font-sans text-gray-800">
      <div className="max-w-6xl mx-auto">
        
        {/* Cabeçalho */}
        <div className="flex justify-between items-center bg-white p-4 rounded-2xl shadow-sm mb-6 border-b-4 border-red-600">
          <div className="flex items-center gap-4">
            <img src={logo} alt="Logo" className="w-12 h-12 rounded-xl" />
            <div>
              <h1 className="text-xl font-black text-red-900">Estoque & Peças</h1>
              <p className="text-gray-400 text-xs uppercase font-bold">Controle de Oficina</p>
            </div>
          </div>
          <button onClick={voltar} className="text-gray-500 font-bold px-4 py-2 hover:bg-gray-100 rounded-xl transition">
            &larr; Voltar ao Painel
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* Coluna 1: Adicionar Nova Peça */}
          <div className="col-span-1">
            <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
              <h2 className="font-black text-gray-800 flex items-center gap-2 mb-6">
                <span className="text-red-600">+</span> Adicionar Peça
              </h2>
              
              <form onSubmit={salvarPeca} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1">Nome da Peça</label>
                  <input 
                    type="text" 
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                    placeholder="Ex: Filtro de Óleo" 
                    className="w-full border-2 border-gray-200 rounded-xl p-3 bg-gray-50 focus:ring-0 focus:border-red-500 outline-none font-bold"
                  />
                </div>
                
                <div className="flex gap-4">
                  <div className="flex-1">
                    <label className="block text-xs font-bold text-gray-500 mb-1">Quantidade</label>
                    <input 
                      type="number" 
                      value={quantidade}
                      onChange={(e) => setQuantidade(e.target.value)}
                      placeholder="Ex: 5" 
                      className="w-full border-2 border-gray-200 rounded-xl p-3 bg-gray-50 focus:ring-0 focus:border-red-500 outline-none font-bold"
                    />
                  </div>
                  <div className="flex-1">
                    <label className="block text-xs font-bold text-gray-500 mb-1">Preço (R$)</label>
                    <input 
                      type="text" 
                      value={preco}
                      onChange={(e) => setPreco(e.target.value)}
                      placeholder="Ex: 45.00" 
                      className="w-full border-2 border-gray-200 rounded-xl p-3 bg-gray-50 focus:ring-0 focus:border-red-500 outline-none font-bold"
                    />
                  </div>
                </div>

                <button 
                  type="submit"
                  className="w-full bg-red-600 text-white font-black py-4 rounded-xl hover:bg-red-700 transition shadow-md mt-2"
                >
                  Salvar no Estoque
                </button>
              </form>
            </div>
          </div>

          {/* Coluna 2: Lista de Peças */}
          <div className="col-span-2">
            <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="p-6 border-b border-gray-100 flex justify-between items-center">
                <h3 className="font-black text-gray-700 flex items-center gap-2">
                  <span>📦</span> Itens Disponíveis ({pecas.length})
                </h3>
              </div>
              
              <div className="p-6 space-y-4 max-h-[600px] overflow-y-auto">
                {pecas.map(peca => (
                  <div key={peca.id} className="flex justify-between items-center border-2 border-gray-100 rounded-2xl p-4 hover:border-red-200 transition">
                    <div>
                      <h4 className="font-black text-gray-800 text-lg uppercase">{peca.nome}</h4>
                      <p className="text-gray-500 text-sm">Preço de venda: R$ {peca.preco.toFixed(2)}</p>
                    </div>
                    
                    <div className="flex items-center gap-4">
                      {/* Badge de Quantidade */}
                      <div className={`flex flex-col items-center justify-center border-2 rounded-xl p-2 w-16 h-16 ${peca.quantidade <= 2 ? 'border-red-200 bg-red-50 text-red-700' : 'border-green-200 bg-green-50 text-green-700'}`}>
                        <span className="text-[10px] font-bold uppercase">QTD</span>
                        <span className="font-black text-xl">{peca.quantidade}</span>
                      </div>
                      
                      {/* Botões de Ação */}
                      <div className="flex flex-col gap-2">
                        <button 
                          onClick={() => abrirModalEdicao(peca)}
                          className="text-blue-500 hover:bg-blue-50 p-2 rounded-lg font-bold text-xs transition"
                        >
                          ✏️ Editar
                        </button>
                        <button 
                          onClick={() => excluirPeca(peca.id, peca.nome)}
                          className="text-red-500 hover:bg-red-50 p-2 rounded-lg font-bold text-xs transition"
                        >
                          🗑️ Excluir
                        </button>
                      </div>
                    </div>
                  </div>
                ))}

                {pecas.length === 0 && (
                  <div className="text-center py-10">
                    <p className="text-gray-400 font-bold">Nenhuma peça cadastrada no estoque.</p>
                  </div>
                )}
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* MODAL DE EDIÇÃO */}
      {modalEditAberto && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-8 max-w-sm w-full shadow-2xl">
            <h2 className="text-xl font-black mb-6 text-gray-800">Editar Peça</h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-500 mb-1">Nome da Peça</label>
                <input 
                  type="text" 
                  value={editNome}
                  onChange={(e) => setEditNome(e.target.value)}
                  className="w-full border-2 border-gray-200 rounded-xl p-3 bg-gray-50 focus:border-blue-500 outline-none font-bold"
                />
              </div>
              
              <div className="flex gap-4">
                <div className="flex-1">
                  <label className="block text-xs font-bold text-gray-500 mb-1">Quantidade</label>
                  <input 
                    type="number" 
                    value={editQuantidade}
                    onChange={(e) => setEditQuantidade(e.target.value)}
                    className="w-full border-2 border-gray-200 rounded-xl p-3 bg-gray-50 focus:border-blue-500 outline-none font-bold"
                  />
                </div>
                <div className="flex-1">
                  <label className="block text-xs font-bold text-gray-500 mb-1">Preço (R$)</label>
                  <input 
                    type="text" 
                    value={editPreco}
                    onChange={(e) => setEditPreco(e.target.value)}
                    className="w-full border-2 border-gray-200 rounded-xl p-3 bg-gray-50 focus:border-blue-500 outline-none font-bold"
                  />
                </div>
              </div>
            </div>

            <div className="flex gap-3 mt-8">
              <button
                onClick={() => setModalEditAberto(false)}
                className="flex-1 py-3 font-bold text-gray-500 bg-gray-100 rounded-xl hover:bg-gray-200 transition"
              >
                Cancelar
              </button>
              <button
                onClick={salvarEdicao}
                className="flex-2 py-3 font-bold text-white bg-blue-600 rounded-xl shadow-lg hover:bg-blue-700 transition w-full"
              >
                Salvar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}