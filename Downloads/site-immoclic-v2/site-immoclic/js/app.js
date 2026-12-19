/* =========================================================
   ImmoClic – logique de la page
   1. Outils   2. Favoris   3. Affichage d'une annonce
   4. Filtrer, trier, afficher   5. Listes et boutons de filtre
   6. Événements   7. Démarrage
   Utilise js/annonces.js (données) et js/depot.js (mes annonces),
   chargés avant ce fichier.
   ========================================================= */

// ---------- 1. Outils ----------
// Raccourci pour récupérer un élément HTML par son id.
const $ = (id) => document.getElementById(id);

// Met en minuscules et enlève les accents : « Fès » devient « fes ».
const sansAccent = (texte) => texte.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

// Protège le texte saisi par l'utilisateur avant de l'insérer en HTML.
const echapper = (texte) => String(texte).replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// Formate un prix en dirhams : 3500000 devient « 3 500 000 DH ».
const dh = (n) => n.toLocaleString("fr-FR") + " DH";

// Location, colocation et locaux se paient par mois.
function prixTexte(annonce) {
  const parMois = ["Location", "Colocation", "Local commercial"].includes(annonce.type);
  return parMois ? dh(annonce.prix) + " / mois" : dh(annonce.prix);
}

// Ancienneté de l'annonce en texte.
function dateTexte(jours) {
  if (jours === 0) return "Aujourd'hui";
  if (jours === 1) return "Hier";
  return `Il y a ${jours} jours`;
}

// ---------- 2. Favoris (gardés dans le navigateur) ----------
const CLE_FAVORIS = "immoclic-favoris";
// Un Set est une liste sans doublons. On relit les favoris enregistrés.
const favoris = new Set(JSON.parse(localStorage.getItem(CLE_FAVORIS) || "[]"));

function basculerFavori(id) {
  if (favoris.has(id)) favoris.delete(id);
  else favoris.add(id);
  // localStorage ne garde que du texte : on transforme le Set en JSON.
  localStorage.setItem(CLE_FAVORIS, JSON.stringify([...favoris]));
}

// Ce que l'on affiche : "tout", "favoris" ou "miennes".
let vue = "tout";
// Pagination : nombre de cartes visibles (12 de plus à chaque clic).
const PAR_PAGE = 12;
let nbVisibles = PAR_PAGE;

// ---------- 3. Affichage d'une annonce ----------
// Reçoit un objet annonce et renvoie le code HTML de sa carte.
function carte(annonce) {
  const [c1, c2] = couleurs[annonce.type];
  const estFavori = favoris.has(annonce.id);
  const pieces = annonce.type === "Terrain"
    ? "" // un terrain n'a pas de pièces
    : `<span>${annonce.pieces} pièce${annonce.pieces > 1 ? "s" : ""}</span>`;
  // Une vraie photo si l'annonce en a une, sinon un dégradé de couleur.
  const fond = annonce.photo
    ? `background: url(${annonce.photo}) center / cover;`
    : `background: linear-gradient(135deg, ${c1}, ${c2});`;
  const illustration = annonce.photo ? "" :
    `<svg class="house" viewBox="0 0 24 24" fill="#fff" aria-hidden="true"><path d="M12 3 2 12h3v8h5v-6h4v6h5v-8h3z"/></svg>
     <span class="ph-label">Photo à venir</span>`;
  const actions = annonce.perso
    ? `<button class="del" data-id="${annonce.id}" type="button">Supprimer</button>` : "";

  return `
    <article class="card ${annonce.perso ? "mine" : ""}">
      <div class="photo" style="${fond}">
        ${illustration}
        <span class="badge">${annonce.type}</span>
        ${annonce.perso ? `<span class="badge mine-badge">Mon annonce</span>` : ""}
        <button class="fav ${estFavori ? "on" : ""}" data-id="${annonce.id}" aria-label="Ajouter aux favoris" aria-pressed="${estFavori}">
          <svg viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-9.5-9.2C1.2 8.6 3.3 5 6.8 5c2 0 3.5 1.1 4.2 2.4h2C13.7 6.1 15.2 5 17.2 5c3.5 0 5.6 3.6 4.3 6.8C19.5 16.4 12 21 12 21z"/></svg>
        </button>
      </div>
      <div class="body">
        <div class="price">${prixTexte(annonce)}</div>
        <div class="title">${echapper(annonce.titre)}</div>
        <div class="city">📍 ${echapper(annonce.quartier)}, ${annonce.ville}</div>
        <div class="meta">
          <span>${annonce.surface.toLocaleString("fr-FR")} m²</span>${pieces}<span>${dateTexte(annonce.jours)}</span>${actions}
        </div>
      </div>
    </article>`;
}

