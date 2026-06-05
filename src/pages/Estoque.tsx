import React, { useState, useEffect } from "react";
import { Breadcrumb } from "../components/common/Breadcrumb";
import { Card } from "../components/common/Card";
import { Badge } from "../components/common/Badge";
import { Button } from "../components/common/Button";
import { Input } from "../components/common/Input";
import { Modal } from "../components/common/Modal";
import api from "../services/api";
import { Impressora, Product, Solicitacao } from "../types";
import { toast } from "react-toastify";
import {
  Package,
  Printer,
  Palette,
  CircleDot,
  MinusSquare,
  Plus,
  ClipboardList,
  Truck,
  Clock,
  CheckCircle2,
  Bell,
  Settings2
} from "lucide-react";

interface PrinterStockRow {
  printer: Impressora;
  cilindrosStock: number;
  tonerPreto: number;
  tonerAzul: number;
  tonerAmarelo: number;
  tonerMagenta: number;
  criticalityScore: number;
}

export const Estoque: React.FC = () => {
  const [printers, setPrinters] = useState<Impressora[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [solicitacoes, setSolicitacoes] = useState<Solicitacao[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Modal states
  const [isMoveOutOpen, setIsMoveOutOpen] = useState(false);
  const [isEntregaOpen, setIsEntregaOpen] = useState(false);
  const [isSolicitacaoOpen, setIsSolicitacaoOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  // Saída form states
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

  // Solicitacao form states (NEW)
  const [solPrinterId, setSolPrinterId] = useState("");
  const [solSupplyType, setSolSupplyType] = useState<"toner" | "cilindro">("toner");
  const [solCilindroQty, setSolCilindroQty] = useState("1");
  const [solTonerPretoQty, setSolTonerPretoQty] = useState("0");
  const [solTonerAzulQty, setSolTonerAzulQty] = useState("0");
  const [solTonerAmareloQty, setSolTonerAmareloQty] = useState("0");
  const [solTonerMagentaQty, setSolTonerMagentaQty] = useState("0");
  const [solReason, setSolReason] = useState("");

  // Entrega form states (NEW)
  const [entregaDays, setEntregaDays] = useState("");

  // Configurar Alertas modal
  const [isAlertConfigOpen, setIsAlertConfigOpen] = useState(false);
  const [alertConfigPrinter, setAlertConfigPrinter] = useState<Impressora | null>(null);
  const [alertConfigProducts, setAlertConfigProducts] = useState<{ id: string; minStock: string }[]>([]);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [resPrinters, resProducts, resUsers, resLocais, resSolicitacoes] = await Promise.all([
        api.get("/impressoras"),
        api.get("/products"),
        api.get("/auth/users"),
        api.get("/locais"),
        api.get("/solicitacoes")
      ]);
      setPrinters(resPrinters.data);
      setProducts(resProducts.data);
      setTechnicianUsers(resUsers.data);
      setLocais(resLocais.data);
      setSolicitacoes(resSolicitacoes.data);
    } catch {
      toast.error("Erro ao carregar dados de estoque.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Pending solicitations
  const pendingSolicitacoes = solicitacoes.filter((s) => s.status === "pendente");

  // Selected printer for solicitation
  const selectedSolPrinter = printers.find((p) => p.id === solPrinterId);

  // --- Handlers ---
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

      // Reset form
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
        // Color printer: allow individual color quantities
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
        // B&W printer: only black toner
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

  const openAlertConfig = (printer: Impressora) => {
    setAlertConfigPrinter(printer);
    const supplyCodes = printer.compatibleSupplies || [];
    const matched = products.filter(p => 
      supplyCodes.some(code => p.code === code || p.model === code || p.code.replace(/[-\s]/g, '') === code.replace(/[-\s]/g, ''))
    );
    setAlertConfigProducts(matched.map(p => ({ id: p.id, minStock: String(p.minStock) })));
    setIsAlertConfigOpen(true);
  };

  const handleSaveAlertConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      const promises = alertConfigProducts.map(cfg => {
        const product = products.find(p => p.id === cfg.id);
        if (!product || String(product.minStock) === cfg.minStock) return Promise.resolve();
        return api.put(`/products/${cfg.id}`, { ...product, minStock: parseInt(cfg.minStock, 10) || 0 });
      });
      await Promise.all(promises);
      toast.success("Limites de alerta atualizados com sucesso!");
      setIsAlertConfigOpen(false);
      loadData();
    } catch (err: any) {
      toast.error("Erro ao salvar configurações de alerta.");
    } finally {
      setActionLoading(false);
    }
  };

  // Build stock rows
  const stockRows: PrinterStockRow[] = printers.map((printer) => {
    const supplyCodes = printer.compatibleSupplies || [];

    const matchedProducts = products.filter((p) =>
      supplyCodes.some(code => p.code === code || p.model === code || p.code.replace(/[-\s]/g, '') === code.replace(/[-\s]/g, ''))
    );

    const cilindros = matchedProducts.filter((p) => p.type === "cilindro");
    const toners = matchedProducts.filter((p) => p.type === "toner");

    const cilindrosStock = cilindros.reduce((sum, p) => sum + p.stock, 0);

    const tonerPreto = toners
      .filter((t) => !t.color || t.color === "preto")
      .reduce((sum, t) => sum + t.stock, 0);

    const tonerAzul = toners
      .filter((t) => t.color === "azul")
      .reduce((sum, t) => sum + t.stock, 0);

    const tonerAmarelo = toners
      .filter((t) => t.color === "amarelo")
      .reduce((sum, t) => sum + t.stock, 0);

    const tonerMagenta = toners
      .filter((t) => t.color === "magenta")
      .reduce((sum, t) => sum + t.stock, 0);

    const criticalityScore = matchedProducts.length > 0 
      ? Math.min(...matchedProducts.map(p => p.stock - p.minStock))
      : Infinity;

    return {
      printer,
      cilindrosStock,
      tonerPreto,
      tonerAzul,
      tonerAmarelo,
      tonerMagenta,
      criticalityScore
    };
  });

  stockRows.sort((a, b) => a.criticalityScore - b.criticalityScore);

  const getStockBadgeColor = (qty: number): "green" | "yellow" | "red" => {
    if (qty === 0) return "red";
    if (qty <= 2) return "yellow";
    return "green";
  };

  // Helper to format solicitation items as readable text
  const formatSolItems = (sol: Solicitacao) => {
    if (!sol.items || !Array.isArray(sol.items)) return "—";
    return sol.items.map((item) => {
      if (item.supplyType === "cilindro") return `${item.quantity}x Cilindro`;
      const colorLabel = item.color === "preto" ? "Preto" : item.color === "azul" ? "Azul" : item.color === "amarelo" ? "Amarelo" : item.color === "magenta" ? "Magenta" : "Toner";
      return `${item.quantity}x Toner ${colorLabel}`;
    }).join(", ");
  };

  const daysSinceRequest = (requestDate: string) => {
    const now = new Date();
    const req = new Date(requestDate);
    const diff = Math.floor((now.getTime() - req.getTime()) / (1000 * 60 * 60 * 24));
    return diff;
  };

  return (
    <div className="space-y-6" id="estoque-page-container">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Breadcrumb items={[{ label: "Suprimentos", active: false }, { label: "Estoque", active: true }]} />
          <h2 className="text-2xl font-black text-gray-950 dark:text-white uppercase tracking-tight flex items-center gap-2">
            <Package className="w-6 h-6 text-teal-600" />
            Estoque por Impressora
          </h2>
          <p className="text-xs text-gray-400">Visão consolidada do estoque de cilindros e toners por impressora cadastrada.</p>
        </div>
        <div className="flex items-center gap-2">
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
            icon={<ClipboardList className="w-4 h-4 text-teal-600" />}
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

      <Card>
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-24">
            <div className="animate-spin rounded-full border-3 border-teal-600 border-t-transparent w-8 h-8" />
            <p className="text-xs text-gray-450 mt-2 font-medium">Carregando estoque...</p>
          </div>
        ) : stockRows.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-gray-450 text-sm">Nenhuma impressora cadastrada no sistema.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-gray-200 dark:border-slate-800 bg-gray-50/80 dark:bg-slate-900/80">
                  <th className="px-5 py-3.5 text-[11px] font-bold font-mono tracking-wider uppercase text-gray-400">
                    <div className="flex items-center gap-1.5">
                      <Printer className="w-3.5 h-3.5" />
                      Impressora (Modelo)
                    </div>
                  </th>
                  <th className="px-5 py-3.5 text-[11px] font-bold font-mono tracking-wider uppercase text-gray-400">
                    Tipo
                  </th>
                  <th className="px-5 py-3.5 text-[11px] font-bold font-mono tracking-wider uppercase text-gray-400">
                    Locais
                  </th>
                  <th className="px-5 py-3.5 text-[11px] font-bold font-mono tracking-wider uppercase text-gray-400">
                    <div className="flex items-center gap-1.5">
                      <CircleDot className="w-3.5 h-3.5" />
                      Cilindros
                    </div>
                  </th>
                  <th className="px-5 py-3.5 text-[11px] font-bold font-mono tracking-wider uppercase text-gray-400" colSpan={4}>
                    <div className="flex items-center gap-1.5">
                      <Palette className="w-3.5 h-3.5" />
                      Toners em Estoque
                    </div>
                  </th>
                  <th className="px-5 py-3.5 text-[11px] font-bold font-mono tracking-wider uppercase text-gray-400 text-center border-l border-gray-200 dark:border-slate-800" rowSpan={2}>
                    <div className="flex items-center justify-center gap-1.5">
                      <Bell className="w-3.5 h-3.5" />
                      Alertas
                    </div>
                  </th>
                </tr>
                {/* Sub-header for toner colors */}
                <tr className="border-b border-gray-100 dark:border-slate-800/60">
                  <th className="px-5 py-1.5" />
                  <th className="px-5 py-1.5" />
                  <th className="px-5 py-1.5" />
                  <th className="px-5 py-1.5" />
                  <th className="px-5 py-1.5 text-[10px] font-bold font-mono tracking-wider uppercase text-gray-800 dark:text-gray-300">
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-gray-800 dark:bg-gray-300 inline-block" />
                      Preto
                    </span>
                  </th>
                  <th className="px-5 py-1.5 text-[10px] font-bold font-mono tracking-wider uppercase text-blue-600 dark:text-blue-400">
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-blue-500 inline-block" />
                      Azul
                    </span>
                  </th>
                  <th className="px-5 py-1.5 text-[10px] font-bold font-mono tracking-wider uppercase text-yellow-600 dark:text-yellow-400">
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-yellow-500 inline-block" />
                      Amarelo
                    </span>
                  </th>
                  <th className="px-5 py-1.5 text-[10px] font-bold font-mono tracking-wider uppercase text-pink-600 dark:text-pink-400">
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-pink-500 inline-block" />
                      Magenta
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {stockRows.map((row) => (
                  <tr key={row.printer.id} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/40 transition-colors">
                    {/* Modelo */}
                    <td className="px-5 py-4">
                      <div>
                        <p className="text-xs font-bold text-gray-900 dark:text-white">{row.printer.model}</p>
                        <p className="text-[10px] text-gray-400 mt-0.5">{row.printer.name}</p>
                      </div>
                    </td>

                    {/* Tipo */}
                    <td className="px-5 py-4">
                      <Badge color={row.printer.isColor ? "blue" : "gray"}>
                        {row.printer.isColor ? "Colorida" : "P&B"}
                      </Badge>
                    </td>

                    {/* Locais */}
                    <td className="px-5 py-4">
                      <p className="text-xs text-gray-600 dark:text-gray-300 max-w-[200px] truncate" title={row.printer.location}>
                        {row.printer.location || "—"}
                      </p>
                    </td>

                    {/* Cilindros */}
                    <td className="px-5 py-4">
                      <Badge color={getStockBadgeColor(row.cilindrosStock)}>
                        {row.cilindrosStock} un.
                      </Badge>
                    </td>

                    {/* Toner Preto */}
                    <td className="px-5 py-4">
                      <Badge color={getStockBadgeColor(row.tonerPreto)}>
                        {row.tonerPreto} un.
                      </Badge>
                    </td>

                    {/* Toner Azul */}
                    <td className="px-5 py-4">
                      {row.printer.isColor ? (
                        <Badge color={getStockBadgeColor(row.tonerAzul)}>
                          {row.tonerAzul} un.
                        </Badge>
                      ) : (
                        <span className="text-[10px] text-gray-300 dark:text-gray-600">—</span>
                      )}
                    </td>

                    {/* Toner Amarelo */}
                    <td className="px-5 py-4">
                      {row.printer.isColor ? (
                        <Badge color={getStockBadgeColor(row.tonerAmarelo)}>
                          {row.tonerAmarelo} un.
                        </Badge>
                      ) : (
                        <span className="text-[10px] text-gray-300 dark:text-gray-600">—</span>
                      )}
                    </td>

                    {/* Toner Magenta */}
                    <td className="px-5 py-4">
                      {row.printer.isColor ? (
                        <Badge color={getStockBadgeColor(row.tonerMagenta)}>
                          {row.tonerMagenta} un.
                        </Badge>
                      ) : (
                        <span className="text-[10px] text-gray-300 dark:text-gray-600">—</span>
                      )}
                    </td>

                    {/* Alertas */}
                    <td className="px-5 py-4 text-center border-l border-gray-100 dark:border-slate-800">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openAlertConfig(row.printer)}
                        className="!p-1.5 border-amber-200 dark:border-amber-900/50 text-amber-600 dark:text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-950/30 w-full flex justify-center"
                        title="Configurar limite de baixo estoque"
                      >
                        <Settings2 className="w-4 h-4" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* MODAL: Registrar Saída */}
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

      {/* MODAL: Registrar Solicitação (REDESIGNED) */}
      <Modal isOpen={isSolicitacaoOpen} onClose={() => setIsSolicitacaoOpen(false)} title="Nova Solicitação ao Fornecedor">
        <form onSubmit={handleRegisterSolicitacao} className="space-y-4">
          {/* Info banner */}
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
              // Reset quantities when changing printer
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
                /* B&W printer: only black toner */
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
                /* Color printer: each color separately */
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
            label="Motivo / Observação"
            placeholder="Ex: Reposição mensal"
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

      {/* MODAL: Registrar Entrega (REDESIGNED — shows pending solicitations) */}
      <Modal isOpen={isEntregaOpen} onClose={() => setIsEntregaOpen(false)} title="Registrar Entrega de Suprimentos">
        <div className="space-y-4">
          {/* Info banner */}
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

                    {/* Delivery confirmation */}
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

      {/* MODAL: Configurar Alertas */}
      <Modal isOpen={isAlertConfigOpen} onClose={() => setIsAlertConfigOpen(false)} title="Configurar Alertas de Estoque">
        <form onSubmit={handleSaveAlertConfig} className="space-y-4">
          <div className="p-3 bg-amber-50 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900/40 rounded-xl text-[11px] text-amber-700 dark:text-amber-400 leading-relaxed mb-4">
            <strong>⚠️ Notificações de Baixo Estoque:</strong> Configure quando o sistema deve avisar que o suprimento está acabando. Assim que o estoque atingir esse número, ele aparecerá em alerta amarelo/vermelho na Dashboard.
          </div>

          {alertConfigPrinter && (
            <div className="p-2.5 bg-gray-50 dark:bg-slate-800/50 rounded-lg border dark:border-slate-700/50 mb-4">
              <p className="text-[10px] font-bold font-mono text-gray-400 uppercase tracking-wider mb-1">Impressora</p>
              <p className="text-sm font-bold text-gray-800 dark:text-white">{alertConfigPrinter.name}</p>
              <p className="text-[10px] text-gray-500 mt-0.5">{alertConfigPrinter.model} · {alertConfigPrinter.location}</p>
            </div>
          )}

          <div className="space-y-3 max-h-[400px] overflow-y-auto">
            {(() => {
              if (!alertConfigPrinter) return null;

              const renderSlot = (label: string, type: "toner" | "cilindro", color?: string, dotColorClass?: string) => {
                const cfgIndex = alertConfigProducts.findIndex(cfg => {
                  const p = products.find(prod => prod.id === cfg.id);
                  if (!p) return false;
                  if (p.type !== type) return false;
                  if (type === "toner") {
                    if (color === "preto") return !p.color || p.color === "preto";
                    return p.color === color;
                  }
                  return true;
                });

                const cfg = cfgIndex !== -1 ? alertConfigProducts[cfgIndex] : null;
                const product = cfg ? products.find(p => p.id === cfg.id) : null;

                return (
                  <div key={`${type}-${color || 'none'}`} className="flex items-center justify-between gap-4 p-3 border border-gray-100 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900/50">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`inline-flex w-2.5 h-2.5 rounded-full ${dotColorClass || "bg-gray-400"}`} />
                        <span className="text-[11px] font-bold text-gray-700 dark:text-gray-300">{label}</span>
                      </div>
                      {product ? (
                        <p className="text-xs font-bold text-gray-800 dark:text-white truncate" title={product.name}>
                          {product.name} <span className="text-[10px] text-gray-400 font-mono">({product.code})</span>
                        </p>
                      ) : (
                        <p className="text-[10px] text-gray-400 italic">Nenhum compatível vinculado</p>
                      )}
                    </div>
                    <div className="w-32 flex flex-col">
                      <label className="text-[9px] font-bold text-gray-400 mb-1">Avisar quando restar:</label>
                      <input
                        type="number"
                        min="0"
                        disabled={!cfg}
                        placeholder={!cfg ? "-" : ""}
                        className="w-full px-2 py-1.5 text-xs font-bold text-center rounded border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-amber-500 outline-none transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                        value={cfg ? cfg.minStock : ""}
                        onChange={(e) => {
                          if (cfgIndex !== -1) {
                            const newCfgs = [...alertConfigProducts];
                            newCfgs[cfgIndex].minStock = e.target.value;
                            setAlertConfigProducts(newCfgs);
                          }
                        }}
                      />
                    </div>
                  </div>
                );
              };

              return (
                <>
                  {renderSlot("Toner Preto", "toner", "preto", "bg-gray-800 dark:bg-gray-300")}
                  {alertConfigPrinter.isColor && (
                    <>
                      {renderSlot("Toner Azul", "toner", "azul", "bg-blue-500")}
                      {renderSlot("Toner Amarelo", "toner", "amarelo", "bg-yellow-500")}
                      {renderSlot("Toner Magenta", "toner", "magenta", "bg-pink-500")}
                    </>
                  )}
                  {renderSlot("Cilindro", "cilindro", undefined, "bg-gray-400")}
                </>
              );
            })()}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-4">
            <Button variant="secondary" type="button" onClick={() => setIsAlertConfigOpen(false)} disabled={actionLoading}>
              Cancelar
            </Button>
            <Button variant="primary" type="submit" loading={actionLoading} icon={<CheckCircle2 className="w-4 h-4" />}>
              Salvar Configurações
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
