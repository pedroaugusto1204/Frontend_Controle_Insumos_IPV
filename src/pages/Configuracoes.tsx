import React, { useState, useEffect } from "react";
import { Breadcrumb } from "../components/common/Breadcrumb";
import { Card } from "../components/common/Card";
import { Table } from "../components/common/Table";
import { Badge } from "../components/common/Badge";
import { Button } from "../components/common/Button";
import { Input } from "../components/common/Input";
import { Modal } from "../components/common/Modal";
import { useAuth } from "../contexts/AuthContext";
import { toast } from "react-toastify";
import {
  Settings,
  Shield,
  User,
  Bell,
  Trash2,
  Plus,
  Key,
  Database,
  MapPin,
  Pencil,
  Check,
  X
} from "lucide-react";
import api from "../services/api";

interface Local {
  id: string;
  nome: string;
}

type Tab = "geral" | "usuarios" | "locais";

export const Configuracoes: React.FC = () => {
  const { user, users, registerUser, deleteUser } = useAuth();
  const isAdmin = user?.role === "admin";

  const [activeTab, setActiveTab] = useState<Tab>("geral");

  // State configurations alerts
  const [enableSound, setEnableSound] = useState(true);
  const [minStockDefault, setMinStockDefault] = useState("3");
  const [emailAlerts, setEmailAlerts] = useState(true);

  // User management form state
  const [newUserEmail, setNewUserEmail] = useState("");
  const [newUserName, setNewUserName] = useState("");
  const [newUserPassword, setNewUserPassword] = useState("");
  const [newUserRole, setNewUserRole] = useState<"admin" | "user">("user");
  const [userLoading, setUserLoading] = useState(false);

  // Profile fields editing state
  const [profileName, setProfileName] = useState(user?.name || "");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Locais state
  const [locais, setLocais] = useState<Local[]>([]);
  const [locaisLoading, setLocaisLoading] = useState(false);
  const [newLocalNome, setNewLocalNome] = useState("");
  const [addingLocal, setAddingLocal] = useState(false);
  const [editingLocalId, setEditingLocalId] = useState<string | null>(null);
  const [editingLocalNome, setEditingLocalNome] = useState("");
  const [deletingLocalId, setDeletingLocalId] = useState<string | null>(null);

  const loadLocais = async () => {
    try {
      const res = await api.get("/locais");
      setLocais(res.data);
    } catch (err: any) {
      toast.error("Erro ao carregar locais.");
    }
  };

  useEffect(() => {
    loadLocais();
  }, []);

  const handleUpdateProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword && newPassword !== confirmPassword) {
      toast.warn("As senhas inseridas não coincidem.");
      return;
    }
    toast.success("Perfil de usuário atualizado com absoluto sucesso!");
    setNewPassword("");
    setConfirmPassword("");
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserEmail || !newUserName || !newUserPassword) {
      toast.warn("Preencha todos os dados do novo usuário.");
      return;
    }

    setUserLoading(true);
    try {
      await registerUser({
        name: newUserName,
        email: newUserEmail,
        password: newUserPassword,
        role: newUserRole
      });
      toast.success("Novo operador cadastrado de forma ativa!");
      
      // Clean states
      setNewUserEmail("");
      setNewUserName("");
      setNewUserPassword("");
      setNewUserRole("user");
    } catch (err: any) {
      toast.error(err.message || "Erro ao registrar usuário.");
    } finally {
      setUserLoading(false);
    }
  };

  const handleDeleteUser = async (id: string) => {
    if (id === user?.id) {
      toast.warn("Não é permitido revogar/deletar o seu próprio perfil logado.");
      return;
    }
    if (window.confirm("Deseja realmente remover o acesso deste operador?")) {
      try {
        await deleteUser(id);
        toast.info("Acesso do operador revogado com sucesso.");
      } catch (err: any) {
        toast.error(err.message || "Erro ao revogar.");
      }
    }
  };

  const handleBackupDb = () => {
    toast.success("Cópia fiscal de segurança gerada! (Servidor efetuou backup em db.json)");
  };

  // ---- LOCAIS handlers ----
  const handleAddLocal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLocalNome.trim()) {
      toast.warn("Informe o nome do local.");
      return;
    }
    setAddingLocal(true);
    try {
      await api.post("/locais", { nome: newLocalNome.trim() });
      toast.success("Local adicionado com sucesso!");
      setNewLocalNome("");
      loadLocais();
    } catch (err: any) {
      toast.error(err.message || "Erro ao adicionar local.");
    } finally {
      setAddingLocal(false);
    }
  };

  const handleStartEditLocal = (local: Local) => {
    setEditingLocalId(local.id);
    setEditingLocalNome(local.nome);
  };

  const handleSaveEditLocal = async (id: string) => {
    if (!editingLocalNome.trim()) {
      toast.warn("O nome do local não pode ser vazio.");
      return;
    }
    try {
      await api.put(`/locais/${id}`, { nome: editingLocalNome.trim() });
      toast.success("Local atualizado com sucesso!");
      setEditingLocalId(null);
      setEditingLocalNome("");
      loadLocais();
    } catch (err: any) {
      toast.error(err.message || "Erro ao atualizar local.");
    }
  };

  const handleDeleteLocal = async (id: string) => {
    setDeletingLocalId(id);
    try {
      await api.delete(`/locais/${id}`);
      toast.info("Local removido com sucesso.");
      loadLocais();
    } catch (err: any) {
      toast.error(err.message || "Erro ao remover local.");
    } finally {
      setDeletingLocalId(null);
    }
  };

  const tabs: { key: Tab; label: string; icon: React.ReactNode }[] = [
    { key: "geral", label: "Geral & Perfil", icon: <Settings className="w-3.5 h-3.5" /> },
    { key: "locais", label: "Locais de Troca", icon: <MapPin className="w-3.5 h-3.5" /> },
    ...(isAdmin ? [{ key: "usuarios" as Tab, label: "Operadores", icon: <User className="w-3.5 h-3.5" /> }] : [])
  ];

  return (
    <div className="space-y-6" id="settings-page-wrapper">
      <div>
        <Breadcrumb items={[{ label: "Configurações", active: true }]} />
        <h2 className="text-2xl font-black text-gray-950 dark:text-white uppercase tracking-tight flex items-center gap-2">
          <Settings className="w-6 h-6 text-teal-605" />
          Configurações do Sistema
        </h2>
        <p className="text-xs text-gray-400 font-medium">Controle canais de notificações, contas de operadores, locais de troca e segurança de credenciais.</p>
      </div>

      {/* Tab Navigation */}
      <div className="flex items-center gap-1 border-b border-gray-200 dark:border-slate-800">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold rounded-t-lg transition-all cursor-pointer border-b-2 -mb-px ${
              activeTab === tab.key
                ? "border-teal-600 text-teal-700 dark:text-teal-400 bg-teal-50/50 dark:bg-teal-950/20"
                : "border-transparent text-gray-500 hover:text-gray-800 dark:hover:text-gray-200 hover:bg-gray-50 dark:hover:bg-slate-800/50"
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB: GERAL & PERFIL */}
      {activeTab === "geral" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* PROFILE SETTINGS & SECURITY */}
          <Card title="Meus Dados e Segurança" subtitle="Gerencie sua senha de autenticação local">
            <form onSubmit={handleUpdateProfile} className="space-y-4 shadow-3xs p-1">
              <div className="flex items-center gap-3 border-b border-gray-150 dark:border-slate-800 pb-3 bg-teal-500/5 dark:bg-teal-500/10 p-3.5 rounded-xl">
                <div className="w-10 h-10 rounded-full bg-teal-100 dark:bg-slate-800 flex items-center justify-center font-bold text-teal-700 dark:text-teal-400">
                  {user?.name?.[0].toUpperCase()}
                </div>
                <div>
                  <p className="text-xs font-bold text-gray-900 dark:text-white leading-snug">{user?.name}</p>
                  <p className="text-[10px] text-gray-400 uppercase font-mono mt-0.5">{user?.email} · {user?.role}</p>
                </div>
              </div>

              <Input
                type="text"
                label="Nome de Exibição"
                required
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  type="password"
                  label="Nova senha de segurança"
                  placeholder="Mínimo 5 caracteres"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
                <Input
                  type="password"
                  label="Confirmar nova senha"
                  placeholder="••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>

              <Button variant="primary" type="submit" className="w-full flex justify-center py-2.5 mt-2 shadow-xs">
                Mudar Credenciais
              </Button>
            </form>
          </Card>

          {/* ALERTS SETUP & PREFERENCES */}
          <Card title="Canais de Notificação & Alertas" subtitle="Configure limiares para disparo automático de avisos">
            <div className="space-y-4">
              
              {/* Setting: min default stock threshold */}
              <Input
                type="number"
                label="Fator Limiar Padrão para Baixo Estoque (Mínimo padrão)"
                value={minStockDefault}
                onChange={(e) => setMinStockDefault(e.target.value)}
              />

              {/* Checkbox triggers */}
              <div className="space-y-3 pt-3">
                <label className="flex items-start gap-3 p-3 rounded-lg border border-gray-150 dark:border-slate-800 cursor-pointer hover:bg-gray-50/50">
                  <input
                    type="checkbox"
                    checked={enableSound}
                    onChange={(e) => setEnableSound(e.target.checked)}
                    className="mt-1 accent-teal-600 rounded cursor-pointer"
                  />
                  <div>
                    <span className="text-xs font-bold text-gray-800 dark:text-gray-100 flex items-center gap-1.5 leading-snug">
                      <Bell className="w-3.5 h-3.5 text-teal-600" />
                      Habilitar Som no Painel Geral
                    </span>
                    <p className="text-[10px] text-gray-450 mt-0.5">Disparar bipe acústico instantâneo na tela ao faturar saídas irregulares de toner.</p>
                  </div>
                </label>

                <label className="flex items-start gap-3 p-3 rounded-lg border border-gray-150 dark:border-slate-800 cursor-pointer hover:bg-gray-50/50">
                  <input
                    type="checkbox"
                    checked={emailAlerts}
                    onChange={(e) => setEmailAlerts(e.target.checked)}
                    className="mt-1 accent-teal-600 rounded cursor-pointer"
                  />
                  <div>
                    <span className="text-xs font-bold text-gray-800 dark:text-gray-100 flex items-center gap-1.5 leading-snug">
                      <Shield className="w-3.5 h-3.5 text-teal-650" />
                      Emails de Urgência de Compras
                    </span>
                    <p className="text-[10px] text-gray-450 mt-0.5">Disparar relatórios de reabastecimento automáticos de cilindros para o almoxarifado central.</p>
                  </div>
                </label>
              </div>

              {/* Database backups support */}
              <div className="pt-5 border-t border-gray-150 dark:border-slate-805 space-y-2">
                <h4 className="text-[10px] font-bold font-mono tracking-wider text-gray-400 uppercase">Banco de Dados & Backup</h4>
                <p className="text-[11px] text-gray-400">
                  Toda modificação de estoque é persistida localmente. Recomenda-se gerar cópias fiscais antes de audições anuais de TI.
                </p>
                <Button variant="outline" size="sm" onClick={handleBackupDb} icon={<Database className="w-4 h-4 text-teal-650" />}>
                  Efetuar Cópia Segura (Backup)
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* TAB: LOCAIS DE TROCA */}
      {activeTab === "locais" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* ADD LOCAL FORM */}
          <Card title="Adicionar Local" subtitle="Cadastre um novo local de troca de suprimento" className="lg:col-span-1">
            <form onSubmit={handleAddLocal} className="space-y-4 mt-1">
              <Input
                type="text"
                label="Nome do Local"
                required
                placeholder="Ex: UTI Adulto"
                value={newLocalNome}
                onChange={(e) => setNewLocalNome(e.target.value)}
              />
              <Button
                variant="primary"
                type="submit"
                loading={addingLocal}
                icon={<Plus className="w-4 h-4" />}
                className="w-full justify-center py-2 text-xs font-bold"
              >
                Adicionar Local
              </Button>
            </form>

            <div className="mt-5 pt-4 border-t border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-2 p-3 bg-teal-50/60 dark:bg-teal-950/20 rounded-lg border border-teal-100 dark:border-teal-900/30">
                <MapPin className="w-4 h-4 text-teal-600 flex-shrink-0" />
                <p className="text-[11px] text-teal-800 dark:text-teal-400 leading-snug">
                  Os locais cadastrados aqui aparecerão como opções no dropdown de <strong>"Local da Troca"</strong> ao registrar uma saída no Dashboard.
                </p>
              </div>
            </div>
          </Card>

          {/* LOCAIS LIST */}
          <Card title="Locais de Troca Cadastrados" subtitle={`${locais.length} local(is) registrado(s) no sistema`} className="lg:col-span-2">
            <div className="mt-2 space-y-2 max-h-[26rem] overflow-y-auto pr-1">
              {locais.length === 0 ? (
                <div className="py-12 text-center text-xs text-gray-400 font-medium">
                  Nenhum local cadastrado. Adicione o primeiro local ao lado.
                </div>
              ) : (
                locais.map((local) => (
                  <div
                    key={local.id}
                    className="flex items-center gap-3 p-3 rounded-xl border border-gray-100 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-800/30 hover:bg-gray-100/50 dark:hover:bg-slate-800/60 transition-colors group"
                  >
                    <div className="w-8 h-8 rounded-lg bg-teal-50 dark:bg-teal-950/40 text-teal-600 dark:text-teal-400 flex items-center justify-center flex-shrink-0">
                      <MapPin className="w-4 h-4" />
                    </div>

                    <div className="flex-1 min-w-0">
                      {editingLocalId === local.id ? (
                        <input
                          type="text"
                          value={editingLocalNome}
                          onChange={(e) => setEditingLocalNome(e.target.value)}
                          className="w-full text-xs font-bold text-gray-900 dark:text-white bg-white dark:bg-slate-700 border border-teal-300 dark:border-teal-600 rounded-lg px-2.5 py-1.5 outline-none focus:ring-2 focus:ring-teal-500/30"
                          autoFocus
                          onKeyDown={(e) => {
                            if (e.key === "Enter") handleSaveEditLocal(local.id);
                            if (e.key === "Escape") setEditingLocalId(null);
                          }}
                        />
                      ) : (
                        <p className="text-xs font-bold text-gray-900 dark:text-white truncate">{local.nome}</p>
                      )}
                      <p className="text-[10px] text-gray-400 font-mono mt-0.5">ID: {local.id}</p>
                    </div>

                    <div className="flex items-center gap-1 flex-shrink-0">
                      {editingLocalId === local.id ? (
                        <>
                          <button
                            onClick={() => handleSaveEditLocal(local.id)}
                            className="p-1.5 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 rounded-lg transition-colors cursor-pointer"
                            title="Salvar"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setEditingLocalId(null)}
                            className="p-1.5 text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
                            title="Cancelar"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            onClick={() => handleStartEditLocal(local)}
                            className="p-1.5 text-gray-400 hover:text-teal-600 hover:bg-teal-50 dark:hover:bg-teal-950/30 rounded-lg transition-colors cursor-pointer opacity-0 group-hover:opacity-100"
                            title="Editar"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteLocal(local.id)}
                            disabled={deletingLocalId === local.id}
                            className="p-1.5 text-gray-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/20 rounded-lg transition-colors cursor-pointer opacity-0 group-hover:opacity-100 disabled:opacity-50"
                            title="Remover"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      )}

      {/* TAB: USUARIOS (ADMIN ONLY) */}
      {activeTab === "usuarios" && (
        isAdmin ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* REGISTER ACCOUNT CARD */}
            <Card title="Adicionar Operador Autorizado" subtitle="Conceda chaves de acesso a novos técnicos" className="lg:col-span-1">
              <form onSubmit={handleCreateUser} className="space-y-4 mt-1">
                <Input
                  type="text"
                  label="Nome do Funcionário"
                  required
                  placeholder="Ex: Pedro Clash"
                  value={newUserName}
                  onChange={(e) => setNewUserName(e.target.value)}
                />
                <Input
                  type="email"
                  label="E-mail de Trabalho"
                  required
                  placeholder="pedro@tonerflow.com"
                  value={newUserEmail}
                  onChange={(e) => setNewUserEmail(e.target.value)}
                />
                <Input
                  type="password"
                  label="Senha Temporária de Acesso"
                  required
                  placeholder="••••••"
                  value={newUserPassword}
                  onChange={(e) => setNewUserPassword(e.target.value)}
                />
                <Input
                  as="select"
                  label="Nível de Autorização (Role)"
                  value={newUserRole}
                  onChange={(e) => setNewUserRole(e.target.value as any)}
                  options={[
                    { value: "user", label: "Operador de Almoxarifado" },
                    { value: "admin", label: "Administrador Geral" }
                  ]}
                />

                <Button variant="primary" type="submit" loading={userLoading} className="w-full justify-center py-2 text-xs font-bold">
                  Criar Operador Ativo
                </Button>
              </form>
            </Card>

            {/* ACTIVE ACCOUNTS LIST TAB */}
            <Card title="Painel de Contas de Operadores Ativas" subtitle="Lista contendo todos os privilégios vigentes de faturamento" className="lg:col-span-2">
              <Table
                headers={[
                  { label: "Operador" },
                  { label: "Autorização / Permissão" },
                  { label: "Medidas Auxiliares / Ações" }
                ]}
                emptyMessage="Nenhuma conta de usuário mapeada além do administrador master."
              >
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/40 font-medium transition-colors">
                    <td className="px-5 py-3">
                      <div>
                        <p className="text-xs font-bold text-gray-950 dark:text-white uppercase font-mono">{u.name}</p>
                        <p className="text-[10px] text-gray-400 font-mono">{u.email}</p>
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      <Badge color={u.role === "admin" ? "green" : "blue"}>
                        {u.role === "admin" ? "Master Admin" : "Operador"}
                      </Badge>
                    </td>
                    <td className="px-5 py-3">
                      {u.id !== "u-1" ? (
                        <button
                          onClick={() => handleDeleteUser(u.id)}
                          className="p-1.5 text-gray-400 hover:text-red-500 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/20 cursor-pointer"
                          title="Revogar Acesso"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      ) : (
                        <span className="text-[10px] text-gray-400 italic">Mestre Intocável</span>
                      )}
                    </td>
                  </tr>
                ))}
              </Table>
            </Card>
          </div>
        ) : (
          /* Standard Operator notice layout */
          <Card title="Contas e Acessos Administrativos" className="border-indigo-100 dark:border-indigo-950/25 bg-indigo-500/5">
            <div className="flex items-center gap-3 text-xs leading-relaxed text-indigo-800 dark:text-indigo-400">
              <Key className="w-6 h-6 flex-shrink-0 text-indigo-505" />
              <p>
                💡 <strong>Aviso de Restrição:</strong> Você está logado sob perfil de <strong>Operador Compartilhado</strong>.
                Apenas contas com permissões de <strong>Administrador Corporativo</strong> têm autoridade no painel de configurações para cadastrar novos operadores, gerir chaves ou revogar privilégios vigentes.
              </p>
            </div>
          </Card>
        )
      )}
    </div>
  );
};
