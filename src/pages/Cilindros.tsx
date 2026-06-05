import React, { useState, useEffect } from "react";
import { Breadcrumb } from "../components/common/Breadcrumb";
import { Card } from "../components/common/Card";
import { Table } from "../components/common/Table";
import { Badge } from "../components/common/Badge";
import { Button } from "../components/common/Button";
import { Input } from "../components/common/Input";
import { Pagination } from "../components/common/Pagination";
import { Modal, ConfirmModal } from "../components/common/Modal";
import api from "../services/api";
import { Product, Movimentacao } from "../types";
import { toast } from "react-toastify";
import { useAuth } from "../contexts/AuthContext";
import {
  Plus,
  Eye,
  Edit,
  Trash2,
  Repeat,
  Image,
  Layers,
  History
} from "lucide-react";

export const Cilindros: React.FC = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  // State
  const [products, setProducts] = useState<Product[]>([]);
  const [movements, setMovements] = useState<Movimentacao[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filters
  const [searchTerm, setSearchTerm] = useState("");
  const [brandFilter, setBrandFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  // Sorting / Paginate
  const [sortKey, setSortKey] = useState("name");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  // Modal contexts
  const [activeModal, setActiveModal] = useState<"create" | "edit" | "detail" | "movement" | "confirmDelete" | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isSubmitLoading, setIsSubmitLoading] = useState(false);

  // Forms Fields State
  const [formName, setFormName] = useState("");
  const [formBrand, setFormBrand] = useState("");
  const [formModel, setFormModel] = useState("");
  const [formCode, setFormCode] = useState("");
  const [formStock, setFormStock] = useState("");
  const [formMinStock, setFormMinStock] = useState("");
  const [formPrice, setFormPrice] = useState("");
  const [formCompatibilities, setFormCompatibilities] = useState("");
  const [formImgUrl, setFormImgUrl] = useState("");

  // Movements state
  const [movType, setMovType] = useState<"entrada" | "saida">("saida");
  const [movQty, setMovQty] = useState("1");
  const [movReason, setMovReason] = useState("");
  const [movNotes, setMovNotes] = useState("");

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [pRes, mRes] = await Promise.all([
        api.get("/products"),
        api.get("/movimentacoes")
      ]);
      // Filter out cylinders
      const cylindersOnly = pRes.data.filter((p: Product) => p.type === "cilindro");
      setProducts(cylindersOnly);
      setMovements(mRes.data);
    } catch {
      toast.error("Erro ao sincronizar estoque de cilindros.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openModal = (type: "create" | "edit" | "detail" | "movement" | "confirmDelete", prod?: Product) => {
    setSelectedProduct(prod || null);
    setActiveModal(type);

    if (type === "create") {
      setFormName("");
      setFormBrand("");
      setFormModel("");
      setFormCode("");
      setFormStock("0");
      setFormMinStock("2");
      setFormPrice("160");
      setFormCompatibilities("");
      setFormImgUrl("");
    } else if (type === "edit" && prod) {
      setFormName(prod.name);
      setFormBrand(prod.brand);
      setFormModel(prod.model);
      setFormCode(prod.code);
      setFormStock(String(prod.stock));
      setFormMinStock(String(prod.minStock));
      setFormPrice(String(prod.price));
      setFormCompatibilities(prod.compatibilities.join(", "));
      setFormImgUrl(prod.imgUrl || "");
    } else if (type === "movement") {
      setMovType("saida");
      setMovQty("1");
      setMovReason("");
      setMovNotes("");
    }
  };

  const closeModal = () => {
    setActiveModal(null);
    setSelectedProduct(null);
  };

  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        toast.error("Imagens devem ter tamanho reduzido sob 2MB.");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormImgUrl(reader.result as string);
        toast.info("Imagem registrada virtualmente no modelo.");
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName || !formBrand || !formModel || !formCode || !formStock || !formMinStock || !formPrice) {
      toast.warn("Por favor, preencha todos os campos obrigatórios.");
      return;
    }

    const payload = {
      name: formName,
      type: "cilindro" as const,
      brand: formBrand,
      model: formModel,
      code: formCode,
      stock: parseInt(formStock, 10),
      minStock: parseInt(formMinStock, 10),
      price: parseFloat(formPrice),
      compatibilities: formCompatibilities.split(",").map(c => c.trim()).filter(c => c !== ""),
      imgUrl: formImgUrl
    };

    setIsSubmitLoading(true);
    try {
      if (activeModal === "create") {
        await api.post("/products", payload);
        toast.success("Foto-condutor de Cilindro cadastrado!");
      } else {
        await api.put(`/products/${selectedProduct?.id}`, payload);
        toast.success("Especificações do Cilindro atualizadas!");
      }
      closeModal();
      loadData();
    } catch (err: any) {
      toast.error(err.message || "Erro operacional no cadastro.");
    } finally {
      setIsSubmitLoading(false);
    }
  };

  const handleRegisterMovement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;
    const qty = parseInt(movQty, 10);
    if (!qty || qty <= 0) {
      toast.warn("Informe quantidade válida.");
      return;
    }
    if (!movReason) {
      toast.warn("Informe o motivo obrigatório.");
      return;
    }

    setIsSubmitLoading(true);
    try {
      await api.post(`/products/${selectedProduct.id}/movimentar`, {
        type: movType,
        quantity: qty,
        reason: movReason,
        notes: movNotes
      });
      toast.success("Movimentação do cilindro concluída no estoque!");
      closeModal();
      loadData();
    } catch (err: any) {
      toast.error(err.message || "Insuficiência física de saldo de estoque.");
    } finally {
      setIsSubmitLoading(false);
    }
  };

  const handleDeleteProduct = async () => {
    if (!selectedProduct) return;
    setIsSubmitLoading(true);
    try {
      await api.delete(`/products/${selectedProduct.id}`);
      toast.success("Cilindro expurgado com sucesso!");
      closeModal();
      loadData();
    } catch {
      toast.error("Permissão de exclusão negada.");
    } finally {
      setIsSubmitLoading(false);
    }
  };

  // Sort
  const handleSort = (key: string) => {
    if (sortKey === key) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortKey(key);
      setSortOrder("asc");
    }
  };

  // Filters mapping
  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.brand.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.code.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesBrand = brandFilter === "all" || p.brand.toLowerCase() === brandFilter.toLowerCase();

    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "ok" && p.stock > p.minStock && p.stock > 0) ||
      (statusFilter === "low" && p.stock <= p.minStock && p.stock > 0) ||
      (statusFilter === "empty" && p.stock === 0);

    return matchesSearch && matchesBrand && matchesStatus;
  });

  const sortedProducts = [...filteredProducts].sort((a: any, b: any) => {
    let valA = a[sortKey];
    let valB = b[sortKey];

    if (typeof valA === "string") valA = valA.toLowerCase();
    if (typeof valB === "string") valB = valB.toLowerCase();

    if (valA < valB) return sortOrder === "asc" ? -1 : 1;
    if (valA > valB) return sortOrder === "asc" ? 1 : -1;
    return 0;
  });

  const totalPages = Math.ceil(sortedProducts.length / itemsPerPage);
  const paginatedProducts = sortedProducts.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const brands = Array.from(new Set(products.map((p) => p.brand)));

  return (
    <div className="space-y-6" id="cilindros-page-wrapper">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Breadcrumb items={[{ label: "Suprimentos", active: false }, { label: "Cilindros", active: true }]} />
          <h2 className="text-2xl font-black text-gray-950 dark:text-white uppercase tracking-tight flex items-center gap-2">
            <Layers className="w-6 h-6 text-teal-605" />
            Gestão de Cilindros (Unidades de Imagem)
          </h2>
          <p className="text-xs text-gray-400">Armazenamento de cilindros foto-receptores e unidades de desgaste.</p>
        </div>
        <Button variant="primary" size="sm" onClick={() => openModal("create")} icon={<Plus className="w-4 h-4" />}>
          Cadastrar Cilindro
        </Button>
      </div>

      {/* FILTROS */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 items-end bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-4 shadow-3xs">
        <div className="sm:col-span-2">
          <Input
            type="text"
            label="Buscar por Nome, Marca ou SKU"
            placeholder="Brother DR-2400, CF219A..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
          />
        </div>
        <div>
          <Input
            as="select"
            label="Fabricante"
            value={brandFilter}
            onChange={(e) => {
              setBrandFilter(e.target.value);
              setCurrentPage(1);
            }}
            options={[
              { value: "all", label: "Todos os Fabricantes" },
              ...brands.map((b) => ({ value: b, label: b }))
            ]}
          />
        </div>
        <div>
          <Input
            as="select"
            label="Alertas de Quantidade"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setCurrentPage(1);
            }}
            options={[
              { value: "all", label: "Todos os status" },
              { value: "ok", label: "Estoque Regular (Verde)" },
              { value: "low", label: "Baixo Estoque (Amarelo)" },
              { value: "empty", label: "Estoque Esgotado (Vermelho)" }
            ]}
          />
        </div>
      </div>

      {/* TABELA */}
      <Card>
        <Table
          headers={[
            { label: "Foto", key: "imgUrl" },
            { label: "Cilindro Fotocondutor", key: "name", sortable: true },
            { label: "Código SKU", key: "code", sortable: true },
            { label: "Fabricante", key: "brand", sortable: true },
            { label: "Saldo de Estoque", key: "stock", sortable: true },
            { label: "Preço de Custo (R$)", key: "price", sortable: true },
            { label: "Ações" }
          ]}
          sortKey={sortKey}
          sortOrder={sortOrder}
          onSort={handleSort}
          isLoading={isLoading}
          emptyMessage="Nenhum cilindro fotocondutor localizado nos filtros ativos."
        >
          {paginatedProducts.map((cylinder) => {
            let stockColor: "green" | "yellow" | "red" = "green";
            if (cylinder.stock === 0) stockColor = "red";
            else if (cylinder.stock <= cylinder.minStock) stockColor = "yellow";

            return (
              <tr key={cylinder.id} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/40 transition-colors">
                <td className="px-5 py-3 col-span-1">
                  <div className="w-10 h-10 rounded-lg bg-gray-100 dark:bg-slate-800 border dark:border-slate-700 flex items-center justify-center overflow-hidden">
                    {cylinder.imgUrl ? (
                      <img src={cylinder.imgUrl} alt={cylinder.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    ) : (
                      <Image className="w-5 h-5 text-gray-300" />
                    )}
                  </div>
                </td>
                <td className="px-5 py-3 font-semibold text-gray-900 dark:text-white text-xs">{cylinder.name}</td>
                <td className="px-5 py-3 font-mono text-[11px] font-bold tracking-wider uppercase text-gray-500">{cylinder.code}</td>
                <td className="px-5 py-3 text-xs">{cylinder.brand}</td>
                <td className="px-5 py-3">
                  <div className="flex items-center gap-2">
                    <Badge color={stockColor}>
                      {cylinder.stock} un.
                    </Badge>
                    <span className="text-[10px] text-gray-400 font-mono">Min: {cylinder.minStock}</span>
                  </div>
                </td>
                <td className="px-5 py-3 font-mono text-xs font-semibold text-gray-700 dark:text-gray-300">
                  R$ {cylinder.price.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                </td>
                <td className="px-5 py-3">
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => openModal("detail", cylinder)}
                      className="p-1.5 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg text-gray-500 hover:text-teal-605 cursor-pointer"
                      title="Visualizar Detalhes e Histórico"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => openModal("movement", cylinder)}
                      className="p-1.5 hover:bg-teal-50 dark:hover:bg-teal-950/20 rounded-lg text-teal-650 cursor-pointer"
                      title="Registrar Movimentação"
                    >
                      <Repeat className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => openModal("edit", cylinder)}
                      className="p-1.5 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg text-gray-500 hover:text-indigo-650 cursor-pointer"
                      title="Editar Propriedades"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    {isAdmin && (
                      <button
                        onClick={() => openModal("confirmDelete", cylinder)}
                        className="p-1.5 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-lg text-red-500 cursor-pointer"
                        title="Remover cilindro"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </Table>

        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
          totalItems={filteredProducts.length}
          itemsPerPage={itemsPerPage}
        />
      </Card>

      {/* CREATE & EDIT FORM MODAL */}
      <Modal
        isOpen={activeModal === "create" || activeModal === "edit"}
        onClose={closeModal}
        title={activeModal === "create" ? "Cadastrar Novo Rolo de Cilindro" : "Editar Propriedades do Cilindro"}
      >
        <form onSubmit={handleSaveProduct} className="space-y-4">
          <Input
            type="text"
            label="Nome Completo do Cilindro Fotocondutor"
            required
            placeholder="Ex: Cilindro Brother DR-2400 Unidade de Tambor"
            value={formName}
            onChange={(e) => setFormName(e.target.value)}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              type="text"
              label="Fabricante / Marca"
              required
              placeholder="Ex: Brother"
              value={formBrand}
              onChange={(e) => setFormBrand(e.target.value)}
            />
            <Input
              type="text"
              label="Modelo Referência"
              required
              placeholder="Ex: DR-2400"
              value={formModel}
              onChange={(e) => setFormModel(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              type="text"
              label="Código SKU / de Barras"
              required
              placeholder="Ex: Brother-DR2400"
              value={formCode}
              onChange={(e) => setFormCode(e.target.value)}
            />
            <Input
              type="number"
              label="Preço Unitário de Custo (R$)"
              required
              min="0"
              step="0.01"
              value={formPrice}
              onChange={(e) => setFormPrice(e.target.value)}
            />
          </div>

          {activeModal === "create" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                type="number"
                label="Quantidade de Cilindros Inicial"
                required
                min="0"
                value={formStock}
                onChange={(e) => setFormStock(e.target.value)}
              />
              <Input
                type="number"
                label="Quantidade Mínima de Segurança"
                required
                min="1"
                value={formMinStock}
                onChange={(e) => setFormMinStock(e.target.value)}
              />
            </div>
          )}

          {activeModal === "edit" && (
            <div className="grid grid-cols-1 gap-4">
              <Input
                type="number"
                label="Quantidade Mínima de Segurança"
                required
                min="1"
                value={formMinStock}
                onChange={(e) => setFormMinStock(e.target.value)}
              />
            </div>
          )}

          <Input
            type="text"
            label="Impressoras Compatíveis (Separadas por vírgula)"
            placeholder="Ex: Brother HL-L2350DW, Brother HL-L2390DW"
            value={formCompatibilities}
            onChange={(e) => setFormCompatibilities(e.target.value)}
          />

          <div>
            <label className="block mb-1.5 text-xs font-semibold tracking-wide text-gray-500 dark:text-gray-400 capitalize">
              Foto do Tambor / Cilindro
            </label>
            <div className="flex items-center gap-4 p-4 border border-dashed border-gray-300 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-900 rounded-xl">
              <div className="w-16 h-16 rounded-lg bg-gray-100 dark:bg-slate-800 flex items-center justify-center overflow-hidden flex-shrink-0">
                {formImgUrl ? (
                  <img src={formImgUrl} alt="Preview" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                ) : (
                  <Image className="w-6 h-6 text-gray-300" />
                )}
              </div>
              <div className="flex-1">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageFileChange}
                  className="block w-full text-xs text-gray-500 file:mr-4 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-teal-50 file:text-teal-750 dark:file:bg-teal-950/40 dark:file:text-teal-400 file:hover:bg-teal-100 cursor-pointer"
                />
                <p className="text-[10px] text-gray-400 mt-1">Sugerido formato quadrado, JPG ou PNG de até 2MB.</p>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-4">
            <Button variant="secondary" type="button" onClick={closeModal} disabled={isSubmitLoading}>
              Voltar
            </Button>
            <Button variant="primary" type="submit" loading={isSubmitLoading}>
              Salvar Alterações
            </Button>
          </div>
        </form>
      </Modal>

      {/* DETAIL MODAL WITH CHRONOLOGICAL MOVEMENT RECORDS */}
      <Modal
        isOpen={activeModal === "detail"}
        onClose={closeModal}
        title="Especificações Técnicas do Tambor"
        size="lg"
      >
        {selectedProduct && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row gap-5">
              <div className="w-28 h-28 rounded-xl bg-gray-50 dark:bg-slate-800 border dark:border-slate-750 flex items-center justify-center overflow-hidden flex-shrink-0 mx-auto">
                {selectedProduct.imgUrl ? (
                  <img src={selectedProduct.imgUrl} alt={selectedProduct.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                ) : (
                  <Image className="w-10 h-10 text-gray-300" />
                )}
              </div>
              <div className="flex-1 text-center sm:text-left space-y-1.5">
                <h3 className="text-base font-extrabold text-gray-900 dark:text-white leading-snug">{selectedProduct.name}</h3>
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5">
                  <Badge color={selectedProduct.stock === 0 ? "red" : selectedProduct.stock <= selectedProduct.minStock ? "yellow" : "green"}>
                    {selectedProduct.stock} unidades em saldo
                  </Badge>
                  <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded-md bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300">
                    Estoque mínimo: {selectedProduct.minStock} un.
                  </span>
                </div>
                <p className="text-xs text-gray-500 leading-relaxed pt-1">
                  <strong>Fabricante:</strong> {selectedProduct.brand} | <strong>Modelo:</strong> {selectedProduct.model} | <strong>SKU:</strong> {selectedProduct.code}
                </p>
                <p className="text-xs text-gray-500">
                  <strong>Preço de Custo Fiscal:</strong> R$ {selectedProduct.price.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                </p>
              </div>
            </div>

            <div className="p-3 bg-gray-50 dark:bg-slate-900 border dark:border-slate-800 rounded-xl">
              <h4 className="text-[11px] font-bold font-mono tracking-wider text-gray-400 uppercase">Impressoras Associadas Compatíveis</h4>
              {selectedProduct.compatibilities.length === 0 ? (
                <p className="text-xs text-gray-400 mt-1">Nenhuma impressora associada expressamente.</p>
              ) : (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {selectedProduct.compatibilities.map((comp) => (
                    <span key={comp} className="px-2.5 py-1 text-xs rounded-lg border bg-white dark:bg-slate-900 text-gray-600 dark:text-gray-300 dark:border-slate-800">
                      {comp}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h4 className="text-xs font-bold font-mono tracking-wider text-gray-400 uppercase flex items-center gap-1.5 mb-2.5">
                <History className="w-4 h-4 text-teal-600" />
                Dossiê de Transações Registradas
              </h4>
              <div className="max-h-56 overflow-y-auto border border-gray-150 dark:border-slate-800 rounded-lg">
                <table className="w-full text-xs text-left text-gray-500 dark:text-gray-400">
                  <thead className="bg-gray-50 dark:bg-slate-900 border-b dark:border-slate-850 font-mono font-bold text-gray-400">
                    <tr>
                      <th className="px-4 py-2">Data/Hora</th>
                      <th className="px-4 py-2">Tipo</th>
                      <th className="px-4 py-2">Qtd</th>
                      <th className="px-4 py-2">Operador</th>
                      <th className="px-4 py-2">Motivo</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                    {movements.filter((m) => m.productId === selectedProduct.id).length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-8 text-center text-gray-400">
                          Nenhuma movimentação indexada para esta unidade de cilindro.
                        </td>
                      </tr>
                    ) : (
                      movements
                        .filter((m) => m.productId === selectedProduct.id)
                        .map((mov) => (
                          <tr key={mov.id}>
                            <td className="px-4 py-2.5 whitespace-nowrap font-mono text-[11px]">
                              {new Date(mov.date).toLocaleDateString("pt-BR")} {new Date(mov.date).toLocaleTimeString("pt-BR", { hour: '2-digit', minute: '2-digit' })}
                            </td>
                            <td className="px-4 py-2.5">
                              <Badge color={mov.type === "entrada" ? "green" : "blue"}>
                                {mov.type === "entrada" ? "Entrada" : "Saída"}
                              </Badge>
                            </td>
                            <td className="px-4 py-2.5 font-bold">{mov.quantity} un.</td>
                            <td className="px-4 py-2.5 font-semibold text-gray-750 dark:text-gray-300">{mov.user}</td>
                            <td className="px-4 py-2.5 leading-relaxed italic">{mov.reason}</td>
                          </tr>
                        ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t dark:border-slate-800 pt-4">
              <Button variant="secondary" onClick={closeModal}>
                Fechar Janela
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* QUICK MOVEMENT TRANSACTION */}
      <Modal
        isOpen={activeModal === "movement"}
        onClose={closeModal}
        title="Registrar Movimentação de Entrada/Saída"
      >
        {selectedProduct && (
          <form onSubmit={handleRegisterMovement} className="space-y-4">
            <div className="p-3.5 bg-gray-50 dark:bg-slate-900 rounded-xl border dark:border-slate-800 text-xs">
              <p className="text-gray-400">Cilindro selecionado:</p>
              <p className="font-bold text-sm text-gray-950 dark:text-white mt-0.5">{selectedProduct.name}</p>
              <div className="flex items-center gap-2 mt-1.5">
                <span className="text-gray-400">Saldo atual:</span>
                <Badge color={selectedProduct.stock === 0 ? "red" : selectedProduct.stock <= selectedProduct.minStock ? "yellow" : "green"}>
                  {selectedProduct.stock} unidades
                </Badge>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                as="select"
                label="Tipo da Movimentação"
                value={movType}
                onChange={(e) => setMovType(e.target.value as any)}
                options={[
                  { value: "saida", label: "Saída (Retirada de Estoque)" },
                  { value: "entrada", label: "Entrada (Faturamento/Aporte)" }
                ]}
              />
              <Input
                type="number"
                label="Quantidade de Itens"
                min="1"
                required
                value={movQty}
                onChange={(e) => setMovQty(e.target.value)}
              />
            </div>

            <Input
              type="text"
              label="Motivo Oficial da Ação"
              required
              placeholder="Ex: Substituição da impressora do Administrativo..."
              value={movReason}
              onChange={(e) => setMovReason(e.target.value)}
            />

            <Input
              as="textarea"
              label="Observações Fiscais / Técnicas de Controle"
              placeholder="Ex: Troca devida a falha ou desgaste natural de rolo de carga."
              value={movNotes}
              onChange={(e) => setMovNotes(e.target.value)}
            />

            <div className="flex items-center justify-end gap-2.5 pt-4">
              <Button variant="secondary" type="button" onClick={closeModal} disabled={isSubmitLoading}>
                Voltar
              </Button>
              <Button variant={movType === "entrada" ? "primary" : "danger"} type="submit" loading={isSubmitLoading}>
                Salvar Movimentação
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* REVELATION MODAL */}
      <ConfirmModal
        isOpen={activeModal === "confirmDelete"}
        onClose={closeModal}
        title="Remover Cilindro do Estoque"
        message={`Esta ação é permanente e irrevogável. Tem certeza que deseja excluir o cilindro "${selectedProduct?.name}" do inventário?`}
        onConfirm={handleDeleteProduct}
        loading={isSubmitLoading}
      />
    </div>
  );
};
