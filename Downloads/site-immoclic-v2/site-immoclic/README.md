# ImmoClic – site de petites annonces immobilières au Maroc

Projet Techniques Web (HTML, CSS, JavaScript, sans bibliothèque).

## Lancer le site
Ouvrir `index.html` dans un navigateur (double-clic). Aucun serveur n'est nécessaire.

## Ce que l'on peut faire
- Chercher par ville (27 villes, avec le nombre d'annonces), quartier ou mot-clé, type de bien et prix maximum.
- Trier par date ou par prix, afficher 12 annonces de plus avec « Voir plus ».
- Ajouter des annonces en favoris (cœur), puis les retrouver avec « Mes favoris ».
- Déposer une annonce avec une photo (« + Déposer une annonce »), la retrouver dans « Mes annonces » et la supprimer.

## Organisation des dossiers
```
immoclic/
├── index.html        Structure de la page (en-tête, recherche, liste, villes, fenêtre de dépôt)
├── css/
│   └── style.css     Mise en forme : couleurs, grille des annonces, fenêtre, version mobile
├── js/
│   ├── annonces.js   Données : 190 annonces d'exemple dans 27 villes, types, couleurs
│   ├── depot.js      Dépôt d'annonces : formulaire, photo, enregistrement, suppression
│   └── app.js        Logique : filtres, tri, pagination, cartes, favoris
└── images/
    └── logo.svg      Logo du site (aussi utilisé comme icône d'onglet)
```

Les annonces d'exemple sont fictives. Les favoris et les annonces déposées sont
enregistrés dans le navigateur (localStorage) : ils restent après un rechargement,
mais seulement sur cet ordinateur et ce navigateur.
