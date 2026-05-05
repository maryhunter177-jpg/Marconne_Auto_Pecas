import { useState } from 'react';
import logo from './assets/logo.jpg';

export default function TelaCliente({ voltar }) {
  const [whatsappLogin, setWhatsappLogin] = useState('');
  const [dados, setDados] = useState(null);
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(false);

  // Estados para a recusa de orçamento
  const [osSendoRecusada, setOsSendoRecusada] = useState(null);
  const [motivoRecusa, setMotivoRecusa] = useState('');

  // Número da oficina (Altere para o número real do Marcone)
  const numeroOficina = "5533999999999"; 

  const fazerLogin = async () => {
    const numeroLimpo = whatsappLogin.replace(/\D/g, '');
    if (!numeroLimpo) {
      setErro('Por favor, digite seu WhatsApp.');
      return;
    }

    setCarregando(true);
    try {
      const res = await fetch(`http://localhost:3000/login-cliente/${numeroLimpo}`);
      const resposta = await res.json();
      
      if (resposta.erro) {
        setErro('Nenhum cadastro encontrado com este número.');
      } else {
        setDados(resposta);
        setErro('');
      }
    } catch (e) {
      setErro('Erro de conexão. O servidor está rodando?');
    }
    setCarregando(false);
  };

  const aprovarOrcamento = async (osId) => {
    try {
      const res = await fetch(`http://localhost:3000/aprovar-orcamento/${osId}`, { method: 'PUT' });
      const resposta = await res.json();
      
      if (resposta.sucesso) {
        alert("✅ " + resposta.mensagem);
        fazerLogin(); // Recarrega os dados para mostrar o novo status
      }
    } catch (e) {
      alert("Erro ao aprovar orçamento.");
    }
  };

  const recusarOrcamento = async (osId) => {
    if (!motivoRecusa.trim()) {
      alert("Por favor, informe o motivo para podermos ajustar seu orçamento.");
      return;
    }

    try {
      const res = await fetch(`http://localhost:3000/recusar-orcamento/${osId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ motivo: motivoRecusa })
      });
      const resposta = await res.json();
      
      if (resposta.sucesso) {
        alert("❌ Orçamento recusado. Nossa equipe avaliará seu pedido.");
        setOsSendoRecusada(null);
        setMotivoRecusa('');
        fazerLogin(); // Recarrega os dados, a OS vai mudar para "Em Análise"
      }
    } catch (e) {
      alert("Erro ao enviar recusa.");
    }
  };

  // Função para limpar tudo e sair do app
  const sairDoPainel = () => {
    setDados(null);
    setWhatsappLogin('');
    setOsSendoRecusada(null);
    setMotivoRecusa('');
  };

  if (!dados) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4 font-sans">
        <div className="bg-white p-8 rounded-3xl shadow-2xl max-w-sm w-full text-center relative">
          {voltar && (
            <button onClick={voltar} className="absolute top-4 left-4 text-gray-400 font-bold hover:text-gray-600">
              &larr; Voltar
            </button>
          )}
          
          <img src={logo} alt="Logo" className="w-24 h-24 mx-auto rounded-2xl mb-4 shadow-md" />
          <h1 className="text-2xl font-black text-gray-800 mb-1">Painel do Cliente</h1>
          <p className="text-gray-500 text-sm mb-6">Acompanhe o status do seu veículo em tempo real.</p>
          
          <div className="text-left mb-6">
            <label className="block text-xs font-bold text-gray-500 mb-2 uppercase">Seu WhatsApp</label>
            <input 
              type="tel" 
              value={whatsappLogin}
              onChange={(e) => setWhatsappLogin(e.target.value)}
              placeholder="(00) 00000-0000" 
              className="w-full border-2 border-gray-200 rounded-xl p-4 bg-gray-50 focus:ring-0 focus:border-blue-500 outline-none text-lg font-bold text-center tracking-widest"
            />
            {erro && <p className="text-red-500 text-xs font-bold mt-2 text-center">{erro}</p>}
          </div>

          <button 
            onClick={fazerLogin}
            disabled={carregando}
            className="w-full bg-blue-600 text-white font-black text-lg py-4 rounded-xl hover:bg-blue-700 transition shadow-lg"
          >
            {carregando ? 'Buscando...' : 'Acessar Meu Painel'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 p-4 md:p-8 font-sans pb-10">
      <div className="max-w-md mx-auto relative">
        
        {/* Cabeçalho VIP com botão de Sair */}
        <div className="bg-blue-900 text-white p-6 rounded-3xl shadow-lg mb-6 relative overflow-hidden flex justify-between items-center">
          <div className="relative z-10 flex items-center gap-4">
            <img src={logo} alt="Logo" className="w-14 h-14 rounded-full border-2 border-white shadow-md" />
            <div>
              <p className="text-blue-200 text-xs font-bold uppercase tracking-widest">Bem-vindo(a)</p>
              <h1 className="text-xl font-black">{dados.cliente.nome}</h1>
            </div>
          </div>
          <button 
            onClick={sairDoPainel} 
            className="bg-red-500 hover:bg-red-600 text-white font-bold text-xs py-2 px-4 rounded-lg shadow-sm transition"
          >
            Sair da Conta
          </button>
        </div>

        <h2 className="font-black text-gray-400 text-xs uppercase tracking-widest mb-4 ml-2">Histórico & Veículos</h2>

        <div className="space-y-4">
          {dados.ordens.map((os) => {
            const isAguardando = os.status === 'Aguardando Aprovação';
            const isPronto = os.status === 'Pronto';
            const corBorda = isAguardando ? 'border-orange-400' : isPronto ? 'border-green-500' : 'border-blue-400';
            const corTag = isAguardando ? 'bg-orange-100 text-orange-700' : isPronto ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700';

            // Mensagem pré-formatada para o botão do WhatsApp
            const msgWhatsApp = encodeURIComponent(`Olá! Sou ${dados.cliente.nome} e tenho uma dúvida sobre o serviço no meu ${os.modelo} (Placa: ${os.placa}).`);
            const linkWhatsApp = `https://wa.me/${numeroOficina}?text=${msgWhatsApp}`;

            return (
              <div key={os.id} className={`bg-white rounded-3xl p-6 shadow-sm border-l-8 ${corBorda}`}>
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="font-black text-lg text-gray-800 uppercase">{os.modelo}</h3>
                    <p className="text-gray-400 text-xs font-bold uppercase">{os.placa}</p>
                  </div>
                  <span className={`text-[10px] font-black uppercase px-3 py-1.5 rounded-lg ${corTag}`}>
                    {os.status}
                  </span>
                </div>

                <div className="bg-gray-50 rounded-2xl p-4 mb-4 border border-gray-100">
                  <p className="text-xs text-gray-500 font-bold mb-1">Diagnóstico / Problema:</p>
                  <p className="text-sm text-gray-800 whitespace-pre-line">{os.problema}</p>
                  
                  {os.observacao && (
                    <div className="mt-3 pt-3 border-t border-gray-200">
                      <p className="text-xs text-gray-500 font-bold mb-1">👨‍🔧 Nota da Oficina:</p>
                      <p className="text-sm font-medium text-gray-700 italic whitespace-pre-line">"{os.observacao}"</p>
                    </div>
                  )}
                </div>

                {isAguardando && (
                  <div className="bg-orange-50 border border-orange-100 rounded-2xl p-4 mt-4">
                    <p className="text-center text-xs text-orange-800 font-bold mb-2 uppercase">Orçamento Disponível</p>
                    <p className="text-center text-3xl font-black text-orange-600 mb-4">R$ {os.orcamento.toFixed(2)}</p>
                    
                    {osSendoRecusada === os.id ? (
                      <div className="space-y-3 bg-white p-3 rounded-xl border border-red-200">
                        <label className="block text-xs font-bold text-red-700 uppercase">Qual o motivo da recusa?</label>
                        <textarea
                          placeholder="Ex: Achei o valor alto, podemos fazer sem trocar o filtro?"
                          value={motivoRecusa}
                          onChange={(e) => setMotivoRecusa(e.target.value)}
                          className="w-full border p-2 rounded-lg text-sm bg-gray-50 outline-none focus:ring-2 focus:ring-red-500"
                          rows="2"
                        ></textarea>
                        <div className="flex gap-2">
                          <button 
                            onClick={() => { setOsSendoRecusada(null); setMotivoRecusa(''); }}
                            className="flex-1 text-gray-500 font-bold text-sm bg-gray-100 rounded-lg py-2"
                          >
                            Cancelar
                          </button>
                          <button 
                            onClick={() => recusarOrcamento(os.id)}
                            className="flex-1 text-white font-bold text-sm bg-red-600 hover:bg-red-700 rounded-lg py-2"
                          >
                            Enviar Recusa
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-col gap-2">
                        <button 
                          onClick={() => aprovarOrcamento(os.id)}
                          className="w-full bg-orange-500 hover:bg-orange-600 text-white font-black py-4 rounded-xl shadow-md transition flex justify-center items-center gap-2"
                        >
                          ✅ Aprovar Orçamento
                        </button>
                        
                        <div className="flex gap-2 mt-1">
                          <a 
                            href={linkWhatsApp}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex-[2] bg-green-500 hover:bg-green-600 text-white font-black py-3 rounded-xl transition flex justify-center items-center gap-2 text-sm"
                          >
                            💬 Tirar Dúvida
                          </a>
                          <button 
                            onClick={() => setOsSendoRecusada(os.id)}
                            className="flex-1 bg-red-100 hover:bg-red-200 text-red-700 font-black py-3 rounded-xl transition flex justify-center items-center text-sm"
                          >
                            ❌ Recusar
                          </button>
                        </div>
                        <p className="text-center text-[10px] text-orange-400 mt-2 font-bold">Ao aprovar, o serviço será iniciado.</p>
                      </div>
                    )}
                  </div>
                )}

                {!isAguardando && os.orcamento > 0 && (
                  <div className="mt-4 border-t border-gray-100 pt-4">
                    <div className="flex justify-between items-center mb-3">
                      <span className="text-xs font-bold text-gray-400 uppercase">Valor do Serviço</span>
                      <span className="text-lg font-black text-gray-800">R$ {os.orcamento.toFixed(2)}</span>
                    </div>
                    {/* Botão de WhatsApp disponível em qualquer status */}
                    <a 
                      href={linkWhatsApp}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full bg-green-50 hover:bg-green-100 border border-green-200 text-green-700 font-bold py-3 rounded-xl transition flex justify-center items-center gap-2 text-sm"
                    >
                      💬 Falar com a Oficina
                    </a>
                  </div>
                )}
              </div>
            );
          })}
          
          {dados.ordens.length === 0 && (
            <p className="text-center text-gray-400 italic py-8">Nenhum serviço registrado ainda.</p>
          )}
        </div>

      </div>
    </div>
  );
}