import React, { useState, useEffect } from "react";
import { Breadcrumb } from "../components/common/Breadcrumb";
import { Card } from "../components/common/Card";
import { Table } from "../components/common/Table";
import { Badge } from "../components/common/Badge";
import { Button } from "../components/common/Button";
import { Input } from "../components/common/Input";
import api from "../services/api";
import { Product, Movimentacao } from "../types";
import { toast } from "react-toastify";
import {
  FileText,
  FileDown,
  Printer as PrintIcon,
  Filter,
  TrendingDown,
  TrendingUp,
  FolderLock
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell
} from "recharts";

export const Relatorios: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [movements, setMovements] = useState<Movimentacao[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filters State
  const [reportType, setReportType] = useState<"todos" | "toner" | "cilindro">("todos");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [selectedBrand, setSelectedBrand] = useState("todos");

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [pRes, mRes] = await Promise.all([
        api.get("/products"),
        api.get("/movimentacoes")
      ]);
      setProducts(pRes.data);
      setMovements(mRes.data);
    } catch {
      toast.error("Erro ao coletar dados para relatórios.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Filter products based on selections
  const filteredProducts = products.filter((p) => {
    const typeMatch = reportType === "todos" || p.type === reportType;
    const brandMatch = selectedBrand === "todos" || p.brand.toLowerCase() === selectedBrand.toLowerCase();
    return typeMatch && brandMatch;
  });

  // Filter movements based on selections
  const filteredMovements = movements.filter((m) => {
    let matchesType = reportType === "todos" || m.productType === reportType;
    
    // Date ranges
    let matchesDate = true;
    if (dateFrom) {
      matchesDate = matchesDate && new Date(m.date) >= new Date(dateFrom);
    }
    if (dateTo) {
      const dTo = new Date(dateTo);
      dTo.setHours(23, 59, 59, 999);
      matchesDate = matchesDate && new Date(m.date) <= dTo;
    }

    return matchesType && matchesDate;
  });

  // Financial aggregates
  const totalActiveStock = filteredProducts.reduce((acc, curr) => acc + curr.stock, 0);
  const totalIncomeItems = filteredMovements.filter(m => m.type === "entrada").reduce((acc, curr) => acc + curr.quantity, 0);
  const totalOutcomeItems = filteredMovements.filter(m => m.type === "saida").reduce((acc, curr) => acc + curr.quantity, 0);

  // Pie chart segment mappings
  const COLORS = ["#0d9488", "#4f46e5", "#f59e0b", "#ec4899", "#8b5cf6"];
  const getBrandPieData = () => {
    const groupings: { [key: string]: number } = {};
    filteredProducts.forEach((p) => {
      groupings[p.brand] = (groupings[p.brand] || 0) + p.stock;
    });
    return Object.entries(groupings).map(([name, value]) => ({ name, value }));
  };
  const pieData = getBrandPieData();

  // Export handlers
  const handleExportCSV = () => {
    try {
      let csvContent = "data:text/csv;charset=utf-8,";
      csvContent += "ID,Nome,Tipo,Marca,Modelo,Codigo,Estoque,EstoqueMinimo\n";
      
      filteredProducts.forEach((p) => {
        const row = [
          p.id,
          p.name.replace(/,/g, "-"),
          p.type,
          p.brand,
          p.model,
          p.code,
          p.stock,
          p.minStock
        ].join(",");
        csvContent += row + "\n";
      });

      const encodeUri = encodeURI(csvContent);
      const link = document.createElement("a");
      link.setAttribute("href", encodeUri);
      link.setAttribute("download", `Relatorio_Estoque_TonerFlow_${new Date().toISOString().slice(0,10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success("Arquivo Excel/CSV exportado com sucesso!");
    } catch {
      toast.error("Erro ao estruturar CSV.");
    }
  };

  const handleExportPDFMock = () => {
    toast.info("Processando download do relatório estruturado em PDF...");
    setTimeout(() => {
      // Simulate file trigger by print triggers
      window.print();
    }, 1200);
  };

  const brands = Array.from(new Set(products.map((p) => p.brand)));

  return (
    <div className="space-y-6" id="reports-print-container">
      {/* HEADER ROW - Hidden during standard system print layouts to avoid clutter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <div>
          <Breadcrumb items={[{ label: "Controladoria", active: false }, { label: "Relatórios de Consumo", active: true }]} />
          <h2 className="text-2xl font-black text-gray-950 dark:text-white uppercase tracking-tight flex items-center gap-2">
            <FileText className="w-6 h-6 text-teal-605" />
            Emissor de Relatórios e Auditorias
          </h2>
          <p className="text-xs text-gray-400">Gere inventários em tempo real, balanços de estoque e relatórios de fluxo.</p>
        </div>
        
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleExportCSV} icon={<FileDown className="w-4 h-4" />}>
            Exportar CSV/Excel
          </Button>
          <Button variant="primary" size="sm" onClick={handleExportPDFMock} icon={<PrintIcon className="w-4 h-4" />}>
            Imprimir / Salvar PDF
          </Button>
        </div>
      </div>

      {/* SPECIAL PRINT WATERMARK */}
      <div className="hidden print:block border-b border-gray-300 pb-4 mb-6">
        <h1 className="text-xl font-bold font-sans tracking-wide uppercase">TonerFlow — Relatório Patrimonial de Auditoria</h1>
        <p className="text-[10px] text-gray-400 font-mono mt-1">
          Emitido em: {new Date().toLocaleDateString("pt-BR")} | Operador Responsável: Auditor do Sistema
        </p>
      </div>

      {/* FILTER CONTROLS BAR - Hidden on PRINT */}
      <Card title="Parâmetros de Auditoria" className="print:hidden">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <Input
            as="select"
            label="Categoria do Relatório"
            value={reportType}
            onChange={(e) => setReportType(e.target.value as any)}
            options={[
              { value: "todos", label: "Tudo (Toners e Cilindros)" },
              { value: "toner", label: "Apenas Toners" },
              { value: "cilindro", label: "Apenas Cilindros" }
            ]}
          />

          <Input
            as="select"
            label="Fabricante / Marca"
            value={selectedBrand}
            onChange={(e) => setSelectedBrand(e.target.value)}
            options={[
              { value: "todos", label: "Todas as Marcas" },
              ...brands.map(b => ({ value: b, label: b }))
            ]}
          />

          <Input
            type="date"
            label="Movimentos a partir de"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
          />

          <Input
            type="date"
            label="Movimentos até"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
          />
        </div>
      </Card>

      {/* METRIC CARDS MATRIX */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">

        {/* Quantities in stock */}
        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-4 shadow-3xs flex flex-col justify-between">
          <span className="text-[10px] font-bold font-mono text-gray-400 uppercase tracking-wide">Unidades em Saldo</span>
          <p className="text-xl font-black text-gray-900 dark:text-white leading-tight mt-1">{totalActiveStock} un.</p>
          <span className="text-[9px] text-gray-400 mt-1">Total acumulado em prateleira</span>
        </div>

        {/* Dynamic incomes registered */}
        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-4 shadow-3xs flex flex-col justify-between">
          <span className="text-[10px] font-bold font-mono text-gray-400 uppercase tracking-wide">Entradas no Período</span>
          <p className="text-xl font-black text-emerald-600 leading-tight mt-1 flex items-center gap-1.5">
            <TrendingUp className="w-4 h-4" />
            +{totalIncomeItems} un.
          </p>
          <span className="text-[9px] text-gray-400 mt-1">Total de aportes de suprimento</span>
        </div>

        {/* Dynamic checkout/outtakes */}
        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-4 shadow-3xs flex flex-col justify-between">
          <span className="text-[10px] font-bold font-mono text-gray-400 uppercase tracking-wide">Saídas no Período</span>
          <p className="text-xl font-black text-indigo-600 dark:text-indigo-400 leading-tight mt-1 flex items-center gap-1.5">
            <TrendingDown className="w-4 h-4" />
            -{totalOutcomeItems} un.
          </p>
          <span className="text-[9px] text-gray-400 mt-1">Trocas e descartes de material</span>
        </div>
      </div>

      {/* ANALYTIC CHARTS - Hidden on simple print layouts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 print:hidden">
        <Card title="Aporte de Estoque por Fabricante" subtitle="Composição de saldo volumétrico por marcas">
          <div className="h-56 mt-2 flex items-center justify-center text-xs">
            {pieData.length === 0 ? (
              <span className="text-gray-450">Sem dados acumulados.</span>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={3}
                    dataKey="value"
                    label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        <Card title="Movimentações sob Seleção de Período" subtitle="Comparativo de aportes e baixas">
          <div className="h-56 mt-2 text-xs">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={[
                  { name: "Movimentações", Entradas: totalIncomeItems, Saídas: totalOutcomeItems }
                ]}
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar name="Aportes/Entradas" dataKey="Entradas" fill="#0d9488" radius={[4, 4, 0, 0]} />
                <Bar name="Trocas/Saídas" dataKey="Saídas" fill="#6366f1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* CORE AUDIT TABLE INVENTARY REGISTRY */}
      <Card title="Livro Geral de Saldos / Inventariado" subtitle="Lista contendo as posições fiscais e físicas exatas de prateleira">
        <Table
          headers={[
            { label: "Suprimento", key: "name" },
            { label: "Código SKU/SKU" },
            { label: "Tipo" },
            { label: "Marca" },
            { label: "Estoque em Saldo" },
            { label: "Estoque Mínimo" }
          ]}
          isLoading={isLoading}
        >
          {filteredProducts.map((p) => (
            <tr key={p.id} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/45 dark:border-slate-850/60 font-medium transition-colors">
              <td className="px-5 py-2.5 font-bold text-gray-950 dark:text-white text-xs">{p.name}</td>
              <td className="px-5 py-2.5 font-mono text-[11px] font-semibold text-gray-500 uppercase">{p.code}</td>
              <td className="px-5 py-2.5 text-xs capitalize">{p.type}</td>
              <td className="px-5 py-2.5 text-xs font-semibold">{p.brand}</td>
              <td className="px-5 py-2.5">
                <Badge color={p.stock === 0 ? "red" : p.stock <= p.minStock ? "yellow" : "green"}>
                  {p.stock} un.
                </Badge>
              </td>
              <td className="px-5 py-2.5 font-mono text-xs text-gray-400">{p.minStock} un.</td>
            </tr>
          ))}
        </Table>
      </Card>
    </div>
  );
};
