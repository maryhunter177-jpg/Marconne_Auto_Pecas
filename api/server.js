const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3');
const { open } = require('sqlite');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

let db;
(async () => {
  db = await open({
    filename: './banco_oficina_v2.sqlite',
    driver: sqlite3.Database
  });

  // Tabela de Clientes
  await db.exec(`
    CREATE TABLE IF NOT EXISTS clientes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      whatsapp TEXT NOT NULL UNIQUE,
      cpf TEXT,
      endereco TEXT
    )
  `);

  // Tabela de Veículos
  await db.exec(`
    CREATE TABLE IF NOT EXISTS veiculos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      cliente_id INTEGER,
      placa TEXT NOT NULL UNIQUE,
      modelo TEXT,
      FOREIGN KEY(cliente_id) REFERENCES clientes(id)
    )
  `);

  // Tabela de Ordens
  await db.exec(`
    CREATE TABLE IF NOT EXISTS ordens (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      veiculo_id INTEGER,
      problema TEXT,
      status TEXT DEFAULT 'Em Análise',
      orcamento REAL DEFAULT 0,
      observacao TEXT,
      forma_pagamento TEXT,
      data_pagamento TEXT,
      FOREIGN KEY(veiculo_id) REFERENCES veiculos(id)
    )
  `);

  // Logica de migração: garante que as colunas novas existam sem quebrar o banco
  try {
    await db.exec(`ALTER TABLE ordens ADD COLUMN forma_pagamento TEXT`);
    await db.exec(`ALTER TABLE ordens ADD COLUMN data_pagamento TEXT`);
  } catch (e) {
    // Colunas já existem
  }

  // Tabela de Peças (Estoque)
  await db.exec(`
    CREATE TABLE IF NOT EXISTS pecas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      quantidade INTEGER DEFAULT 0,
      preco REAL DEFAULT 0
    )
  `);
  
  console.log('📦 Banco de Dados V2 conectado com sucesso!');
})();

// --- ROTAS DO SISTEMA ---

app.post('/nova-os', async (req, res) => {
  const { nome, whatsapp, cpf, endereco, placa, modelo, problema } = req.body;
  try {
    let cliente = await db.get('SELECT id FROM clientes WHERE whatsapp = ?', [whatsapp]);
    if (!cliente) {
      const resultCli = await db.run(
        'INSERT INTO clientes (nome, whatsapp, cpf, endereco) VALUES (?, ?, ?, ?)',
        [nome, whatsapp, cpf || '', endereco || '']
      );
      cliente = { id: resultCli.lastID };
    }
    let veiculo = await db.get('SELECT id FROM veiculos WHERE placa = ?', [placa]);
    if (!veiculo) {
      const resultVei = await db.run(
        'INSERT INTO veiculos (cliente_id, placa, modelo) VALUES (?, ?, ?)',
        [cliente.id, placa, modelo]
      );
      veiculo = { id: resultVei.lastID };
    }
    await db.run('INSERT INTO ordens (veiculo_id, problema) VALUES (?, ?)', [veiculo.id, problema]);
    res.json({ sucesso: true, mensagem: "Atendimento e vínculos criados com sucesso!" });
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ sucesso: false, mensagem: "Erro interno no servidor." });
  }
});

app.get('/listar-os', async (req, res) => {
  // Lista apenas o que NÃO foi finalizado para o Kanban
  const ordens = await db.all(`
    SELECT o.id as os_id, o.problema, o.status, o.orcamento, o.observacao, o.forma_pagamento, o.data_pagamento, v.placa, v.modelo, c.nome, c.whatsapp, c.cpf, c.endereco
    FROM ordens o 
    JOIN veiculos v ON o.veiculo_id = v.id 
    JOIN clientes c ON v.cliente_id = c.id
    WHERE o.status != 'Finalizado'
  `);
  res.json(ordens);
});

