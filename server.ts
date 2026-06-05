import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";

interface Product {
  id: string;
  name: string;
  type: "toner" | "cilindro";
  brand: string;
  model: string;
  code: string;
  stock: number;
  minStock: number;
  price: number;
  compatibilities: string[];
  imgUrl?: string;
}

interface Movimentacao {
  id: string;
  productId: string;
  productName: string;
  productType: "toner" | "cilindro";
  type: "entrada" | "saida";
  quantity: number;
  reason: string;
  notes: string;
  user: string;
  date: string;
}

interface Impressora {
  id: string;
  name: string;
  model: string;
  serialNumber: string;
  location: string;
  compatibleSupplies: string[];
  status: "operacional" | "manutencao";
  isColor?: boolean;
}

interface User {
  id: string;
  name: string;
  email: string;
  role: "admin" | "user";
  password?: string;
}

interface SolicitacaoItem {
  supplyType: "toner" | "cilindro";
  color?: "preto" | "amarelo" | "magenta" | "azul";
  quantity: number;
  productId?: string;
  productName?: string;
}

interface Solicitacao {
  id: string;
  printerId: string;
  printerName: string;
  printerModel: string;
  items: SolicitacaoItem[];
  reason: string;
  status: "pendente" | "entregue";
  requestDate: string;
  deliveryDate?: string;
  deliveryDays?: number;
  user: string;
}

interface Local {
  id: string;
  nome: string;
}

const DB_FILE = path.join(process.cwd(), "db.json");

// Initial mock database
const initialDb = {
  users: [
    { id: "u-1", name: "Administrador", email: "admin@tonerflow.com", role: "admin", password: "admin" },
    { id: "u-2", name: "Operador de Estoque", email: "user@tonerflow.com", role: "user", password: "user" }
  ],
  locais: [
    { id: "l-1", nome: "Gestão Cirúrgica" },
    { id: "l-2", nome: "Exames" },
    { id: "l-3", nome: "Centro Cirúrgico" },
    { id: "l-4", nome: "Recepção 1" },
    { id: "l-5", nome: "Recepção 2" },
    { id: "l-6", nome: "Recepção 3" },
    { id: "l-7", nome: "Recepção 4" },
    { id: "l-8", nome: "Recepção 5" },
    { id: "l-9", nome: "Recepção 6" },
    { id: "l-10", nome: "Recepção 7" },
    { id: "l-11", nome: "Recepção 8" },
    { id: "l-12", nome: "Recepção 9" },
    { id: "l-13", nome: "Recepção 10" },
    { id: "l-14", nome: "Posto de Enfermagem" }
  ] as Local[],
  products: [
    {
      id: "p-1",
      name: "Toner Brother TN-2420 Preto",
      type: "toner",
      brand: "Brother",
      model: "TN-2420",
      code: "TN2420",
      stock: 15,
      minStock: 5,
      price: 129.90,
      compatibilities: ["Brother HLL2350DW", "Brother MFCL2710DW"],
      imgUrl: ""
    },
    {
      id: "p-2",
      name: "Toner HP CF217A Preto",
      type: "toner",
      brand: "HP",
      model: "CF217A",
      code: "HP17A",
      stock: 2,
      minStock: 5,
      price: 99.00,
      compatibilities: ["HP LaserJet Pro M102w", "HP LaserJet Pro MFP M130fn"],
      imgUrl: ""
    },
    {
      id: "p-3",
      name: "Cilindro Brother DR-2400",
      type: "cilindro",
      brand: "Brother",
      model: "DR-2400",
      code: "DR2400",
      stock: 8,
      minStock: 3,
      price: 189.50,
      compatibilities: ["Brother HLL2350DW", "Brother MFCL2710DW"],
      imgUrl: ""
    },
    {
      id: "p-4",
      name: "Cilindro HP CF219A",
      type: "cilindro",
      brand: "HP",
      model: "CF219A",
      code: "HP19A",
      stock: 1,
      minStock: 3,
      price: 159.00,
      compatibilities: ["HP LaserJet Pro M102w", "HP LaserJet Pro MFP M130fn"],
      imgUrl: ""
    },
    {
      id: "p-5",
      name: "Toner Samsung MLT-D111S Preto",
      type: "toner",
      brand: "Samsung",
      model: "MLT-D111S",
      code: "MLT111",
      stock: 12,
      minStock: 4,
      price: 89.90,
      compatibilities: ["Samsung M2020", "Samsung M2070W"],
      imgUrl: ""
    }
  ] as Product[],
  movimentacoes: [
    {
      id: "m-1",
      productId: "p-1",
      productName: "Toner Brother TN-2420 Preto",
      productType: "toner",
      type: "entrada",
      quantity: 10,
      reason: "Compra de novos suprimentos",
      notes: "Nota fiscal NF-94827",
      user: "Administrador",
      date: "2026-05-20T10:30:00Z"
    },
    {
      id: "m-2",
      productId: "p-2",
      productName: "Toner HP CF217A Preto",
      productType: "toner",
      type: "saida",
      quantity: 3,
      reason: "Troca periódica no setor Financeiro",
      notes: "Impressora FIL-01",
      user: "Operador de Estoque",
      date: "2026-05-24T14:15:00Z"
    },
    {
      id: "m-3",
      productId: "p-4",
      productName: "Cilindro HP CF219A",
      productType: "cilindro",
      type: "saida",
      quantity: 1,
      reason: "Troca por desgaste de imagem",
      notes: "Unidade TI-03",
      user: "Administrador",
      date: "2026-05-25T09:00:00Z"
    }
  ] as Movimentacao[],
  solicitacoes: [] as Solicitacao[],
  impressoras: [
    {
      id: "i-1",
      name: "Impressora Refeitório Brother",
      model: "Brother MFCL2710DW",
      serialNumber: "BR392817A",
      location: "Refeitório - Térreo",
      compatibleSupplies: ["TN-2420", "DR-2400"],
      status: "operacional"
    },
    {
      id: "i-2",
      name: "HP LaserJet Financeiro",
      model: "HP LaserJet Pro M102w",
      serialNumber: "HP912837C",
      location: "Escritório Administrativo",
      compatibleSupplies: ["CF217A", "CF219A"],
      status: "operacional"
    },
    {
      id: "i-3",
      name: "Samsung TI Principal",
      model: "Samsung M2070W",
      serialNumber: "SAM22918F",
      location: "Suporte TI - Sala 12",
      compatibleSupplies: ["MLT-D111S"],
      status: "manutencao"
    }
  ] as Impressora[]
};

