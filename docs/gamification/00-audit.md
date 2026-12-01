# Gamification de Rayon · Phase 0 · Audit de l'existant

Audit réalisé le 1er décembre 2026 sur le dépôt `nieram23/rayon`.

## 1. Version en production

| Élément | Valeur |
|---|---|
| Site | https://rayon-iota.vercel.app |
| Branche publiée | `main` (chaque envoi republie automatiquement) |
| Dernier commit de `main` | `e532561`, « Espace enseignant : vrais élèves et vrais résultats, sans données fictives », poussé le 5 novembre 2026 à 18 h 49 |
| Étiquette de sauvegarde | `prod-2026-11-05` posée sur `e532561` |
| Tests | 111 tests verts, typage TypeScript sans erreur |

À confirmer par Marien dans Vercel (Deployments, filtre Production) : le déploiement « Current » doit porter le commit `e532561`. Je n'ai pas accès au tableau de bord Vercel.

## 2. Architecture

- **Application** : React 18, Vite 5, Tailwind 4 et TypeScript, sous forme d'une application d'une seule page avec routage par `#`. Aucune page n'est rendue côté serveur.
- **Serveur** : une seule fonction Vercel, `api/admin.ts`, exécutée à Paris. Elle crée les comptes, change les mots de passe, renomme et supprime. Elle seule détient la clé de service Supabase.
- **Base** : Supabase (offre gratuite, Paris), créée par l'intégration Vercel, avec deux tables :
  - `profiles` : un profil par compte (identifiant, nom, classe, rôle, création, dernière connexion).
  - `user_data` : une ligne par clé et par élève, en JSON (`answers.d01` … `answers.d13`, `answers.s1`, `mastery`, `teacher.productions`, `profile`…).
- **Règles d'accès (RLS)** : un élève lit et écrit uniquement ses données. L'administrateur lit tout.
- **Synchronisation** : l'application écrit dans le navigateur, puis envoie au serveur en moins d'une seconde. Les envois en attente sont conservés hors ligne.
- **Correction** : les activités fermées sont vérifiées dans le navigateur. Les productions ouvertes sont validées par l'enseignant.
- **Messages sortants** : aucun courriel ni aucune notification n'est envoyé (comptes sans adresse réelle).

## 3. Contenus disponibles (base de calcul de la gamification)

| Unité | Missions | Applications | Activités | dont ouvertes | Résultats attendus |
|---|---:|---:|---:|---:|---:|
| Dossiers 1 à 13 | 60 | 39 | 384 | 27 | 22 |
| Scénario 1 | 6 | 0 | 19 | 1 | 3 |
| Scénario 2 | à venir | | | | 3 |
| **Total disponible** | **66** | **39** | **403** | **28** | **25** |

Il n'existe pas de « quiz » distincts : chaque activité (annexe) est un exercice vérifiable ou une production ouverte. La correspondance avec le cahier des charges :

| Notion du cahier des charges | Équivalent dans Rayon |
|---|---|
| Activité courte | Activité (annexe) terminée |
| Quiz | Activité fermée vérifiée automatiquement |
| Mission professionnelle | Étape « mission » ou « application » dont toutes les activités sont faites |
| Scénario complet | Dossier ou scénario terminé à 100 % |
| Compétence maîtrisée | Résultat attendu validé niveau 3 ou 4 par l'enseignant (`mastery`, origine « enseignant ») |
| Erreur corrigée | Activité réussie entièrement après au moins une vérification incomplète |

**Conséquence sur les niveaux.** Avec le barème proposé, faire tout le contenu actuel rapporte environ 13 000 XP, corrections comprises. La grille d'exemple (niveau 50 à 25 000 XP) serait inatteignable. La courbe sera recalibrée en phase 1 sur ce volume réel, avec une marge pour les contenus futurs.

## 4. Données historiques : ce qui est fiable pour la reprise d'ancienneté