// ---------- 4. Filtrer, trier, afficher ----------
// Appelée à chaque changement : relit les champs et réaffiche la liste.
function afficherAnnonces() {
  // a) Lire les critères saisis
  const ville = $("city").value;
  const motCle = sansAccent($("keyword").value.trim());
  const type = $("type").value;
  const prixMax = parseFloat($("maxPrice").value); // NaN si le champ est vide

  // b) Garder seulement les annonces qui respectent TOUS les critères
  const resultat = toutesLesAnnonces().filter((a) =>
    (ville === "" || a.ville === ville) &&
    (motCle === "" || sansAccent(`${a.quartier} ${a.titre} ${a.ville}`).includes(motCle)) &&
    (type === "" || a.type === type) &&
    (isNaN(prixMax) || a.prix <= prixMax) &&
    (vue !== "favoris" || favoris.has(a.id)) &&
    (vue !== "miennes" || a.perso)
  );

  // c) Trier selon le choix de la liste déroulante
  const tri = $("sort").value;
  if (tri === "asc") resultat.sort((a, b) => a.prix - b.prix);
  else if (tri === "desc") resultat.sort((a, b) => b.prix - a.prix);
  else resultat.sort((a, b) => a.jours - b.jours); // plus récentes d'abord

  // d) Générer le HTML des cartes visibles et l'insérer dans la grille
  $("grid").innerHTML = resultat.slice(0, nbVisibles).map(carte).join("");
  $("empty").style.display = resultat.length === 0 ? "block" : "none";
  const reste = resultat.length - nbVisibles;
  $("more").style.display = reste > 0 ? "inline-block" : "none";
  $("more").textContent = `Voir plus d'annonces (${reste} restantes)`;

  const titres = { tout: "", favoris: "Mes favoris : ", miennes: "Mes annonces : " };
  $("count").textContent = titres[vue] +
    `${resultat.length} annonce${resultat.length > 1 ? "s" : ""}` + (ville ? ` à ${ville}` : "");

  // e) Mettre en évidence les boutons et liens actifs
  document.querySelectorAll(".chip").forEach((b) =>
    b.classList.toggle("on", b.textContent === (type || "Tous")));
  document.querySelectorAll("[data-ville]").forEach((b) =>
    b.classList.toggle("on", b.dataset.ville === ville));
  $("showFavs").classList.toggle("active", vue === "favoris");
  $("showMine").classList.toggle("active", vue === "miennes");
}

// Nouvelle recherche : on revient aux 12 premières annonces.
function nouvelleRecherche() {
  nbVisibles = PAR_PAGE;
  afficherAnnonces();
}

// Après un dépôt (appelée par depot.js) : on montre la nouvelle annonce.
function montrerMonAnnonce() {
  $("searchForm").reset();
  $("sort").value = "recent";
  vue = "tout";
  remplirVilles();
  nouvelleRecherche();
  $("resultats").scrollIntoView({ behavior: "smooth" });
}

// ---------- 5. Listes et boutons de filtre ----------
// Nombre d'annonces par ville, par ex. { "Casablanca": 18, ... }
function compterParVille() {
  const total = {};
  toutesLesAnnonces().forEach((a) => { total[a.ville] = (total[a.ville] || 0) + 1; });
  return total;
}

