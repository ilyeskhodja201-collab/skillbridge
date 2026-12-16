# SkillBridge (MVP Hackathon)

SkillBridge est une plateforme MVP qui connecte **étudiants, entreprises, universités et alumni** pour améliorer l'employabilité.  
Le projet inclut :
- une landing page,
- un espace par rôle (dashboard),
- la publication/consultation d'offres et candidatures,
- un profil étudiant avec **Skill Gap Radar**,
- **My Future Simulator** (simulation de parcours),
- **SkillBridge AI** (assistant chat).

> Stack : HTML5, CSS3, JavaScript vanilla, API serverless (dossier `api/`) pour l'IA.  
> Données MVP : `localStorage` (démo) + couche d'abstraction `js/api.js`.

---

## 1) Lancer le projet en local (recommandé)

1. Ouvrir le dossier `skillbridge/` dans **VS Code**.
2. Installer l'extension **Live Server**.
3. Clic droit sur `index.html` → **Open with Live Server**.
4. Le site s'ouvre sur une URL du type `http://127.0.0.1:5500/skillbridge/index.html`.

⚠️ Ne pas ouvrir en `file://` (double-clic), car certains comportements (navigation/fetch) sont moins fiables.

---

## 2) Comptes de démonstration

Mot de passe commun : `demo123`

- Étudiant : `nadia@student.com`
- Entreprise : `contact@atlastech.com`
- Université : `referent@lyontech.fr`
- Alumni : `yassine@alumni.com`

---

## 3) Ce qui fonctionne (MVP réel)

- Inscription / connexion / déconnexion (démo locale)
- Rôles + redirection vers le bon dashboard
- Protection des pages (accès refusé si mauvais rôle / non connecté)
- Dashboards par rôle avec données de démonstration réalistes
- Offres :
  - l'entreprise peut publier une offre
  - les étudiants peuvent consulter/filtrer les offres
  - un étudiant peut postuler (anti-doublon)
  - l'entreprise peut accepter/refuser une candidature
- Profil étudiant :
  - édition du profil
  - sauvegarde locale (`localStorage`)
  - **Skill Gap Radar** (compétences acquises / à renforcer / priorité)
- My Future Simulator :
  - formulaire pré-rempli depuis le profil
  - génère un plan structuré (étapes, compétences, projets, stages, métiers)
  - recommandations d'offres et mentors basées sur les données de la plateforme
- SkillBridge AI :
  - interface chat fonctionnelle
  - appel à `/api/ai` (backend serverless)
  - **fallback démo transparent** si l'API IA n'est pas configurée/disponible

---

## 4) Mode démo vs mode IA réelle (important)

### Mode démo (sans backend IA)
Sur **Live Server**, l'endpoint `/api/ai` n'existe pas.  
Le projet reste utilisable :
- le simulateur et le chat affichent un message clair,
- puis basculent en **mode démo local** (réponse/plan de démonstration).

C'est volontaire pour une démo honnête et stable.

### Mode IA réelle
Pour activer les vraies réponses IA :
1. créer un fichier `.env` à la racine de `skillbridge/` (copie de `.env.example`)
2. ajouter la clé :
   - `OPENAI_API_KEY=...`
3. lancer le projet avec un runtime serverless (Vercel recommandé)

La clé API est utilisée **uniquement côté serveur** dans `api/ai.js` (jamais dans le frontend).

---

## 5) Tester l'IA en local avec Vercel (optionnel)

Prérequis : Node.js installé + une clé API.

```bash
npm i -g vercel
cd skillbridge
vercel dev
```

Puis ouvrir l'URL locale fournie par Vercel.  
Tester :
- `pages/assistant.html` : message "Réponse générée par l'API IA"
- `pages/simulator.html` : "Analyse IA terminée..."

---

## 6) Déploiement Vercel

1. Pousser le dossier/projet sur GitHub (ou importer le dossier dans Vercel)
2. Dans Vercel, configurer la variable d'environnement :
   - `OPENAI_API_KEY`
   - (optionnel) `OPENAI_MODEL` (défaut : `gpt-4o-mini`)
3. Déployer

Le frontend appelle `/api/ai`, et la fonction serverless `api/ai.js` répond.

### Vérification rapide
- `https://TON-SITE.vercel.app/api/ai` doit renvoyer un JSON avec `"configured": true` quand la clé est bien configurée.

---

## 7) Structure du projet

```text
skillbridge/
  index.html
  README.md
  CAHIER_DES_CHARGES.md
  .env.example
  .gitignore
  package.json
  api/
    ai.js
  css/
    style.css
    auth.css
    dashboard.css
    responsive.css
  js/
    data.js
    api.js
    auth.js
    guard.js
    dashboard-common.js
    offers.js
    skill-gap.js
    ai.js
    simulator.js
    assistant.js
    app.js
  pages/
    login.html
    register.html
    dashboard-student.html
    dashboard-company.html
    dashboard-university.html
    dashboard-alumni.html
    offers.html
    offer-create.html
    applications.html
    profile.html
    simulator.html
    assistant.html
  assets/
```

---

## 8) Limites MVP (assumées)

- Authentification et base de données en mode démo local (`localStorage`), pas Supabase réel
- Pas de messagerie temps réel
- Pas d'upload réel de CV/fichiers
- Pas de notifications email/push
- Matching/recommandations basés sur des règles simples (MVP)

Ces points sont volontairement indiqués comme "Bientôt disponible" ou "démo" dans l'interface.
