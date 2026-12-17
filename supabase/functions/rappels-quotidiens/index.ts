// Tiigla · Edge Function « rappels-quotidiens »
// Lancée chaque jour par la planification (pg_cron). Crée les alertes de l'application et envoie les notifications push :
//   livraisons à J-7, J-3, J-1, le jour J, retards, essayages (veille et jour J) et soldes à encaisser.
// Réglage au déploiement : désactiver « Verify JWT » (l'accès est protégé par le secret CRON_SECRET).
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const entetes = { "Content-Type": "application/json" };
const reponse = (corps: unknown, statut = 200) => new Response(JSON.stringify(corps), { status: statut, headers: entetes });

const iso = (d: Date) => d.toISOString().slice(0, 10);
const ajouter = (jour: string, n: number) => { const d = new Date(jour + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
const ecart = (de: string, a: string) => Math.round((Date.parse(a + "T00:00:00Z") - Date.parse(de + "T00:00:00Z")) / 86400000);
const dateFr = (j: string) => new Date(j + "T12:00:00Z").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const semaine = (j: string) => { // numéro de semaine ISO simplifié : année + n° de semaine
  const d = new Date(j + "T00:00:00Z"); const jour = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - jour + 3);
  const premier = new Date(Date.UTC(d.getUTCFullYear(), 0, 4));
  return `${d.getUTCFullYear()}-S${1 + Math.round(((d.getTime() - premier.getTime()) / 86400000 - 3 + ((premier.getUTCDay() + 6) % 7)) / 7)}`;
};
const fmtFcfa = (n: number) => `${n.toLocaleString("fr-FR")} FCFA`;

type Evenement = { atelier_id: string; commande_id: string | null; type: string; pref: string; cle: string; titre: string; message: string; roles?: string[]; lien?: string };

Deno.serve(async (req) => {
  if (!Deno.env.get("CRON_SECRET") || req.headers.get("x-cron-secret") !== Deno.env.get("CRON_SECRET")) {
    return reponse({ error: "Non autorisé" }, 401);
  }
  try {
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const sujet = Deno.env.get("VAPID_SUBJECT"), pub = Deno.env.get("VAPID_PUBLIC_KEY"), priv = Deno.env.get("VAPID_PRIVATE_KEY");
    const pushPossible = !!(sujet && pub && priv);
    if (pushPossible) webpush.setVapidDetails(sujet!, pub!, priv!);

    const aujourdhui = iso(new Date());
    const evenements: Evenement[] = [];

    // 1. Livraisons et essayages
    const { data: commandes, error: e1 } = await admin.from("commandes")
      .select("id, atelier_id, reference, statut, date_livraison_prevue, date_essayage, client:clients(prenom, nom)")
      .not("statut", "in", "(livree,annulee)")
      .or(`date_livraison_prevue.lte.${ajouter(aujourdhui, 7)},and(date_essayage.gte.${aujourdhui},date_essayage.lte.${ajouter(aujourdhui, 1)})`)
      .limit(5000);
    if (e1) throw e1;

    for (const c of commandes ?? []) {
      const nom = `${(c as any).client?.prenom ?? ""} ${(c as any).client?.nom ?? ""}`.trim();
      const base = { atelier_id: c.atelier_id, commande_id: c.id };
      const prete = c.statut === "prete" ? " La commande est prête." : "";
      if (c.date_livraison_prevue) {
        const d = ecart(aujourdhui, c.date_livraison_prevue);
        const cleDate = c.date_livraison_prevue;
        if (d === 7) evenements.push({ ...base, type: "livraison_j7", pref: "j7", cle: `j7:${c.id}:${cleDate}`, titre: "Livraison dans 7 jours", message: `${c.reference} · ${nom} : prévue ${dateFr(cleDate)}.${prete}` });
        else if (d === 3) evenements.push({ ...base, type: "livraison_j3", pref: "j3", cle: `j3:${c.id}:${cleDate}`, titre: "Livraison dans 3 jours", message: `${c.reference} · ${nom} : prévue ${dateFr(cleDate)}.${prete}` });
        else if (d === 1) evenements.push({ ...base, type: "livraison_j1", pref: "j1", cle: `j1:${c.id}:${cleDate}`, titre: "Livraison demain", message: `${c.reference} · ${nom} doit être livrée demain.${prete}` });
        else if (d === 0) evenements.push({ ...base, type: "livraison_j0", pref: "j0", cle: `j0:${c.id}:${cleDate}`, titre: "Livraison aujourd'hui", message: `${c.reference} · ${nom} est à livrer aujourd'hui.${prete}` });
        else if (d < 0 && (-d === 1 || -d % 3 === 0)) {
          evenements.push({ ...base, type: "retard", pref: "retard", cle: `retard:${c.id}:${aujourdhui}`, titre: "Commande en retard", message: `${c.reference} · ${nom} : ${-d} jour${-d > 1 ? "s" : ""} de retard (livraison prévue ${dateFr(cleDate)}).` });
        }
      }
      if (c.date_essayage) {
        const d = ecart(aujourdhui, c.date_essayage);
        if (d === 1) evenements.push({ ...base, type: "essayage_j1", pref: "essayage", cle: `ess1:${c.id}:${c.date_essayage}`, titre: "Essayage demain", message: `${nom} vient pour l'essayage de ${c.reference}.` });
        if (d === 0) evenements.push({ ...base, type: "essayage_j0", pref: "essayage", cle: `ess0:${c.id}:${c.date_essayage}`, titre: "Essayage aujourd'hui", message: `${nom} vient pour l'essayage de ${c.reference}.` });
      }
    }

    // 2. Soldes à encaisser (commandes prêtes ou livrées, une fois par semaine)
    const { data: soldes } = await admin.from("v_commandes_finance")
      .select("commande_id, atelier_id, reference, prenom, nom, solde, statut")
      .in("statut", ["prete", "livree"]).gt("solde", 0).limit(5000);
    for (const s of soldes ?? []) {
      evenements.push({
        atelier_id: s.atelier_id, commande_id: s.commande_id, type: "solde", pref: "solde", cle: `solde:${s.commande_id}:${semaine(aujourdhui)}`,
        titre: "Solde à encaisser", message: `${s.reference} · ${s.prenom} ${s.nom} : ${fmtFcfa(Number(s.solde))} restent à payer.`,
      });
    }

    // 2 bis. Échéances d'abonnement (J-7, J-3, J-1, jour J) : réservées au responsable et aux gestionnaires
    const { data: echeances } = await admin.from("abonnements").select("id, atelier_id, statut, fin")
      .in("statut", ["essai", "actif"]).gte("fin", aujourdhui).lte("fin", ajouter(aujourdhui, 7));
    for (const a of echeances ?? []) {
      const d = ecart(aujourdhui, a.fin);
      if (![7, 3, 1, 0].includes(d)) continue;
      const quand = d === 0 ? "aujourd'hui" : d === 1 ? "demain" : `dans ${d} jours`;
      evenements.push({
        atelier_id: a.atelier_id, commande_id: null, type: "abonnement", pref: "", cle: `abo:${a.id}:${a.fin}:${d}`, roles: ["proprietaire", "gestionnaire"], lien: "/abonnement",
        titre: a.statut === "essai" ? "Fin de la période d'essai" : "Abonnement bientôt expiré",
        message: a.statut === "essai" ? `Votre essai gratuit se termine ${quand}. Choisissez une formule pour garder le calendrier, les paiements et les notifications.` : `Votre abonnement expire ${quand}. Pensez à le renouveler.`,
      });
    }

    // 2 ter. Les ateliers dont la formule n'inclut pas les notifications (ou les paiements) ne reçoivent pas ces rappels
    const idsAteliers = [...new Set(evenements.map((e) => e.atelier_id))];
    const droitsAtelier = new Map<string, Record<string, boolean>>();
    if (idsAteliers.length) {
      const { data: abos } = await admin.from("abonnements").select("atelier_id, formule, statut, fin").in("atelier_id", idsAteliers);
      const { data: formules } = await admin.from("formules").select("code, fonctionnalites");
      if (abos && formules && formules.length) {
        for (const a of abos) {
          const valide = (a.statut === "essai" || a.statut === "actif") && (!a.fin || a.fin >= aujourdhui);
          droitsAtelier.set(a.atelier_id, (formules.find((f: any) => f.code === (valide ? a.formule : "decouverte"))?.fonctionnalites ?? {}) as Record<string, boolean>);
        }
      }
    }
    const autorise = (e: Evenement) => {
      if (e.type === "abonnement") return true;
      const f = droitsAtelier.get(e.atelier_id);
      if (!f) return true;
      if (f.notifications === false) return false;
      if (e.type === "solde" && f.paiements === false) return false;
      return true;
    };
    for (let i = evenements.length - 1; i >= 0; i--) if (!autorise(evenements[i])) evenements.splice(i, 1);

    if (evenements.length === 0) return reponse({ date: aujourdhui, evenements: 0, alertes: 0, push: 0 });

    // 3. Destinataires : tous les membres actifs des ateliers concernés, selon leurs préférences
    const ateliers = [...new Set(evenements.map((e) => e.atelier_id))];
    const { data: membres } = await admin.from("membres_atelier").select("user_id, atelier_id, role").in("atelier_id", ateliers).eq("actif", true);
    const ids = [...new Set((membres ?? []).map((m) => m.user_id))];
    const { data: prefsLignes } = await admin.from("preferences_notifications").select("*").in("user_id", ids);
    const prefs = new Map((prefsLignes ?? []).map((p: any) => [p.user_id, p]));

    const lignes: any[] = [];
    for (const m of membres ?? []) {
      const p: any = prefs.get(m.user_id);
      for (const e of evenements.filter((x) => x.atelier_id === m.atelier_id)) {
        if (e.roles && !e.roles.includes(m.role)) continue;
        if (p && e.pref && p[e.pref] === false) continue;
        lignes.push({ atelier_id: e.atelier_id, user_id: m.user_id, type: e.type, titre: e.titre, message: e.message, lien: e.lien ?? `/commandes/${e.commande_id}`, commande_id: e.commande_id ?? null, cle_unique: `${e.cle}` });
      }
    }

    // 4. Enregistrement des alertes : les rappels déjà envoyés sont ignorés
    const nouvelles: any[] = [];
    for (let i = 0; i < lignes.length; i += 500) {
      const { data, error } = await admin.from("notifications")
        .upsert(lignes.slice(i, i + 500), { onConflict: "user_id,cle_unique", ignoreDuplicates: true })
        .select("user_id, titre, message, lien");
      if (error) throw error;
      nouvelles.push(...(data ?? []));
    }

    // 5. Notifications push : une seule par personne et par jour (résumé s'il y a plusieurs rappels)
    let push = 0;
    if (pushPossible && nouvelles.length) {
      const parUtilisateur = new Map<string, any[]>();
      for (const n of nouvelles) parUtilisateur.set(n.user_id, [...(parUtilisateur.get(n.user_id) ?? []), n]);
      const { data: appareils } = await admin.from("abonnements_push").select("id, user_id, endpoint, p256dh, auth").in("user_id", [...parUtilisateur.keys()]);
      for (const a of appareils ?? []) {
        const liste = parUtilisateur.get(a.user_id) ?? [];
        const charge = liste.length === 1
          ? { titre: liste[0].titre, message: liste[0].message, url: liste[0].lien, tag: "rappel" }
          : { titre: `${liste.length} rappels pour votre atelier`, message: liste.slice(0, 3).map((x: any) => x.titre).join(" · "), url: "/notifications", tag: "rappel" };
        try {
          await webpush.sendNotification({ endpoint: a.endpoint, keys: { p256dh: a.p256dh, auth: a.auth } }, JSON.stringify(charge), { TTL: 43200 });
          push++;
        } catch (e: any) {
          if (e?.statusCode === 404 || e?.statusCode === 410) await admin.from("abonnements_push").delete().eq("id", a.id);
        }
      }
    }
    return reponse({ date: aujourdhui, evenements: evenements.length, alertes: nouvelles.length, push, pushConfigure: pushPossible });
  } catch (e: any) {
    return reponse({ error: e?.message ?? String(e) }, 500);
  }
});
