import React, { useState, useEffect } from "react";
import { Breadcrumb } from "../components/common/Breadcrumb";
import { Card } from "../components/common/Card";
import { Table } from "../components/common/Table";
import { Badge } from "../components/common/Badge";
import { Button } from "../components/common/Button";
import { Input } from "../components/common/Input";
import { Pagination } from "../components/common/Pagination";
import api from "../services/api";
import { Product, Movimentacao } from "../types";
import { toast } from "react-toastify";
import {
  Repeat,
  Plus,
  ArrowUpCircle,
  ArrowDownCircle,
  Search,
  Filter,
  Calendar,
  User,
  Clock,
  ChevronRight
} from "lucide-react";

export const Movimentacoes: React.FC = () => {
  // Data State
  const [products, setProducts] = useState<Product[]>([]);
  const [movements, setMovements] = useState<Movimentacao[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [submitLoading, setSubmitLoading] = useState(false);

  // Form Field State
  const [selectedProductId, setSelectedProductId] = useState("");
  const [formType, setFormType] = useState<"entrada" | "saida">("saida");
  const [formLocation, setFormLocation] = useState("");
  const [formQuantity, setFormQuantity] = useState("1");
  const [formReason, setFormReason] = useState("");
  const [formNotes, setFormNotes] = useState("");

  // Product autocomplete state
  const [productSearchQuery, setProductSearchQuery] = useState("");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  // Filters State
  const [filterType, setFilterType] = useState("all");
  const [filterProduct, setFilterProduct] = useState("all");
  const [filterUser, setFilterUser] = useState("all");
  const [filterSearch, setFilterSearch] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  // Paginate
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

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
      toast.error("Erro ao sincronizar dados de movimentações.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Autocomplete selection
  const filteredAutocompleteProducts = products.filter((p) =>
    p.name.toLowerCase().includes(productSearchQuery.toLowerCase()) ||
    p.code.toLowerCase().includes(productSearchQuery.toLowerCase())
  );

  const selectProduct = (p: Product) => {
    setSelectedProductId(p.id);
    setProductSearchQuery(`${p.name} (${p.stock} un. restantes)`);
    setIsDropdownOpen(false);
  };

  const handleRegisterMovement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProductId) {
      toast.warn("Por favor, selecione um produto válido da lista de filtros.");
      return;
    }
    const qInt = parseInt(formQuantity, 10);
    if (!qInt || qInt <= 0) {
      toast.warn("Quantidade deve ser maior que zero.");
      return;
    }
    if (!formLocation) {
      toast.warn("Por favor, selecione o local de saída.");
      return;
    }
    if (!formReason) {
      toast.warn("Descreva o motivo desta movimentação fiscal.");
      return;
    }
    if (formType === "saida" && !formLocation) {
      toast.warn("Por favor, selecione o local de saída.");
      return;
    }

    setSubmitLoading(true);
    try {
      await api.post(`/products/${selectedProductId}/movimentar`, {
        type: formType,
        quantity: qInt,
        location: formLocation,
        reason: formReason,
        notes: formNotes
      });
      toast.success("Movimentação registrada com absoluto sucesso!");

      // Clean form fields
      setSelectedProductId("");
      setProductSearchQuery("");
      setFormLocation("");
      setFormQuantity("1");
      setFormReason("");
      setFormNotes("");

      loadData();
    } catch (err: any) {
      toast.error(err.message || "Erro crítico ao lançar movimentação.");
    } finally {
      setSubmitLoading(false);
    }
  };

  // Run advanced filters over movements logs list
  const filteredMovements = movements.filter((m) => {
    const matchesProduct = filterProduct === "all" || m.productId === filterProduct;
    const matchesType = filterType === "all" || m.type === filterType;
    const matchesUser = filterUser === "all" || m.user.toLowerCase() === filterUser.toLowerCase();

    // Text search (reason/product name)
    const matchesSearch =
      m.productName.toLowerCase().includes(filterSearch.toLowerCase()) ||
      m.reason.toLowerCase().includes(filterSearch.toLowerCase()) ||
      m.notes.toLowerCase().includes(filterSearch.toLowerCase());

    // Date range
    let matchesDate = true;
    if (dateFrom) {
      const dFrom = new Date(dateFrom);
      dFrom.setHours(0, 0, 0, 0);
      matchesDate = matchesDate && new Date(m.date) >= dFrom;
    }
    if (dateTo) {
      const dTo = new Date(dateTo);
      dTo.setHours(23, 59, 59, 999);
      matchesDate = matchesDate && new Date(m.date) <= dTo;
    }

    return matchesProduct && matchesType && matchesUser && matchesSearch && matchesDate;
  });

  const totalPages = Math.ceil(filteredMovements.length / itemsPerPage);
  const paginatedMovements = filteredMovements.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // Extract unique users for operator dropdown selector
  const operatorsList = Array.from(new Set(movements.map((m) => m.user)));

  return (
    <div className="space-y-6" id="movements-page-wrapper">
      <div>
        <Breadcrumb items={[{ label: "Atividades de Estoque", active: false }, { label: "Movimentações", active: true }]} />
        <h2 className="text-2xl font-black text-gray-950 dark:text-white uppercase tracking-tight flex items-center gap-2">
          <Repeat className="w-6 h-6 text-teal-605 animate-spin-slow" />
          Histórico e Lançamentos de Movimentações
        </h2>
        <p className="text-xs text-gray-400">Registre entradas, baixas e gerencie o livro fiscal de saídas.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* FORM MODULE: REGISTER MOVEMENT */}
        <Card title="Novo Registro de Movimentação" subtitle="Efetue entrada por compra ou saída por troca">
          <form onSubmit={handleRegisterMovement} className="space-y-4 mt-2">
            
            {/* Reactive Autocomplete search */}
            <div className="relative">
              <label className="block mb-1.5 text-xs font-semibold tracking-wide text-gray-500 dark:text-gray-400 capitalize">
                Buscar Produto para Movimentar
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  className="block w-full rounded-lg border border-gray-300 bg-white dark:bg-slate-900 dark:border-slate-850 pl-3 pr-8 py-2 text-sm outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 text-gray-900 dark:text-gray-100"
                  placeholder="Digite nome ou modelo do toner/cilindro..."
                  value={productSearchQuery}
                  onChange={(e) => {
                    setProductSearchQuery(e.target.value);
                    setSelectedProductId("");
                    setIsDropdownOpen(true);
                  }}
                  onFocus={() => setIsDropdownOpen(true)}
                />
                <div className="absolute inset-y-0 right-3 flex items-center text-gray-400">
                  <Search className="w-4 h-4" />
                </div>
              </div>

              {/* Suggestions dropdown */}
              {isDropdownOpen && productSearchQuery.length > 0 && !selectedProductId && (
                <div className="absolute z-10 w-full mt-1.5 bg-white dark:bg-slate-900 rounded-xl shadow-xl border border-gray-200 dark:border-slate-800 max-h-48 overflow-y-auto">
                  {filteredAutocompleteProducts.length === 0 ? (
                    <div className="px-4 py-3 text-xs text-gray-450 italic">
                      Nenhum suprimento coincide com o termo digitado.
                    </div>
                  ) : (
                    filteredAutocompleteProducts.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => selectProduct(p)}
                        className="w-full text-left px-4 py-2 hover:bg-teal-500/10 text-xs font-semibold border-b border-gray-50 dark:border-slate-850/60 transition-colors block cursor-pointer text-gray-700 dark:text-gray-300"
                      >
                        <span className="text-teal-650 dark:text-teal-400 uppercase font-mono mr-1.5">[{p.type === "toner" ? "T" : "C"}]</span>
                        {p.name} · ({p.stock} un. em estoque)
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                as="select"
                label="Tipo da Operação"
                required
                value={formType}
                onChange={(e) => setFormType(e.target.value as any)}
                options={[
                  { value: "saida", label: "Saída (Retirada)" },
                  { value: "entrada", label: "Entrada (Faturamento)" }
                ]}
              />

              <Input
                type="number"
                label="Quantidade de Itens"
                min="1"
                required
                value={formQuantity}
                onChange={(e) => setFormQuantity(e.target.value)}
              />
            </div>

            <Input
              type="text"
              label="Motivo / Justificativa"
              required
              placeholder="Ex: Carga para impressora do Financeiro"
              value={formReason}
              onChange={(e) => setFormReason(e.target.value)}
            />

            <Input
              as="select"
              label="Local de Saída (Obrigatório)"
              required={formType === "saida"}
              value={formLocation}
              onChange={(e) => setFormLocation(e.target.value)}
              disabled={formType === "entrada"}
              options={[
                { value: "", label: "Selecione o local..." },
                { value: "Gestao cirurgica", label: "Gestão cirúrgica" },
                { value: "Recepção 1", label: "Recepção 1" },
                { value: "Recepção 2", label: "Recepção 2" },
                { value: "Recepção 3", label: "Recepção 3" },
                { value: "Recepção 4", label: "Recepção 4" },
                { value: "Recepção 5", label: "Recepção 5" },
                { value: "Recepção 6", label: "Recepção 6" },
                { value: "Recepção 7", label: "Recepção 7" },
                { value: "Recepção 8", label: "Recepção 8" },
                { value: "Recepção 9", label: "Recepção 9" },
                { value: "Recepção 10", label: "Recepção 10" },
                { value: "Exames", label: "Exames" }
              ]}
            />

            <Input
              as="textarea"
              label="Detalhes Fiscais / Observações Técnicas"
              placeholder="Inserir nota fiscal número, departamento receptor ou dados do técnico."
              value={formNotes}
              onChange={(e) => setFormNotes(e.target.value)}
            />

            <Button variant={formType === "entrada" ? "success" : "danger"} type="submit" loading={submitLoading} className="w-full flex justify-center py-2.5 font-bold mt-2 shadow-md">
              Processar Registro Fiscal
            </Button>
          </form>
        </Card>

        {/* COMPREHENSIVE MOVEMENT HISTORIC TIME GRID WITH TIMELINE */}
        <div className="lg:col-span-2 space-y-6">
          {/* ADVANCED FILTERING LAYOUT COMPONENT */}
          <Card title="Filtros Avançados de Busca" subtitle="Refine seus filtros para encontrar auditagens fiscais">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Input
                type="text"
                label="Buscar por descrição/motivo"
                placeholder="NF-9483, financeiro..."
                value={filterSearch}
                onChange={(e) => {
                  setFilterSearch(e.target.value);
                  setCurrentPage(1);
                }}
              />

              <Input
                as="select"
                label="Filtrar por Tipo"
                value={filterType}
                onChange={(e) => {
                  setFilterType(e.target.value);
                  setCurrentPage(1);
                }}
                options={[
                  { value: "all", label: "Todos os tipos" },
                  { value: "entrada", label: "Entradas de faturamento" },
                  { value: "saida", label: "Saídas de consumo" }
                ]}
              />

              <Input
                as="select"
                label="Operador executor"
                value={filterUser}
                onChange={(e) => {
                  setFilterUser(e.target.value);
                  setCurrentPage(1);
                }}
                options={[
                  { value: "all", label: "Todos os operadores" },
                  ...operatorsList.map((op) => ({ value: op, label: op }))
                ]}
              />
            </div>

            {/* Date Picker row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-3">
              <Input
                type="date"
                label="Período - De"
                value={dateFrom}
                onChange={(e) => {
                  setDateFrom(e.target.value);
                  setCurrentPage(1);
                }}
              />
              <Input
                type="date"
                label="Período - Até"
                value={dateTo}
                onChange={(e) => {
                  setDateTo(e.target.value);
                  setCurrentPage(1);
                }}
              />
            </div>
          </Card>

          {/* CHRONOLOGICAL TABLE TRAIL */}
          <Card>
            <Table
              headers={[
                { label: "Data/Hora", key: "date" },
                { label: "Ação", key: "type" },
                { label: "Local de Saída" },
                { label: "Produto de Suprimento" },
                { label: "Qtd" },
                { label: "Motivo / Notas" },
                { label: "Operador", key: "user" }
              ]}
              isLoading={isLoading}
              emptyMessage="Nenhuma movimentação de mercadorias no histórico coincide com os filtros avançados definidos."
            >
              {paginatedMovements.map((mov) => (
                <tr key={mov.id} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/40 transition-colors">
                  <td className="px-5 py-3 whitespace-nowrap font-mono text-[11px]">
                    <div className="flex items-center gap-1.5 text-gray-400">
                      <Clock className="w-3.5 h-3.5" />
                      {new Date(mov.date).toLocaleDateString("pt-BR")} {new Date(mov.date).toLocaleTimeString("pt-BR", { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </td>
                  <td className="px-5 py-3">
                    <Badge color={mov.type === "entrada" ? "green" : "blue"}>
                      {mov.type === "entrada" ? "Aporte" : "Baixa"}
                    </Badge>
                  </td>
                  <td className="px-5 py-3">
                    <span className="text-xs font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-slate-800 px-2 py-1 rounded">
                      {mov.location}
                    </span>
                  </td>
                  <td className="px-5 py-3">
                    <div>
                      <span className="text-xs font-bold text-gray-900 dark:text-white capitalize leading-snug">{mov.productName}</span>
                      <p className="text-[9px] text-gray-400 uppercase font-bold font-mono tracking-wide">{mov.productType}</p>
                    </div>
                  </td>
                  <td className="px-5 py-3 font-bold text-gray-900 dark:text-slate-100 font-mono text-xs">
                    {mov.type === "entrada" ? "+" : "-"}{mov.quantity} un.
                  </td>
                  <td className="px-5 py-3">
                    <p className="text-xs leading-relaxed italic text-gray-600 dark:text-gray-300">{mov.reason}</p>
                    {mov.notes && (
                      <p className="text-[10px] text-gray-400 leading-snug font-semibold mt-0.5">Nota: {mov.notes}</p>
                    )}
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-1 text-[10px] uppercase font-bold font-mono text-teal-650 dark:text-teal-400">
                      <User className="w-3 h-3 flex-shrink-0" />
                      {mov.user}
                    </div>
                  </td>
                </tr>
              ))}
            </Table>

            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
              totalItems={filteredMovements.length}
              itemsPerPage={itemsPerPage}
            />
          </Card>
        </div>
      </div>
    </div>
  );
};
