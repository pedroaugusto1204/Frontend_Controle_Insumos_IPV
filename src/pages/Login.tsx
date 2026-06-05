import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { useAuth } from "../contexts/AuthContext";
import { toast } from "react-toastify";
import Threads from "../components/Threads";
import { KeyRound, Mail, Shield, User as UserIcon, Loader } from "lucide-react";

export const Login: React.FC = () => {
  const { login } = useAuth();
  const [loading, setLoading] = useState(false);
  const [isForgotPassword, setIsForgotPassword] = useState(false);

  // Form registration
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors }
  } = useForm({
    defaultValues: {
      email: "",
      password: ""
    }
  });

  const onSubmit = async (data: any) => {
    setLoading(true);
    try {
      await login(data.email, data.password);
      toast.success("Login efetuado com sucesso! Bem-vindo(a).");
    } catch (err: any) {
      toast.error(err.message || "Credenciais inválidas. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };



  const handleResetPassword = (e: React.FormEvent) => {
    e.preventDefault();
    toast.success("Link de recuperação enviado para o e-mail cadastrado!");
    setIsForgotPassword(false);
  };

  return (
    <div className="relative flex items-center justify-center min-h-screen w-full bg-slate-950 overflow-hidden" id="login-root">
      {/* Dynamic interactive WebGL threads graphic as canvas background */}
      <div className="absolute inset-x-0 inset-y-0 w-full h-full opacity-65 pointer-events-none md:pointer-events-auto">
        <Threads amplitude={2.2} distance={0.0} enableMouseInteraction={true} />
      </div>

      {/* Glossy translucent floating card */}
      <div className="relative z-10 w-full max-w-md px-4 select-none">
        <div className="bg-slate-900/75 dark:bg-slate-950/80 backdrop-blur-md rounded-2xl border border-slate-800/80 p-8 shadow-2xl relative overflow-hidden transition-all duration-300">
          
          {/* Subtle decorative glow */}
          <div className="absolute -top-12 -left-12 w-32 h-32 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />

          {/* Logo Brand */}
          <div className="text-center mb-6">
            <h1 className="text-2xl font-extrabold tracking-tight bg-gradient-to-r from-teal-400 to-indigo-400 bg-clip-text text-transparent font-sans">
              TonerFlow
            </h1>
            <p className="text-xs text-slate-450 mt-1">
              Controle de Estoque de Suprimentos
            </p>
          </div>

          {!isForgotPassword ? (
            <>
              {/* Form container */}
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                {/* Email */}
                <div>
                  <label className="block mb-1 text-xs font-bold font-mono tracking-wide text-slate-400 uppercase">
                    E-mail
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
                      <Mail className="w-4 h-4" />
                    </div>
                    <input
                      type="email"
                      className={`block w-full rounded-lg bg-slate-950/50 border pl-10 pr-3 py-2 text-sm text-slate-100 outline-none transition-all focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400 ${
                        errors.email ? "border-red-500 text-red-200" : "border-slate-800 focus:border-teal-500"
                      }`}
                      placeholder="seu@email.com"
                      {...register("email", {
                        required: "Por favor, digite seu e-mail corporativo.",
                        pattern: {
                          value: /^\S+@\S+$/i,
                          message: "Por favor, utilize um formato de e-mail válido."
                        }
                      })}
                    />
                  </div>
                  {errors.email && (
                    <span className="block mt-1 text-[11px] text-red-400 font-semibold">
                      {errors.email.message}
                    </span>
                  )}
                </div>

                {/* Password */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold font-mono tracking-wide text-slate-400 uppercase">
                      Senha
                    </label>
                    <button
                      type="button"
                      onClick={() => setIsForgotPassword(true)}
                      className="text-[11px] text-teal-400 hover:underline cursor-pointer"
                    >
                      Esqueceu?
                    </button>
                  </div>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
                      <KeyRound className="w-4 h-4" />
                    </div>
                    <input
                      type="password"
                      className={`block w-full rounded-lg bg-slate-950/50 border pl-10 pr-3 py-2 text-sm text-slate-100 outline-none transition-all focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400 ${
                        errors.password ? "border-red-500 text-red-200" : "border-slate-800 focus:border-teal-500"
                      }`}
                      placeholder="••••••••"
                      {...register("password", {
                        required: "Por favor, informe a senha corporativa de acesso."
                      })}
                    />
                  </div>
                  {errors.password && (
                    <span className="block mt-1 text-[11px] text-red-400 font-semibold">
                      {errors.password.message}
                    </span>
                  )}
                </div>

                {/* Submit button */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full flex items-center justify-center py-2 px-4 rounded-lg bg-teal-500 hover:bg-teal-650 font-bold text-sm text-white transition-all shadow-lg shadow-teal-500/20 active:scale-98 cursor-pointer disabled:opacity-50 mt-2"
                >
                  {loading ? (
                    <Loader className="w-4 h-4 animate-spin border-2 border-white border-t-transparent rounded-full" />
                  ) : (
                    "Acessar Painel"
                  )}
                </button>
              </form>


            </>
          ) : (
            /* Forgot Password view */
            <form onSubmit={handleResetPassword} className="space-y-4">
              <p className="text-xs text-slate-400 leading-relaxed">
                Insira seu e-mail cadastrado de funcionário. Nós enviaremos um link seguro para a redefinição de suas credenciais de segurança.
              </p>
              <div>
                <label className="block mb-1 text-xs font-bold font-mono tracking-wide text-slate-400 uppercase">
                  E-mail Corporativo
                </label>
                <input
                  type="email"
                  required
                  className="block w-full rounded-lg bg-slate-950/50 border border-slate-800 focus:border-teal-500 pl-3 pr-3 py-2 text-sm text-slate-100 outline-none transition-all"
                  placeholder="sua-empresa@email.com"
                />
              </div>
              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsForgotPassword(false)}
                  className="flex-1 py-1.5 px-3 rounded-lg border border-slate-800 hover:bg-slate-850 font-bold text-xs text-slate-350 cursor-pointer transition-all text-center"
                >
                  Voltar ao Login
                </button>
                <button
                  type="submit"
                  className="flex-1 py-1.5 px-3 rounded-lg bg-teal-500 hover:bg-teal-600 font-bold text-xs text-white cursor-pointer transition-all text-center"
                >
                  Confirmar Envio
                </button>
              </div>
            </form>
          )}

          {/* Copyright footer */}
          <p className="text-center text-[9px] text-slate-600 mt-6 pt-3 border-t border-slate-900 font-mono">
            TonerFlow Security Check · © 2026
          </p>
        </div>
      </div>
    </div>
  );
};
