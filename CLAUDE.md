# Kizuna_3D : règles pour Claude

Appli de João pour Kizuna_3D : coût de revient d'une impression 3D et catalogue d'objets avec photo, à réimprimer. PWA statique, aucun build.

- `calc.js` : le calcul seul (`KCALC.cost`), testé par `node tests/calc.js`. Poids, temps et travail = toute la plaque ; accessoires = par pièce.
- `app.js` : 3 écrans (Calculer, Mes objets, Réglages). Réglages et brouillon dans localStorage (`kizuna-*`), objets et photos dans IndexedDB `kizuna`. Ne jamais changer ces clés sans migration : c'est le catalogue de João.
- Un objet garde le prix et le nom de ses filaments ; son coût est recalculé avec les réglages du jour, chaque impression note le coût d'alors.
- `retour.js` : même fichier que dans Joao, nocturne et mes-monstres.
- Style : couleurs et coins coupés du logo, via les variables de `app.css`. Une seule action en or par écran. Texte 14 px minimum.
- Tarifs par défaut (`DEF`) : 10 €/kg = moyenne arrondie ; 200 W = Bambu Lab (P2S, PLA). Usure, heure de travail, ratés et bénéfice sont des estimations à valider par João.
- Si le dépôt est public : aucune donnée réelle (ventes, clients, sauvegardes) dedans.
- Après une modification : incrémenter `CACHE` dans sw.js, `node --check`, puis `tests/appli.e2e.js` (serveur sur 8170).
- Français, tutoiement, pas de tirets longs.
