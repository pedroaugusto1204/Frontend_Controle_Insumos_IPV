import React, { useState, useEffect } from "react";
import { Breadcrumb } from "../components/common/Breadcrumb";
import { Card } from "../components/common/Card";
import { Badge } from "../components/common/Badge";
import { Button } from "../components/common/Button";
import { Input } from "../components/common/Input";
import { Modal } from "../components/common/Modal";
import api from "../services/api";
import { Solicitacao } from "../types";
import { toast } from "react-toastify";
import {
  Clock,
  Truck,
  CheckCircle2,
  PackageSearch,
  CalendarDays
} from "lucide-react";

export const AguardandoEntrega: React.FC = () => {
  const [solicitacoes, setSolicitacoes] = useState<Solicitacao[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Modal states
  const [isEntregaOpen, setIsEntregaOpen] = useState(false);
  const [selectedSolId, setSelectedSolId] = useState("");
  const [entregaDays, setEntregaDays] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const res = await api.get("/solicitacoes");
      // Filter only pending and sort by date (oldest first)
      const pendentes = res.data
        .filter((s: Solicitacao) => s.status === "pendente")
        .sort((a: Solicitacao, b: Solicitacao) => new Date(a.requestDate).getTime() - new Date(b.requestDate).getTime());
      
      setSolicitacoes(pendentes);
    } catch {
      toast.error("Erro ao carregar solicitações.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleConfirmEntrega = async (e: React.FormEvent) => {
    e.preventDefault();
    const days = parseInt(entregaDays, 10);

    setActionLoading(true);
    try {
      await api.put(`/solicitacoes/${selectedSolId}/entregar`, {
        deliveryDays: days || undefined
      });
      toast.success("Entrega confirmada! Estoque atualizado automaticamente.");
      setIsEntregaOpen(false);
      setEntregaDays("");
      setSelectedSolId("");
      loadData();
    } catch (err: any) {
      toast.error(err.message || "Erro ao confirmar entrega.");
    } finally {
      setActionLoading(false);
    }
  };

  const daysSinceRequest = (requestDate: string) => {
    const now = new Date();
    const req = new Date(requestDate);
    const diff = Math.floor((now.getTime() - req.getTime()) / (1000 * 60 * 60 * 24));
    return diff;
  };

  const openEntregaModal = (id: string) => {
    setSelectedSolId(id);
    setEntregaDays("");
    setIsEntregaOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Breadcrumb items={[{ label: "Suprimentos", active: false }, { label: "Aguardando Entrega", active: true }]} />
          <h2 className="text-2xl font-black text-gray-950 dark:text-white uppercase tracking-tight flex items-center gap-2">
            <Truck className="w-6 h-6 text-amber-500" />
            Aguardando Entrega
          </h2>
          <p className="text-xs text-gray-400">Gerencie as solicitações feitas aos fornecedores que ainda não foram entregues.</p>
        </div>
      </div>

      <Card>
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-24">
            <div className="animate-spin rounded-full border-3 border-amber-500 border-t-transparent w-8 h-8" />
            <p className="text-xs text-gray-450 mt-2 font-medium">Buscando solicitações...</p>
          </div>
        ) : solicitacoes.length === 0 ? (
          <div className="text-center py-20">
            <PackageSearch className="w-16 h-16 text-emerald-500 mx-auto mb-4 opacity-70" />
            <p className="text-gray-900 dark:text-white text-lg font-bold">Nenhuma entrega pendente!</p>
            <p className="text-gray-450 text-sm mt-1">Todas as solicitações registradas já foram entregues ao estoque.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {solicitacoes.map((sol) => {
              const days = daysSinceRequest(sol.requestDate);
              const isDelayed = days > 10; // Exemplo de regra visual para atrasos

              return (
                <div
                  key={sol.id}
                  className={`flex flex-col p-5 rounded-2xl border ${isDelayed ? 'border-rose-200 dark:border-rose-900/50 bg-rose-50/50 dark:bg-rose-950/10' : 'border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900'} hover:shadow-lg transition-shadow relative overflow-hidden group`}
                >
                  {isDelayed && (
                    <div className="absolute top-0 left-0 w-1 h-full bg-rose-500"></div>
                  )}

                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div>
                      <Badge color={isDelayed ? "red" : "yellow"} className="mb-2">
                        <Clock className="w-3 h-3 mr-1.5" />
                        Aguardando há {days} dia{days !== 1 ? 's' : ''}
                      </Badge>
                      <h3 className="text-sm font-black text-gray-900 dark:text-white flex items-center gap-1.5">
                        {sol.printerName || "Impressora"}
                      </h3>
                      <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">{sol.printerModel}</p>
                    </div>
                  </div>

                  <div className="flex-1 bg-gray-50 dark:bg-slate-800/50 rounded-xl p-3 mb-4">
                    <p className="text-[10px] font-bold font-mono text-gray-400 uppercase tracking-wider mb-2">Itens Solicitados</p>
                    <div className="flex flex-wrap gap-1.5">
                      {sol.items && sol.items.map((item, idx) => (
                        <span
                          key={idx}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold ${
                            item.supplyType === 'cilindro' 
                              ? 'bg-gray-200 dark:bg-slate-700 text-gray-700 dark:text-gray-300'
                              : item.color === 'preto' ? 'bg-gray-800 dark:bg-slate-700 text-white dark:text-gray-200'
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
                  </div>

                  {sol.reason && (
                    <div className="mb-4 text-xs text-gray-600 dark:text-gray-400 italic">
                      "{sol.reason}"
                    </div>
                  )}

                  <div className="mt-auto pt-4 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-[10px] font-mono text-gray-400">
                      <CalendarDays className="w-3.5 h-3.5" />
                      {new Date(sol.requestDate).toLocaleDateString("pt-BR")}
                    </div>
                    <Button 
                      variant="primary" 
                      size="sm" 
                      onClick={() => openEntregaModal(sol.id)}
                      icon={<CheckCircle2 className="w-4 h-4" />}
                    >
                      Dar Baixa
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* MODAL: Registrar Entrega */}
      <Modal isOpen={isEntregaOpen} onClose={() => setIsEntregaOpen(false)} title="Confirmar Entrega">
        <form onSubmit={handleConfirmEntrega} className="space-y-4">
          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/40 rounded-xl text-[11px] text-emerald-700 dark:text-emerald-400 leading-relaxed mb-4">
            Confirme o recebimento dos suprimentos. O estoque será atualizado automaticamente após a confirmação.
          </div>

          <Input
            type="number"
            label="Em quantos dias a encomenda chegou?"
            placeholder="Ex: 5"
            min="0"
            value={entregaDays}
            onChange={(e) => setEntregaDays(e.target.value)}
          />

          <div className="flex items-center justify-end gap-2.5 pt-4">
            <Button variant="secondary" type="button" onClick={() => setIsEntregaOpen(false)} disabled={actionLoading}>
              Cancelar
            </Button>
            <Button variant="success" type="submit" loading={actionLoading} icon={<CheckCircle2 className="w-4 h-4" />}>
              Confirmar Recebimento
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
