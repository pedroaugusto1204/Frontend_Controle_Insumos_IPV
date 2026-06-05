import React, { useState, useEffect } from "react";
import { Breadcrumb } from "../components/common/Breadcrumb";
import { Card } from "../components/common/Card";
import { Table } from "../components/common/Table";
import { Badge } from "../components/common/Badge";
import { Button } from "../components/common/Button";
import { Input } from "../components/common/Input";
import { Modal, ConfirmModal } from "../components/common/Modal";
import api from "../services/api";
import { Impressora } from "../types";
import { toast } from "react-toastify";
import { useAuth } from "../contexts/AuthContext";
interface Local {
  id: string;
  nome: string;
}
import {
  Printer,
  Plus,
  Eye,
  Edit,
  Trash2,
  Wrench,
  CheckCircle,
  AlertTriangle,
  MapPin,
  Barcode
} from "lucide-react";

export const Impressoras: React.FC = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const [printers, setPrinters] = useState<Impressora[]>([]);
  const [locais, setLocais] = useState<Local[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitLoading, setIsSubmitLoading] = useState(false);

  // Modal active
  const [activeModal, setActiveModal] = useState<"create" | "edit" | "detail" | "confirmDelete" | null>(null);
  const [selectedPrinter, setSelectedPrinter] = useState<Impressora | null>(null);

  // Form Fields State
  const [formModel, setFormModel] = useState("");
  const [formLocations, setFormLocations] = useState<string[]>([]);
  const [formIsColor, setFormIsColor] = useState(false);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [resPrinters, resLocais] = await Promise.all([
        api.get("/impressoras"),
        api.get("/locais")
      ]);
      setPrinters(resPrinters.data);
      setLocais(resLocais.data);
    } catch {
      toast.error("Erro ao sincronizar dados.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openModal = (type: "create" | "edit" | "detail" | "confirmDelete", printer?: Impressora) => {
    setSelectedPrinter(printer || null);
    setActiveModal(type);

    if (type === "create") {
      setFormModel("");
      setFormLocations([]);
      setFormIsColor(false);
    } else if (type === "edit" && printer) {
      setFormModel(printer.model);
      setFormLocations(printer.location ? printer.location.split(",").map(s => s.trim()) : []);
      setFormIsColor(printer.isColor || false);
    }
  };

  const closeModal = () => {
    setActiveModal(null);
    setSelectedPrinter(null);
  };

  const handleSavePrinter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formModel || formLocations.length === 0) {
      toast.warn("Por favor, preencha todos os campos obrigatórios (incluindo pelo menos um local).");
      return;
    }

    const payload = {
      model: formModel,
      location: formLocations.join(", "),
      isColor: formIsColor
    };

    setIsSubmitLoading(true);
    try {
      if (activeModal === "create") {
        await api.post("/impressoras", payload);
        toast.success("Impressora corporativa cadastrada com sucesso!");
      } else {
        await api.put(`/impressoras/${selectedPrinter?.id}`, payload);
        toast.success("Informações da impressora atualizadas com sucesso!");
      }
      closeModal();
      loadData();
    } catch (err: any) {
      toast.error(err.message || "Erro operacional ao salvar impressora.");
    } finally {
      setIsSubmitLoading(false);
    }
  };

  const handleDeletePrinter = async () => {
    if (!selectedPrinter) return;
    setIsSubmitLoading(true);
    try {
      await api.delete(`/impressoras/${selectedPrinter.id}`);
      toast.success("Impressora expurgada com sucesso.");
      closeModal();
      loadData();
    } catch {
      toast.error("Não é possível remover impressoras sem privilégios de administrador.");
    } finally {
      setIsSubmitLoading(false);
    }
  };

  return (
    <div className="space-y-6" id="printers-page-container">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Breadcrumb items={[{ label: "Ativos de TI", active: false }, { label: "Impressoras", active: true }]} />
          <h2 className="text-2xl font-black text-gray-950 dark:text-white uppercase tracking-tight flex items-center gap-2">
            <Printer className="w-6 h-6 text-teal-605" />
             Frota de Impressoras Cadastradas
          </h2>
          <p className="text-xs text-gray-400">Associe suprimentos compatíveis, locais físicos e acompanhe revisões de hardware.</p>
        </div>
        <Button variant="primary" size="sm" onClick={() => openModal("create")} icon={<Plus className="w-4 h-4" />}>
          Cadastrar Impressora
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {isLoading ? (
          <div className="col-span-full flex flex-col items-center justify-center py-24">
            <div className="animate-spin rounded-full border-3 border-teal-600 border-t-transparent w-8 h-8" />
            <p className="text-xs text-gray-450 mt-2 font-medium">Buscando frota de impressoras corporativas...</p>
          </div>
        ) : printers.length === 0 ? (
          <div className="col-span-full text-center py-20 bg-white dark:bg-slate-900 border border-gray-150 rounded-2xl dark:border-slate-800">
            <p className="text-gray-450 text-sm">Nenhuma impressora corporativa cadastrada no sistema.</p>
          </div>
        ) : (
          printers.map((printer) => (
            <div
              key={printer.id}
              className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 hover:scale-[1.01] transition-all flex flex-col justify-between shadow-2xs relative overflow-hidden"
            >
              {/* Status flag in corner */}
              <div className="absolute top-4 right-4">
                <Badge color={printer.status === "operacional" ? "green" : "yellow"}>
                  {printer.status === "operacional" ? "Operativa" : "Em Manutenção"}
                </Badge>
              </div>

              <div className="space-y-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-lg bg-teal-50 dark:bg-teal-950/40 text-teal-650 dark:text-teal-400 flex items-center justify-center">
                    <Printer className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-gray-950 dark:text-white truncate uppercase font-mono tracking-tight pr-14 leading-tight">{printer.name}</h3>
                    <p className="text-[10px] text-gray-400 mt-0.5">{printer.model}</p>
                  </div>
                </div>

                <div className="space-y-1.5 pt-2 border-t border-gray-50 dark:border-slate-800/60 text-xs">
                  <p className="flex items-center gap-1.5 text-gray-505">
                    <MapPin className="w-3.5 h-3.5 flex-shrink-0 text-gray-400" />
                    <strong>Localização:</strong> {printer.location}
                  </p>
                  <p className="flex items-center gap-1.5 text-gray-505">
                    <Barcode className="w-3.5 h-3.5 flex-shrink-0 text-gray-400" />
                    <strong>Número de série:</strong> <span className="font-mono text-[10px] font-bold">{printer.serialNumber}</span>
                  </p>
                </div>

                <div className="pt-2">
                  <p className="text-[10px] font-bold font-mono tracking-wide text-gray-400 uppercase">Suprimentos Associados</p>
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    {printer.compatibleSupplies.length === 0 ? (
                      <span className="text-[10px] text-gray-450 italic">Sem associações cadastradas.</span>
                    ) : (
                      printer.compatibleSupplies.map((sup) => (
                        <span key={sup} className="px-2 py-0.5 rounded-md text-[10px] font-bold border bg-gray-50 dark:bg-slate-950 text-gray-600 dark:text-gray-400 dark:border-slate-800">
                          {sup}
                        </span>
                      ))
                    )}
                  </div>
                </div>

                <div className="pt-1">
                  <p className="text-[10px] text-gray-400">
                    <strong>Tipo:</strong> {printer.isColor ? "Colorida (C/M/Y/K)" : "Monocromática (Preto)"}
                  </p>
                </div>
              </div>

              {/* Action buttons footer */}
              <div className="flex items-center justify-end gap-1.5 mt-5 pt-3 border-t border-gray-50 dark:border-slate-850/60">
                <Button variant="ghost" size="sm" onClick={() => openModal("detail", printer)} icon={<Eye className="w-4 h-4 text-teal-650" />}>
                  Relatórios
                </Button>
                <Button variant="secondary" size="sm" onClick={() => openModal("edit", printer)} icon={<Edit className="w-4 h-4" />}>
                  Editar
                </Button>
                {isAdmin && (
                  <button
                    onClick={() => openModal("confirmDelete", printer)}
                    className="p-1.5 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-lg text-red-500 cursor-pointer"
                    title="Remover impressora"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* CREATE & EDIT FORM MODAL */}
      <Modal
        isOpen={activeModal === "create" || activeModal === "edit"}
        onClose={closeModal}
        title={activeModal === "create" ? "Adicionar Impressora Corporativa" : "Editar Propriedades da Impressora"}
      >
        <form onSubmit={handleSavePrinter} className="space-y-4">
          <Input
            type="text"
            label="Modelo da Impressora"
            required
            placeholder="Ex: HP Pro MFP M130fn"
            value={formModel}
            onChange={(e) => setFormModel(e.target.value)}
          />

          <div className="space-y-2">
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">
              Locais da Impressora <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-52 overflow-y-auto p-1">
              {locais.map(l => {
                const isSelected = formLocations.includes(l.nome);
                return (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => {
                      if (isSelected) {
                        setFormLocations(formLocations.filter(loc => loc !== l.nome));
                      } else {
                        setFormLocations([...formLocations, l.nome]);
                      }
                    }}
                    className={`flex items-center justify-between text-left p-2.5 rounded-lg border text-xs font-semibold transition-all ${
                      isSelected
                        ? "bg-teal-50 border-teal-300 text-teal-800 dark:bg-teal-900/40 dark:border-teal-700 dark:text-teal-300 shadow-sm"
                        : "bg-white border-gray-200 text-gray-600 hover:border-teal-200 hover:bg-gray-50 dark:bg-slate-950 dark:border-slate-800 dark:text-gray-400 dark:hover:border-slate-700"
                    }`}
                  >
                    <span className="truncate pr-1">{l.nome}</span>
                    {isSelected && <CheckCircle className="w-3.5 h-3.5 flex-shrink-0 text-teal-600 dark:text-teal-400" />}
                  </button>
                );
              })}
            </div>
          </div>

          <Input
            as="select"
            label="Tipo de Impressão (Colorida / Preta e Branca)"
            required
            value={formIsColor ? "colorida" : "pb"}
            onChange={(e) => setFormIsColor(e.target.value === "colorida")}
            options={[
              { value: "pb", label: "Preta e Branca (Monocromática)" },
              { value: "colorida", label: "Colorida (C/M/Y/K)" }
            ]}
          />

          <div className="flex items-center justify-end gap-2.5 pt-4">
            <Button variant="secondary" type="button" onClick={closeModal} disabled={isSubmitLoading}>
              Voltar
            </Button>
            <Button variant="primary" type="submit" loading={isSubmitLoading}>
              Salvar Configurações
            </Button>
          </div>
        </form>
      </Modal>

      {/* DETAIL AUDIT LOG WITH PRINTERS */}
      <Modal
        isOpen={activeModal === "detail"}
        onClose={closeModal}
        title="Histórico de Revisão e Manutenção"
        size="md"
      >
        {selectedPrinter && (
          <div className="space-y-4">
            <div className="p-3.5 bg-gray-50 dark:bg-slate-950 border border-gray-150 dark:border-slate-800 rounded-xl space-y-1.5">
              <h3 className="text-xs font-bold text-gray-900 dark:text-white uppercase font-mono tracking-tight">{selectedPrinter.name}</h3>
              <p className="text-xs text-gray-500">
                <strong>Localização:</strong> {selectedPrinter.location} | <strong>Compatibilidades:</strong> {selectedPrinter.compatibleSupplies.join(", ")}
              </p>
            </div>

            {/* Static Simulated Exchanges log */}
            <div>
              <h4 className="text-xs font-bold font-mono tracking-wider text-gray-400 uppercase mb-2">Relatórios Técnicos e Trocas</h4>
              <div className="space-y-2 max-h-56 overflow-y-auto">
                <div className="p-3 border dark:border-slate-800 rounded-lg text-xs leading-relaxed hover:bg-gray-50/20">
                  <div className="flex items-center justify-between gap-4 font-bold text-gray-900 dark:text-white">
                    <span className="text-rose-500 font-bold uppercase tracking-wider text-[10px]">🛠️ SUBSTIUÇÃO DE INSUMO</span>
                    <span className="font-mono text-gray-400 text-[10px]">20/05/2026</span>
                  </div>
                  <p className="mt-1 text-gray-600 dark:text-gray-300 font-medium">Troca de cartucho de toner Preto modelo compatível.</p>
                  <p className="text-[10px] text-gray-400 mt-1 font-semibold font-mono">Técnico Encarregado: Administrador</p>
                </div>

                <div className="p-3 border dark:border-slate-800 rounded-lg text-xs leading-relaxed hover:bg-gray-50/20">
                  <div className="flex items-center justify-between gap-4 font-bold text-gray-900 dark:text-white">
                    <span className="text-teal-650 font-bold uppercase tracking-wider text-[10px]">✔️ AUDIÇÃO PREVENTIVA</span>
                    <span className="font-mono text-gray-400 text-[10px]">10/05/2026</span>
                  </div>
                  <p className="mt-1 text-gray-600 dark:text-gray-300 font-medium">Limpeza de rolo fusor e verificação de compatibilidade de fotocondutor.</p>
                  <p className="text-[10px] text-gray-400 mt-1 font-semibold font-mono">Técnico Encarregado: Operador de Estoque</p>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t dark:border-slate-800">
              <Button variant="secondary" onClick={closeModal}>
                Fechar
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* DETACH CONFIRMATION */}
      <ConfirmModal
        isOpen={activeModal === "confirmDelete"}
        onClose={closeModal}
        title="Expurgar Impressora Corporativa"
        message={`Esta ação removerá permanentemente a impressora "${selectedPrinter?.name}" de sua frota. Deseja prosseguir de forma definitiva?`}
        onConfirm={handleDeletePrinter}
        loading={isSubmitLoading}
      />
    </div>
  );
};
