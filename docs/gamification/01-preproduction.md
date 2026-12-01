# Gamification de Rayon · Phase 0 · Sauvegarde et préproduction

Ces étapes se font avec tes comptes : Vercel, Supabase, GitHub et ton Mac. Compte environ 45 minutes. **Aucune ne modifie le site des élèves.** L'ordre compte : la branche n'est envoyée sur GitHub qu'à la fin, à l'étape 7.

## Étape 1 · Confirmer la version en production (2 min)

Vercel, projet `rayon`, onglet **Deployments**, filtre **Production**. Le déploiement marqué « Current » doit indiquer le commit `e532561`, « Espace enseignant : vrais élèves et vrais résultats… ». Si un autre commit apparaît, signale-le-moi avant d'aller plus loin.

## Étape 2 · Repasser le dépôt en privé (1 min, recommandé)

GitHub, `nieram23/rayon`, **Settings**, puis en bas **Danger Zone**, **Change visibility** et **Private**. Vercel continue de fonctionner normalement.

## Étape 3 · Sauvegarder la production (10 min)

1. Une seule fois, installe le client PostgreSQL dans le Terminal : `brew install postgresql@17`.
2. Place le script `sauvegarder-production.sh` que je t'ai envoyé dans un dossier de ton choix. Dans le Terminal, va dans ce dossier (`cd`), puis lance `bash sauvegarder-production.sh`.
3. Quand le script le demande, colle l'adresse `POSTGRES_URL_NON_POOLING` de l'environnement **Production**. Tu la trouves dans Vercel : Settings, Environment Variables, bouton pour afficher la valeur. Elle est masquée à la saisie et n'est enregistrée nulle part.
4. Le script ne fait que lire. Il compte les comptes, profils et données dans la base, fait la sauvegarde, puis vérifie qu'elle contient bien le même nombre de lignes. Il doit se terminer par **« Sauvegarde vérifiée »**.
5. Copie le dossier `sauvegardes/prod-…` sur un disque externe. Il contient des données d’élèves : ne le mets jamais dans GitHub.

Le code est déjà sauvegardé : l'étiquette Git `prod-2026-11-05` et le fichier `rayon-prod-2026-11-05.bundle` que je t'ai envoyé, qui contient tout l'historique Git.

## Étape 4 · Créer la base de préproduction (10 min)

1. Vercel, onglet **Storage**, **Create Database**, **Supabase**. Nom : `rayon-staging`, région Paris, offre **Free**.
2. Au moment de la relier au projet `rayon`, coche **uniquement Preview** (et Development si proposé). **Ne coche pas Production.**
3. Ouvre ensuite la base actuelle des élèves dans Storage. Dans ses réglages de connexion au projet, décoche **Preview** et **Development** : elle ne doit plus servir qu'à **Production**.
4. Vérifie dans Settings, Environment Variables : chaque variable `SUPABASE_…`, `NEXT_PUBLIC_SUPABASE_…` et `POSTGRES_…` doit avoir une valeur pour Production (base élèves) et une autre pour Preview (`rayon-staging`).

*Si l'interface ne permet pas de choisir les environnements* : crée `rayon-staging` directement sur supabase.com (Paris, Free). Ajoute ensuite dans Vercel, **pour Preview seulement**, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` et `SUPABASE_SERVICE_ROLE_KEY` de ce projet. Le site et le serveur lisent ces trois variables en priorité.

## Étape 5 · Installer la base de préproduction (5 min)

1. Sur supabase.com, ouvre le projet **`rayon-staging`**. Vérifie son nom en haut de l'écran.
2. **SQL Editor**, **New query** : colle tout le fichier `supabase/staging/installer-preproduction.sql`, puis clique sur **Run**. Le résultat doit afficher `staging`.
3. **Authentication**, **Sign In / Providers**, **Email** : désactive **Allow new users to sign up**.
4. Dans Vercel, ajoute **pour Preview seulement** `ADMIN_USERNAME = m.bournicon` et `ADMIN_PASSWORD` avec un mot de passe **différent** de celui de la production.

## Étape 6 · Protéger l'accès (1 min)

Vercel, Settings, **Deployment Protection**. Vérifie que **Vercel Authentication** est activé, au minimum en « Standard Protection ». Seules les personnes connectées à ton compte Vercel peuvent alors ouvrir la préproduction. Le site des élèves reste public. Le référencement est en plus bloqué par le code (`noindex`).

## Étape 7 · Me prévenir

Dis-moi que les étapes 1 à 6 sont faites. J'envoie alors la branche `feature/gamification`, et Vercel publie la préproduction à une adresse du type `rayon-git-feature-gamification-….vercel.app`.

À la première ouverture, tu dois voir le bandeau **« PRÉPRODUCTION · base de test séparée »**.

- Si tu vois **« Préproduction bloquée »** : les variables Preview désignent encore la base des élèves, ou le fichier SQL n'a pas été exécuté. Le garde-fou a fonctionné et rien n'a été écrit. Reprends l'étape 4 ou 5.
- Si le bandeau est là : va sur `#/installation`, crée le compte administrateur de test, et la préproduction est prête. Je génère ensuite les comptes de test et les données de démonstration anonymes.

## Ce qui protège la production, même en cas d'erreur de réglage

| Risque | Protection |
|---|---|
| Les variables Preview désignent la base des élèves | Le site de préproduction ne trouve pas le marqueur `staging`, se bloque avant toute connexion et n'écrit rien |
| La fonction serveur de préproduction appelée sur la base des élèves | Refus (code 503) sans marqueur `staging` |
| Installation automatique du schéma via `POSTGRES_URL` | Désactivée hors production |
| Fichier `installer-preproduction.sql` exécuté par erreur dans la base des élèves | Il ne supprime rien. Il ajoute une table et pose une étiquette `staging` : il suffirait de supprimer cette ligne. Vérifie quand même le nom du projet avant Run. |
| Indexation par Google | `noindex` en balise et en en-tête, plus la protection Vercel |
| Envoi de courriels ou de notifications | Aucun envoi n'existe dans Rayon |
