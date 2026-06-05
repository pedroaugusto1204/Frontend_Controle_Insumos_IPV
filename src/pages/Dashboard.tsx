import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Breadcrumb } from "../components/common/Breadcrumb";
import { Card } from "../components/common/Card";
import { Badge } from "../components/common/Badge";
import { Button } from "../components/common/Button";
import { Input } from "../components/common/Input";
import { Modal } from "../components/common/Modal";
import { Loader } from "../components/common/Loader";
import api from "../services/api";
import { Product, Movimentacao, Impressora, Solicitacao } from "../types";
import { toast } from "react-toastify";
import {
  Package,
  TrendingDown,
  AlertOctagon,
  ArrowRight,
  Plus,
  MinusSquare,
  DollarSign,
  Activity,
  ArrowUpRight,
  ClipboardList,
  Truck,
  Clock,
  CheckCircle2
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
  Legend
} from "recharts";

export const Dashboard: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [movements, setMovements] = useState<Movimentacao[]>([]);
  const [printers, setPrinters] = useState<Impressora[]>([]);
  const [loading, setLoading] = useState(true);

  // Quick actions modals state
  const [isMoveOutOpen, setIsMoveOutOpen] = useState(false);
  const [isSolicitacaoOpen, setIsSolicitacaoOpen] = useState(false);
  const [isEntregaOpen, setIsEntregaOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);


  // Form states for register manual outtake (Registrar Saída)
  const [selectedProductId, setSelectedProductId] = useState("");
  const [outQuantity, setOutQuantity] = useState("1");
  const [outReason, setOutReason] = useState("");
  const [outNotes, setOutNotes] = useState("");
  const [outTicketId, setOutTicketId] = useState("");
  const [outTechnician, setOutTechnician] = useState("");
  const [outSupplyType, setOutSupplyType] = useState<"toner" | "cilindro">("toner");
  const [outColor, setOutColor] = useState<"preto" | "amarelo" | "magenta" | "azul">("preto");
  const [outPercentage, setOutPercentage] = useState("");
  const [outLocation, setOutLocation] = useState("");

  const [technicianUsers, setTechnicianUsers] = useState<{ id: string; name: string }[]>([]);
  const [locais, setLocais] = useState<{ id: string; nome: string }[]>([]);
  const [solicitacoes, setSolicitacoes] = useState<Solicitacao[]>([]);

  // Form states for register solicitation
  const [solPrinterId, setSolPrinterId] = useState("");
  const [solSupplyType, setSolSupplyType] = useState<"toner" | "cilindro">("toner");
  const [solCilindroQty, setSolCilindroQty] = useState("1");
  const [solTonerPretoQty, setSolTonerPretoQty] = useState("0");
  const [solTonerAzulQty, setSolTonerAzulQty] = useState("0");
  const [solTonerAmareloQty, setSolTonerAmareloQty] = useState("0");
  const [solTonerMagentaQty, setSolTonerMagentaQty] = useState("0");
  const [solReason, setSolReason] = useState("");

  // Form states for register delivery
  const [entregaDays, setEntregaDays] = useState("");

  // Pending solicitations
  const pendingSolicitacoes = solicitacoes.filter((s) => s.status === "pendente");
  const selectedSolPrinter = printers.find((p) => p.id === solPrinterId);

  const daysSinceRequest = (requestDate: string) => {
    const now = new Date();
    const req = new Date(requestDate);
    const diff = Math.floor((now.getTime() - req.getTime()) / (1000 * 60 * 60 * 24));
    return diff;
  };

  const loadData = async () => {
    try {
      const [pRes, mRes, iRes, uRes, lRes, sRes] = await Promise.all([
        api.get("/products"),
        api.get("/movimentacoes"),
        api.get("/impressoras"),
        api.get("/auth/users"),
        api.get("/locais"),
        api.get("/solicitacoes")
      ]);
      setProducts(pRes.data);
      setMovements(mRes.data);
      setPrinters(iRes.data);
      setTechnicianUsers(uRes.data);
      setLocais(lRes.data);
      setSolicitacoes(sRes.data);
    } catch (err: any) {
      toast.error("Erro ao carregar dados do dashboard.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Compute stat totals
  const totalStock = products.reduce((acc, curr) => acc + curr.stock, 0);
  const lowStockItems = products.filter((p) => p.stock <= p.minStock);
  const totalAlerts = lowStockItems.length;

  const handleQuickMoveOut = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProductId) {
      toast.warn("Selecione o produto.");
      return;
    }
    const q = parseInt(outQuantity, 10);
    if (!q || q <= 0) {
      toast.warn("Quantidade deve ser maior que zero.");
      return;
    }
    if (!outTicketId || !outTechnician || !outPercentage || !outReason || !outLocation) {
      toast.warn("Preencha todos os campos obrigatórios (Chamado, Técnico, Porcentagem, Local e Motivo).");
      return;
    }

    setActionLoading(true);
    try {
      await api.post(`/products/${selectedProductId}/movimentar`, {
        type: "saida",
        quantity: q,
        reason: outReason,
        notes: `Chamado: ${outTicketId} | Técnico: ${outTechnician} | Tipo: ${outSupplyType} | Cor: ${outSupplyType === 'toner' ? outColor : 'N/A'} | Restante: ${outPercentage}% | Local: ${outLocation} | ${outNotes}`
      });
      toast.success("Saída de estoque registrada com sucesso!");
      setIsMoveOutOpen(false);
      
      // Reset form variables
      setSelectedProductId("");
      setOutQuantity("1");
      setOutReason("");
      setOutNotes("");
      setOutTicketId("");
      setOutTechnician("");
      setOutPercentage("");
      setOutLocation("");
      
      loadData();
    } catch (err: any) {
      toast.error(err.message || "Erro ao registrar saída.");
    } finally {
      setActionLoading(false);
    }
  };


  const handleRegisterSolicitacao = async (e: React.FormEvent) => {
    e.preventDefault();
    const printer = printers.find(p => p.id === solPrinterId);
    if (!printer) {
      toast.warn("Selecione a impressora.");
      return;
    }

    // Build items array based on supply type and printer color
    const items: { supplyType: "toner" | "cilindro"; color?: string; quantity: number }[] = [];

    if (solSupplyType === "cilindro") {
      const q = parseInt(solCilindroQty, 10);
      if (!q || q <= 0) {
        toast.warn("Quantidade de cilindros deve ser maior que zero.");
        return;
      }
      items.push({ supplyType: "cilindro", quantity: q });
    } else {
      // Toner
      if (printer.isColor) {
        const qPreto = parseInt(solTonerPretoQty, 10) || 0;
        const qAzul = parseInt(solTonerAzulQty, 10) || 0;
        const qAmarelo = parseInt(solTonerAmareloQty, 10) || 0;
        const qMagenta = parseInt(solTonerMagentaQty, 10) || 0;

        if (qPreto + qAzul + qAmarelo + qMagenta <= 0) {
          toast.warn("Informe ao menos 1 toner de alguma cor.");
          return;
        }

        if (qPreto > 0) items.push({ supplyType: "toner", color: "preto", quantity: qPreto });
        if (qAzul > 0) items.push({ supplyType: "toner", color: "azul", quantity: qAzul });
        if (qAmarelo > 0) items.push({ supplyType: "toner", color: "amarelo", quantity: qAmarelo });
        if (qMagenta > 0) items.push({ supplyType: "toner", color: "magenta", quantity: qMagenta });
      } else {
        const qPreto = parseInt(solTonerPretoQty, 10) || 0;
        if (qPreto <= 0) {
          toast.warn("Quantidade de toner preto deve ser maior que zero.");
          return;
        }
        items.push({ supplyType: "toner", color: "preto", quantity: qPreto });
      }
    }

    setActionLoading(true);
    try {
      await api.post("/solicitacoes", {
        printerId: printer.id,
        printerName: printer.name,
        printerModel: printer.model,
        items,
        reason: solReason || `Solicitação para ${printer.name} (${printer.model})`
      });
      toast.success("Solicitação registrada! Aguardando entrega do fornecedor.");
      setIsSolicitacaoOpen(false);

      // Reset
      setSolPrinterId("");
      setSolSupplyType("toner");
      setSolCilindroQty("1");
      setSolTonerPretoQty("0");
      setSolTonerAzulQty("0");
      setSolTonerAmareloQty("0");
      setSolTonerMagentaQty("0");
      setSolReason("");

      loadData();
    } catch (err: any) {
      toast.error(err.message || "Erro ao processar solicitação.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmEntrega = async (solicitacaoId: string) => {
    const days = parseInt(entregaDays, 10);

    setActionLoading(true);
    try {
      await api.put(`/solicitacoes/${solicitacaoId}/entregar`, {
        deliveryDays: days || undefined
      });
      toast.success("Entrega confirmada! Estoque atualizado automaticamente.");
      setEntregaDays("");
      loadData();
    } catch (err: any) {
      toast.error(err.message || "Erro ao confirmar entrega.");
    } finally {
      setActionLoading(false);
    }
  };

  // Build chart consumption stats (simulate monthly charts using the real movements list)
  const buildChartsData = () => {
    // Generate months index mappings
    const monthlySummary: { [key: string]: { name: string; entradas: number; saidas: number } } = {
      "01": { name: "Jan", entradas: 0, saidas: 0 },
      "02": { name: "Fev", entradas: 0, saidas: 0 },
      "03": { name: "Mar", entradas: 0, saidas: 0 },
      "04": { name: "Abr", entradas: 0, saidas: 0 },
      "05": { name: "Mai", entradas: 0, saidas: 0 },
      "06": { name: "Jun", entradas: 0, saidas: 0 },
      "07": { name: "Jul", entradas: 0, saidas: 0 },
      "08": { name: "Ago", entradas: 0, saidas: 0 },
      "09": { name: "Set", entradas: 0, saidas: 0 },
      "10": { name: "Out", entradas: 0, saidas: 0 },
      "11": { name: "Nov", entradas: 0, saidas: 0 },
      "12": { name: "Dez", entradas: 0, saidas: 0 }
    };

    // Fill data if any
    movements.forEach((mov) => {
      try {
        const date = new Date(mov.date);
        const monthKey = String(date.getMonth() + 1).padStart(2, "0");
        if (monthlySummary[monthKey]) {
          if (mov.type === "entrada") {
            monthlySummary[monthKey].entradas += mov.quantity;
          } else {
            monthlySummary[monthKey].saidas += mov.quantity;
          }
        }
      } catch (e) {
        // ignore parsing glitches
      }
    });

    // We can filter to provide only relevant months or current semester to avoid wide graphs
    return Object.values(monthlySummary).slice(0, 6); // returns Jan-Jun as seed
  };

  const chartData = buildChartsData();

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center flex-1 h-[60vh]">
        <Loader size="lg" />
        <span className="text-sm text-gray-400 mt-2">Buscando dados estatísticos...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6" id="dashboard-page-container">
      {/* Breadcrumb section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <Breadcrumb items={[{ label: "Painel Geral", active: true }]} />
          <h2 className="text-2xl font-black text-gray-950 dark:text-white uppercase tracking-tight flex items-center gap-2">
            <Activity className="w-6 h-6 text-teal-650 dark:text-teal-400" />
            Dashboard de Estoque
          </h2>
          <p className="text-xs text-gray-400">Atividades, saldos financeiros e estatísticas gerais de consumo.</p>
        </div>
        <div className="flex items-center gap-2">
          {/* Quick Action buttons */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsMoveOutOpen(true)}
            icon={<MinusSquare className="w-4 h-4 text-rose-505" />}
          >
            Registrar Saída
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsSolicitacaoOpen(true)}
            icon={<ClipboardList className="w-4 h-4 text-teal-605" />}
          >
            Registrar Solicitação
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsEntregaOpen(true)}
            icon={<Truck className="w-4 h-4 text-emerald-600" />}
          >
            Registrar Entrega
            {pendingSolicitacoes.length > 0 && (
              <span className="ml-1.5 inline-flex items-center justify-center w-5 h-5 rounded-full bg-amber-500 text-white text-[10px] font-bold">
                {pendingSolicitacoes.length}
              </span>
            )}
          </Button>
        </div>
      </div>

      {/* Main Top Statistics Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total supplies count */}
        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 flex items-center gap-4 shadow-2xs">
          <div className="w-12 h-12 rounded-xl bg-teal-50 dark:bg-teal-950/40 text-teal-650 dark:text-teal-400 flex items-center justify-center font-bold">
            <Package className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[10px] font-bold font-mono text-gray-400 uppercase tracking-wider">Produtos Cadastrados</p>
            <p className="text-2xl font-black text-gray-900 dark:text-white leading-tight mt-0.5">{products.length}</p>
            <p className="text-[10px] text-gray-400 mt-1">Toners: {products.filter(p => p.type === 'toner').length} · Cilindros: {products.filter(p => p.type === 'cilindro').length}</p>
          </div>
        </div>

        {/* Total physical stock count */}
        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 flex items-center gap-4 shadow-2xs">
          <div className="w-12 h-12 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold">
            <ClipboardList className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[10px] font-bold font-mono text-gray-400 uppercase tracking-wider">Total em Estoque</p>
            <p className="text-2xl font-black text-gray-900 dark:text-white leading-tight mt-0.5">{totalStock} <span className="text-xs font-semibold text-gray-400">un.</span></p>
            <p className="text-[10px] text-gray-400 mt-1">Média: {products.length > 0 ? (totalStock / products.length).toFixed(1) : 0} por produto</p>
          </div>
        </div>


        {/* Low Stock Alerts */}
        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 flex items-center gap-4 shadow-2xs">
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-bold ${
            totalAlerts > 0
              ? "bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400"
              : "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400"
          }`}>
            <AlertOctagon className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[10px] font-bold font-mono text-gray-400 uppercase tracking-wider">Alertas críticos</p>
            <p className={`text-2xl font-black leading-tight mt-0.5 ${totalAlerts > 0 ? "text-rose-600" : "text-gray-900 dark:text-white"}`}>{totalAlerts}</p>
            <p className="text-[10px] text-gray-400 mt-1">
              {totalAlerts > 0 ? "Suprimentos abaixo do estoque mínimo!" : "Nenhum suprimento crítico."}
            </p>
          </div>
        </div>
      </div>

      {/* Main Charts & Low Stock Items Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* consumption bar chart */}
        <Card title="Gráficos de Consumo Mensal" subtitle="Entradas vs Saídas registradas nos últimos meses" className="lg:col-span-2">
          <div className="h-64 sm:h-72 mt-2 w-full text-xs">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorEntradas" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0d9488" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#0d9488" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorSaidas" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" className="stroke-gray-150 dark:stroke-slate-800" />
                <XAxis dataKey="name" tick={{ fill: "#9ca3af" }} />
                <YAxis tick={{ fill: "#9ca3af" }} />
                <Tooltip contentStyle={{ backgroundColor: "#1e293b", borderColor: "#334155", color: "#f8fafc" }} />
                <Legend iconType="circle" />
                <Area name="Entradas (unidades)" type="monotone" dataKey="entradas" stroke="#0d9488" fillOpacity={1} fill="url(#colorEntradas)" strokeWidth={2} />
                <Area name="Saídas (unidades)" type="monotone" dataKey="saidas" stroke="#6366f1" fillOpacity={1} fill="url(#colorSaidas)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Low Stock supplies visual list */}
        <Card title="Produtos Críticos / Baixo Estoque" subtitle="Lista contendo alertas imediatos de reposição">
          <div className="space-y-3.5 mt-2 max-h-[17.5rem] overflow-y-auto pr-1">
            {lowStockItems.length === 0 ? (
              <div className="py-12 text-center text-xs text-gray-400 font-medium">
                Soberbo! Nenhum item cadastrado está abaixo do estoque mínimo.
              </div>
            ) : (
              lowStockItems.map((item) => (
                <div key={item.id} className="flex items-center justify-between p-3 rounded-xl border border-rose-100 dark:border-rose-950/20 bg-rose-500/5 dark:bg-rose-500/10 hover:scale-[1.01] transition-transform">
                  <div className="overflow-hidden pr-3">
                    <h4 className="text-xs font-bold text-gray-900 dark:text-white truncate" title={item.name}>{item.name}</h4>
                    <p className="text-[10px] font-mono text-gray-400 mt-0.5 uppercase">{item.brand} · Código: {item.code}</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <Badge color="red">
                      {item.stock} / {item.minStock} un.
                    </Badge>
                    <p className="text-[10px] text-rose-500 font-bold font-mono mt-1">Repor rápido!</p>
                  </div>
                </div>
              ))
            )}
          </div>
          <div className="mt-4 pt-3 border-t border-gray-100 dark:border-slate-800/80 text-center">
            <Link to="/toners" className="inline-flex items-center gap-1.5 text-xs text-teal-650 hover:underline font-bold dark:text-teal-400 cursor-pointer">
              Ver todos os suprimentos <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </Card>
      </div>

      {/* Latest movements list & Compatibility links */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card title="Últimas Movimentações Realizadas" subtitle="Timeline com as movimentações mais recentes" className="lg:col-span-2">
          <div className="flow-root mt-2 max-h-80 overflow-y-auto pr-1">
            {movements.length === 0 ? (
              <div className="py-12 text-center text-xs text-gray-450">
                Nenhuma movimentação de suprimento registrada ainda no sistema.
              </div>
            ) : (
              <ul className="-mb-8">
                {movements.slice(0, 5).map((mov, idx) => (
                  <li key={mov.id}>
                    <div className="relative pb-8">
                      {idx !== 4 && (
                        <span className="absolute top-4 left-4 -ml-px h-full w-0.5 bg-gray-200 dark:bg-slate-800" aria-hidden="true" />
                      )}
                      <div className="relative flex space-x-3">
                        <div>
                          <span className={`h-8 w-8 rounded-full flex items-center justify-center ring-8 ring-white dark:ring-slate-900 ${
                            mov.type === "entrada"
                              ? "bg-teal-50 text-teal-600 dark:bg-teal-950/40 dark:text-teal-450"
                              : "bg-indigo-50 text-indigo-650 dark:bg-indigo-950/40 dark:text-indigo-400"
                          }`}>
                            {mov.type === "entrada" ? <Plus className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                          </span>
                        </div>
                        <div className="flex-1 min-w-0 pt-1.5">
                          <div className="flex items-center justify-between gap-4">
                            <div>
                              <p className="text-xs text-gray-500 dark:text-gray-400">
                                <strong className="font-bold text-gray-800 dark:text-slate-100">{mov.productName}</strong>
                              </p>
                              <p className="text-[11px] text-slate-450 mt-0.5 leading-relaxed">
                                {mov.type === "entrada" ? "Entrada" : "Saída"} de <strong className="font-semibold text-gray-600 dark:text-slate-350">{mov.quantity} unidade(s)</strong> por motivo de: <span className="italic">{mov.reason}</span>
                              </p>
                            </div>
                            <div className="text-right flex-shrink-0">
                              <span className="text-[10px] text-gray-400 font-mono">
                                {new Date(mov.date).toLocaleDateString("pt-BR")} {new Date(mov.date).toLocaleTimeString("pt-BR", { hour: '2-digit', minute: '2-digit' })}
                              </span>
                              <p className="text-[9px] font-mono font-semibold uppercase text-teal-600 dark:text-teal-400 mt-0.5">Por: {mov.user}</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="mt-4 pt-3 border-t border-gray-100 dark:border-slate-800/80 text-center">
            <Link to="/movimentacoes" className="inline-flex items-center gap-1.5 text-xs text-teal-650 hover:underline font-bold dark:text-teal-400 cursor-pointer">
              Histórico Completo de Movimentações <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </Card>

        {/* Quick Help compatibility guidelines card */}
        <Card title="Ajuda de compatibilidade" subtitle="Garantia de substituição sem avarias de cilindros ou toners">
          <div className="space-y-2 mt-2 text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
            <p>
              Antes de efetuar uma <strong>saída de mercadoria</strong> para troca periódica, confirme se o modelo da impressora e o código do suprimento coincidem perfeitamente:
            </p>
            <ul className="list-disc pl-5 space-y-1 mt-1 text-[11px]">
              <li>A Brother 2710DW requer os cartuchos de toner <strong>TN-2420</strong> e cilindros fotocondutores <strong>DR-2400</strong>.</li>
              <li>Série Pro M102 da HP requer cartuchos de toner <strong>CF217A</strong> e rolos de imagem <strong>CF219A</strong>.</li>
              <li>A Samsung M2070W opera com o cartucho de toner monolítico <strong>MLT-D111S</strong>.</li>
            </ul>
            <div className="p-3 bg-teal-50 dark:bg-slate-800/50 rounded-lg text-[11px] text-teal-800 dark:text-teal-400 border border-teal-100 dark:border-transparent mt-4 font-mono">
              💡 <strong>Dica:</strong> Em caso de defeito de impressão, registre a troca especificando o motivo &quot;Manutenção/Avaria de imagem&quot; e lance o relatório técnico associado.
            </div>
          </div>
        </Card>
      </div>

      {/* MODAL Action 1: Register Outtake (Registrar Saída) */}
      <Modal isOpen={isMoveOutOpen} onClose={() => setIsMoveOutOpen(false)} title="Registrar Saída de Estoque">
        <form onSubmit={handleQuickMoveOut} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              type="text"
              label="ID do Chamado"
              required
              placeholder="Ex: #9482"
              value={outTicketId}
              onChange={(e) => setOutTicketId(e.target.value)}
            />
            <Input
              as="select"
              label="Técnico Responsável"
              required
              value={outTechnician}
              onChange={(e) => setOutTechnician(e.target.value)}
              options={[
                { value: "", label: "-- Selecione o Técnico --" },
                ...(Array.isArray(technicianUsers) ? technicianUsers : []).map((u) => ({ value: u.name, label: u.name }))
              ]}
            />
          </div>

          <Input
            as="select"
            label="Produto a retirar"
            required
            value={selectedProductId}
            onChange={(e) => setSelectedProductId(e.target.value)}
            options={[
              { value: "", label: "-- Escolha um Produto --" },
              ...(Array.isArray(products) ? products : []).map((p) => ({ value: p.id, label: `(${p.stock} un. restantes) ${p.name}` }))
            ]}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <Input
              as="select"
              label="Tipo de Suprimento"
              required
              value={outSupplyType}
              onChange={(e) => setOutSupplyType(e.target.value as any)}
              options={[
                { value: "toner", label: "Toner" },
                { value: "cilindro", label: "Cilindro" }
              ]}
            />
            
            {outSupplyType === "toner" ? (
              <Input
                as="select"
                label="Cor"
                required
                value={outColor}
                onChange={(e) => setOutColor(e.target.value as any)}
                options={[
                  { value: "preto", label: "Preto" },
                  { value: "amarelo", label: "Amarelo" },
                  { value: "magenta", label: "Magenta" },
                  { value: "azul", label: "Azul" }
                ]}
              />
            ) : (
              <div className="flex flex-col">
                <label className="block mb-1.5 text-xs font-semibold text-gray-500">Cor</label>
                <div className="py-2 px-3 bg-gray-50 dark:bg-slate-800 rounded-lg text-sm text-gray-400 font-bold border dark:border-slate-700 opacity-60">
                  N/A (Cilindro)
                </div>
              </div>
            )}

            <Input
              as="select"
              label="% Restante no Antigo"
              required
              value={outPercentage}
              onChange={(e) => setOutPercentage(e.target.value)}
              options={[
                { value: "", label: "-- Selecione % --" },
                ...Array.from({ length: 100 }, (_, i) => ({
                  value: String(i + 1),
                  label: `${i + 1}%`
                }))
              ]}
            />
          </div>

          <Input
            as="select"
            label="Local da Troca"
            required
            value={outLocation}
            onChange={(e) => setOutLocation(e.target.value)}
            options={[
              { value: "", label: "-- Selecione o Local --" },
              ...(Array.isArray(locais) ? locais : []).map((l) => ({ value: l.nome, label: l.nome }))
            ]}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              type="number"
              label="Quantidade a retirar"
              required
              min="1"
              value={outQuantity}
              onChange={(e) => setOutQuantity(e.target.value)}
            />
            <Input
              type="text"
              label="Motivo da Retirada"
              required
              placeholder="Ex: Troca periódica"
              value={outReason}
              onChange={(e) => setOutReason(e.target.value)}
            />
          </div>

          <Input
            as="textarea"
            label="Observações Adicionais"
            placeholder="Detalhes extras..."
            value={outNotes}
            onChange={(e) => setOutNotes(e.target.value)}
          />

          <div className="flex items-center justify-end gap-2.5 pt-4">
            <Button variant="secondary" type="button" onClick={() => setIsMoveOutOpen(false)} disabled={actionLoading}>
              Voltar
            </Button>
            <Button variant="danger" type="submit" loading={actionLoading}>
              Confirmar Saída de Suprimento
            </Button>
          </div>
        </form>
      </Modal>


      {/* MODAL Action 3: Register Solicitação */}
      <Modal isOpen={isSolicitacaoOpen} onClose={() => setIsSolicitacaoOpen(false)} title="Nova Solicitação ao Fornecedor">
        <form onSubmit={handleRegisterSolicitacao} className="space-y-4">
          <div className="p-3 bg-teal-50 dark:bg-teal-950/20 border border-teal-100 dark:border-teal-900/40 rounded-xl text-[11px] text-teal-700 dark:text-teal-400 leading-relaxed">
            <strong>💡 Dica:</strong> Registre aqui os suprimentos que você está solicitando ao fornecedor. Quando os itens forem entregues, use "Registrar Entrega" para dar baixa e atualizar o estoque automaticamente.
          </div>

          <Input
            as="select"
            label="Impressora"
            required
            value={solPrinterId}
            onChange={(e) => {
              setSolPrinterId(e.target.value);
              setSolTonerPretoQty("0");
              setSolTonerAzulQty("0");
              setSolTonerAmareloQty("0");
              setSolTonerMagentaQty("0");
              setSolCilindroQty("1");
            }}
            options={[
              { value: "", label: "-- Selecione a Impressora --" },
              ...(Array.isArray(printers) ? printers : []).map((p) => ({ value: p.id, label: `${p.name} (${p.model}) ${p.isColor ? '🎨' : '⬛'}` }))
            ]}
          />

          {selectedSolPrinter && (
            <div className="p-2.5 bg-gray-50 dark:bg-slate-800/50 rounded-lg border dark:border-slate-700/50">
              <p className="text-[10px] font-bold font-mono text-gray-400 uppercase tracking-wider mb-1">Impressora Selecionada</p>
              <p className="text-xs font-bold text-gray-800 dark:text-white">{selectedSolPrinter.name} — <span className="text-gray-500">{selectedSolPrinter.model}</span></p>
              <p className="text-[10px] text-gray-400 mt-0.5">
                {selectedSolPrinter.isColor ? "🎨 Colorida" : "⬛ Preto e Branco"} · {selectedSolPrinter.location}
              </p>
            </div>
          )}

          <Input
            as="select"
            label="Tipo de Suprimento"
            required
            value={solSupplyType}
            onChange={(e) => setSolSupplyType(e.target.value as any)}
            options={[
              { value: "toner", label: "Toner" },
              { value: "cilindro", label: "Cilindro" }
            ]}
          />

          {solSupplyType === "cilindro" ? (
            <Input
              type="number"
              label="Quantidade de Cilindros"
              required
              min="1"
              value={solCilindroQty}
              onChange={(e) => setSolCilindroQty(e.target.value)}
            />
          ) : (
            <>
              {selectedSolPrinter && !selectedSolPrinter.isColor ? (
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="w-3 h-3 rounded-full bg-gray-800 dark:bg-gray-300 inline-block" />
                    <label className="text-xs font-semibold text-gray-600 dark:text-gray-300">Toner Preto (automático — impressora P&B)</label>
                  </div>
                  <Input
                    type="number"
                    label="Quantidade"
                    required
                    min="1"
                    value={solTonerPretoQty}
                    onChange={(e) => setSolTonerPretoQty(e.target.value)}
                  />
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-[11px] font-bold font-mono text-gray-400 uppercase tracking-wider">Quantidade por cor solicitada</p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-gray-800 dark:bg-gray-300 inline-block" />
                        <label className="text-[11px] font-bold text-gray-700 dark:text-gray-200">Preto</label>
                      </div>
                      <input
                        type="number"
                        min="0"
                        className="w-full px-3 py-2 text-sm font-bold rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-teal-500 focus:border-transparent outline-none transition-all"
                        value={solTonerPretoQty}
                        onChange={(e) => setSolTonerPretoQty(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-blue-500 inline-block" />
                        <label className="text-[11px] font-bold text-blue-600 dark:text-blue-400">Azul</label>
                      </div>
                      <input
                        type="number"
                        min="0"
                        className="w-full px-3 py-2 text-sm font-bold rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                        value={solTonerAzulQty}
                        onChange={(e) => setSolTonerAzulQty(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-yellow-500 inline-block" />
                        <label className="text-[11px] font-bold text-yellow-600 dark:text-yellow-500">Amarelo</label>
                      </div>
                      <input
                        type="number"
                        min="0"
                        className="w-full px-3 py-2 text-sm font-bold rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-yellow-500 focus:border-transparent outline-none transition-all"
                        value={solTonerAmareloQty}
                        onChange={(e) => setSolTonerAmareloQty(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-pink-500 inline-block" />
                        <label className="text-[11px] font-bold text-pink-600 dark:text-pink-400">Magenta</label>
                      </div>
                      <input
                        type="number"
                        min="0"
                        className="w-full px-3 py-2 text-sm font-bold rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-pink-500 focus:border-transparent outline-none transition-all"
                        value={solTonerMagentaQty}
                        onChange={(e) => setSolTonerMagentaQty(e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          <Input
            type="text"
            label="Motivo / Justificativa"
            placeholder="Ex: Troca periódica"
            value={solReason}
            onChange={(e) => setSolReason(e.target.value)}
          />

          <div className="flex items-center justify-end gap-2.5 pt-4">
            <Button variant="secondary" type="button" onClick={() => setIsSolicitacaoOpen(false)} disabled={actionLoading}>
              Cancelar
            </Button>
            <Button variant="primary" type="submit" loading={actionLoading}>
              Enviar Solicitação
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL Action 4: Register Entrega */}
      <Modal isOpen={isEntregaOpen} onClose={() => setIsEntregaOpen(false)} title="Registrar Entrega de Suprimentos">
        <div className="space-y-4">
          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/40 rounded-xl text-[11px] text-emerald-700 dark:text-emerald-400 leading-relaxed">
            <strong>📦 Entregas pendentes:</strong> Selecione uma solicitação abaixo e confirme a entrega. O estoque será atualizado automaticamente com os itens recebidos.
          </div>

          {pendingSolicitacoes.length === 0 ? (
            <div className="text-center py-12">
              <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto mb-3 opacity-60" />
              <p className="text-sm font-bold text-gray-500 dark:text-gray-400">Nenhuma solicitação pendente</p>
              <p className="text-[11px] text-gray-400 mt-1">Todas as solicitações já foram entregues ou não há solicitações registradas.</p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
              {pendingSolicitacoes.map((sol) => {
                const days = daysSinceRequest(sol.requestDate);
                return (
                  <div
                    key={sol.id}
                    className="p-4 rounded-xl border border-amber-100 dark:border-amber-900/30 bg-amber-50/50 dark:bg-amber-950/10 hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <Badge color="yellow">
                            <Clock className="w-3 h-3 mr-1" />
                            Pendente
                          </Badge>
                          <span className="text-[10px] font-mono text-gray-400">
                            {days} dia{days !== 1 ? 's' : ''} aguardando
                          </span>
                        </div>
                        <p className="text-xs font-bold text-gray-900 dark:text-white">
                          {sol.printerName || "Impressora"} <span className="text-gray-400 font-normal">({sol.printerModel})</span>
                        </p>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {sol.items && sol.items.map((item, idx) => (
                            <span
                              key={idx}
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold ${
                                item.supplyType === 'cilindro' 
                                  ? 'bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-gray-300'
                                  : item.color === 'preto' ? 'bg-gray-200 dark:bg-slate-700 text-gray-800 dark:text-gray-200'
                                  : item.color === 'azul' ? 'bg-blue-100 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                                  : item.color === 'amarelo' ? 'bg-yellow-100 dark:bg-yellow-950/40 text-yellow-700 dark:text-yellow-300'
                                  : item.color === 'magenta' ? 'bg-pink-100 dark:bg-pink-950/40 text-pink-700 dark:text-pink-300'
                                  : 'bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-gray-300'
                              }`}
                            >
                              {item.quantity}x {item.supplyType === 'cilindro' ? 'Cilindro' : `Toner ${item.color ? item.color.charAt(0).toUpperCase() + item.color.slice(1) : ''}`}
                            </span>
                          ))}
                        </div>
                        {sol.reason && (
                          <p className="text-[10px] text-gray-400 mt-1.5 italic">"{sol.reason}"</p>
                        )}
                        <p className="text-[10px] font-mono text-gray-400 mt-1">
                          Solicitado por <strong>{sol.user}</strong> em {new Date(sol.requestDate).toLocaleDateString("pt-BR")}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 pt-3 border-t border-amber-100 dark:border-amber-900/30 flex items-end gap-3">
                      <div className="flex-1">
                        <label className="block mb-1 text-[10px] font-bold font-mono text-gray-400 uppercase tracking-wider">
                          Em quantos dias chegou?
                        </label>
                        <input
                          type="number"
                          min="0"
                          placeholder="Ex: 5"
                          className="w-full px-3 py-2 text-sm font-bold rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none transition-all"
                          value={entregaDays}
                          onChange={(e) => setEntregaDays(e.target.value)}
                        />
                      </div>
                      <Button
                        variant="primary"
                        size="sm"
                        loading={actionLoading}
                        onClick={() => handleConfirmEntrega(sol.id)}
                        icon={<CheckCircle2 className="w-4 h-4" />}
                      >
                        Confirmar Entrega
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="flex items-center justify-end pt-2">
            <Button variant="secondary" type="button" onClick={() => setIsEntregaOpen(false)}>
              Fechar
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
