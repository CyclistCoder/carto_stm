// Relais vers les données temps réel du site de la STM
// Adresse publique : /api/stm?type=departs&ligne=80&dir=S&arret=51751
//   type=departs -> prochains départs (fragment HTML de la STM)
//   type=bus     -> position des bus de la ligne (JSON de la STM)
// N'accepte que ces deux adresses : ce n'est pas un relais ouvert.

// Adresses STM autorisées, selon le type demandé
const ADRESSES = {
  departs: "https://www.stm.info/fr/LineStop/NextDepartures",
  bus: "https://www.stm.info/fr/linestop/GetNextBus",
};

export default async (req) => {
  const p = new URL(req.url).searchParams;
  const type = p.get("type") || "departs";
  const ligne = p.get("ligne") || "";
  const dir = p.get("dir") || "";
  const arret = p.get("arret") || "";

  // Validation stricte : type connu, ligne 1-3 chiffres, direction 1 lettre, arrêt 5 chiffres
  if (!ADRESSES[type] || !/^\d{1,3}$/.test(ligne) || !/^[A-Z]$/.test(dir) || !/^\d{5}$/.test(arret)) {
    return new Response("Paramètres invalides", { status: 400 });
  }

  // Construction de l'adresse STM
  let url = `${ADRESSES[type]}?noLine=${ligne}&directionCode=${dir}&stopCode=${arret}`;
  if (type === "bus") url += "&isAccessibilityModeOn=False";

  try {
    const rep = await fetch(url);
    return new Response(await rep.text(), {
      status: rep.status,
      headers: {
        "Content-Type": rep.headers.get("content-type") || "text/plain; charset=utf-8",
        // Cache de 20 s sur le réseau Netlify pour ménager le site de la STM
        "Netlify-CDN-Cache-Control": "public, s-maxage=20",
        // Chaque combinaison ligne/direction/arrêt a sa propre entrée de cache
        "Netlify-Vary": "query",
        // Pas de cache dans le navigateur : on veut toujours une donnée fraîche
        "Cache-Control": "no-store",
      },
    });
  } catch (e) {
    // STM injoignable : la carte affichera le lien STM en repli
    return new Response("STM injoignable", { status: 502 });
  }
};

// Rend la fonction accessible à /api/stm (même domaine que la carte : pas de CORS)
export const config = { path: "/api/stm" };
