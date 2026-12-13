"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, ClipboardList, LogOut, LockKeyhole, RefreshCw, ShieldCheck } from "lucide-react";

const ADMIN_EMAIL = "enakahosa7@gmail.com";
type Application = {
  id: string;
  application_number: string;
  full_name: string;
  phone: string;
  email: string | null;
  province_id: string;
  territory_name: string | null;
  sector_name: string | null;
  village_name: string | null;
  address_detail: string | null;
  status: "pending" | "approved" | "rejected";
  created_at: string;
};

let clientInstance: SupabaseClient | null = null;
function getClient() {
  if (clientInstance) return clientInstance;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  clientInstance = createClient(url, key);
  return clientInstance;
}

export default function AdminPage() {
  const db = useMemo(() => getClient(), []);
  const [email, setEmail] = useState(ADMIN_EMAIL);
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState<"email" | "code">("email");
  const [authenticated, setAuthenticated] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [applications, setApplications] = useState<Application[]>([]);
  const [filter, setFilter] = useState("pending");

  useEffect(() => {
    if (!db) return;
    db.auth.getSession().then(({ data }) => {
      const current = data.session?.user.email?.toLowerCase();
      if (current === ADMIN_EMAIL) {
        setAuthenticated(true);
        loadApplications(db);
      } else if (current) {
        db.auth.signOut();
        setMessage("Ce compte n’est pas autorisé à accéder à l’administration.");
      }
    });
    const { data } = db.auth.onAuthStateChange((_event, session) => {
      const current = session?.user.email?.toLowerCase();
      const allowed = current === ADMIN_EMAIL;
      setAuthenticated(allowed);
      if (allowed) loadApplications(db);
      else if (current) {
        setMessage("Ce compte n’est pas autorisé à accéder à l’administration.");
        db.auth.signOut();
      }
    });
    return () => data.subscription.unsubscribe();
  }, [db]);

  async function loadApplications(client: SupabaseClient) {
    const { data, error } = await client.from("pa_membership_applications")
      .select("id,application_number,full_name,phone,email,province_id,territory_name,sector_name,village_name,address_detail,status,created_at")
      .order("created_at", { ascending: false });
    if (error) setMessage("Impossible de charger les demandes. Vérifiez les droits administrateur dans Supabase.");
    else setApplications((data || []) as Application[]);
  }

  async function sendCode(event: React.FormEvent) {
    event.preventDefault();
    if (!db || email.trim().toLowerCase() !== ADMIN_EMAIL) {
      setMessage("Cette adresse e-mail n’est pas autorisée.");
      return;
    }
    setBusy(true); setMessage("");
    const { error } = await db.auth.signInWithOtp({
      email: ADMIN_EMAIL,
      options: { shouldCreateUser: false }
    });
    if (error) setMessage("Envoi impossible : " + error.message);
    else {
      setStep("code");
      setMessage("Un code de connexion a été envoyé à votre boîte e-mail. Consultez aussi les courriers indésirables.");
    }
    setBusy(false);
  }

  async function verifyCode(event: React.FormEvent) {
    event.preventDefault();
    if (!db) return;
    setBusy(true); setMessage("");
    const { error } = await db.auth.verifyOtp({ email: ADMIN_EMAIL, token: otp.trim(), type: "email" });
    if (error) setMessage("Code invalide ou expiré. " + error.message);
    else {
      setAuthenticated(true);
      await loadApplications(db);
      setMessage("Connexion administrateur établie.");
    }
    setBusy(false);
  }

  async function changeStatus(id: string, status: Application["status"]) {
    if (!db) return;
    setBusy(true); setMessage("");
    const { error } = await db.from("pa_membership_applications").update({ status }).eq("id", id);
    if (error) setMessage("La modification a échoué. Vérifiez les autorisations RLS.");
    else {
      setApplications((rows) => rows.map((row) => row.id === id ? { ...row, status } : row));
      setMessage("Statut de la demande mis à jour.");
    }
    setBusy(false);
  }

  async function logout() {
    if (!db) return;
    await db.auth.signOut();
    setAuthenticated(false); setApplications([]); setStep("email"); setOtp(""); setMessage("");
  }

  const visible = applications.filter((item) => filter === "all" || item.status === filter);
  const statusLabel = (status: string) => status === "approved" ? "Approuvée" : status === "rejected" ? "Rejetée" : "En attente";

  return <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6">
    <div className="mx-auto max-w-6xl">
      <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-red-700"><ArrowLeft size={17}/> Retour au site</Link>
      <div className="mt-6 overflow-hidden rounded-3xl bg-white shadow-xl shadow-slate-900/5">
        <header className="flex flex-wrap items-center justify-between gap-4 bg-pa-navy px-6 py-8 text-white sm:px-10">
          <div><p className="text-xs font-bold uppercase tracking-[.2em] text-amber-300">Parti pour l’Action · P.A</p><h1 className="mt-2 text-3xl font-black">Administration</h1><p className="mt-2 text-sm text-blue-100">Gestion sécurisée des demandes d’adhésion</p></div>
          <div className="grid h-14 w-14 place-items-center rounded-2xl border border-white/20 bg-white/10"><ShieldCheck size={27} className="text-amber-300"/></div>
        </header>
        <div className="p-6 sm:p-10">
          {!db ? <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">La connexion Supabase n’est pas configurée.</p> :
          !authenticated ? <div className="mx-auto max-w-md">
            <div className="mb-6 flex items-center gap-3 rounded-xl bg-blue-50 p-4 text-sm text-blue-900"><LockKeyhole size={21}/><span>Accès réservé à l’adresse administrateur autorisée. La connexion est vérifiée par code envoyé par e-mail.</span></div>
            {step === "email" ? <form onSubmit={sendCode} className="space-y-5">
              <label className="block"><span className="mb-2 block text-sm font-bold text-slate-700">Adresse e-mail administrateur</span><input type="email" value={email} onChange={e=>setEmail(e.target.value)} readOnly className="w-full rounded-xl border border-slate-300 bg-slate-100 px-4 py-4 text-sm font-semibold text-slate-700"/></label>
              <button disabled={busy} className="w-full rounded-xl bg-pa-red px-5 py-4 font-extrabold text-white hover:bg-red-700 disabled:opacity-50">{busy ? "Envoi…" : "Recevoir le code de connexion"}</button>
            </form> : <form onSubmit={verifyCode} className="space-y-5">
              <label className="block"><span className="mb-2 block text-sm font-bold text-slate-700">Code reçu par e-mail</span><input value={otp} onChange={e=>setOtp(e.target.value)} inputMode="numeric" autoComplete="one-time-code" maxLength={6} required className="w-full rounded-xl border border-slate-300 px-4 py-4 text-center text-2xl font-black tracking-[.5em]" placeholder="000000"/></label>
              <button disabled={busy || otp.trim().length < 6} className="w-full rounded-xl bg-pa-red px-5 py-4 font-extrabold text-white disabled:opacity-50">{busy ? "Vérification…" : "Valider et ouvrir l’administration"}</button>
              <button type="button" onClick={()=>{setStep("email");setOtp("");setMessage("");}} className="w-full rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-600">Renvoyer un code</button>
            </form>}
          </div> : <section>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div><p className="text-xs font-bold uppercase tracking-wider text-slate-500">Administrateur connecté</p><p className="mt-1 font-bold text-pa-navy">{ADMIN_EMAIL}</p></div>
              <div className="flex gap-2"><button onClick={()=>db && loadApplications(db)} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-sm font-bold text-slate-600"><RefreshCw size={15}/> Actualiser</button><button onClick={logout} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-sm font-bold text-slate-600"><LogOut size={15}/> Quitter</button></div>
            </div>
            <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[["Toutes",applications.length],["En attente",applications.filter(x=>x.status==="pending").length],["Approuvées",applications.filter(x=>x.status==="approved").length],["Rejetées",applications.filter(x=>x.status==="rejected").length]].map(([label,count])=><div key={String(label)} className="rounded-2xl border border-slate-200 bg-slate-50 p-4"><p className="text-xs font-semibold text-slate-500">{label}</p><p className="mt-1 text-2xl font-black text-pa-navy">{count}</p></div>)}
            </div>
            <div className="mt-8 flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-2"><ClipboardList size={20} className="text-pa-red"/><h2 className="text-xl font-black text-pa-navy">Demandes d’adhésion</h2></div><select value={filter} onChange={e=>setFilter(e.target.value)} className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold"><option value="pending">En attente</option><option value="approved">Approuvées</option><option value="rejected">Rejetées</option><option value="all">Toutes</option></select></div>
            <div className="mt-4 space-y-4">
              {visible.length === 0 ? <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">Aucune demande dans cette catégorie.</div> : visible.map((item)=><article key={item.id} className="rounded-2xl border border-slate-200 p-5">
                <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-bold text-pa-red">{item.application_number}</p><h3 className="mt-1 text-lg font-extrabold text-pa-navy">{item.full_name}</h3><p className="mt-1 text-sm text-slate-600">{item.phone}{item.email ? " · "+item.email : ""}</p></div><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">{statusLabel(item.status)}</span></div>
                <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
                  <div><p className="text-xs font-semibold text-slate-500">Province (ID)</p><p className="mt-1 font-semibold text-slate-800">{item.province_id}</p></div>
                  <div><p className="text-xs font-semibold text-slate-500">Territoire / ville</p><p className="mt-1 font-semibold text-slate-800">{item.territory_name || "—"}</p></div>
                  <div><p className="text-xs font-semibold text-slate-500">Secteur / commune</p><p className="mt-1 font-semibold text-slate-800">{item.sector_name || "—"}</p></div>
                  <div><p className="text-xs font-semibold text-slate-500">Village / quartier</p><p className="mt-1 font-semibold text-slate-800">{item.village_name || "—"}</p></div>
                </div>
                {item.address_detail && <p className="mt-3 text-sm text-slate-600">Adresse : {item.address_detail}</p>}
                <div className="mt-5 flex flex-wrap gap-2"><button disabled={busy || item.status==="approved"} onClick={()=>changeStatus(item.id,"approved")} className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-40"><CheckCircle2 size={15}/> Approuver</button><button disabled={busy || item.status==="rejected"} onClick={()=>changeStatus(item.id,"rejected")} className="rounded-xl border border-red-200 px-4 py-2.5 text-sm font-bold text-red-700 disabled:opacity-40">Rejeter</button><button disabled={busy || item.status==="pending"} onClick={()=>changeStatus(item.id,"pending")} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-600 disabled:opacity-40">Remettre en attente</button></div>
              </article>)}
            </div>
          </section>}
          {message && <p role="status" className="mt-6 rounded-xl bg-slate-100 p-4 text-sm text-slate-700">{message}</p>}
          <div className="mt-8 flex items-center gap-2 border-t border-slate-100 pt-6 text-xs text-slate-500"><LockKeyhole size={14}/> Les droits d’accès aux dossiers sont également contrôlés par les règles de sécurité de la base de données.</div>
        </div>
      </div>
    </div>
  </main>;
}
