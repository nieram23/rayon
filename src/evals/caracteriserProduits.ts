import type { EvalDefinition } from './types';

const BA = [
  { id: 'B', label: 'Banal' },
  { id: 'A', label: 'Anomal' },
];
const DND = [
  { id: 'D', label: 'Durable' },
  { id: 'ND', label: 'Non durable' },
];
const PHASES = [
  { id: 'lan', label: 'Lancement' },
  { id: 'cro', label: 'Croissance' },
  { id: 'mat', label: 'Maturité' },
  { id: 'dec', label: 'Déclin' },
];
const DECISIONS = [
  { id: 'red', label: 'Réduire la place et déstocker' },
  { id: 'main', label: 'Maintenir la place' },
  { id: 'agr', label: 'Agrandir la place' },
  { id: 'avant', label: 'Mettre en avant pour le faire connaître' },
];
const CEP = [
  { id: 'C', label: 'Conditionnement' },
  { id: 'E', label: 'Emballage' },
  { id: 'P', label: 'Packaging' },
];
const MARQUES = [
  { id: 'mn', label: 'Marque nationale' },
  { id: 'ens', label: 'MDD enseigne' },
  { id: 'propre', label: 'MDD propre' },
  { id: 'pp', label: 'MDD premier prix' },
  { id: 'prem', label: 'MDD premium / thématique' },
];
const SIGNE = 'Arrondissez au dixième et écrivez le signe : par exemple + 12,5 ou − 8.';

const FINALE_CONTEXTE =
  'Cimes & Sentiers est un magasin indépendant de sports nature de 600 m², installé à Ussel depuis 2017, spécialisé dans la randonnée, le trail et le bivouac. Il adhère au groupement d’achat Sport Union. Vous effectuez votre PFMP auprès de Mme Besse, la gérante, qui prépare la saison de printemps et le lancement de la première marque du magasin, « Cimes ».';

const FINALE_VENTES = {
  title: 'Document 1 · Ventes en unités',
  table: {
    headers: ['Produit', 'Prix', 'N−2', 'N−1', 'N'],
    rows: [
      ['Chaussures de trail Trailix Speed', '149 €', '200', '260', '351'],
      ['Gel énergétique (l’unité)', '2,40 €', '1 000', '1 200', '1 440'],
      ['Tente familiale 6 places', '429 €', '70', '63', '49'],
      ['Cartouche de gaz', '4,90 €', '800', '816', '808'],
      ['Montre GPS outdoor', '329 €', '30', '45', '63'],
      ['Chaussettes de randonnée', '13,90 €', '420', '428', '424'],
      ['Crème anti-frottements', '8,90 €', '100', '125', '160'],
      ['Gourde filtrante Cimes (lancée en N)', '36 €', '—', '—', '35'],
    ],
  },
};

/**
 * Les sept mini-études de cas du cahier d'exercices (chiffres et enseignes changés), une par notion,
 * dans un ordre tiré au hasard pour chaque copie, puis l'étude de cas finale.
 */