// Load or Seed Data
function loadDb() {
  try {
    if (fs.existsSync(DB_FILE)) {
      const content = fs.readFileSync(DB_FILE, "utf-8");
      return JSON.parse(content);
    }
  } catch (error) {
    console.error("Error loading DB file, rebuilding...", error);
  }
  saveDb(initialDb);
  return initialDb;
}

function saveDb(data: any) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), "utf-8");
  } catch (error) {
    console.error("Error saving DB file", error);
  }
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: "50mb" }));

  // JWT helper (simulated with Base64 JSON)
  const getUserFromToken = (authHeader?: string): User | null => {
    if (!authHeader || !authHeader.startsWith("Bearer ")) return null;
    try {
      const token = authHeader.split(" ")[1];
      if (token === "mock-admin-token") {
        return { id: "u-1", name: "Administrador", email: "admin@tonerflow.com", role: "admin" };
      }
      if (token === "mock-user-token") {
        return { id: "u-2", name: "Operador de Estoque", email: "user@tonerflow.com", role: "user" };
      }
      // Or try base64 decode
      const decodedPayload = Buffer.from(token, "base64").toString("utf-8");
      return JSON.parse(decodedPayload);
    } catch {
      return null;
    }
  };

  // Auth Middleware
  const authenticate = (req: any, res: any, next: any) => {
    const user = getUserFromToken(req.headers.authorization);
    if (!user) {
      return res.status(401).json({ error: "Sessão inválida ou expirada. Faça login novamente." });
    }
    req.user = user;
    next();
  };

  const requireAdmin = (req: any, res: any, next: any) => {
    if (!req.user || req.user.role !== "admin") {
      return res.status(403).json({ error: "Acesso negado. Apenas administradores têm permissão para essa ação." });
    }
    next();
  };

  // --- API ROUTES ---

  // Auth Endpoints
  app.post("/api/auth/login", (req, res) => {
    const { email, password } = req.body;
    const db = loadDb();
    const user = db.users.find((u: any) => u.email === email && u.password === password);

    if (!user) {
      return res.status(401).json({ error: "E-mail ou senha incorretos." });
    }

    // Generate simulated JWT: base64 of user properties containing id, name, email, role
    const payload = { id: user.id, name: user.name, email: user.email, role: user.role };
    const token = Buffer.from(JSON.stringify(payload)).toString("base64");

    res.json({
      token,
      user: payload
    });
  });

  app.get("/api/auth/me", (req, res) => {
    const user = getUserFromToken(req.headers.authorization);
    if (!user) {
      return res.status(401).json({ error: "Não autorizado" });
    }
    res.json({ user });
  });

  app.post("/api/auth/register", authenticate, requireAdmin, (req, res) => {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password || !role) {
      return res.status(400).json({ error: "Todos os campos de cadastro são obrigatórios." });
    }

    const db = loadDb();
    if (db.users.some((u: any) => u.email === email)) {
      return res.status(400).json({ error: "E-mail já cadastrado no sistema." });
    }

    const newUser = {
      id: "u-" + Date.now(),
      name,
      email,
      role,
      password
    };

    db.users.push(newUser);
    saveDb(db);

    res.status(201).json({
      message: "Usuário registrado com sucesso!",
      user: { id: newUser.id, name: newUser.name, email: newUser.email, role: newUser.role }
    });
  });

  app.get("/api/auth/users", authenticate, requireAdmin, (req, res) => {
    const db = loadDb();
    const cleanUsers = db.users.map((u: any) => ({ id: u.id, name: u.name, email: u.email, role: u.role }));
    res.json(cleanUsers);
  });

  app.delete("/api/auth/users/:id", authenticate, requireAdmin, (req, res) => {
    const db = loadDb();
    const { id } = req.params;
    if (id === "u-1") {
      return res.status(400).json({ error: "Não é possível revogar o administrador mestre do sistema." });
    }
    db.users = db.users.filter((u: any) => u.id !== id);
    saveDb(db);
    res.json({ message: "Usuário removido com sucesso!" });
  });

  // Supply/Products Endpoints
  app.get("/api/products", authenticate, (req, res) => {
    const db = loadDb();
    res.json(db.products);
  });

  app.post("/api/products", authenticate, (req, res) => {
    const { name, type, brand, model, code, stock, minStock, price, compatibilities, imgUrl } = req.body;
    if (!name || !type || !brand || !model || !code || stock === undefined || minStock === undefined || price === undefined) {
      return res.status(400).json({ error: "Por favor, preencha todos os campos obrigatórios." });
    }

    const db = loadDb();
    const newProduct: Product = {
      id: "p-" + Date.now(),
      name,
      type,
      brand,
      model,
      code,
      stock: parseInt(stock, 10),
      minStock: parseInt(minStock, 10),
      price: parseFloat(price),
      compatibilities: Array.isArray(compatibilities) ? compatibilities : [],
      imgUrl: imgUrl || ""
    };

    db.products.push(newProduct);
    saveDb(db);

    res.status(201).json(newProduct);
  });

  app.put("/api/products/:id", authenticate, (req, res) => {
    const { id } = req.params;
    const { name, type, brand, model, code, stock, minStock, price, compatibilities, imgUrl } = req.body;

    const db = loadDb();
    const index = db.products.findIndex((p: any) => p.id === id);
    if (index === -1) {
      return res.status(404).json({ error: "Produto não encontrado." });
    }

    const updatedProduct = {
      ...db.products[index],
      name: name || db.products[index].name,
      type: type || db.products[index].type,
      brand: brand || db.products[index].brand,
      model: model || db.products[index].model,
      code: code || db.products[index].code,
      stock: stock !== undefined ? parseInt(stock, 10) : db.products[index].stock,
      minStock: minStock !== undefined ? parseInt(minStock, 10) : db.products[index].minStock,
      price: price !== undefined ? parseFloat(price) : db.products[index].price,
      compatibilities: Array.isArray(compatibilities) ? compatibilities : db.products[index].compatibilities,
      imgUrl: imgUrl !== undefined ? imgUrl : db.products[index].imgUrl
    };

    db.products[index] = updatedProduct;
    saveDb(db);

    res.json(updatedProduct);
  });

  app.delete("/api/products/:id", authenticate, requireAdmin, (req, res) => {
    const { id } = req.params;
    const db = loadDb();
    const product = db.products.find((p: any) => p.id === id);
    if (!product) {
      return res.status(404).json({ error: "Produto não encontrado." });
    }

    db.products = db.products.filter((p: any) => p.id !== id);
    // clean movements of deleted product
    db.movimentacoes = db.movimentacoes.filter((m: any) => m.productId !== id);
    saveDb(db);

    res.json({ message: "Produto removido com sucesso!" });
  });

  // Movimentacoes Endpoints
  app.get("/api/movimentacoes", authenticate, (req, res) => {
    const db = loadDb();
    res.json(db.movimentacoes);
  });

  app.post("/api/products/:id/movimentar", authenticate, (req: any, res) => {
    const { id } = req.params;
    const { type, quantity, reason, notes } = req.body;

    const qInt = parseInt(quantity, 10);
    if (!type || !qInt || qInt <= 0 || !reason) {
      return res.status(400).json({ error: "Dados de movimentação inválidos (quantidade maior que zero, tipo e motivo são obrigatórios)." });
    }

    const db = loadDb();
    const productIndex = db.products.findIndex((p: any) => p.id === id);
    if (productIndex === -1) {
      return res.status(404).json({ error: "Produto não encontrado." });
    }

    const prod = db.products[productIndex];

    if (type === "saida" && prod.stock < qInt) {
      return res.status(400).json({ error: `Estoque insuficiente! Saldo atual é de ${prod.stock} unidade(s).` });
    }

    // Apply stock delta
    if (type === "entrada") {
      prod.stock += qInt;
    } else {
      prod.stock -= qInt;
    }

    db.products[productIndex] = prod;

    const newMov: Movimentacao = {
      id: "m-" + Date.now(),
      productId: id,
      productName: prod.name,
      productType: prod.type,
      type,
      quantity: qInt,
      reason,
      notes: notes || "",
      user: req.user.name,
      date: new Date().toISOString()
    };

    db.movimentacoes.unshift(newMov);
    saveDb(db);

    res.json({
      product: prod,
      movimentacao: newMov
    });
  });

  // Printers / Impressoras
  app.get("/api/impressoras", authenticate, (req, res) => {
    const db = loadDb();
    res.json(db.impressoras);
  });

  app.post("/api/impressoras", authenticate, (req, res) => {
    const { model, location, isColor, name, serialNumber, compatibleSupplies, status } = req.body;
    if (!model || !location) {
      return res.status(400).json({ error: "Dados da impressora incompletos." });
    }

    const db = loadDb();
    const newPrinter: Impressora = {
      id: "i-" + Date.now(),
      name: name || model,
      model,
      serialNumber: serialNumber || "N/A",
      location,
      compatibleSupplies: Array.isArray(compatibleSupplies) ? compatibleSupplies : [],
      status: status || "operacional",
      isColor: !!isColor
    };

    db.impressoras.push(newPrinter);
    saveDb(db);

    res.status(201).json(newPrinter);
  });

  app.put("/api/impressoras/:id", authenticate, (req, res) => {
    const { id } = req.params;
    const { model, location, isColor, name, serialNumber, compatibleSupplies, status } = req.body;

    const db = loadDb();
    const index = db.impressoras.findIndex((i: any) => i.id === id);
    if (index === -1) {
      return res.status(404).json({ error: "Impressora não encontrada." });
    }

    const updatedPrinter = {
      ...db.impressoras[index],
      name: name || db.impressoras[index].name,
      model: model || db.impressoras[index].model,
      serialNumber: serialNumber || db.impressoras[index].serialNumber,
      location: location || db.impressoras[index].location,
      compatibleSupplies: Array.isArray(compatibleSupplies) ? compatibleSupplies : db.impressoras[index].compatibleSupplies,
      status: status || db.impressoras[index].status,
      isColor: isColor !== undefined ? isColor : db.impressoras[index].isColor
    };

    db.impressoras[index] = updatedPrinter;
    saveDb(db);

    res.json(updatedPrinter);
  });

  app.delete("/api/impressoras/:id", authenticate, requireAdmin, (req, res) => {
    const { id } = req.params;
    const db = loadDb();
    const printer = db.impressoras.find((i: any) => i.id === id);
    if (!printer) {
      return res.status(404).json({ error: "Impressora não encontrada." });
    }

    db.impressoras = db.impressoras.filter((i: any) => i.id !== id);
    saveDb(db);

    res.json({ message: "Impressora removida com sucesso!" });
  });

  // --- LOCAIS (Locations) Endpoints ---
  app.get("/api/locais", authenticate, (req, res) => {
    const db = loadDb();
    const locais = db.locais || [];
    res.json(locais);
  });

  app.post("/api/locais", authenticate, (req, res) => {
    const { nome } = req.body;
    if (!nome || !nome.trim()) {
      return res.status(400).json({ error: "O nome do local é obrigatório." });
    }
    const db = loadDb();
    if (!db.locais) db.locais = [];
    const novoLocal: Local = {
      id: "l-" + Date.now(),
      nome: nome.trim()
    };
    db.locais.push(novoLocal);
    saveDb(db);
    res.status(201).json(novoLocal);
  });

  app.put("/api/locais/:id", authenticate, (req, res) => {
    const { id } = req.params;
    const { nome } = req.body;
    if (!nome || !nome.trim()) {
      return res.status(400).json({ error: "O nome do local é obrigatório." });
    }
    const db = loadDb();
    if (!db.locais) db.locais = [];
    const index = db.locais.findIndex((l: any) => l.id === id);
    if (index === -1) {
      return res.status(404).json({ error: "Local não encontrado." });
    }
    db.locais[index] = { id, nome: nome.trim() };
    saveDb(db);
    res.json(db.locais[index]);
  });

  // --- SOLICITAÇÕES Endpoints ---
  app.get("/api/solicitacoes", authenticate, (req, res) => {
    const db = loadDb();
    res.json(db.solicitacoes || []);
  });

  app.post("/api/solicitacoes", authenticate, (req: any, res) => {
    const { printerId, printerName, printerModel, items, reason } = req.body;
    if (!printerId || !items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: "Dados da solicitação incompletos." });
    }
    const db = loadDb();
    const novaSolicitacao: Solicitacao = {
      id: "s-" + Date.now(),
      printerId,
      printerName: printerName || "",
      printerModel: printerModel || "",
      items,
      reason: reason || "",
      status: "pendente",
      requestDate: new Date().toISOString(),
      user: req.user.name
    };
    if (!db.solicitacoes) db.solicitacoes = [];
    db.solicitacoes.push(novaSolicitacao);
    saveDb(db);
    res.status(201).json(novaSolicitacao);
  });

  app.put("/api/solicitacoes/:id/entregar", authenticate, (req: any, res) => {
    const { id } = req.params;
    const { deliveryDays } = req.body;
    const db = loadDb();
    if (!db.solicitacoes) db.solicitacoes = [];
    
    const index = db.solicitacoes.findIndex((s: any) => s.id === id);
    if (index === -1) {
      return res.status(404).json({ error: "Solicitação não encontrada." });
    }

    const solicitacao = db.solicitacoes[index];
    if (solicitacao.status === "entregue") {
      return res.status(400).json({ error: "Solicitação já foi entregue." });
    }

    solicitacao.status = "entregue";
    solicitacao.deliveryDate = new Date().toISOString();
    solicitacao.deliveryDays = deliveryDays ? parseInt(deliveryDays, 10) : undefined;

    // Find the printer to resolve compatible supplies
    const printer = db.impressoras.find((i: any) => i.id === solicitacao.printerId);

    // For each item in the solicitation, find matching product and add stock
    if (solicitacao.items && Array.isArray(solicitacao.items)) {
      for (const item of solicitacao.items) {
        // Find matching product by type, color, and printer compatibility
        let matchedProduct: any = null;
        if (printer) {
          const compatCodes = printer.compatibleSupplies || [];
          matchedProduct = db.products.find((p: any) => {
            if (p.type !== item.supplyType) return false;
            // Check if product code matches any of printer's compatible supplies
            const codeMatch = compatCodes.some((code: string) => 
              p.code === code || p.model === code || p.code.replace(/[-\s]/g, '') === code.replace(/[-\s]/g, '')
            );
            if (!codeMatch) return false;
            // For toner, also match color
            if (item.supplyType === "toner" && item.color) {
              return p.color === item.color || (!p.color && item.color === "preto") || p.name.toLowerCase().includes(item.color);
            }
            return true;
          });
        }

        if (matchedProduct) {
          const prodIndex = db.products.findIndex((p: any) => p.id === matchedProduct.id);
          if (prodIndex !== -1) {
            db.products[prodIndex].stock += item.quantity;

            const movement: Movimentacao = {
              id: "m-" + Date.now() + "-" + Math.random().toString(36).substr(2, 5),
              productId: matchedProduct.id,
              productName: matchedProduct.name,
              productType: matchedProduct.type,
              type: "entrada",
              quantity: item.quantity,
              reason: `Entrega de Solicitação #${solicitacao.id}`,
              notes: `Fornecedor entregou em ${deliveryDays || '?'} dias | ${solicitacao.reason}`,
              user: req.user.name,
              date: solicitacao.deliveryDate!
            };
            if (!db.movimentacoes) db.movimentacoes = [];
            db.movimentacoes.unshift(movement);
          }
        }
      }
    }

    db.solicitacoes[index] = solicitacao;
    saveDb(db);
    res.json(solicitacao);
  });

  app.delete("/api/locais/:id", authenticate, (req, res) => {
    const { id } = req.params;
    const db = loadDb();
    if (!db.locais) db.locais = [];
    const local = db.locais.find((l: any) => l.id === id);
    if (!local) {
      return res.status(404).json({ error: "Local não encontrado." });
    }
    db.locais = db.locais.filter((l: any) => l.id !== id);
    saveDb(db);
    res.json({ message: "Local removido com sucesso!" });
  });

  // --- VITE MIDDLEWARE AND SPA FALLBACK ---

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
