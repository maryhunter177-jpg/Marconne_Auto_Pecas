import { useState, useEffect } from 'react';
import logo from './assets/logo.jpg';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

export default function PainelAdmin({ irParaCadastro, irParaClientes, irParaEstoque, irParaFinanceiro, irParaHistorico }) {
  const [ordens, setOrdens] = useState([]);
  const [osSelecionada, setOsSelecionada] = useState(null);
  const [modalAberto, setModalAberto] = useState(false);

  // Estados do Modal
  const [statusEdicao, setStatusEdicao] = useState('');
  const [orcamentoEdicao, setOrcamentoEdicao] = useState(0);
  const [obsEdicao, setObsEdicao] = useState('');
  
  // NOVOS ESTADOS PARA O ESTOQUE
  const [pecasEstoque, setPecasEstoque] = useState([]);
  const [pecaSelecionada, setPecaSelecionada] = useState('');
  const [qtdPeca, setQtdPeca] = useState(1);
  const [pecasUsadasNestaOS, setPecasUsadasNestaOS] = useState([]);

  // NOVOS ESTADOS PARA O CHECKOUT (PAGAMENTO)
  const [modalCaixaAberto, setModalCaixaAberto] = useState(false);
  const [formaPagamento, setFormaPagamento] = useState('PIX');

  useEffect(() => {
    buscarOrdens();
    buscarPecas(); // Carrega o estoque quando a tela abre
  }, []);

  const buscarOrdens = () => {
    fetch('http://localhost:3000/listar-os')
      .then((res) => res.json())
      .then((dados) => {
        if (Array.isArray(dados)) setOrdens(dados);
        else setOrdens([]);
      })
      .catch((err) => console.error("Erro ao buscar:", err));
  };

  const buscarPecas = () => {
    fetch('http://localhost:3000/estoque')
      .then(res => res.json())
      .then(setPecasEstoque)
      .catch(err => console.error("Erro ao buscar peças:", err));
  };

  const abrirModal = (os) => {
    setOsSelecionada(os);
    setStatusEdicao(os.status);
    setOrcamentoEdicao(os.orcamento || 0);
    setObsEdicao(os.observacao || '');
    
    // Reseta as peças temporárias ao abrir uma nova OS
    setPecasUsadasNestaOS([]);
    setPecaSelecionada('');
    setQtdPeca(1);
    
    setModalAberto(true);
  };

  // Função para abrir o checkout separado da edição
  const abrirCaixa = (e, os) => {
    e.stopPropagation(); // Impede de abrir o modal de edição ao clicar no botão de pagar
    setOsSelecionada(os);
    setFormaPagamento('PIX');
    setModalCaixaAberto(true);
  };

  // FUNÇÃO MÁGICA: Adiciona a peça no Orçamento antes de salvar
  const adicionarPecaLocal = () => {
    if (!pecaSelecionada || qtdPeca <= 0) {
      return alert("Selecione uma peça válida.");
    }

    const pecaInfo = pecasEstoque.find(p => p.id === parseInt(pecaSelecionada));
    
    if (pecaInfo.quantidade < qtdPeca) {
      return alert(`Estoque insuficiente! Você só tem ${pecaInfo.quantidade} un. de ${pecaInfo.nome}.`);
    }

    const valorTotalDaPeca = pecaInfo.preco * qtdPeca;

    // Guarda na memória para o banco abater depois
    setPecasUsadasNestaOS([...pecasUsadasNestaOS, { peca_id: pecaInfo.id, quantidade: parseInt(qtdPeca) }]);

    // Soma no valor que o cliente vai ver e pagar
    setOrcamentoEdicao(prev => parseFloat(prev || 0) + valorTotalDaPeca);
    
    // Escreve a nota de transparência para o cliente
    setObsEdicao(prev => `${prev}\n🔧 Foi utilizado: ${qtdPeca}x ${pecaInfo.nome} (+ R$ ${valorTotalDaPeca.toFixed(2)})`);

    // Limpa a caixinha
    setPecaSelecionada('');
    setQtdPeca(1);
  };

  const salvarEdicao = async () => {
    try {
      await fetch(`http://localhost:3000/atualizar-os/${osSelecionada.os_id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: statusEdicao,
          orcamento: parseFloat(orcamentoEdicao) || 0,
          observacao: obsEdicao,
          pecasUsadas: pecasUsadasNestaOS // Envia a lista para o Back-end
        }),
      });
      setModalAberto(false);
      buscarOrdens();
      buscarPecas(); // Atualiza o estoque no fundo
    } catch (err) {
      alert("Erro ao salvar");
    }
  };

  // 💰 FUNÇÃO DE FINALIZAR PAGAMENTO E GERAR PDF
  const finalizarPagamento = async () => {
    try {
      const res = await fetch(`http://localhost:3000/finalizar-pagamento/${osSelecionada.os_id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ forma_pagamento: formaPagamento })
      });
      const dados = await res.json();

      if (dados.sucesso) {
        gerarPDFRecibo();
        setModalCaixaAberto(false);
        buscarOrdens();
      }
    } catch (e) {
      alert("Erro ao processar o checkout.");
    }
  };

  const gerarPDFRecibo = () => {
    const doc = new jsPDF();
    const os = osSelecionada;

    // Cabeçalho do Recibo
    doc.setFontSize(22);
    doc.setTextColor(31, 41, 55);
    doc.text("MARCONE AUTO PEÇAS", 105, 20, { align: "center" });
    doc.setFontSize(10);
    doc.text("RECIBO DE PAGAMENTO - OS #" + os.os_id, 105, 28, { align: "center" });
    doc.line(20, 35, 190, 35);

    // Seção do Cliente
    doc.setFont(undefined, 'bold');
    doc.text("DADOS DO CLIENTE", 20, 45);
    doc.setFont(undefined, 'normal');
    doc.text(`Nome: ${os.nome}`, 20, 52);
    doc.text(`WhatsApp: ${os.whatsapp}`, 20, 58);
    doc.text(`Veículo: ${os.modelo} - Placa: ${os.placa}`, 20, 64);

    // Seção de Diagnóstico
    doc.setFont(undefined, 'bold');
    doc.text("DETALHES DO SERVIÇO", 20, 80);
    doc.setFont(undefined, 'normal');
    const splitProblema = doc.splitTextToSize(`Problema Relatado: ${os.problema}`, 170);
    doc.text(splitProblema, 20, 87);
    const splitObs = doc.splitTextToSize(`Notas e Peças: ${os.observacao}`, 170);
    doc.text(splitObs, 20, 105);

    // Tabela de Fechamento
    doc.autoTable({
      startY: 140,
      head: [['Item', 'Total']],
      body: [['Mão de Obra e Peças Utilizadas', `R$ ${os.orcamento.toFixed(2)}`]],
      theme: 'grid',
      headStyles: { fillColor: [31, 41, 55] }
    });

    // Bloco de Pagamento Confirmado
    const finalY = doc.lastAutoTable.finalY + 15;
    doc.setFillColor(240, 240, 240);
    doc.rect(20, finalY, 170, 25, 'F');
    doc.setFontSize(14);
    doc.setFont(undefined, 'bold');
    doc.text(`TOTAL PAGO: R$ ${os.orcamento.toFixed(2)}`, 105, finalY + 10, { align: "center" });
    doc.setFontSize(10);
    doc.text(`Forma de Pagamento: ${formaPagamento} | Confirmado em: ${new Date().toLocaleDateString()}`, 105, finalY + 18, { align: "center" });

    doc.text("Obrigado pela preferência! Volte sempre.", 105, 280, { align: "center" });

    doc.save(`Recibo_OS_${os.os_id}_Marcone.pdf`);
  };

  const avisarNoWhatsApp = () => {
    if (!osSelecionada) return;
    const numeroLimpo = osSelecionada.whatsapp.replace(/\D/g, ''); 
    const urlSite = window.location.origin;
    const linkPortal = `${urlSite}/?os=${osSelecionada.os_id}`;

    let mensagem = `Olá, *${osSelecionada.nome}*! Aqui é da *Marcone Auto Peças*. 🛠️\n\n`;

    if (statusEdicao === 'Aguardando Aprovação') {
      mensagem += `Analisamos o seu veículo (*${osSelecionada.modelo}*) e o orçamento ficou em *R$ ${parseFloat(orcamentoEdicao).toFixed(2)}*.\n\n`;
      if (obsEdicao) mensagem += `📝 *Nota do mecânico:* ${obsEdicao}\n\n`;
    } else if (statusEdicao === 'Pronto') {
      mensagem += `Boas notícias! Seu veículo (*${osSelecionada.modelo}*) já está pronto e testado! ✅\n\n`;
      mensagem += `💰 *Valor total:* R$ ${parseFloat(orcamentoEdicao).toFixed(2)}\n\n`;
      if (obsEdicao) mensagem += `📝 *Observação:* ${obsEdicao}\n\n`;
      mensagem += `Aguardamos você para a retirada!`;
    } else {
      mensagem += `O status do seu veículo (*${osSelecionada.modelo}*) foi atualizado para: *${statusEdicao}*.\n`;
      if (obsEdicao) mensagem += `\n📝 *Nota:* ${obsEdicao}`;
    }

    mensagem += `\n\n🔗 *Acompanhe tudo pelo seu Painel VIP:*\n${linkPortal}`;

    const url = `https://wa.me/55${numeroLimpo}?text=${encodeURIComponent(mensagem)}`;
    window.open(url, '_blank');
  };

  const copiarLink = () => {
    if (!osSelecionada) return;
    const urlSite = window.location.origin;
    const linkPortal = `${urlSite}/?os=${osSelecionada.os_id}`;
    
    navigator.clipboard.writeText(linkPortal)
      .then(() => alert("🔗 Link do painel VIP copiado! Agora é só colar na conversa do WhatsApp."))
      .catch(() => alert("❌ Erro ao copiar o link. Tente novamente."));
  };

  const filtrar = (status) => ordens.filter((o) => o.status === status);

  return (
    <div className="min-h-screen bg-gray-100 p-6 font-sans text-gray-800">
      <div className="max-w-7xl mx-auto flex justify-between items-center bg-white p-4 rounded-2xl shadow-sm mb-4">
        <div className="flex items-center gap-4">
          <img src={logo} alt="Logo" className="w-12 h-12 rounded-xl" />
          <h1 className="text-xl font-black">Painel Marcone</h1>
        </div>
        <button
          onClick={irParaCadastro}
          className="bg-blue-600 text-white font-bold px-6 py-2 rounded-xl shadow-lg hover:bg-blue-700 transition"
        >
          + Novo Atendimento
        </button>
      </div>

      <div className="max-w-7xl mx-auto flex gap-4 mb-8 overflow-x-auto pb-2">
        <button onClick={irParaClientes} className="flex-1 min-w-[200px] bg-white border border-gray-200 text-gray-700 font-bold py-3 rounded-xl shadow-sm hover:shadow-md hover:border-gray-300 transition flex justify-center items-center gap-2">
          👥 Clientes
        </button>
        <button onClick={irParaEstoque} className="flex-1 min-w-[200px] bg-white border border-red-200 text-red-700 font-bold py-3 rounded-xl shadow-sm hover:shadow-md hover:border-red-300 transition flex justify-center items-center gap-2">
          ⚙️ Estoque/Peças
        </button>
        <button onClick={irParaFinanceiro} className="flex-1 min-w-[200px] bg-white border border-blue-200 text-blue-700 font-bold py-3 rounded-xl shadow-sm hover:shadow-md hover:border-blue-300 transition flex justify-center items-center gap-2">
          📊 Financeiro/Admin
        </button>
        <button onClick={irParaHistorico} className="flex-1 min-w-[200px] bg-white border border-green-200 text-green-700 font-bold py-3 rounded-xl shadow-sm hover:shadow-md hover:border-green-300 transition flex justify-center items-center gap-2">
          📁 Histórico
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Coluna titulo="🔍 Análise" cor="gray" lista={filtrar('Em Análise')} onCardClick={abrirModal} />
        <Coluna titulo="⏳ Orçamento" cor="orange" lista={filtrar('Aguardando Aprovação')} onCardClick={abrirModal} />
        <Coluna titulo="🔧 Oficina" cor="blue" lista={filtrar('Em Conserto')} onCardClick={abrirModal} />
        <Coluna titulo="✅ Pronto" cor="green" lista={filtrar('Pronto')} onCardClick={abrirModal} onCaixaClick={abrirCaixa} />
      </div>

      {/* MODAL DE EDIÇÃO */}
      {modalAberto && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl h-auto max-h-[90vh] overflow-y-auto">
            <h2 className="text-2xl font-black mb-4">Editar OS #{osSelecionada?.os_id}</h2>
            <p className="text-gray-500 mb-6">
              {osSelecionada?.nome} - {osSelecionada?.modelo}
            </p>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-bold mb-1">Status do Serviço</label>
                <select
                  value={statusEdicao}
                  onChange={(e) => setStatusEdicao(e.target.value)}
                  className="w-full border p-3 rounded-xl bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="Em Análise">Em Análise</option>
                  <option value="Aguardando Aprovação">Aguardando Aprovação</option>
                  <option value="Em Conserto">Em Conserto</option>
                  <option value="Pronto">Pronto</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-bold mb-1">Valor do Orçamento (R$)</label>
                <input
                  type="number"
                  value={orcamentoEdicao}
                  onChange={(e) => setOrcamentoEdicao(e.target.value)}
                  className="w-full border p-3 rounded-xl bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold"
                />
              </div>

              <div>
                <label className="block text-sm font-bold mb-1">Nota para o Cliente</label>
                <textarea
                  value={obsEdicao}
                  onChange={(e) => setObsEdicao(e.target.value)}
                  className="w-full border p-3 rounded-xl bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                  rows="4"
                  placeholder="Ex: Peça precisa ser trocada..."
                ></textarea>
              </div>
              
              <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4 mt-2">
                <label className="block text-xs font-black text-blue-800 uppercase mb-2">📦 Usar Peça do Estoque</label>
                <div className="flex gap-2">
                  <select
                    value={pecaSelecionada}
                    onChange={(e) => setPecaSelecionada(e.target.value)}
                    className="flex-[3] border p-2 rounded-xl text-sm outline-none bg-white"
                  >
                    <option value="">Selecione a peça...</option>
                    {pecasEstoque.map(p => (
                      <option key={p.id} value={p.id} disabled={p.quantidade <= 0}>
                        {p.nome} (Estoque: {p.quantidade} - R$ {p.preco.toFixed(2)})
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min="1"
                    value={qtdPeca}
                    onChange={(e) => setQtdPeca(e.target.value)}
                    className="flex-1 w-16 border p-2 rounded-xl text-sm outline-none text-center bg-white"
                  />
                  <button
                    type="button"
                    onClick={adicionarPecaLocal}
                    className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-4 py-2 rounded-xl shadow-sm transition text-sm"
                  >
                    Add
                  </button>
                </div>
                <p className="text-[10px] text-blue-600 mt-2 font-bold leading-tight">
                  *Ao clicar em "Add", o valor é somado ao orçamento acima automaticamente. O estoque será descontado ao salvar a OS.
                </p>
              </div>

            </div>

            <div className="flex gap-2 mt-6">
              <button
                onClick={avisarNoWhatsApp}
                className="flex-[3] bg-green-500 text-white font-bold py-3 rounded-xl shadow-md hover:bg-green-600 transition flex justify-center items-center gap-2"
              >
                <span>📲</span> Enviar WhatsApp
              </button>
              <button
                onClick={copiarLink}
                title="Copiar Link do Portal VIP"
                className="flex-1 bg-gray-100 text-gray-700 border border-gray-300 font-bold py-3 rounded-xl shadow-md hover:bg-gray-200 transition flex justify-center items-center"
              >
                🔗 Copiar
              </button>
            </div>

            <div className="flex gap-3 mt-4 pt-4 border-t border-gray-100">
              <button
                onClick={() => setModalAberto(false)}
                className="flex-1 py-3 font-bold text-gray-500 bg-gray-100 rounded-xl hover:bg-gray-200 transition"
              >
                Cancelar
              </button>
              <button
                onClick={salvarEdicao}
                className="flex-2 py-3 font-bold text-white bg-blue-600 rounded-xl shadow-lg hover:bg-blue-700 transition w-full"
              >
                Salvar Alterações
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 💰 MODAL DE CAIXA (CHECKOUT) */}
      {modalCaixaAberto && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-[60]">
          <div className="bg-white rounded-[40px] p-10 max-w-sm w-full text-center shadow-2xl">
            <h2 className="text-2xl font-black mb-2 uppercase text-gray-800">Checkout</h2>
            <div className="bg-green-50 p-6 rounded-3xl mb-6">
                <p className="text-[10px] font-black text-green-700 uppercase">Valor Total do Recebimento</p>
                <p className="text-4xl font-black text-green-600">R$ {osSelecionada?.orcamento.toFixed(2)}</p>
            </div>
            
            <div className="text-left mb-6">
                <label className="block text-xs font-black text-gray-400 uppercase mb-2 ml-1">Forma de Pagamento</label>
                <div className="grid grid-cols-2 gap-2">
                    {['PIX', 'CARTÃO', 'DÉBITO', 'DINHEIRO'].map(f => (
                        <button 
                            key={f}
                            onClick={() => setFormaPagamento(f)}
                            className={`py-3 rounded-xl font-bold text-xs border-2 transition ${formaPagamento === f ? 'border-green-500 bg-green-50 text-green-700' : 'border-gray-100 text-gray-400 hover:border-gray-200'}`}
                        >
                            {f}
                        </button>
                    ))}
                </div>
            </div>

            <button 
              onClick={finalizarPagamento}
              className="w-full bg-green-500 hover:bg-green-600 text-white font-black py-4 rounded-2xl shadow-lg transition text-lg uppercase mb-4"
            >
              Confirmar & Gerar Recibo
            </button>
            <button onClick={() => setModalCaixaAberto(false)} className="text-gray-400 font-bold hover:text-gray-600">Cancelar</button>
          </div>
        </div>
      )}
    </div>
  );
}

function Coluna({ titulo, cor, lista, onCardClick, onCaixaClick }) {
  const cores = {
    gray: "bg-gray-200 text-gray-700",
    orange: "bg-orange-100 text-orange-700",
    blue: "bg-blue-100 text-blue-700",
    green: "bg-green-100 text-green-700",
  };
  return (
    <div className={`rounded-2xl p-4 min-h-[400px] ${cores[cor].split(' ')[0]} bg-opacity-40`}>
      <h2 className={`font-black mb-4 px-2 py-1 rounded-lg text-xs uppercase ${cores[cor]}`}>{titulo}</h2>
      {lista.map((os) => (
        <div
          key={os.os_id}
          onClick={() => onCardClick(os)}
          className="bg-white p-4 rounded-xl shadow-sm mb-3 cursor-pointer hover:scale-105 transition-transform border border-white hover:border-blue-300 relative group"
        >
          <p className="font-black text-sm uppercase">{os.nome}</p>
          <p className="text-[10px] text-gray-400 font-bold mb-2">
            {os.modelo} - {os.placa}
          </p>
          <div className="flex justify-between items-center">
            {os.orcamento > 0 && <p className="text-blue-600 font-black text-sm">R$ {os.orcamento.toFixed(2)}</p>}
            
            {/* Botão de Pagar aparece apenas na coluna PRONTO */}
            {titulo === '✅ Pronto' && (
              <button 
                onClick={(e) => onCaixaClick(e, os)}
                className="bg-green-500 text-white px-3 py-1.5 rounded-lg text-[10px] font-black uppercase hover:bg-green-600 transition"
              >
                💰 Pagar
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}