// 📌 ROTA DO HISTÓRICO COMPLETO (Correção para OS pagas não sumirem)
app.get('/historico-completo', async (req, res) => {
  try {
    const ordens = await db.all(`
      SELECT o.id as os_id, o.problema, o.status, o.orcamento, o.observacao, o.forma_pagamento, o.data_pagamento, v.placa, v.modelo, c.nome, c.whatsapp
      FROM ordens o 
      JOIN veiculos v ON o.veiculo_id = v.id 
      JOIN clientes c ON v.cliente_id = c.id
      ORDER BY o.id DESC
    `);
    res.json(ordens);
  } catch (e) {
    res.status(500).json([]);
  }
});

app.put('/atualizar-os/:id', async (req, res) => {
  const { id } = req.params;
  const { status, orcamento, observacao, pecasUsadas } = req.body;
  
  try {
    await db.run('UPDATE ordens SET status = ?, orcamento = ?, observacao = ? WHERE id = ?', [status, orcamento, observacao, id]);

    if (pecasUsadas && pecasUsadas.length > 0) {
      for (let peca of pecasUsadas) {
        await db.run('UPDATE pecas SET quantidade = quantidade - ? WHERE id = ?', [peca.quantidade, peca.peca_id]);
      }
    }
    res.json({ sucesso: true, mensagem: "Ordem de serviço atualizada!" });
  } catch (erro) {
    res.status(500).json({ sucesso: false, mensagem: "Erro ao atualizar." });
  }
});

// 📌 ROTA DE CHECKOUT (Muda status para Finalizado e grava pagamento)
app.put('/finalizar-pagamento/:id', async (req, res) => {
  const { id } = req.params;
  const { forma_pagamento } = req.body;
  const data = new Date().toLocaleString('pt-BR');
  try {
    await db.run(
      "UPDATE ordens SET status = 'Finalizado', forma_pagamento = ?, data_pagamento = ? WHERE id = ?",
      [forma_pagamento, data, id]
    );
    res.json({ sucesso: true, mensagem: "Pagamento registrado com sucesso!" });
  } catch (erro) {
    res.status(500).json({ sucesso: false });
  }
});

app.get('/clientes', async (req, res) => {
  try {
    const clientes = await db.all(`
      SELECT c.id, c.nome, c.whatsapp, c.cpf, c.endereco, GROUP_CONCAT(v.modelo || ' (' || v.placa || ')', ' | ') as carros
      FROM clientes c LEFT JOIN veiculos v ON c.id = v.cliente_id GROUP BY c.id
    `);
    res.json(clientes);
  } catch (erro) {
    res.status(500).json({ erro: "Erro ao buscar clientes" });
  }
});

app.get('/cliente/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const cliente = await db.get('SELECT * FROM clientes WHERE id = ?', [id]);
    const veiculos = await db.all('SELECT * FROM veiculos WHERE cliente_id = ?', [id]);
    const ordens = await db.all(`
      SELECT o.*, v.placa, v.modelo FROM ordens o JOIN veiculos v ON o.veiculo_id = v.id WHERE v.cliente_id = ? ORDER BY o.id DESC
    `, [id]);
    res.json({ cliente, veiculos, ordens });
  } catch (erro) {
    res.status(500).json({ erro: "Erro ao buscar detalhes" });
  }
});

app.put('/cliente/:id', async (req, res) => {
  const { id } = req.params;
  const { nome, whatsapp, cpf, endereco } = req.body;
  try {
    await db.run('UPDATE clientes SET nome = ?, whatsapp = ?, cpf = ?, endereco = ? WHERE id = ?', [nome, whatsapp, cpf, endereco, id]);
    res.json({ sucesso: true, mensagem: "Dados do cliente atualizados!" });
  } catch (erro) {
    res.status(500).json({ sucesso: false });
  }
});