// Remplit la liste « Ville » et le bloc « Explorer par ville ».
function remplirVilles() {
  const total = compterParVille();
  const choix = $("city").value;
  $("city").innerHTML = `<option value="">Toutes les villes (${toutesLesAnnonces().length})</option>` +
    villesMaroc.map((v) => `<option value="${v}">${v} (${total[v] || 0})</option>`).join("");
  $("city").value = choix;
  $("cityList").innerHTML = villesMaroc.map((v) =>
    `<button type="button" class="city-item" data-ville="${v}">${v}<small>${total[v] || 0} annonces</small></button>`).join("");
  $("intro").textContent = `${toutesLesAnnonces().length} annonces dans ${villesMaroc.length} villes du Maroc : vente, location, colocation, terrains et locaux commerciaux.`;
}

// Crée un bouton et l'ajoute dans un conteneur.
function creerBouton(texte, classe, conteneur, action) {
  const bouton = document.createElement("button");
  bouton.type = "button";
  bouton.className = classe;
  bouton.textContent = texte;
  bouton.addEventListener("click", action);
  $(conteneur).appendChild(bouton);
  return bouton;
}

// Choisir une ville (un 2e clic sur la même ville enlève le filtre).
function choisirVille(v) {
  $("city").value = $("city").value === v ? "" : v;
  vue = "tout";
  nouvelleRecherche();
}

// Boutons de type : Tous, Vente, Location…
["Tous", ...types].forEach((t) => creerBouton(t, "chip", "chips", () => {
  $("type").value = t === "Tous" ? "" : t;
  vue = "tout";
  nouvelleRecherche();
}));

// Boutons « Villes populaires »
villesPopulaires.forEach((v) => {
  creerBouton(v, "city-chip", "cityChips", () => choisirVille(v)).dataset.ville = v;
});

// ---------- 6. Événements ----------
// Filtrage en direct : chaque saisie relance l'affichage.
["city", "keyword", "type", "maxPrice", "sort"].forEach((id) =>
  $(id).addEventListener("input", () => nouvelleRecherche()));

// Bouton « Rechercher » : on empêche le rechargement de la page.
$("searchForm").addEventListener("submit", (e) => {
  e.preventDefault();
  vue = "tout";
  nouvelleRecherche();
});

// Bouton « Réinitialiser »
$("reset").addEventListener("click", () => {
  $("searchForm").reset();
  $("sort").value = "recent";
  vue = "tout";
  nouvelleRecherche();
});

// Bouton « Voir plus d'annonces »
$("more").addEventListener("click", () => {
  nbVisibles += PAR_PAGE;
  afficherAnnonces();
});

// Liens du menu
$("showFavs").addEventListener("click", (e) => { e.preventDefault(); vue = "favoris"; nouvelleRecherche(); });
$("showMine").addEventListener("click", (e) => { e.preventDefault(); vue = "miennes"; nouvelleRecherche(); });
document.querySelectorAll("[data-quick]").forEach((lien) => lien.addEventListener("click", (e) => {
  e.preventDefault();
  $("type").value = lien.dataset.quick;
  vue = "tout";
  nouvelleRecherche();
}));

// Bloc « Explorer par ville » : un clic filtre et remonte aux résultats.
$("cityList").addEventListener("click", (e) => {
  const bouton = e.target.closest("[data-ville]");
  if (!bouton) return;
  choisirVille(bouton.dataset.ville);
  $("resultats").scrollIntoView({ behavior: "smooth" });
});

// Clics dans la grille : un seul écouteur (délégation d'événement),
// car les cartes sont recréées à chaque affichage.
$("grid").addEventListener("click", (e) => {
  const coeur = e.target.closest(".fav");
  const supprimer = e.target.closest(".del");
  if (coeur) {
    basculerFavori(Number(coeur.dataset.id));
    afficherAnnonces();
  } else if (supprimer && confirm("Supprimer cette annonce ?")) {
    supprimerMonAnnonce(Number(supprimer.dataset.id)); // défini dans depot.js
    remplirVilles();
    afficherAnnonces();
    afficherMessage("Annonce supprimée.");
  }
});

// ---------- 7. Démarrage ----------
remplirVilles();
afficherAnnonces();
