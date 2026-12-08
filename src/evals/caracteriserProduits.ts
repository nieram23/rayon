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
const SIGNE = 'Écrivez le signe : par exemple + 12,5 ou − 8.';

const ALTITUDE_CONTEXTE =
  'Altitude 23 est un magasin indépendant de sports nature installé à Guéret, spécialisé dans la randonnée, le trail et le bivouac. Vous y effectuez votre PFMP auprès de Mme Rivière, la gérante, qui prépare la saison de printemps et le lancement de la première marque du magasin.';

const ALTITUDE_VENTES = {
  title: 'Altitude 23 · Ventes en unités',
  table: {
    headers: ['Produit', 'Prix', 'N−2', 'N−1', 'N'],
    rows: [
      ['Chaussures de trail Trailix Speed', '139 €', '180', '252', '340'],
      ['Gel énergétique (l’unité)', '2,50 €', '900', '1 080', '1 296'],
      ['Tente familiale 6 places', '399 €', '60', '54', '41'],
      ['Cartouche de gaz', '4,90 €', '750', '765', '758'],
      ['Gourde filtrante Altitude (nouveauté de N)', '39 €', '—', '—', '30'],
    ],
  },
};

/**
 * Sept mini-études de cas (une par notion, dans un ordre tiré au hasard pour chaque copie),
 * puis l'étude de cas finale Altitude 23 (questions supplémentaires, sans que l'élève le sache).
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
    'Ce devoir est composé de courtes études de cas : à chaque fois, vous êtes en PFMP dans un commerce différent et vous répondez aux demandes de votre tuteur ou de votre tutrice. Il se termine par une étude de cas finale qui regroupe toutes les notions.',
    'Les questions s’affichent une par une ; vous pouvez revenir sur une question avec les numéros en haut de l’écran. Vos réponses sont enregistrées automatiquement.',
    'Barème : chaque mini-étude de cas est notée sur 1 point (7 points en tout), l’étude de cas finale sur 13 points.',
    'Attention : ne quittez pas cette page. Si vous changez d’onglet, de fenêtre ou de logiciel, la question affichée à ce moment vaut 0 point.',
    'La calculatrice est disponible en bas à droite de l’écran. Quand vous avez fini, cliquez sur « Terminer le devoir ».',
  ],
  parts: [
    /* ------------------------------------------------ 1 · banal / anomal */
    {
      id: 'c1',
      title: 'Biens banals et biens anomaux · Sport Évasion',
      intro:
        'Sport Évasion est un magasin de sport indépendant. Mme Lambert, la gérante, réorganise la surface de vente : à l’entrée et près des caisses, les produits que les clients achètent vite et souvent ; au fond, un espace conseil avec deux vendeurs pour les achats réfléchis.',
      items: [
        {
          id: 'q1',
          kind: 'grid',
          prompt: 'Pour chaque produit, indiquez s’il s’agit d’un bien banal ou d’un bien anomal.',
          columns: BA,
          rows: [
            { id: 'r1', label: 'Gourde en plastique – 4,99 €' },
            { id: 'r2', label: 'VTT électrique – 1 899 €' },
            { id: 'r3', label: 'Barre de céréales – 1,20 €' },
            { id: 'r4', label: 'Montre GPS de course – 299 €' },
            { id: 'r5', label: 'Lot de 3 paires de chaussettes de sport – 9,99 €' },
            { id: 'r6', label: 'Kayak gonflable 2 places – 449 €' },
          ],
        },
        {
          id: 'q3',
          kind: 'choice',
          prompt:
            'Une cliente vous dit : « Je passe chaque semaine prendre mes balles de padel, toujours les mêmes. » Pour cette cliente, les balles de padel sont…',
          options: [
            { id: 'a', label: 'un bien banal : elle les achète souvent, par habitude, sans hésiter.' },
            { id: 'b', label: 'un bien anomal : les balles de padel sont un produit technique.' },
            { id: 'c', label: 'un bien banal : uniquement parce que les balles coûtent peu cher.' },
            { id: 'd', label: 'un bien anomal : elle connaît très bien le produit.' },
          ],
        },
        {
          id: 'q1c',
          kind: 'choice',
          prompt: 'Mme Lambert vous demande où placer le kayak gonflable à 449 €. Que lui proposez-vous ?',
          options: [
            { id: 'a', label: 'Dans l’espace conseil : le client va comparer et a besoin d’un vendeur pour être rassuré.' },
            { id: 'b', label: 'Près des caisses, pour favoriser l’achat d’impulsion.' },
            { id: 'c', label: 'En bout de rayon, en libre-service, sans vendeur.' },
            { id: 'd', label: 'En réserve, uniquement sur commande.' },
          ],
        },
      ],
    },
    /* ------------------------------------------------ 2 · durable / non durable */
    {
      id: 'c2',
      title: 'Biens durables et biens non durables · Le Comptoir du Randonneur',
      intro:
        'Le Comptoir du Randonneur est une boutique spécialisée dans la randonnée. M. Petit, le gérant, constate que ses clients oublient souvent les « petits produits » : il crée un rayon « Consommables » près de la caisse, séparé de l’espace « Équipement ».',
      items: [
        {
          id: 'q2',
          kind: 'grid',
          prompt: 'Pour chaque produit, indiquez s’il s’agit d’un bien durable ou d’un bien non durable.',
          columns: DND,
          rows: [
            { id: 'r1', label: 'Cartouche de gaz de camping' },
            { id: 'r2', label: 'Tente 4 places' },
            { id: 'r3', label: 'Tube de crème solaire' },
            { id: 'r4', label: 'Bâtons de marche' },
            { id: 'r5', label: 'Gel énergétique' },
            { id: 'r6', label: 'Réchaud à gaz' },
          ],
        },
        {
          id: 'q4',
          kind: 'multi',
          prompt: 'M. Petit vérifie que vous avez compris. Cochez toutes les affirmations justes (il peut y en avoir plusieurs).',
          options: [
            { id: 'a', label: 'Un t-shirt de sport est un bien durable et banal.' },
            { id: 'b', label: 'Un bien durable est forcément un bien anomal.' },
            { id: 'c', label: 'Une bouteille de champagne achetée pour un mariage est un bien non durable et anomal.' },
            { id: 'd', label: 'Des piles rechargeables sont un bien non durable.' },
          ],
        },
        {
          id: 'q2c',
          kind: 'number',
          prompt:
            'Un client utilise 4 piles par mois. Il achète des lots de 4 piles jetables à 4,90 €. Combien dépense-t-il en un an ? (M. Petit veut ensuite lui présenter les piles rechargeables.)',
          unit: '€',
        },
      ],
    },
    /* ------------------------------------------------ 3 · taux d'évolution */
    {
      id: 'c3',
      title: 'Calculer les taux d’évolution · Cap Nature',
      intro:
        'Cap Nature est un magasin de sport et de loisirs. Mme Leroy, la responsable, prépare son bilan annuel et vous transmet quelques chiffres. Arrondissez vos taux au dixième si besoin.',
      docs: [
        {
          title: 'Cap Nature · Ventes en unités',
          table: {
            headers: ['Produit', 'Année N−1', 'Année N'],
            rows: [
              ['Vélos de ville', '240', '300'],
              ['Rollers', '150', '120'],
            ],
          },
        },
      ],
      items: [
        { id: 'q5', kind: 'number', prompt: 'Calculez le taux d’évolution des ventes de vélos de ville entre N−1 et N.', unit: '%', hint: SIGNE },
        { id: 'q6', kind: 'number', prompt: 'Calculez le taux d’évolution des ventes de rollers entre N−1 et N.', unit: '%', hint: SIGNE },
        {
          id: 'q6b',
          kind: 'choice',
          prompt: 'Les ventes de casques de ski passent de 50 à 40 unités. Quel calcul donne le bon taux d’évolution ?',
          options: [
            { id: 'a', label: '(40 − 50) ÷ 50 × 100' },
            { id: 'b', label: '(50 − 40) ÷ 50 × 100' },
            { id: 'c', label: '(40 − 50) ÷ 40 × 100' },
            { id: 'd', label: '(50 − 40) ÷ 40 × 100' },
          ],
        },
        {
          id: 'q7',
          kind: 'number',
          prompt:
            'Le chiffre d’affaires du rayon randonnée est de 52 000 € en N. Mme Leroy fixe un objectif de + 5 % pour N+1. Quel chiffre d’affaires faut-il atteindre ?',
          unit: '€',
        },
      ],
    },
    /* ------------------------------------------------ 4 · cycle de vie */
    {
      id: 'c4',
      title: 'Le cycle de vie d’un produit · Raquettes & Co',
      intro:
        'Raquettes & Co est une boutique de sports de raquette et de loisirs. Avant la nouvelle saison, M. Garnier veut savoir à quels produits donner plus ou moins de place en rayon.',
      docs: [
        {
          title: 'Raquettes & Co · Ventes en unités',
          table: {
            headers: ['Produit', 'N−2', 'N−1', 'N'],
            rows: [
              ['Raquette de padel', '60', '110', '190'],
              ['Ballon de basket', '400', '405', '398'],
              ['Lecteur MP3 de sport', '90', '55', '30'],
              ['Lunettes de natation connectées (nouveauté arrivée en N)', '—', '—', '6'],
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
            { id: 'r2', label: 'Ballon de basket' },
            { id: 'r3', label: 'Lecteur MP3 de sport' },
            { id: 'r4', label: 'Lunettes de natation connectées' },
          ],
        },
        {
          id: 'q9',
          kind: 'grid',
          prompt: 'Quelle décision proposez-vous à M. Garnier pour chaque produit ?',
          columns: [
            { id: 'red', label: 'Réduire la place et déstocker' },
            { id: 'main', label: 'Maintenir la place' },
            { id: 'agr', label: 'Agrandir la place' },
            { id: 'avant', label: 'Mettre en avant pour le faire connaître' },
          ],
          rows: [
            { id: 'r1', label: 'Raquette de padel' },
            { id: 'r2', label: 'Ballon de basket' },
            { id: 'r3', label: 'Lecteur MP3 de sport' },
            { id: 'r4', label: 'Lunettes de natation connectées' },
          ],
        },
        {
          id: 'q10',
          kind: 'choice',
          prompt: 'Les ventes de raquettes de tennis augmentent encore, mais de moins en moins vite : + 30 %, puis + 12 %, puis + 3 %. Ce produit…',
          options: [
            { id: 'a', label: 'entre dans sa phase de maturité.' },
            { id: 'b', label: 'est en phase de déclin.' },
            { id: 'c', label: 'est en phase de lancement.' },
            { id: 'd', label: 'est en pleine croissance.' },
          ],
        },
      ],
    },
    /* ------------------------------------------------ 5 · assortiment */
    {
      id: 'c5',
      title: 'Caractériser l’assortiment · Glisse Spot',
      intro:
        'Glisse Spot est un magasin spécialisé dans les sports de glisse. M. Roux, le gérant, compare son assortiment à celui d’autres commerces de la ville et réfléchit à son évolution.',
      items: [
        {
          id: 'q11',
          kind: 'grid',
          prompt: 'Caractérisez l’assortiment de chaque commerce.',
          columns: [
            { id: 'ep', label: 'Étroit et profond' },
            { id: 'epp', label: 'Étroit et peu profond' },
            { id: 'lp', label: 'Large et profond' },
            { id: 'lpp', label: 'Large et peu profond' },
          ],
          rows: [
            { id: 'r1', label: 'Glisse Spot : 4 familles (surf, paddle, combinaisons, accessoires) et 90 références en moyenne par famille' },
            { id: 'r2', label: 'Supérette Le Relais : 150 familles et 5 références en moyenne par famille' },
          ],
        },
        {
          id: 'q12b',
          kind: 'number',
          prompt: 'Glisse Spot propose une combinaison de surf en 4 coloris et en 6 tailles. Combien de références cela représente-t-il ?',
          unit: 'références',
        },
        {
          id: 'q12',
          kind: 'grid',
          prompt: 'M. Roux hésite entre plusieurs décisions. Quel est l’effet de chacune sur l’assortiment ?',
          columns: [
            { id: 'pl', label: 'Plus large' },
            { id: 'ml', label: 'Moins large' },
            { id: 'pp', label: 'Plus profond' },
            { id: 'mp', label: 'Moins profond' },
          ],
          rows: [
            { id: 'r1', label: 'Créer une nouvelle famille « skateboard »' },
            { id: 'r2', label: 'Proposer une planche de paddle en 4 nouveaux coloris' },
            { id: 'r3', label: 'Supprimer la famille « accessoires »' },
            { id: 'r4', label: 'Ne plus vendre 2 des 6 marques de combinaisons' },
          ],
        },
      ],
    },
    /* ------------------------------------------------ 6 · conditionnement / emballage */
    {
      id: 'c6',
      title: 'Conditionnement et emballage · La Grange Gourmande',
      intro:
        'La Grange Gourmande est une épicerie de produits locaux. Sa réserve déborde de cartons et de films plastiques : Mme Fabre, la gérante, veut comprendre à quoi sert chaque élément qui entoure les produits.',
      items: [
        {
          id: 'q13',
          kind: 'grid',
          prompt: 'Pour chaque élément, indiquez s’il s’agit du conditionnement, d’un emballage ou du packaging.',
          columns: CEP,
          rows: [
            { id: 'r1', label: 'Le pot en verre qui contient le miel' },
            { id: 'r2', label: 'Le carton qui regroupe 12 pots de miel à la livraison' },
            { id: 'r3', label: 'L’étiquette illustrée et les couleurs du pot de miel' },
            { id: 'r4', label: 'Le film plastique autour d’un lot de 6 bouteilles de jus' },
            { id: 'r5', label: 'La bouteille en verre du jus de pomme' },
            { id: 'r6', label: 'La forme originale, en goutte d’eau, d’un flacon de sirop' },
          ],
        },
        {
          id: 'q14',
          kind: 'choice',
          prompt:
            'Mme Fabre vend aussi une gourde, glissée dans un étui en carton imprimé. Les étuis arrivent en magasin par cartons de 24. Quel est le conditionnement de la gourde ?',
          options: [
            { id: 'a', label: 'L’étui en carton imprimé' },
            { id: 'b', label: 'La gourde elle-même' },
            { id: 'c', label: 'Le carton de 24 étuis' },
            { id: 'd', label: 'Le logo imprimé sur l’étui' },
          ],
        },
        {
          id: 'b3',
          kind: 'choice',
          prompt: 'Une cliente vous montre le Point vert (deux flèches enroulées dans un cercle) sur un emballage. Que lui expliquez-vous ?',
          options: [
            { id: 'a', label: 'L’entreprise participe financièrement à la collecte des déchets ; cela ne veut pas dire que l’emballage est recyclable.' },
            { id: 'b', label: 'L’emballage est recyclable : il va dans le bac de tri.' },
            { id: 'c', label: 'L’emballage contient de la matière recyclée.' },
            { id: 'd', label: 'L’emballage doit être jeté dans une poubelle et non dans la nature.' },
          ],
        },
      ],
    },
    /* ------------------------------------------------ 7 · marques */
    {
      id: 'c7',
      title: 'Identifier les marques · Hypermarché MarchéPlus',
      intro:
        'Vous êtes en PFMP à l’hypermarché MarchéPlus, au rayon épicerie. M. Benali, le chef de rayon, vous demande d’observer les marques vendues et de conseiller les clients.',
      items: [
        {
          id: 'q15',
          kind: 'grid',
          prompt: 'Identifiez le type de chaque marque.',
          columns: MARQUES,
          rows: [
            { id: 'r1', label: 'Café Maestro : fabricant de café, vendu dans de nombreuses enseignes' },
            { id: 'r2', label: 'MarchéPlus : produits qui portent le nom de l’enseigne' },
            { id: 'r3', label: 'Prix Malin : emballage blanc très simple, produits les moins chers du rayon, vendus seulement chez MarchéPlus' },
            { id: 'r4', label: 'Terre d’Origine : produits du terroir haut de gamme, vendus seulement chez MarchéPlus' },
            { id: 'r5', label: 'Velika : cosmétiques vendus uniquement chez MarchéPlus, sans le nom de l’enseigne' },
          ],
        },
        {
          id: 'q16',
          kind: 'number',
          prompt:
            'Le paquet de café Café Maestro coûte 3,60 €. Celui de la marque MarchéPlus coûte 2,70 €. Calculez l’écart de prix de la MDD par rapport à la marque nationale.',
          unit: '%',
          hint: SIGNE,
        },
        {
          id: 'q17',
          kind: 'text',
          prompt:
            'Un client hésite entre le café Maestro (3,60 €) et le café MarchéPlus (2,70 €). Rédigez en deux ou trois phrases l’argument que vous lui donnez pour lui conseiller le café MarchéPlus.',
          lines: 4,
        },
      ],
    },
    /* ================================================ Étude de cas finale (supplément) */
    {
      id: 'k1',
      title: 'Étude de cas finale · Altitude 23 · Les produits',
      intro: ALTITUDE_CONTEXTE,
      docs: [ALTITUDE_VENTES],
      items: [
        {
          id: 'f1',
          kind: 'grid',
          prompt: 'Mme Rivière veut ranger ses produits. Classez chacun selon les deux critères à la fois.',
          columns: [
            { id: 'BD', label: 'Banal et durable' },
            { id: 'BN', label: 'Banal et non durable' },
            { id: 'AD', label: 'Anomal et durable' },
            { id: 'AN', label: 'Anomal et non durable' },
          ],
          rows: [
            { id: 'r1', label: 'Chaussures de trail Trailix Speed – 139 €' },
            { id: 'r2', label: 'Gel énergétique – 2,50 €' },
            { id: 'r3', label: 'Tente familiale 6 places – 399 €' },
            { id: 'r4', label: 'Paire de chaussettes de randonnée – 12 €' },
          ],
        },
        { id: 'f2', kind: 'number', prompt: 'Calculez le taux d’évolution des ventes de chaussures de trail entre N−1 et N.', unit: '%', hint: SIGNE },
        {
          id: 'f3',
          kind: 'grid',
          prompt: 'Situez chaque produit dans son cycle de vie.',
          columns: PHASES,
          rows: [
            { id: 'r1', label: 'Chaussures de trail Trailix Speed' },
            { id: 'r2', label: 'Tente familiale 6 places' },
            { id: 'r3', label: 'Cartouche de gaz' },
            { id: 'r4', label: 'Gourde filtrante Altitude' },
          ],
        },
        {
          id: 'f4',
          kind: 'number',
          prompt:
            'Les ventes de gels ont augmenté de 20 % entre N−2 et N−1, puis de 20 % entre N−1 et N. Quel est le taux d’évolution global entre N−2 et N ?',
          unit: '%',
          hint: 'Attention : on n’additionne pas les taux.',
        },
      ],
    },
    {
      id: 'k2',
      title: 'Étude de cas finale · Altitude 23 · L’assortiment',
      intro: ALTITUDE_CONTEXTE,
      docs: [
        {
          title: 'Altitude 23 · Assortiment',
          text: [
            'Altitude 23 propose 6 familles (chaussures, textile, sacs, camping, nutrition, accessoires) pour 660 références. Le rayon sport de l’hypermarché voisin propose 30 familles et 15 références en moyenne par famille.',
            'Mme Rivière hésite : option A, créer une famille « pêche » de 40 références ; option B, ajouter 60 références à son offre trail (chaussures et nutrition).',
          ],
        },
        ALTITUDE_VENTES,
      ],
      items: [
        {
          id: 'f5',
          kind: 'choice',
          prompt: 'Comment caractérisez-vous l’assortiment d’Altitude 23 ?',
          options: [
            { id: 'a', label: 'Étroit et profond : peu de familles, 110 références en moyenne dans chacune.' },
            { id: 'b', label: 'Large et profond : 660 références, c’est beaucoup.' },
            { id: 'c', label: 'Étroit et peu profond : seulement 6 familles.' },
            { id: 'd', label: 'Large et peu profond, comme l’hypermarché.' },
          ],
        },
        {
          id: 'f6',
          kind: 'choice',
          prompt: 'Quelle option conseillez-vous à Mme Rivière ?',
          options: [
            { id: 'a', label: 'L’option B : elle renforce la spécialité du magasin sur le trail, dont les ventes sont en croissance.' },
            { id: 'b', label: 'L’option A : un assortiment plus large attire toujours plus de clients.' },
            { id: 'c', label: 'L’option A : la pêche est en croissance chez Altitude 23.' },
            { id: 'd', label: 'Aucune : un magasin spécialisé ne doit jamais faire évoluer son assortiment.' },
          ],
        },
      ],
    },
    {
      id: 'k3',
      title: 'Étude de cas finale · Altitude 23 · La gourde Altitude',
      intro: ALTITUDE_CONTEXTE,
      docs: [
        {
          title: 'Fiche produit · Gourde filtrante Altitude',
          text: [
            'La gourde est glissée dans un étui en carton recyclé imprimé : logo « Altitude » (un sommet vert), photo d’une randonneuse au bord d’un lac, mention « Buvez partout, sans bouteille jetable ».',
            'Les étuis arrivent en magasin par cartons de 24, sur une palette filmée.',
          ],
        },
        {
          title: 'Rayon gourdes · Marques présentes',
          table: {
            headers: ['Marque', 'Informations', 'Prix'],
            rows: [
              ['Nordvik', 'Fabricant de matériel outdoor, vendu dans les magasins de sport de toute l’Europe · gourde filtrante', '49 €'],
              ['Altitude', 'Nouvelle marque créée par le magasin Altitude 23, vendue uniquement chez lui · gourde filtrante', '39 €'],
              ['Base Camp', 'Marque d’entrée de gamme du groupement d’achat du magasin, vendue seulement dans ses magasins · gourde simple', '9,90 €'],
            ],
          },
        },
      ],
      items: [
        {
          id: 'f7',
          kind: 'grid',
          prompt: 'Pour chaque élément, indiquez s’il s’agit du conditionnement, d’un emballage ou du packaging.',
          columns: CEP,
          rows: [
            { id: 'r1', label: 'L’étui en carton recyclé' },
            { id: 'r2', label: 'Le carton de 24 étuis' },
            { id: 'r3', label: 'La palette filmée' },
            { id: 'r4', label: 'Le logo, la photo et la mention imprimés sur l’étui' },
          ],
        },
        {
          id: 'f8',
          kind: 'grid',
          prompt: 'Identifiez le type de chaque marque.',
          columns: MARQUES,
          rows: [
            { id: 'r1', label: 'Nordvik' },
            { id: 'r2', label: 'Altitude' },
            { id: 'r3', label: 'Base Camp' },
          ],
        },
        { id: 'f9', kind: 'number', prompt: 'Calculez l’écart de prix de la gourde Altitude par rapport à la gourde Nordvik.', unit: '%', hint: SIGNE },
        {
          id: 'f10',
          kind: 'text',
          prompt:
            'Un client hésite entre la gourde Nordvik et la gourde Altitude. Rédigez en deux ou trois phrases l’argument que vous lui donnez pour lui conseiller la gourde Altitude.',
          lines: 4,
        },
      ],
    },
    {
      id: 'k4',
      title: 'Étude de cas finale · Altitude 23 · Compte rendu',
      intro: ALTITUDE_CONTEXTE,
      docs: [ALTITUDE_VENTES],
      items: [
        {
          id: 'f11',
          kind: 'text',
          prompt:
            'Rédigez un court message (4 à 5 lignes) à Mme Rivière : situez les chaussures de trail et la tente familiale dans leur cycle de vie, chiffres à l’appui, et proposez une décision pour chacune.',
          lines: 6,
        },
      ],
    },
  ],
};