app.get('/financeiro', async (req, res) => {
  try {
    const resumo = await db.get(`
      SELECT 
        SUM(CASE WHEN status = 'Finalizado' THEN orcamento ELSE 0 END) as faturamento_total,
        SUM(CASE WHEN status != 'Finalizado' AND status != 'Em Análise' THEN orcamento ELSE 0 END) as em_aberto,
        COUNT(id) as total_servicos
      FROM ordens
    `);
    const ultimos_recebimentos = await db.all(`
      SELECT o.orcamento, o.forma_pagamento, v.modelo, c.nome
      FROM ordens o JOIN veiculos v ON o.veiculo_id = v.id JOIN clientes c ON v.cliente_id = c.id
      WHERE o.status = 'Finalizado' ORDER BY o.id DESC LIMIT 5
    `);
    res.json({ 
      faturamento_total: resumo.faturamento_total || 0,
      em_aberto: resumo.em_aberto || 0,
      total_servicos: resumo.total_servicos || 0,
      ultimos_recebimentos 
    });
  } catch (erro) {
    res.status(500).json({ erro: "Erro ao calcular financeiro" });
  }
});

app.get('/estoque', async (req, res) => {
  const pecas = await db.all('SELECT * FROM pecas ORDER BY nome ASC');
  res.json(pecas);
});

app.post('/nova-peca', async (req, res) => {
  const { nome, quantidade, preco } = req.body; // Corrigido quantity -> quantidade
  try {
    await db.run('INSERT INTO pecas (nome, quantidade, preco) VALUES (?, ?, ?)', [nome, quantidade, preco]);
    res.json({ sucesso: true, mensagem: "Peça adicionada!" });
  } catch (erro) {
    res.status(500).json({ sucesso: false });
  }
});

app.put('/atualizar-peca/:id', async (req, res) => {
  const { id } = req.params;
  const { nome, quantidade, preco } = req.body;
  try {
    await db.run('UPDATE pecas SET nome = ?, quantidade = ?, preco = ? WHERE id = ?', [nome, quantidade, preco, id]);
    res.json({ sucesso: true, mensagem: "Peça atualizada!" });
  } catch (erro) {
    res.status(500).json({ sucesso: false });
  }
});

app.delete('/excluir-peca/:id', async (req, res) => {
  const { id } = req.params;
  try {
    await db.run('DELETE FROM pecas WHERE id = ?', [id]);
    res.json({ sucesso: true });
  } catch (erro) {
    res.status(500).json({ sucesso: false, mensagem: "Erro ao excluir." });
  }
});

app.get('/login-cliente/:telefone', async (req, res) => {
  const { telefone } = req.params;
  try {
    const clientes = await db.all('SELECT * FROM clientes');
    const cliente = clientes.find(c => c.whatsapp.replace(/\D/g, '') === telefone.replace(/\D/g, ''));
    if (!cliente) return res.status(404).json({ erro: "Não encontrado" });
    const veiculos = await db.all('SELECT * FROM veiculos WHERE cliente_id = ?', [cliente.id]);
    const ordens = await db.all(`SELECT o.*, v.placa, v.modelo FROM ordens o JOIN veiculos v ON o.veiculo_id = v.id WHERE v.cliente_id = ? ORDER BY o.id DESC`, [cliente.id]);
    res.json({ cliente, veiculos, ordens });
  } catch (erro) {
    res.status(500).json({ erro: "Erro ao acessar" });
  }
});

app.put('/aprovar-orcamento/:id', async (req, res) => {
  const { id } = req.params;
  try {
    await db.run("UPDATE ordens SET status = 'Em Conserto' WHERE id = ?", [id]);
    res.json({ sucesso: true });
  } catch (erro) {
    res.status(500).json({ sucesso: false });
  }
});

app.put('/recusar-orcamento/:id', async (req, res) => {
  const { id } = req.params;
  const { motivo } = req.body;
  try {
    const os = await db.get('SELECT observacao FROM ordens WHERE id = ?', [id]);
    const novaObservacao = `${os.observacao || ''}\n\n❌ RECUSADO: "${motivo}"`;
    await db.run("UPDATE ordens SET status = 'Em Análise', observacao = ? WHERE id = ?", [novaObservacao, id]);
    res.json({ sucesso: true });
  } catch (erro) {
    res.status(500).json({ sucesso: false });
  }
});

app.listen(PORT, () => {
    console.log(`🚀 Servidor rodando em http://localhost:${PORT}`);
});