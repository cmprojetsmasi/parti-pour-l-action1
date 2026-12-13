"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { ArrowLeft, BadgeCheck, LockKeyhole, LogOut, Phone, ShieldCheck, UserRound } from "lucide-react";
import Link from "next/link";

type Application = {
  application_number: string;
  full_name: string;
  phone: string;
  status: "approved";
  created_at: string;
  province_id: string;
  territory_id: string | null;
  sector_id: string | null;
  village_id: string | null;
};

let supabase: SupabaseClient | null = null;
function getSupabase() {
  if (supabase) return supabase;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  supabase = createClient(url, key);
  return supabase;
}

export default function MemberSpacePage() {
  const client = useMemo(() => getSupabase(), []);
  const [phone, setPhone] = useState("+243");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [application, setApplication] = useState<Application | null>(null);
  const [signedInPhone, setSignedInPhone] = useState("");

  useEffect(() => {
    if (!client) return;
    client.auth.getSession().then(({ data }) => {
      const currentPhone = data.session?.user.phone;
      if (currentPhone) {
        setSignedInPhone(currentPhone);
        loadMembership(client, currentPhone);
      }
    });
    const { data } = client.auth.onAuthStateChange((_event, session) => {
      const currentPhone = session?.user.phone;
      setSignedInPhone(currentPhone || "");
      if (currentPhone) loadMembership(client, currentPhone);
      else setApplication(null);
    });
    return () => data.subscription.unsubscribe();
  }, [client]);

  async function loadMembership(db: SupabaseClient, currentPhone: string) {
    const { data, error } = await db
      .from("pa_membership_applications")
      .select("application_number,full_name,phone,status,created_at,province_id,territory_id,sector_id,village_id")
      .eq("phone", currentPhone)
      .eq("status", "approved")
      .maybeSingle();
    if (error) setMessage("Connexion établie, mais le dossier membre n’a pas pu être chargé.");
    else if (data) setApplication(data as Application);
    else setMessage("Votre numéro est connecté, mais aucune adhésion approuvée n’est encore associée à ce numéro. Contactez l’administration du P.A.");
  }

  async function sendCode(event: React.FormEvent) {
    event.preventDefault();
    if (!client) return;
    setBusy(true); setMessage("");
    const cleanPhone = phone.replace(/[\\s()-]/g, "");
    const { error } = await client.auth.signInWithOtp({ phone: cleanPhone });
    if (error) setMessage(error.message);
    else { setStep("otp"); setMessage("Code envoyé si ce numéro est autorisé. Consultez vos SMS."); }
    setBusy(false);
  }

  async function verifyCode(event: React.FormEvent) {
    event.preventDefault();
    if (!client) return;
    setBusy(true); setMessage("");
    const { error } = await client.auth.verifyOtp({ phone: phone.replace(/[\\s()-]/g, ""), token: otp.trim(), type: "sms" });
    if (error) setMessage(error.message);
    else setMessage("Numéro vérifié. Chargement de votre espace membre…");
    setBusy(false);
  }

  async function signOut() {
    if (!client) return;
    await client.auth.signOut();
    setApplication(null); setSignedInPhone(""); setStep("phone"); setMessage("");
  }

  return <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6">
    <div className="mx-auto max-w-3xl">
      <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-red-700"><ArrowLeft size={17}/> Retour à l’accueil</Link>
      <div className="mt-6 overflow-hidden rounded-3xl bg-white shadow-xl shadow-slate-900/5">
        <div className="bg-pa-navy px-6 py-8 text-white sm:px-10">
          <div className="flex items-center justify-between">
            <div><p className="text-xs font-bold uppercase tracking-[.2em] text-amber-300">Parti pour l’Action · P.A</p><h1 className="mt-3 text-3xl font-black">Espace membre</h1><p className="mt-2 text-sm text-blue-100">Accès personnel sécurisé par vérification du numéro de téléphone.</p></div>
            <div className="grid h-14 w-14 place-items-center rounded-2xl border border-white/20 bg-white/10 text-xl font-black">P.A</div>
          </div>
        </div>
        <div className="p-6 sm:p-10">
          {!client ? <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm leading-7 text-amber-900"><strong>Configuration technique requise.</strong><br/>Les variables Supabase ne sont pas encore disponibles dans cette version de production. Réessayez après le redéploiement.</div> :
          signedInPhone ? <div>
            <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-wider text-slate-500">Session ouverte</p><p className="mt-1 font-bold text-pa-navy">{signedInPhone}</p></div><button onClick={signOut} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-sm font-bold text-slate-600 hover:bg-slate-50"><LogOut size={16}/> Déconnexion</button></div>
            {application ? <section className="mt-8 rounded-2xl border border-emerald-200 bg-emerald-50 p-6"><div className="flex items-center gap-2 text-emerald-800"><BadgeCheck size={21}/><h2 className="font-extrabold">Adhésion approuvée</h2></div><p className="mt-4 text-2xl font-black text-pa-navy">{application.full_name}</p><p className="mt-2 text-sm text-slate-600">Numéro de demande / membre : <strong>{application.application_number}</strong></p><p className="mt-4 text-sm leading-6 text-slate-700">Votre accès membre est actif. La carte numérique et les autres services seront affichés ici dès leur validation par l’administration.</p></section> :
            <div className="mt-8 rounded-2xl border border-slate-200 bg-slate-50 p-6"><div className="flex items-center gap-2 text-pa-navy"><UserRound size={21}/><h2 className="font-extrabold">Vérification de votre adhésion</h2></div><p className="mt-3 text-sm leading-7 text-slate-600">{message || "Nous vérifions si une adhésion approuvée correspond à votre numéro."}</p></div>}
          </div> : <div className="mx-auto max-w-md">
            <div className="mb-6 flex items-center gap-3 rounded-xl bg-blue-50 p-4 text-sm text-blue-900"><ShieldCheck size={21}/><span>Votre numéro sert à vérifier votre identité. Ne partagez jamais votre code de confirmation.</span></div>
            {step === "phone" ? <form onSubmit={sendCode} className="space-y-5"><div><label className="mb-2 block text-sm font-bold text-slate-700">Numéro de téléphone (format international)</label><div className="relative"><Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18}/><input value={phone} onChange={e=>setPhone(e.target.value)} type="tel" autoComplete="tel" required className="w-full rounded-xl border border-slate-300 py-4 pl-12 pr-4 text-base outline-none focus:border-pa-red focus:ring-2 focus:ring-red-100" placeholder="+243..." /></div><p className="mt-2 text-xs text-slate-500">Exemple : +243 8XX XXX XXX</p></div><button disabled={busy || phone.replace(/\\D/g,"").length < 10} className="w-full rounded-xl bg-pa-red px-5 py-4 font-extrabold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50">{busy ? "Envoi en cours…" : "Recevoir mon code SMS"}</button></form> :
            <form onSubmit={verifyCode} className="space-y-5"><div><label className="mb-2 block text-sm font-bold text-slate-700">Code de vérification reçu par SMS</label><input value={otp} onChange={e=>setOtp(e.target.value)} inputMode="numeric" autoComplete="one-time-code" maxLength={6} required className="w-full rounded-xl border border-slate-300 px-4 py-4 text-center text-2xl font-black tracking-[.5em] outline-none focus:border-pa-red focus:ring-2 focus:ring-red-100" placeholder="000000"/></div><button disabled={busy || otp.trim().length < 6} className="w-full rounded-xl bg-pa-red px-5 py-4 font-extrabold text-white hover:bg-red-700 disabled:opacity-50">{busy ? "Vérification…" : "Valider le code"}</button><button type="button" onClick={()=>{setStep("phone");setOtp("");setMessage("");}} className="w-full rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-600">Modifier le numéro</button></form>}
          </div>}
          {message && !signedInPhone && <p role="status" className="mt-5 rounded-xl bg-slate-100 p-4 text-sm text-slate-700">{message}</p>}
          <div className="mt-8 flex items-center gap-2 border-t border-slate-100 pt-6 text-xs leading-5 text-slate-500"><LockKeyhole size={15}/> Accès réservé aux membres dont l’adhésion a été approuvée par l’administration.</div>
        </div>
      </div>
    </div>
  </main>;
}