| Donnée | Disponible | Fiable pour la reprise |
|---|---|---|
| Activité terminée | Oui : `attempts > 0`, ou `submitted` pour les productions | Oui |
| Mission, dossier terminé | Oui, calculable depuis les activités | Oui |
| Score de la dernière vérification | Oui : `correct/total` | Oui, dernière tentative seulement |
| Nombre de tentatives, aides utilisées | Oui | Oui |
| Erreur corrigée | Partiellement : plusieurs tentatives puis score complet | Probable : sera signalée comme telle dans la simulation |
| Compétence validée par l'enseignant | Oui, avec date | Oui |
| Production corrigée | Oui (`teacher.productions`) | Oui |
| **Jours travaillés** | **Non** : seule la date de la dernière modification de chaque activité est conservée | **Non** |
| Historique des tentatives | Non | Non |

**Décision proposée.** Les XP, niveaux et badges de volume sont reconstitués. Les séries de régularité et leurs records ne le sont pas : l'historique jour par jour n'existe pas, et l'inventer est exclu. Le calendrier démarre le jour de la mise en ligne de la gamification. Les dates connues peuvent être affichées à part, avec la mention « jours d'activité connus (incomplet) ».

## 5. Points d'attention relevés

1. **Le dépôt GitHub est public**, alors que la procédure prévoyait un dépôt privé. Il ne contient ni mot de passe ni donnée d'élève, mais il expose tout le code et les contenus pédagogiques. Recommandation : le repasser en privé (Settings, Danger Zone, Change visibility). Le déploiement Vercel n'est pas affecté.
2. **Danger principal pour la préproduction.** L'intégration Supabase de Vercel crée par défaut les mêmes variables pour tous les environnements. Une branche envoyée sur GitHub produirait donc un site de prévisualisation relié à la base des élèves. Une connexion de test y écrirait dans la vraie base. C'est pourquoi la branche n'est pas encore envoyée (voir `01-preproduction.md`).
3. **Installation automatique du schéma.** La page `#/installation` pouvait exécuter le schéma sur la base désignée par `POSTGRES_URL`. Corrigé sur la branche : cette installation ne se fait plus qu'en production.
4. **Calcul côté navigateur.** Les réponses sont vérifiées dans le navigateur et le JSON est écrit par l'élève. Les XP seront calculés par la base, à partir de ces réponses, dans des tables que l'élève ne peut pas modifier. Un élève très technique pourrait toutefois falsifier ses propres réponses. Le risque est jugé acceptable parce que les XP restent strictement séparés des notes et que les niveaux de maîtrise restent validés par l'enseignant.
5. **Mise en pause Supabase** après 7 jours sans activité. La préproduction s'endormira entre deux sessions de test : il suffit de la réactiver depuis supabase.com.

## 6. Garde-fous ajoutés sur la branche `feature/gamification`

- **Marqueur d'environnement** : la table `rayon_environment` et la fonction `rayon_environment_label()` (migration additive et idempotente). La base de préproduction porte l'étiquette `staging`.
- **Navigateur** : hors déploiement de production, le site vérifie ce marqueur avant de charger l'application. Sans étiquette `staging`, il affiche « Préproduction bloquée ». Aucune connexion ni aucune écriture n'a lieu, même si les variables Vercel sont mal réglées. C'est vérifié dans un vrai navigateur : la seule requête envoyée est la lecture du marqueur.
- **Serveur** : `api/admin.ts` refuse toute action hors production sans marqueur `staging`, avec un code 503.
- **Indexation** : hors production, la page porte `meta robots noindex` et l'en-tête `X-Robots-Tag: noindex`.
- **Bandeau** « PRÉPRODUCTION » et titre d'onglet `[PRÉPROD]`.
- **Production** : comportement strictement inchangé, aucun appel supplémentaire. Testé.
- 14 tests ajoutés, 125 au total, tous verts.
