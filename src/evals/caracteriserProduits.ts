import type { EvalDefinition } from './types';

const BA = [
  { id: 'B', label: 'Banal' },
  { id: 'A', label: 'Anomal' },
];
const DND = [
  { id: 'D', label: 'Durable' },
  { id: 'ND', label: 'Non durable' },
];

export const CARACTERISER_LES_PRODUITS: EvalDefinition = {
  id: 'caracteriser-les-produits',
  slug: 'caracteriser-les-produits',
  title: 'Caractériser les produits',
  subtitle: 'Devoir en ligne · Bac Pro MCV',
  durationMinutes: 45,
  orderBlocks: [6, 4],
  intro: [
    'Vous effectuez votre PFMP chez Cap Nature, un magasin de sport et de loisirs. Votre tutrice, Mme Leroy, vous confie plusieurs missions.',
    'Lisez bien chaque question. Les questions s’affichent une par une ; vous pouvez revenir sur une question avec les numéros en haut de l’écran. Vos réponses sont enregistrées automatiquement.',
    'La calculatrice est disponible en bas à droite de l’écran. Quand vous avez fini, cliquez sur « Terminer le devoir ».',
  ],
  parts: [
    {
      id: 'p1',
      title: 'Les produits du rayon',
      intro: 'Mme Leroy veut réorganiser le magasin selon la façon dont les clients achètent les produits.',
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
          id: 'q2',
          kind: 'grid',
          prompt: 'Pour chaque produit, indiquez s’il s’agit d’un bien durable ou d’un bien non durable.',
          columns: DND,
          rows: [
            { id: 'r1', label: 'Cartouche de gaz de camping' },
            { id: 'r2', label: 'Tente 4 places' },
            { id: 'r3', label: 'Tube de crème solaire' },
            { id: 'r4', label: 'Raquette de tennis' },
            { id: 'r5', label: 'Gel énergétique' },
            { id: 'r6', label: 'Casque de vélo' },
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
          id: 'q4',
          kind: 'multi',
          prompt: 'Cochez toutes les affirmations justes (il peut y en avoir plusieurs).',
          options: [
            { id: 'a', label: 'Un t-shirt de sport est un bien durable et banal.' },
            { id: 'b', label: 'Un bien durable est forcément un bien anomal.' },
            { id: 'c', label: 'Une bouteille de champagne achetée pour un mariage est un bien non durable et anomal.' },
            { id: 'd', label: 'Des piles rechargeables sont un bien non durable.' },
          ],
        },
      ],
    },
    {
      id: 'p2',
      title: 'L’évolution des ventes',
      intro: 'Mme Leroy vous transmet quelques chiffres. Arrondissez vos taux au dixième si besoin.',
      docs: [
        {
          title: 'Ventes du magasin',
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
        { id: 'q5', kind: 'number', prompt: 'Calculez le taux d’évolution des ventes de vélos de ville entre N−1 et N.', unit: '%', hint: 'Écrivez le signe : par exemple + 12,5 ou − 8.' },
        { id: 'q6', kind: 'number', prompt: 'Calculez le taux d’évolution des ventes de rollers entre N−1 et N.', unit: '%', hint: 'Écrivez le signe : par exemple + 12,5 ou − 8.' },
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
          prompt: 'Le chiffre d’affaires du rayon randonnée est de 52 000 € en N. Mme Leroy fixe un objectif de + 5 % pour N+1. Quel chiffre d’affaires faut-il atteindre ?',
          unit: '€',
        },
      ],
    },
    {
      id: 'p3',
      title: 'Le cycle de vie des produits',
      intro: 'Avant la nouvelle saison, Mme Leroy veut savoir à quels produits donner plus ou moins de place.',
      docs: [
        {
          title: 'Ventes en unités',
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
          columns: [
            { id: 'lan', label: 'Lancement' },
            { id: 'cro', label: 'Croissance' },
            { id: 'mat', label: 'Maturité' },
            { id: 'dec', label: 'Déclin' },
          ],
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
          prompt: 'Quelle décision proposez-vous pour chaque produit ?',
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
          prompt: 'Les ventes d’un autre produit augmentent encore, mais de moins en moins vite : + 30 %, puis + 12 %, puis + 3 %. Ce produit…',
          options: [
            { id: 'a', label: 'entre dans sa phase de maturité.' },
            { id: 'b', label: 'est en phase de déclin.' },
            { id: 'c', label: 'est en phase de lancement.' },
            { id: 'd', label: 'est en pleine croissance.' },
          ],
        },
      ],
    },
    {
      id: 'p4',
      title: 'L’assortiment',
      intro: 'Mme Leroy compare l’assortiment de plusieurs commerces de la ville.',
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
          id: 'q12',
          kind: 'grid',
          prompt: 'Chez Cap Nature, quel est l’effet de chaque décision sur l’assortiment (sa largeur ou sa profondeur) ?',
          columns: [
            { id: 'pl', label: 'Plus large' },
            { id: 'ml', label: 'Moins large' },
            { id: 'pp', label: 'Plus profond' },
            { id: 'mp', label: 'Moins profond' },
          ],
          rows: [
            { id: 'r1', label: 'Créer une nouvelle famille « escalade »' },
            { id: 'r2', label: 'Proposer une chaussure de trail en 4 nouveaux coloris' },
            { id: 'r3', label: 'Supprimer la famille « nutrition sportive »' },
            { id: 'r4', label: 'Ne plus vendre 2 des 6 marques de raquettes de tennis' },
          ],
        },
        { id: 'q12b', kind: 'number', prompt: 'Chez Cap Nature, un t-shirt technique est proposé en 4 coloris et en 6 tailles. Combien de références cela représente-t-il ?', unit: 'références' },
      ],
    },
    {
      id: 'p5',
      title: 'Conditionnement, emballage et packaging',
      intro: 'La réserve déborde : Mme Leroy veut savoir à quoi servent les différents éléments qui entourent les produits.',
      items: [
        {
          id: 'q13',
          kind: 'grid',
          prompt: 'Pour chaque élément, indiquez s’il s’agit du conditionnement, d’un emballage ou du packaging.',
          columns: [
            { id: 'C', label: 'Conditionnement' },
            { id: 'E', label: 'Emballage' },
            { id: 'P', label: 'Packaging' },
          ],
          rows: [
            { id: 'r1', label: 'Le tube qui contient 4 balles de tennis' },
            { id: 'r2', label: 'Le carton qui regroupe 24 tubes de balles' },
            { id: 'r3', label: 'Les couleurs et le logo imprimés sur le tube' },
            { id: 'r4', label: 'Le film plastique autour d’un pack de 6 bouteilles d’eau' },
            { id: 'r5', label: 'Le flacon de crème solaire' },
            { id: 'r6', label: 'La forme originale, en goutte d’eau, du flacon' },
          ],
        },
        {
          id: 'q14',
          kind: 'choice',
          prompt:
            'Une gourde est vendue glissée dans un étui en carton imprimé. Les étuis arrivent en magasin par cartons de 24. Quel est le conditionnement de la gourde ?',
          options: [
            { id: 'a', label: 'L’étui en carton imprimé' },
            { id: 'b', label: 'La gourde elle-même' },
            { id: 'c', label: 'Le carton de 24 étuis' },
            { id: 'd', label: 'Le logo imprimé sur l’étui' },
          ],
        },
      ],
    },
    {
      id: 'p6',
      title: 'Les marques',
      intro: 'Cap Nature se trouve dans la galerie de l’hypermarché MarchéPlus. Mme Leroy vous demande d’observer les marques vendues par l’hypermarché.',
      items: [
        {
          id: 'q15',
          kind: 'grid',
          prompt: 'Identifiez le type de chaque marque.',
          columns: [
            { id: 'mn', label: 'Marque nationale' },
            { id: 'ens', label: 'MDD enseigne' },
            { id: 'propre', label: 'MDD propre' },
            { id: 'pp', label: 'MDD premier prix' },
            { id: 'prem', label: 'MDD premium / thématique' },
          ],
          rows: [
            { id: 'r1', label: 'Nordvik : fabricant de matériel outdoor, vendu dans de nombreuses enseignes' },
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
            'Le paquet de café de la marque nationale Café Maestro coûte 3,60 €. Celui de la marque MarchéPlus coûte 2,70 €. Calculez l’écart de prix de la MDD par rapport à la marque nationale.',
          unit: '%',
          hint: 'Écrivez le signe : par exemple + 12,5 ou − 8.',
        },
        {
          id: 'q17',
          kind: 'text',
          prompt:
            'Un client hésite entre le café Maestro (marque nationale, 3,60 €) et le café MarchéPlus (MDD, 2,70 €). Rédigez en deux ou trois phrases l’argument que vous lui donnez pour lui conseiller le café MarchéPlus.',
          lines: 4,
        },
      ],
    },
    {
      id: 'p7',
      title: 'Situation : la boutique Altitude',
      intro: 'Mme Leroy vous envoie quelques jours dans Altitude, la boutique de randonnée du même propriétaire.',
      docs: [
        {
          title: 'Ventes de tentes familiales chez Altitude',
          table: { headers: ['N−2', 'N−1', 'N'], rows: [['80', '60', '42']] },
        },
      ],
      items: [
        {
          id: 'b1',
          kind: 'choice',
          prompt: 'Les ventes de gourdes sont passées de 80 à 92 unités. Un stagiaire calcule : (80 − 92) ÷ 80 × 100 = − 15 %. Quelle est son erreur ?',
          options: [
            { id: 'a', label: 'Il a inversé la soustraction : il fallait calculer (92 − 80).' },
            { id: 'b', label: 'Il aurait dû diviser par 100.' },
            { id: 'c', label: 'Il aurait dû multiplier par 80.' },
            { id: 'd', label: 'Il n’y a aucune erreur.' },
          ],
        },
        {
          id: 'b3',
          kind: 'choice',
          prompt: 'Un client vous montre le Point vert (deux flèches enroulées dans un cercle) sur un emballage. Que signifie ce symbole ?',
          options: [
            { id: 'a', label: 'L’entreprise participe financièrement à la collecte des déchets ; cela ne veut pas dire que l’emballage est recyclable.' },
            { id: 'b', label: 'L’emballage est recyclable : il va dans le bac de tri.' },
            { id: 'c', label: 'L’emballage contient de la matière recyclée.' },
            { id: 'd', label: 'L’emballage doit être jeté dans une poubelle et non dans la nature.' },
          ],
        },
        {
          id: 'b4',
          kind: 'text',
          prompt: 'Observez les ventes de tentes familiales. Dans quelle phase du cycle de vie se trouvent-elles ? Proposez deux actions concrètes pour la boutique.',
          lines: 4,
        },
      ],
    },
    {
      id: 'p8',
      title: 'Calculs et mise en valeur',
      intro: 'Dernières missions avant la réunion de fin de semaine.',
      items: [
        {
          id: 'b5',
          kind: 'number',
          prompt: 'Le prix d’une paire de chaussures augmente de 20 % en mars, puis baisse de 10 % en juillet. Quel est le taux d’évolution global du prix ?',
          unit: '%',
          hint: 'Attention : on n’additionne pas les taux.',
        },
        {
          id: 'b6',
          kind: 'number',
          prompt: 'Les ventes de casques ont baissé de 20 %. De quel pourcentage doivent-elles augmenter pour revenir à leur niveau de départ ?',
          unit: '%',
        },
        {
          id: 'b7',
          kind: 'text',
          prompt:
            'Altitude lance sa propre gourde, vendue dans un étui en carton. La boutique veut une image « nature et écologique ». Proposez deux éléments de packaging pour l’étui et justifiez-les.',
          lines: 4,
        },
        {
          id: 'b8',
          kind: 'text',
          prompt:
            'Rédigez un court message (3 à 4 lignes) à Mme Leroy sur les trottinettes (+ 35 % en N) et les skateboards (− 18 % en N, après − 12 % en N−1) de Cap Nature : situez chaque produit dans son cycle de vie et proposez une décision.',
          lines: 5,
        },
      ],
    },
    {
      id: 'p9',
      title: 'Le rayon randonnée',
      intro: 'Mme Leroy vous confie l’analyse complète du rayon randonnée.',
      items: [
        {
          id: 'b9',
          kind: 'grid',
          prompt: 'Classez chaque produit selon les deux critères à la fois.',
          columns: [
            { id: 'BD', label: 'Banal et durable' },
            { id: 'BN', label: 'Banal et non durable' },
            { id: 'AD', label: 'Anomal et durable' },
            { id: 'AN', label: 'Anomal et non durable' },
          ],
          rows: [
            { id: 'r1', label: 'Sac de couchage grand froid – 229 €' },
            { id: 'r2', label: 'Repas lyophilisé – 8,90 €' },
            { id: 'r3', label: 'Feu d’artifice commandé pour un mariage – 650 €' },
            { id: 'r4', label: 'Paire de chaussettes de randonnée – 12 €' },
          ],
        },
        {
          id: 'b10',
          kind: 'number',
          prompt: 'Le chiffre d’affaires du rayon randonnée est passé de 48 000 € en N−1 à 44 400 € en N. Calculez le taux d’évolution.',
          unit: '%',
          hint: 'Écrivez le signe : par exemple + 12,5 ou − 8.',
        },
        {
          id: 'b11',
          kind: 'number',
          prompt: 'Après une hausse de 20 %, le rayon vend 360 gourdes par mois. Combien en vendait-il avant la hausse ?',
          unit: 'gourdes',
        },
        {
          id: 'b12',
          kind: 'choice',
          prompt: 'Une nouvelle lampe frontale se vend à 5 unités le premier mois, 7 le deuxième, 9 le troisième. Quelle décision est la plus adaptée ?',
          options: [
            { id: 'a', label: 'La mettre en avant (PLV, démonstration) pour la faire connaître.' },
            { id: 'b', label: 'La retirer du rayon : elle se vend trop peu.' },
            { id: 'c', label: 'Lui donner tout de suite la moitié du rayon.' },
            { id: 'd', label: 'La solder à − 50 % pour écouler le stock.' },
          ],
        },
        {
          id: 'b13',
          kind: 'choice',
          prompt: 'Cap Nature veut devenir LE spécialiste de la randonnée de la région. Quel assortiment doit-il viser pour ce rayon ?',
          options: [
            { id: 'a', label: 'Étroit et profond : peu de familles, mais un très grand choix dans chacune.' },
            { id: 'b', label: 'Large et peu profond : beaucoup de familles, peu de choix dans chacune.' },
            { id: 'c', label: 'Étroit et peu profond : peu de familles et peu de choix.' },
            { id: 'd', label: 'Large et profond : tous les sports, avec un grand choix partout.' },
          ],
        },
        {
          id: 'b16',
          kind: 'number',
          prompt: 'Le rayon randonnée compte 6 familles et 540 références. Combien de références compte-t-il en moyenne par famille ?',
          unit: 'références',
        },
      ],
    },
    {
      id: 'p10',
      title: 'Dernières vérifications',
      intro: 'Avant la réunion, Mme Leroy vérifie que vous maîtrisez bien le vocabulaire et les calculs.',
      items: [
        {
          id: 'b14',
          kind: 'multi',
          prompt: 'Cochez tous les avantages des MDD pour l’enseigne (il peut y en avoir plusieurs).',
          options: [
            { id: 'a', label: 'Une marge souvent plus élevée que sur les marques nationales.' },
            { id: 'b', label: 'Fidéliser les clients : le produit ne se trouve que chez elle.' },
            { id: 'c', label: 'Elle n’a besoin d’aucun fabricant pour les produire.' },
            { id: 'd', label: 'Elles sont toujours plus chères que les marques nationales.' },
          ],
        },
        {
          id: 'b15',
          kind: 'grid',
          prompt: 'Que signifie chaque symbole trouvé sur un emballage ?',
          columns: [
            { id: 'rec', label: 'Recyclable' },
            { id: 'pct', label: 'Contient de la matière recyclée' },
            { id: 'tri', label: 'Indique où trier' },
            { id: 'nat', label: 'Ne pas jeter dans la nature' },
          ],
          rows: [
            { id: 'r1', label: 'Trois flèches formant un triangle' },
            { id: 'r2', label: 'Trois flèches formant un triangle, avec « 30 % » au centre' },
            { id: 'r3', label: 'Une silhouette entourée de flèches, avec un bandeau de consignes' },
            { id: 'r4', label: 'Un personnage qui jette un déchet dans une poubelle' },
          ],
        },
        {
          id: 'b17',
          kind: 'number',
          prompt: 'Les ventes augmentent de 10 % en N−1, puis encore de 10 % en N. Quel est le taux d’évolution global sur les deux années ?',
          unit: '%',
          hint: 'Attention : on n’additionne pas les taux.',
        },
        {
          id: 'b18',
          kind: 'text',
          prompt:
            'Un client hésite à acheter une tente à 189 €. Rédigez deux ou trois phrases pour le rassurer, avec au moins deux arguments ou services différents.',
          lines: 4,
        },
      ],
    },
  ],
};
