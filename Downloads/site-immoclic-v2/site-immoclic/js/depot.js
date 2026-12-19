/* =========================================================
   ImmoClic – dépôt d'annonces
   1. Enregistrement dans le navigateur   2. Photo
   3. Fenêtre et formulaire   4. Suppression
   Les annonces déposées sont gardées dans localStorage :
   elles restent après un rechargement de la page.
   ========================================================= */

// ---------- 1. Enregistrement dans le navigateur ----------
const CLE_MES_ANNONCES = "immoclic-mes-annonces";
// On relit les annonces déjà déposées (tableau vide la première fois).
let mesAnnonces = JSON.parse(localStorage.getItem(CLE_MES_ANNONCES) || "[]");

function sauverMesAnnonces() {
  localStorage.setItem(CLE_MES_ANNONCES, JSON.stringify(mesAnnonces));
}

// Toutes les annonces : les miennes d'abord, puis celles du site.
const toutesLesAnnonces = () => [...mesAnnonces, ...annonces];

// ---------- 2. Photo ----------
// La photo est réduite à 640 px maximum puis transformée en texte
// (format « data URL ») pour pouvoir être gardée dans localStorage.
let photoChoisie = "";

function reduirePhoto(fichier) {
  return new Promise((resolve, reject) => {
    const lecteur = new FileReader();
    lecteur.onerror = reject;
    lecteur.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const echelle = Math.min(1, 640 / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * echelle);
        canvas.height = Math.round(img.height * echelle);
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.75));
      };
      img.src = lecteur.result;
    };
    lecteur.readAsDataURL(fichier);
  });
}

// ---------- 3. Fenêtre et formulaire ----------
const fenetre = document.getElementById("depot");
const formulaire = document.getElementById("depotForm");
const champ = (id) => document.getElementById(id);

// Liste des villes du formulaire
champ("dVille").innerHTML = villesMaroc.map((v) => `<option>${v}</option>`).join("");

function ouvrirDepot() {
  formulaire.reset();
  photoChoisie = "";
  champ("dApercu").hidden = true;
  adapterChamps();
  fenetre.showModal(); // ouvre la fenêtre par-dessus la page
  champ("dTitre").focus();
}
const fermerDepot = () => fenetre.close();

// Le libellé du prix et le champ « Pièces » dépendent du type choisi.
function adapterChamps() {
  const type = champ("dType").value;
  const parMois = ["Location", "Colocation", "Local commercial"].includes(type);
  champ("dPrixLabel").textContent = parMois ? "Loyer par mois (DH) *" : "Prix (DH) *";
  champ("dPieces").disabled = type === "Terrain";
}

champ("openDepot").addEventListener("click", ouvrirDepot);
champ("closeDepot").addEventListener("click", fermerDepot);
champ("cancelDepot").addEventListener("click", fermerDepot);
champ("dType").addEventListener("change", adapterChamps);

champ("dPhoto").addEventListener("change", async () => {
  const fichier = champ("dPhoto").files[0];
  if (!fichier) return;
  try {
    photoChoisie = await reduirePhoto(fichier);
    champ("dApercu").src = photoChoisie;
    champ("dApercu").hidden = false;
  } catch {
    photoChoisie = "";
    afficherMessage("Cette image ne peut pas être lue.");
  }
});

// Envoi du formulaire : le navigateur a déjà vérifié les champs « required ».
formulaire.addEventListener("submit", (e) => {
  e.preventDefault();
  const type = champ("dType").value;
  const nouvelle = {
    id: Date.now(),                 // identifiant unique
    titre: champ("dTitre").value.trim(),
    type,
    ville: champ("dVille").value,
    quartier: champ("dQuartier").value.trim(),
    prix: Number(champ("dPrix").value),
    surface: Number(champ("dSurface").value),
    pieces: type === "Terrain" ? 0 : Number(champ("dPieces").value || 0),
    jours: 0,                       // publiée aujourd'hui
    photo: photoChoisie,
    perso: true,                    // marque « Mon annonce »
  };
  mesAnnonces.unshift(nouvelle);    // ajoutée en tête de liste
  try {
    sauverMesAnnonces();
  } catch {
    // localStorage est limité (environ 5 Mo) : on réessaie sans la photo.
    nouvelle.photo = "";
    sauverMesAnnonces();
    afficherMessage("Photo trop lourde : annonce enregistrée sans photo.");
  }
  fermerDepot();
  montrerMonAnnonce();              // défini dans app.js
  afficherMessage("Votre annonce est en ligne !");
});

// ---------- 4. Suppression d'une de mes annonces ----------
function supprimerMonAnnonce(id) {
  mesAnnonces = mesAnnonces.filter((a) => a.id !== id);
  sauverMesAnnonces();
}

// Petit message en bas de l'écran, qui disparaît après 3 secondes.
let minuterie;
function afficherMessage(texte) {
  const toast = champ("toast");
  toast.textContent = texte;
  toast.classList.add("show");
  clearTimeout(minuterie);
  minuterie = setTimeout(() => toast.classList.remove("show"), 3000);
}
