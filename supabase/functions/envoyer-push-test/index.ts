// Tiigla · Edge Function « envoyer-push-test »
// Envoie une notification de test aux appareils de l'utilisateur connecté.
// Réglage au déploiement : désactiver « Verify JWT » (l'identité est vérifiée dans le code).
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const entetes = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Content-Type": "application/json",
};
const reponse = (corps: unknown, statut = 200) => new Response(JSON.stringify(corps), { status: statut, headers: entetes });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: entetes });
  try {
    const jeton = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
    if (!jeton) return reponse({ error: "Non autorisé" }, 401);

    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: { user }, error: erreurAuth } = await admin.auth.getUser(jeton);
    if (erreurAuth || !user) return reponse({ error: "Non autorisé" }, 401);

    const sujet = Deno.env.get("VAPID_SUBJECT"), pub = Deno.env.get("VAPID_PUBLIC_KEY"), priv = Deno.env.get("VAPID_PRIVATE_KEY");
    if (!sujet || !pub || !priv) return reponse({ error: "Les secrets VAPID ne sont pas configurés dans les Edge Functions." }, 500);
    webpush.setVapidDetails(sujet, pub, priv);

    const { data: appareils } = await admin.from("abonnements_push").select("id, endpoint, p256dh, auth").eq("user_id", user.id);
    if (!appareils?.length) return reponse({ envoyes: 0, total: 0, info: "Aucun appareil enregistré. Activez d'abord les notifications." });

    const charge = JSON.stringify({ titre: "Notification de test", message: "Tout fonctionne : vous recevrez ici vos rappels de livraison.", url: "/notifications", tag: "test" });
    let envoyes = 0;
    for (const a of appareils) {
      try {
        await webpush.sendNotification({ endpoint: a.endpoint, keys: { p256dh: a.p256dh, auth: a.auth } }, charge, { TTL: 3600 });
        envoyes++;
      } catch (e: any) {
        if (e?.statusCode === 404 || e?.statusCode === 410) await admin.from("abonnements_push").delete().eq("id", a.id);
      }
    }
    return reponse({ envoyes, total: appareils.length });
  } catch (e: any) {
    return reponse({ error: e?.message ?? "Erreur inattendue" }, 500);
  }
});
