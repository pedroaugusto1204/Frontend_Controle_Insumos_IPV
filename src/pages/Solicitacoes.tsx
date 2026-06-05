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
  ClipboardList,
  Search,
  Clock,
  User
} from "lucide-react";

export const Solicitacoes: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [movements, setMovements] = useState<Movimentacao[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [submitLoading, setSubmitLoading] = useState(false);

  // Form State
  const [selectedProductId, setSelectedProductId] = useState("");
  const [productSearchQuery, setProductSearchQuery] = useState("");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [formQuantity, setFormQuantity] = useState("1");
  const [formReason, setFormReason] = useState("");
  const [formNotes, setFormNotes] = useState("");

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [pRes, mRes] = await Promise.all([
        api.get("/products"),
        api.get("/movimentacoes")
      ]);
      setProducts(pRes.data);
      // Filter only "saida" movements for this page
      setMovements(mRes.data.filter((m: Movimentacao) => m.type === "saida"));
    } catch {
      toast.error("Erro ao carregar dados de solicitações.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredAutocompleteProducts = products.filter((p) =>
    p.name.toLowerCase().includes(productSearchQuery.toLowerCase()) ||
    p.code.toLowerCase().includes(productSearchQuery.toLowerCase())
  );

  const selectProduct = (p: Product) => {
    setSelectedProductId(p.id);
    setProductSearchQuery(`${p.name} (${p.stock} un. restantes)`);
    setIsDropdownOpen(false);
  };

  const handleRegisterSolicitacao = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProductId) {
      toast.warn("Selecione um produto.");
      return;
    }
    const qInt = parseInt(formQuantity, 10);
    if (!qInt || qInt <= 0) {
      toast.warn("Quantidade inválida.");
      return;
    }
    if (!formReason) {
      toast.warn("Informe o motivo da solicitação.");
      return;
    }

    setSubmitLoading(true);
    try {
      await api.post(`/products/${selectedProductId}/movimentar`, {
        type: "saida",
        quantity: qInt,
        reason: formReason,
        notes: formNotes
      });
      toast.success("Solicitação registrada com sucesso!");
      
      // Reset form
      setSelectedProductId("");
      setProductSearchQuery("");
      setFormQuantity("1");
      setFormReason("");
      setFormNotes("");
      
      loadData();
    } catch (err: any) {
      toast.error(err.message || "Erro ao registrar solicitação.");
    } finally {
      setSubmitLoading(false);
    }
  };

  const totalPages = Math.ceil(movements.length / itemsPerPage);
  const paginatedMovements = movements.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return (
    <div className="space-y-6">
      <div>
        <Breadcrumb items={[{ label: "Atividades", active: false }, { label: "Registrar Solicitação", active: true }]} />
        <h2 className="text-2xl font-black text-gray-950 dark:text-white uppercase tracking-tight flex items-center gap-2">
          <ClipboardList className="w-6 h-6 text-teal-600" />
          Registrar Solicitação de Suprimento
        </h2>
        <p className="text-xs text-gray-400">Registre a retirada de toners ou cilindros para uso.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card title="Nova Solicitação" subtitle="Informe os dados para baixa no estoque">
          <form onSubmit={handleRegisterSolicitacao} className="space-y-4 mt-2">
            <div className="relative">
              <label className="block mb-1.5 text-xs font-semibold text-gray-500 dark:text-gray-400">
                Produto
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  className="block w-full rounded-lg border border-gray-300 bg-white dark:bg-slate-900 dark:border-slate-800 pl-3 pr-8 py-2 text-sm outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 text-gray-900 dark:text-gray-100"
                  placeholder="Buscar produto..."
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

              {isDropdownOpen && productSearchQuery.length > 0 && !selectedProductId && (
                <div className="absolute z-10 w-full mt-1 bg-white dark:bg-slate-900 rounded-xl shadow-xl border border-gray-200 dark:border-slate-800 max-h-48 overflow-y-auto">
                  {filteredAutocompleteProducts.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => selectProduct(p)}
                      className="w-full text-left px-4 py-2 hover:bg-teal-500/10 text-xs font-semibold border-b border-gray-50 dark:border-slate-800 block cursor-pointer text-gray-700 dark:text-gray-300"
                    >
                      {p.name} ({p.stock} un.)
                    </button>
                  ))}
                </div>
              )}
            </div>

            <Input
              type="number"
              label="Quantidade"
              min="1"
              required
              value={formQuantity}
              onChange={(e) => setFormQuantity(e.target.value)}
            />

            <Input
              type="text"
              label="Motivo / Destino"
              required
              placeholder="Ex: Impressora do RH"
              value={formReason}
              onChange={(e) => setFormReason(e.target.value)}
            />

            <Input
              as="textarea"
              label="Observações"
              value={formNotes}
              onChange={(e) => setFormNotes(e.target.value)}
            />

            <Button variant="danger" type="submit" loading={submitLoading} className="w-full">
              Registrar Retirada
            </Button>
          </form>
        </Card>

        <div className="lg:col-span-2">
          <Card title="Últimas Solicitações">
            <Table
              headers={[
                { label: "Data", key: "date" },
                { label: "Produto" },
                { label: "Qtd" },
                { label: "Motivo" },
                { label: "Usuário" }
              ]}
              isLoading={isLoading}
            >
              {paginatedMovements.map((mov) => (
                <tr key={mov.id}>
                  <td className="px-5 py-3 text-[11px] text-gray-400">
                    {new Date(mov.date).toLocaleDateString("pt-BR")}
                  </td>
                  <td className="px-5 py-3 text-xs font-bold text-gray-900 dark:text-white">
                    {mov.productName}
                  </td>
                  <td className="px-5 py-3 text-xs font-mono">-{mov.quantity}</td>
                  <td className="px-5 py-3 text-xs italic text-gray-600 dark:text-gray-300">
                    {mov.reason}
                  </td>
                  <td className="px-5 py-3 text-[10px] font-bold text-teal-600 uppercase">
                    {mov.user}
                  </td>
                </tr>
              ))}
            </Table>
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
            />
          </Card>
        </div>
      </div>
    </div>
  );
};
