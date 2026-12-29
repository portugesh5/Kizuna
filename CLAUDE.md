# Kizuna_3D : règles pour Claude

Appli de João pour Kizuna_3D : coût de revient d'une impression 3D et catalogue d'objets avec photo, à réimprimer. PWA statique, aucun build.

- `calc.js` : le calcul seul (`KCALC.cost`), testé par `node tests/calc.js`. Poids, temps et travail = toute la plaque ; accessoires = par pièce.
- `stock.js` (`KSTOCK`) : par filament, `open` = grammes sur la bobine ouverte, `shut` = bobines fermées ; absents = pas encore compté, rien n'est retiré. Le stock ne bouge que quand João note une impression (`printSheet`), jamais au calcul ni à l'enregistrement ; « Annuler » le remet.
- Inventaire dicté par João : un fichier `{app:'kizuna',stock:[{t,n,c,p,open,shut}]}` envoyé dans la discussion (JAMAIS dans ce dépôt), chargé par Réglages › Restaurer. Retrouve chaque filament par matière + couleur, garde ses prix.
- `bambu.js` (`BAMBU`) : lit un .3mf découpé (`Metadata/slice_info.config`) : temps, poids par couleur, image. Un STL ne contient ni poids ni temps.
- Bambu Handy n'ouvre pas de fichier STL ou 3MF et n'a pas de lien direct officiel : on ouvre la page MakerWorld du modèle (public ou privé), par `intent:` vers l'appli Handy sur Android (`handy()`).
- Le bonhomme Kizuna (img/oni, stock, objets, imprimer, reglages) vient des images de João. Pas de daruma : il n'aime pas.
- `app.js` : 4 écrans (Calculer, Mes objets, Stock, Réglages). Réglages et brouillon dans localStorage (`kizuna-*`), objets et photos dans IndexedDB `kizuna`. Ne jamais changer ces clés sans migration : c'est le catalogue de João.
- Un objet garde le prix et le nom de ses filaments ; son coût est recalculé avec les réglages du jour, chaque impression note le coût d'alors.
- `retour.js` : même fichier que dans Joao, nocturne et mes-monstres.
- Style : couleurs et coins coupés du logo, via les variables de `app.css`. Une seule action en or par écran. Texte 14 px minimum.
- Tarifs par défaut (`DEF`) : 10 €/kg = moyenne arrondie ; 200 W = Bambu Lab (P2S, PLA). Usure, heure de travail, ratés et bénéfice sont des estimations à valider par João.
- Si le dépôt est public : aucune donnée réelle (ventes, clients, sauvegardes) dedans.
- Après une modification : incrémenter `CACHE` dans sw.js, `node --check`, puis `tests/appli.e2e.js` (serveur sur 8170).
- Français, tutoiement, pas de tirets longs.