export const CARACTERISER_LES_PRODUITS: EvalDefinition = {
  id: 'caracteriser-les-produits',
  slug: 'caracteriser-les-produits',
  title: 'Caractériser les produits',
  subtitle: 'Devoir en ligne · Bac Pro MCV',
  durationMinutes: 45,
  orderBlocks: [
    { size: 7, shuffle: 'parts' },
    { size: 4, shuffle: 'none' },
  ],
  intro: [
    'Ce devoir est composé de sept mini-études de cas, une par notion vue en classe, puis d’une étude de cas finale qui les regroupe toutes.',
    'Barème : chaque mini-étude de cas est notée sur 1 point (7 points en tout), l’étude de cas finale sur 13 points.',
    'Les questions s’affichent une par une ; vous pouvez revenir sur une question avec les numéros en haut de l’écran. Vos réponses sont enregistrées automatiquement.',
    'Attention : ne quittez pas cette page. Si vous changez d’onglet, de fenêtre ou de logiciel, la question affichée à ce moment vaut 0 point.',
    'La calculatrice est disponible en bas à droite de l’écran. Quand vous avez fini, cliquez sur « Terminer le devoir ».',
  ],
  parts: [
    /* ------------------------------------------------ 1 · banal / anomal */
    {
      id: 'c1',
      title: 'Biens banals et biens anomaux · Maison & Techno',
      intro:
        'Vous êtes en PFMP chez Maison & Techno, un magasin d’électroménager et de multimédia de 450 m². M. Faure, le responsable, réorganise la surface de vente : à l’entrée et près des caisses, les produits que les clients achètent vite, souvent, sans conseil ; au fond, une zone conseil avec deux vendeurs pour les produits qui demandent du temps et des explications.',
      docs: [
        {
          title: 'Document · Produits à répartir',
          table: {
            headers: ['Produit', 'Prix', 'Fréquence d’achat moyenne d’un client'],
            rows: [
              ['Filtres à café (boîte de 80)', '2,50 €', 'Tous les 2 mois'],
              ['Machine à pain', '149 €', '1 fois tous les 10 ans'],
              ['Lave-vaisselle', '499 €', '1 fois tous les 10 ans'],
              ['Sacs d’aspirateur (lot de 5)', '6,90 €', 'Tous les 2 mois'],
              ['Ampoule LED', '3,90 €', 'Plusieurs fois par an'],
              ['Barre de son', '299 €', '1 fois tous les 7 ans'],
              ['Piles AA (lot de 8)', '6,50 €', 'Plusieurs fois par an'],
              ['Aspirateur sans fil', '229 €', '1 fois tous les 6 ans'],
            ],
          },
        },
      ],
      items: [
        {
          id: 'q1',
          kind: 'grid',
          prompt: 'Classez chaque produit : bien banal ou bien anomal ?',
          columns: BA,
          rows: [
            { id: 'r1', label: 'Filtres à café' },
            { id: 'r2', label: 'Machine à pain' },
            { id: 'r3', label: 'Lave-vaisselle' },
            { id: 'r4', label: 'Sacs d’aspirateur' },
            { id: 'r5', label: 'Ampoule LED' },
            { id: 'r6', label: 'Barre de son' },
            { id: 'r7', label: 'Piles AA' },
            { id: 'r8', label: 'Aspirateur sans fil' },
          ],
        },
        {
          id: 'q1b',
          kind: 'choice',
          prompt: 'Pourquoi M. Faure doit-il placer le lave-vaisselle dans la zone conseil ?',
          options: [
            { id: 'a', label: 'Il est acheté rarement et coûte cher : le client compare les modèles et a besoin des explications d’un vendeur.' },
            { id: 'b', label: 'Il est lourd et difficile à porter jusqu’aux caisses.' },
            { id: 'c', label: 'C’est un bien non durable.' },
            { id: 'd', label: 'Il se vend tous les jours.' },
          ],
        },
        {
          id: 'q1c',
          kind: 'choice',
          prompt: 'L’aspirateur sans fil (229 €) coûte moins cher que la barre de son (299 €). Est-ce quand même un bien anomal ?',
          options: [
            { id: 'a', label: 'Oui : il est acheté rarement (tous les 6 ans) et le client compare les modèles avant de choisir.' },
            { id: 'b', label: 'Non : il coûte moins de 300 €, c’est donc un bien banal.' },
            { id: 'c', label: 'Non : tout le monde en a besoin chez soi.' },
            { id: 'd', label: 'Oui : parce qu’il fonctionne à l’électricité.' },
          ],
        },
      ],
    },
    /* ------------------------------------------------ 2 · durable / non durable */
    {
      id: 'c2',
      title: 'Biens durables et biens non durables · Rando Shop',
      intro:
        'Rando Shop est une boutique spécialisée dans la randonnée. Mme Petit, la gérante, constate que beaucoup de clients oublient d’acheter les « petits produits » dont ils ont besoin pour leurs sorties. Elle crée un rayon « Consommables » à côté de la caisse et regroupe le gros équipement dans un espace « Équipement » où un vendeur conseille les clients.',
      docs: [
        {
          title: 'Document · Produits de la boutique',
          table: {
            headers: ['Produit', 'Prix'],
            rows: [
              ['Repas lyophilisé', '9,50 €'],
              ['Cartouche de gaz', '5,90 €'],
              ['Tente 2 places', '199 €'],
              ['Sac de couchage', '139 €'],
              ['Barre énergétique', '2,10 €'],
              ['Pansements anti-ampoules', '6,90 €'],
              ['Bâtons de marche', '44,90 €'],
              ['Réchaud à gaz', '36,90 €'],
            ],
          },
        },
      ],
      items: [
        {
          id: 'q2',
          kind: 'grid',
          prompt: 'Classez chaque produit : bien durable ou bien non durable ?',
          columns: DND,
          rows: [
            { id: 'r1', label: 'Repas lyophilisé' },
            { id: 'r2', label: 'Cartouche de gaz' },
            { id: 'r3', label: 'Tente 2 places' },
            { id: 'r4', label: 'Sac de couchage' },
            { id: 'r5', label: 'Barre énergétique' },
            { id: 'r6', label: 'Pansements anti-ampoules' },
            { id: 'r7', label: 'Bâtons de marche' },
            { id: 'r8', label: 'Réchaud à gaz' },
          ],
        },
        {
          id: 'q2b',
          kind: 'multi',
          prompt: 'Cochez tous les produits que Mme Petit doit placer dans le rayon « Consommables », près de la caisse.',
          options: [
            { id: 'a', label: 'Repas lyophilisé' },
            { id: 'b', label: 'Cartouche de gaz' },
            { id: 'c', label: 'Tente 2 places' },
            { id: 'd', label: 'Barre énergétique' },
            { id: 'e', label: 'Réchaud à gaz' },
            { id: 'f', label: 'Pansements anti-ampoules' },
          ],
        },
        {
          id: 'q2c',
          kind: 'number',
          prompt: 'Un client utilise 4 piles par mois pour sa lampe frontale. Il achète des lots de 4 piles jetables à 5,20 €. Combien dépense-t-il en piles en un an ?',
          unit: '€',
        },
      ],
    },
    /* ------------------------------------------------ 3 · taux d'évolution */
    {
      id: 'c3',
      title: 'Calculer les taux d’évolution · Multimédia Plus',
      intro:
        'Vous êtes en PFMP chez Multimédia Plus, magasin spécialisé en multimédia. M. Garnier, le responsable, prépare la réunion annuelle avec son directeur régional. Il vous confie le tableau des ventes de cinq produits pour que vous analysiez leur évolution.',
      docs: [
        {
          title: 'Document · Ventes en unités',
          table: {
            headers: ['Produit', 'N−2', 'N−1', 'N'],
            rows: [
              ['Enceintes Bluetooth', '500', '600', '660'],
              ['Lecteurs Blu-ray', '200', '150', '105'],
              ['Montres connectées', '60', '150', '240'],
              ['Câbles USB', '800', '816', '808'],
              ['Casques de réalité virtuelle', '40', '50', '70'],
            ],
          },
        },
      ],
      items: [
        { id: 'q5', kind: 'number', prompt: 'Calculez le taux d’évolution des ventes d’enceintes Bluetooth entre N−1 et N.', unit: '%', hint: SIGNE },
        { id: 'q6', kind: 'number', prompt: 'Calculez le taux d’évolution des ventes de lecteurs Blu-ray sur toute la période, entre N−2 et N.', unit: '%', hint: SIGNE },
        {
          id: 'q6b',
          kind: 'choice',
          prompt: 'M. Garnier affirme : « Les enceintes Bluetooth vont mal, elles progressent moins vite qu’avant. » Qu’en pensez-vous ?',
          options: [
            { id: 'a', label: 'Il exagère : les ventes augmentent toujours, mais moins vite qu’avant.' },
            { id: 'b', label: 'Il a raison : les ventes d’enceintes baissent depuis N−2.' },
            { id: 'c', label: 'Il a raison : un taux qui diminue veut dire que les ventes diminuent.' },
            { id: 'd', label: 'On ne peut rien dire sans le chiffre d’affaires.' },
          ],
        },
      ],
    },
    /* ------------------------------------------------ 4 · cycle de vie */
    {
      id: 'c4',
      title: 'Le cycle de vie d’un produit · Raquettes & Co',
      intro:
        'Raquettes & Co est un magasin de sport indépendant. Avant la saison de printemps, Mme Lambert, la gérante, veut réorganiser l’espace « Raquettes et fitness » et donner plus de place aux produits d’avenir. Information : la raquette de pickleball a été référencée pour la première fois cette année, et un club de pickleball vient d’ouvrir dans la ville voisine.',
      docs: [
        {
          title: 'Document · Ventes en unités',
          table: {
            headers: ['Produit', 'N−3', 'N−2', 'N−1', 'N'],
            rows: [
              ['Raquette de padel', '50', '100', '190', '300'],
              ['Raquette de badminton', '300', '310', '305', '309'],
              ['Rollers en ligne', '200', '150', '105', '63'],
              ['Raquette de pickleball', '—', '—', '—', '18'],
              ['Corde à sauter lestée', '40', '80', '150', '240'],
              ['Step d’aérobic', '120', '90', '63', '40'],
            ],
          },
        },
        {
          title: 'Graphique · Évolution des ventes de Raquettes & Co (en unités)',
          chart: {
            labels: ['N−3', 'N−2', 'N−1', 'N'],
            yLabel: 'Unités vendues',
            yStep: 50,
            ariaLabel:
              'Padel : 50, 100, 190, 300. Badminton : stable autour de 305. Rollers : 200, 150, 105, 63. Pickleball : 18 en N seulement. Corde à sauter lestée : 40, 80, 150, 240. Step : 120, 90, 63, 40.',
            series: [
              { name: 'Raquette de padel', values: [50, 100, 190, 300] },
              { name: 'Raquette de badminton', values: [300, 310, 305, 309] },
              { name: 'Rollers en ligne', values: [200, 150, 105, 63] },
              { name: 'Raquette de pickleball', values: [null, null, null, 18] },
              { name: 'Corde à sauter lestée', values: [40, 80, 150, 240] },
              { name: 'Step d’aérobic', values: [120, 90, 63, 40] },
            ],
          },
        },
      ],
      items: [
        {
          id: 'q8',
          kind: 'grid',
          prompt: 'Situez chaque produit dans son cycle de vie.',
          columns: PHASES,
          rows: [
            { id: 'r1', label: 'Raquette de padel' },
            { id: 'r2', label: 'Raquette de badminton' },
            { id: 'r3', label: 'Rollers en ligne' },
            { id: 'r4', label: 'Raquette de pickleball' },
            { id: 'r5', label: 'Corde à sauter lestée' },
            { id: 'r6', label: 'Step d’aérobic' },
          ],
        },
        {
          id: 'q9',
          kind: 'grid',
          prompt: 'Quelle décision proposez-vous à Mme Lambert pour chaque produit ?',
          columns: DECISIONS,
          rows: [
            { id: 'r1', label: 'Raquette de padel' },
            { id: 'r2', label: 'Raquette de badminton' },
            { id: 'r3', label: 'Rollers en ligne' },
            { id: 'r4', label: 'Raquette de pickleball' },
            { id: 'r5', label: 'Corde à sauter lestée' },
            { id: 'r6', label: 'Step d’aérobic' },
          ],
        },
        {
          id: 'q10',
          kind: 'choice',
          prompt: 'Pourquoi ne peut-on pas juger la raquette de pickleball uniquement avec les chiffres ?',
          options: [
            { id: 'a', label: 'Elle n’est vendue que depuis cette année : on ne peut pas calculer de taux, et 18 ventes ne suffisent pas pour juger.' },
            { id: 'b', label: 'Ses ventes sont trop faibles : elle est déjà en déclin.' },
            { id: 'c', label: 'Ses ventes sont stables : elle est en maturité.' },
            { id: 'd', label: 'Il faudrait connaître son prix pour la situer dans le cycle de vie.' },
          ],
        },
        {
          id: 'q10b',
          kind: 'grid',
          prompt: 'Mme Lambert vous montre aussi ce graphique, tiré d’une étude sur le marché du sport. Lisez les courbes et situez chaque produit dans son cycle de vie en 2026.',
          docs: [
            {
              title: 'Graphique · Ventes en France de quatre produits (en milliers d’unités)',
              chart: {
                labels: ['2020', '2021', '2022', '2023', '2024', '2025', '2026'],
                yLabel: 'Milliers d’unités',
                yStep: 100,
                ariaLabel:
                  'Gyropode : monte de 300 à 420 en 2021 puis baisse jusqu’à 50 en 2026. Trottinette électrique ado : monte de 50 à 450 en 2024 puis reste vers 460. Planche de paddle gonflable : 10 en 2020, monte de plus en plus vite jusqu’à 520 en 2026. Ballon connecté : apparaît en 2025 à 5, puis 15 en 2026.',
                series: [
                  { name: 'Gyropode', values: [300, 420, 380, 260, 150, 90, 50] },
                  { name: 'Trottinette électrique ado', values: [50, 120, 250, 380, 450, 470, 460] },
                  { name: 'Planche de paddle gonflable', values: [10, 15, 40, 110, 220, 360, 520] },
                  { name: 'Ballon connecté', values: [null, null, null, null, null, 5, 15] },
                ],
              },
            },
          ],
          columns: PHASES,
          rows: [
            { id: 'r1', label: 'Gyropode' },
            { id: 'r2', label: 'Trottinette électrique ado' },
            { id: 'r3', label: 'Planche de paddle gonflable' },
            { id: 'r4', label: 'Ballon connecté' },
          ],
        },
      ],
    },
    /* ------------------------------------------------ 5 · assortiment */
    {
      id: 'c5',
      title: 'Caractériser l’assortiment · Brico Centre',
      intro:
        'Brico Centre est un magasin de bricolage de 900 m² situé dans une petite ville. Son assortiment compte aujourd’hui 7 familles (peinture, outillage, électricité, plomberie, quincaillerie, revêtements de sol, menuiserie) pour un total de 280 références. M. Roux, le gérant, va agrandir son magasin et hésite entre deux options.',
      docs: [
        {
          title: 'Document 1 · Les deux options',
          table: {
            headers: ['', 'Option 1', 'Option 2'],
            rows: [
              ['Projet', 'Créer 3 nouvelles familles : jardin, luminaires, rangement', 'Garder les 7 familles et ajouter des références dans chacune'],
              ['Références ajoutées', '15 références par nouvelle famille', '50 références par famille existante'],
            ],
          },
        },
        {
          title: 'Document 2 · Enquête auprès de 200 clients',
          text: [
            '58 % : « Je dois souvent aller chez Mégabrico (à 30 km), car vous n’avez pas la taille, la couleur ou le modèle que je cherche. »',
            '15 % : « J’aimerais trouver aussi des produits de jardin. » · 27 % : « Je suis satisfait du magasin tel qu’il est. »',
          ],
        },
      ],
      items: [
        { id: 'q11', kind: 'number', prompt: 'Calculez le nombre moyen de références par famille aujourd’hui.', unit: 'références' },
        { id: 'q11c', kind: 'number', prompt: 'Calculez le nombre moyen de références par famille avec l’option 2.', unit: 'références' },
        {
          id: 'q12',
          kind: 'choice',
          prompt: 'Quelle option répond le mieux aux attentes des clients ?',
          options: [
            { id: 'a', label: 'L’option 2 : elle rend l’assortiment plus profond, ce que demandent 58 % des clients.' },
            { id: 'b', label: 'L’option 1 : elle rend l’assortiment plus large, ce que demandent 58 % des clients.' },
            { id: 'c', label: 'L’option 1 : 15 % des clients veulent du jardin, c’est la majorité.' },
            { id: 'd', label: 'Aucune : 27 % des clients sont satisfaits.' },
          ],
        },
      ],
    },
    /* ------------------------------------------------ 6 · conditionnement / emballage */
    {
      id: 'c6',
      title: 'Conditionnement et emballage · Le Panier Fermier',
      intro:
        'Le Panier Fermier est une épicerie de produits locaux. Mme Morel, la gérante, veut réduire les déchets : sa réserve déborde de cartons et de films plastiques et ses clients réclament moins d’emballages.',
      docs: [
        {
          title: 'Document · Comment arrivent les produits',
          table: {
            headers: ['Produit', 'Description'],
            rows: [
              ['Miel 500 g', 'Pot en verre fermé par un couvercle, glissé dans un étui en carton décoré ; livré par cartons de 12'],
              ['Yaourts fermiers', 'Pots en verre consignés fermés par un opercule ; livrés en caisses plastique réutilisables'],
              ['Pommes', 'Livrées dans des cagettes en bois, chaque pomme enveloppée dans un papier de soie'],
              ['Jus de pomme', 'Bouteilles en verre de 1 L, regroupées par 6 sous film plastique'],
            ],
          },
        },
      ],
      items: [
        {
          id: 'q13',
          kind: 'grid',
          prompt: 'Pour chaque élément, indiquez s’il s’agit du conditionnement, d’un emballage ou du packaging.',
          columns: CEP,
          rows: [
            { id: 'r1', label: 'Le pot en verre du miel' },
            { id: 'r2', label: 'L’étui en carton décoré du miel' },
            { id: 'r3', label: 'Le carton de 12 pots de miel' },
            { id: 'r4', label: 'Les dessins et les couleurs imprimés sur l’étui du miel' },
            { id: 'r5', label: 'La bouteille en verre du jus de pomme' },
            { id: 'r6', label: 'Le film plastique autour du lot de 6 bouteilles' },
            { id: 'r7', label: 'Le papier de soie autour de chaque pomme' },
          ],
        },
        {
          id: 'q14',
          kind: 'multi',
          prompt: 'Cochez les éléments que Mme Morel peut supprimer sans risque pour le produit.',
          options: [
            { id: 'a', label: 'L’étui en carton du miel' },
            { id: 'b', label: 'Le film plastique du lot de 6 bouteilles de jus' },
            { id: 'c', label: 'Le pot en verre du miel' },
            { id: 'd', label: 'L’opercule des yaourts' },
          ],
        },
        {
          id: 'q14b',
          kind: 'number',
          prompt: 'La réserve reçoit 150 cartons par mois. Si des caisses réutilisables remplacent 40 % des cartons, combien de cartons restera-t-il chaque mois ?',
          unit: 'cartons',
        },
      ],
    },
    /* ------------------------------------------------ 7 · marques */
    {
      id: 'c7',
      title: 'Identifier les marques · Supérette Le Bon Panier',
      intro:
        'Vous êtes en PFMP à la supérette Le Bon Panier, magasin d’une enseigne qui possède ses propres marques. M. Benali, le responsable, trouve que le rayon pâtes est mal organisé et vous demande d’étudier les marques présentes.',
      docs: [
        {
          title: 'Document · Pâtes 500 g, ventes mensuelles',
          table: {
            headers: ['Marque', 'Informations', 'Prix', 'Ventes (paquets / mois)', 'Marge par paquet'],
            rows: [
              ['Pastarina', 'Fabricant de pâtes, vendu dans toutes les enseignes', '1,95 €', '280', '0,36 €'],
              ['Le Bon Panier', 'Porte le nom de l’enseigne', '1,25 €', '400', '0,42 €'],
              ['Petit Budget', 'Emballage simple, la moins chère du rayon, uniquement chez Le Bon Panier', '0,85 €', '240', '0,20 €'],
              ['Saveurs d’Antan', 'Pâtes artisanales haut de gamme au blé dur de France, uniquement chez Le Bon Panier', '2,55 €', '80', '0,90 €'],
              ['Don Carlo', 'Fabricant italien haut de gamme, vendu dans de nombreuses enseignes', '2,90 €', '50', '0,62 €'],
            ],
          },
        },
      ],
      items: [
        {
          id: 'q15',
          kind: 'grid',
          prompt: 'Identifiez le type de chaque marque.',
          columns: MARQUES,
          rows: [
            { id: 'r1', label: 'Pastarina' },
            { id: 'r2', label: 'Le Bon Panier' },
            { id: 'r3', label: 'Petit Budget' },
            { id: 'r4', label: 'Saveurs d’Antan' },
            { id: 'r5', label: 'Don Carlo' },
          ],
        },
        { id: 'q16', kind: 'number', prompt: 'Calculez la part des MDD dans les ventes de pâtes (en quantité).', unit: '%', hint: 'Arrondissez au dixième.' },
        { id: 'q16c', kind: 'number', prompt: 'Calculez l’écart de prix de Petit Budget par rapport à la marque nationale Pastarina.', unit: '%', hint: SIGNE },
      ],
    },
    /* ================================================ Étude de cas finale · /13 */
    {
      id: 'k1',
      title: 'Étude de cas finale · Cimes & Sentiers · Les produits et les ventes',
      intro: FINALE_CONTEXTE,
      docs: [FINALE_VENTES],
      items: [
        {
          id: 'f1',
          kind: 'grid',
          prompt: 'Classez chaque produit selon les deux critères à la fois.',
          columns: [
            { id: 'BD', label: 'Banal et durable' },
            { id: 'BN', label: 'Banal et non durable' },
            { id: 'AD', label: 'Anomal et durable' },
            { id: 'AN', label: 'Anomal et non durable' },
          ],
          rows: [
            { id: 'r1', label: 'Chaussures de trail Trailix Speed' },
            { id: 'r2', label: 'Gel énergétique' },
            { id: 'r3', label: 'Tente familiale 6 places' },
            { id: 'r4', label: 'Cartouche de gaz' },
            { id: 'r5', label: 'Montre GPS outdoor' },
            { id: 'r6', label: 'Chaussettes de randonnée' },
            { id: 'r7', label: 'Crème anti-frottements' },
          ],
        },
        { id: 'f3', kind: 'number', prompt: 'Calculez le taux d’évolution des ventes de chaussures de trail entre N−1 et N.', unit: '%', hint: SIGNE },
        { id: 'f4', kind: 'number', prompt: 'Calculez le taux d’évolution des ventes de tentes familiales entre N−2 et N.', unit: '%', hint: SIGNE },
        {
          id: 'f13',
          kind: 'number',
          prompt: 'Les ventes de gels ont augmenté de 20 % entre N−2 et N−1, puis encore de 20 % entre N−1 et N. Quel est le taux d’évolution global entre N−2 et N ?',
          unit: '%',
          hint: 'Attention : on n’additionne pas les taux.',
        },
      ],
    },
    {
      id: 'k2',
      title: 'Étude de cas finale · Cimes & Sentiers · Le cycle de vie',
      intro: FINALE_CONTEXTE,
      docs: [
        FINALE_VENTES,
        {
          title: 'Document 1 bis · Ventes de quatre produits en graphique (en unités)',
          chart: {
            labels: ['N−2', 'N−1', 'N'],
            yLabel: 'Unités vendues',
            yStep: 100,
            ariaLabel: 'Chaussures de trail : 200, 260, 351. Tente familiale : 70, 63, 49. Montre GPS : 30, 45, 63. Gourde filtrante Cimes : 35 en N seulement.',
            series: [
              { name: 'Chaussures de trail', values: [200, 260, 351] },
              { name: 'Tente familiale 6 places', values: [70, 63, 49] },
              { name: 'Montre GPS outdoor', values: [30, 45, 63] },
              { name: 'Gourde filtrante Cimes', values: [null, null, 35] },
            ],
          },
        },
      ],
      items: [
        {
          id: 'f5',
          kind: 'grid',
          prompt: 'Situez chaque produit dans son cycle de vie.',
          columns: PHASES,
          rows: [
            { id: 'r1', label: 'Chaussures de trail Trailix Speed' },
            { id: 'r2', label: 'Gel énergétique' },
            { id: 'r3', label: 'Tente familiale 6 places' },
            { id: 'r4', label: 'Cartouche de gaz' },
            { id: 'r5', label: 'Montre GPS outdoor' },
            { id: 'r6', label: 'Chaussettes de randonnée' },
            { id: 'r7', label: 'Crème anti-frottements' },
            { id: 'r8', label: 'Gourde filtrante Cimes' },
          ],
        },
        {
          id: 'f6',
          kind: 'grid',
          prompt: 'Quelle décision proposez-vous à Mme Besse pour chacun de ces produits ?',
          columns: DECISIONS,
          rows: [
            { id: 'r1', label: 'Chaussures de trail Trailix Speed' },
            { id: 'r2', label: 'Tente familiale 6 places' },
            { id: 'r3', label: 'Cartouche de gaz' },
            { id: 'r4', label: 'Gourde filtrante Cimes' },
          ],
        },
      ],
    },
    {
      id: 'k3',
      title: 'Étude de cas finale · Cimes & Sentiers · L’assortiment',
      intro: FINALE_CONTEXTE,
      docs: [
        {
          title: 'Document 2 · Assortiment actuel de Cimes & Sentiers',
          table: {
            headers: ['Famille', 'Nombre de références'],
            rows: [
              ['Chaussures de randonnée et de trail', '170'],
              ['Textile outdoor', '230'],
              ['Sacs et bagagerie', '75'],
              ['Camping et bivouac', '90'],
              ['Nutrition et hydratation', '60'],
              ['Accessoires (bâtons, frontales, montres)', '55'],
              ['Total', '680'],
            ],
          },
          text: [
            'Le rayon sport de l’hypermarché voisin compte 30 familles et 15 références en moyenne par famille.',
            'Mme Besse hésite : option A, créer une famille « pêche » de 40 références ; option B, ajouter 60 références à l’offre trail (chaussures et nutrition).',
          ],
        },
        FINALE_VENTES,
      ],
      items: [
        { id: 'f7', kind: 'number', prompt: 'Calculez le nombre moyen de références par famille de Cimes & Sentiers.', unit: 'références', hint: 'Arrondissez au dixième.' },
        {
          id: 'f8',
          kind: 'choice',
          prompt: 'Quelle option recommandez-vous à Mme Besse ?',
          options: [
            { id: 'a', label: 'L’option B : elle rend l’assortiment encore plus profond sur le trail, dont les ventes sont en croissance.' },
            { id: 'b', label: 'L’option A : elle rend l’assortiment plus large, ce qui convient toujours mieux à un magasin spécialisé.' },
            { id: 'c', label: 'L’option A : les ventes de la famille pêche sont en croissance.' },
            { id: 'd', label: 'L’option B : elle rend l’assortiment plus large.' },
          ],
        },
      ],
    },
    {
      id: 'k4',
      title: 'Étude de cas finale · Cimes & Sentiers · La gourde Cimes',
      intro: FINALE_CONTEXTE,
      docs: [
        {
          title: 'Document 3 · Fiche produit · Gourde filtrante Cimes 0,6 L',
          text: [
            'Gourde en plastique sans BPA avec filtre intégré, garantie 2 ans. Elle est glissée dans un étui en carton recyclé imprimé : logo « Cimes » (deux sommets bleus), photo d’un randonneur au bord d’un torrent, mention « Buvez partout, sans bouteille jetable ».',
            'Les étuis arrivent en magasin par cartons de 24, sur une palette filmée livrée par Sport Union. Le filtre de rechange est vendu 11,90 € dans un sachet zippé.',
          ],
        },
        {
          title: 'Document 4 · Marques présentes au rayon gourdes',
          table: {
            headers: ['Marque', 'Informations', 'Prix'],
            rows: [
              ['Nordvik', 'Fabricant norvégien de matériel outdoor, présent dans les magasins de sport de toute l’Europe · gourde filtrante 0,6 L', '48 €'],
              ['Cimes', 'Marque créée par le magasin Cimes & Sentiers, vendue uniquement chez lui · gourde filtrante 0,6 L', '36 €'],
              ['Base Camp', 'Marque d’entrée de gamme créée par le groupement Sport Union, vendue seulement dans ses magasins adhérents · gourde simple', '9,90 €'],
              ['Trailix', 'Marque de fabricant spécialisée dans le trail, vendue dans de nombreuses enseignes · flasque souple', '24,90 €'],
            ],
          },
        },
      ],
      items: [
        {
          id: 'f9',
          kind: 'grid',
          prompt: 'Pour chaque élément, indiquez s’il s’agit du conditionnement, d’un emballage ou du packaging.',
          columns: CEP,
          rows: [
            { id: 'r1', label: 'L’étui en carton recyclé' },
            { id: 'r2', label: 'Le carton de 24 étuis' },
            { id: 'r3', label: 'La palette filmée' },
            { id: 'r4', label: 'Le logo, la photo et la mention imprimés sur l’étui' },
            { id: 'r5', label: 'Le sachet zippé du filtre de rechange' },
          ],
        },
        {
          id: 'f10',
          kind: 'choice',
          prompt: 'Un collègue affirme : « La gourde, c’est le conditionnement. » A-t-il raison ?',
          options: [
            { id: 'a', label: 'Non : la gourde est le produit vendu, pas ce qui l’entoure.' },
            { id: 'b', label: 'Oui : comme une bouteille d’eau, elle contient un liquide.' },
            { id: 'c', label: 'Oui : c’est elle que le client tient en main.' },
            { id: 'd', label: 'Non : la gourde est un emballage de transport.' },
          ],
        },
        {
          id: 'f11',
          kind: 'grid',
          prompt: 'Identifiez le type de chaque marque.',
          columns: MARQUES,
          rows: [
            { id: 'r1', label: 'Nordvik' },
            { id: 'r2', label: 'Cimes' },
            { id: 'r3', label: 'Base Camp' },
            { id: 'r4', label: 'Trailix' },
          ],
        },
        { id: 'f12', kind: 'number', prompt: 'Calculez l’écart de prix de la gourde Cimes par rapport à la gourde Nordvik.', unit: '%', hint: SIGNE },
      ],
    },
  ],
};
