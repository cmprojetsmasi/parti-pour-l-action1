"use client";

import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, MapPin, Send } from "lucide-react";

type Choice = { id: string; name: string };
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const db = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

export default function AdhesionPage() {
  const [provinces,setProvinces] = useState<Choice[]>([]);
  const [territories,setTerritories] = useState<Choice[]>([]);
  const [sectors,setSectors] = useState<Choice[]>([]);
  const [villages,setVillages] = useState<Choice[]>([]);
  const [province,setProvince] = useState("");
  const [territory,setTerritory] = useState("");
  const [sector,setSector] = useState("");
  const [village,setVillage] = useState("");
  const [fullName,setFullName] = useState("");
  const [phone,setPhone] = useState("+243");
  const [email,setEmail] = useState("");
  const [address,setAddress] = useState("");
  const [busy,setBusy] = useState(false);
  const [notice,setNotice] = useState("");
  const [applicationNumber,setApplicationNumber] = useState("");

  useEffect(()=>{ if(!db)return; db.from("pa_provinces").select("id,name").order("name").then(({data,error})=>{if(error)setNotice("Impossible de charger les provinces."); else setProvinces((data||[]) as Choice[]);}); },[]);
  useEffect(()=>{if(!db||!province){setTerritories([]);setTerritory("");return;} db.from("pa_territories").select("id,name").eq("province_id",province).order("name").then(({data})=>setTerritories((data||[]) as Choice[]));setTerritory("");setSector("");setVillage("");},[province]);
  useEffect(()=>{if(!db||!territory){setSectors([]);setSector("");return;} db.from("pa_sectors").select("id,name").eq("territory_id",territory).order("name").then(({data})=>setSectors((data||[]) as Choice[]));setSector("");setVillage("");},[territory]);
  useEffect(()=>{if(!db||!sector){setVillages([]);setVillage("");return;} db.from("pa_villages").select("id,name").eq("sector_id",sector).order("name").then(({data})=>setVillages((data||[]) as Choice[]));setVillage("");},[sector]);

  async function submit(e:React.FormEvent){
    e.preventDefault(); if(!db)return;
    setBusy(true);setNotice("");setApplicationNumber("");
    const normalizedPhone=phone.replace(/[\\s()-]/g,"");
    const {data,error}=await db.from("pa_membership_applications").insert({
      full_name:fullName.trim(), phone:normalizedPhone, email:email.trim()||null,
      province_id:province, territory_id:territory||null, sector_id:sector||null,
      village_id:village||null, address_detail:address.trim()||null, status:"pending"
    }).select("application_number").single();
    if(error){setNotice(error.message.includes("duplicate")?"Une demande existe déjà avec ces informations. Contactez l’administration.":"Votre demande n’a pas pu être enregistrée. Vérifiez les informations ou réessayez.");}
    else {setApplicationNumber(data.application_number);setNotice("Votre demande a bien été transmise. Elle sera examinée par l’administration du parti.");}
    setBusy(false);
  }

  const selectClass="w-full rounded-xl border border-slate-300 bg-white px-4 py-3.5 text-sm text-slate-800 outline-none focus:border-red-600 focus:ring-2 focus:ring-red-100 disabled:bg-slate-100";
  const inputClass="w-full rounded-xl border border-slate-300 px-4 py-3.5 text-sm outline-none focus:border-red-600 focus:ring-2 focus:ring-red-100";
  return <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6"><div className="mx-auto max-w-3xl">
    <Link href="/" className="inline-flex items-center gap-2 text-sm font-bold text-slate-600 hover:text-red-700"><ArrowLeft size={17}/> Retour à l’accueil</Link>
    <div className="mt-6 overflow-hidden rounded-3xl bg-white shadow-xl shadow-slate-900/5">
      <div className="bg-pa-navy px-6 py-8 text-white sm:px-10"><p className="text-xs font-bold uppercase tracking-[.2em] text-amber-300">Parti pour l’Action · P.A</p><h1 className="mt-3 text-3xl font-black">Demande d’adhésion</h1><p className="mt-2 text-sm leading-6 text-blue-100">Remplissez vos informations. Votre demande sera soumise à l’examen de l’administration.</p></div>
      <div className="p-6 sm:p-10">
      {applicationNumber ? <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6"><CheckCircle2 className="text-emerald-700" size={30}/><h2 className="mt-3 text-xl font-black text-emerald-900">Demande enregistrée</h2><p className="mt-2 text-sm leading-6 text-emerald-800">{notice}</p><p className="mt-4 rounded-xl bg-white p-4 text-lg font-black text-pa-navy">Référence : {applicationNumber}</p><p className="mt-3 text-xs leading-5 text-emerald-800">Conservez cette référence pour le suivi de votre demande. L’accès membre sera accordé après approbation.</p><Link href="/espace-membre" className="mt-5 inline-flex rounded-xl bg-pa-red px-5 py-3 text-sm font-bold text-white">Aller à l’espace membre</Link></div> :
      !db ? <p className="rounded-xl bg-amber-50 p-5 text-sm text-amber-900">La connexion à la base de données n’est pas configurée dans l’application.</p> :
      <form onSubmit={submit} className="space-y-7">
        <section><h2 className="text-lg font-extrabold text-pa-navy">Informations personnelles</h2><div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="sm:col-span-2"><span className="mb-2 block text-sm font-bold text-slate-700">Nom complet *</span><input className={inputClass} value={fullName} onChange={e=>setFullName(e.target.value)} required minLength={3} maxLength={120} placeholder="Nom et prénom"/></label>
          <label><span className="mb-2 block text-sm font-bold text-slate-700">Téléphone *</span><input className={inputClass} type="tel" value={phone} onChange={e=>setPhone(e.target.value)} required placeholder="+243..." /></label>
          <label><span className="mb-2 block text-sm font-bold text-slate-700">Adresse e-mail (facultatif)</span><input className={inputClass} type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="nom@exemple.com"/></label>
        </div></section>
        <section><div className="flex items-center gap-2"><MapPin className="text-pa-red" size={20}/><h2 className="text-lg font-extrabold text-pa-navy">Localisation du membre</h2></div><p className="mt-2 text-sm leading-6 text-slate-500">Sélectionnez votre lieu de résidence. Les subdivisions sont renseignées progressivement par l’administration à partir des références officielles.</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label><span className="mb-2 block text-sm font-bold text-slate-700">Province *</span><select className={selectClass} value={province} onChange={e=>setProvince(e.target.value)} required><option value="">Choisir une province</option>{provinces.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
            <label><span className="mb-2 block text-sm font-bold text-slate-700">Territoire / ville</span><select className={selectClass} value={territory} onChange={e=>setTerritory(e.target.value)} disabled={!province||!territories.length}><option value="">{province?(territories.length?"Choisir":"Non encore renseigné"):"Choisir d’abord la province"}</option>{territories.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
            <label><span className="mb-2 block text-sm font-bold text-slate-700">Secteur / commune</span><select className={selectClass} value={sector} onChange={e=>setSector(e.target.value)} disabled={!territory||!sectors.length}><option value="">{territory?(sectors.length?"Choisir":"Non encore renseigné"):"Choisir d’abord le territoire"}</option>{sectors.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
            <label><span className="mb-2 block text-sm font-bold text-slate-700">Village / quartier</span><select className={selectClass} value={village} onChange={e=>setVillage(e.target.value)} disabled={!sector||!villages.length}><option value="">{sector?(villages.length?"Choisir":"Non encore renseigné"):"Choisir d’abord le secteur"}</option>{villages.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
            <label className="sm:col-span-2"><span className="mb-2 block text-sm font-bold text-slate-700">Adresse ou précision (facultatif)</span><input className={inputClass} value={address} onChange={e=>setAddress(e.target.value)} maxLength={250} placeholder="Avenue, numéro, repère…"/></label>
          </div>
        </section>
        {notice && <p role="status" className="rounded-xl bg-slate-100 p-4 text-sm text-slate-700">{notice}</p>}
        <div className="rounded-xl bg-blue-50 p-4 text-xs leading-6 text-blue-900">En envoyant ce formulaire, vous confirmez l’exactitude des informations communiquées. Une demande n’équivaut pas encore à une adhésion approuvée.</div>
        <button disabled={busy||!provinces.length} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-pa-red px-5 py-4 font-extrabold text-white hover:bg-red-700 disabled:opacity-50"><Send size={17}/>{busy?"Transmission en cours…":"Envoyer ma demande"}</button>
      </form>}
      </div>
    </div></div></main>;
}
