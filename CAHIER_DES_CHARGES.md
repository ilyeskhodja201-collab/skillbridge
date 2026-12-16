# Cahier des charges — SkillBridge (Hackathon 24h)

## Vision
SkillBridge est une plateforme web qui relie **étudiants**, **entreprises**, **université/professeurs** et **alumni** pour faciliter l'insertion professionnelle. La plateforme intègre une **IA** et une fonctionnalité signature : **My Future Simulator**.

## Problème
- Les étudiants ont du mal à identifier les compétences à acquérir pour atteindre un métier cible.
- Les entreprises peinent à trouver des profils adaptés avec des compétences vérifiables.
- L'université manque de visibilité sur l'adéquation formation/marché.
- Les alumni veulent aider mais n'ont pas de canal simple.

## Solution
Une plateforme unique avec 4 espaces par rôle, des offres/stages, un suivi des compétences, des recommandations IA et un simulateur de parcours.

## Rôles
- **Student** : profil, compétences, candidatures, simulateur, recommandations.
- **Company** : publication d'offres, consultation des candidatures.
- **University** : vue sur les compétences/besoins (MVP : tableau de bord informatif).
- **Alumni** : profil mentor, disponibilité (MVP : tableau de bord + visibilité dans les recommandations).

## Périmètre MVP (24h)
1. Page d'accueil professionnelle (logo, menu, problème/solution, 4 espaces, SkillBridge AI, innovations, bouton « Rejoindre »).
2. Inscription / connexion avec choix du rôle (Student, Company, University, Alumni).
3. Un tableau de bord par rôle avec redirection selon le rôle et protection des pages.
4. Entreprises : créer et consulter des offres. Étudiants : profil + compétences, voir les offres, postuler. Entreprises : voir les candidatures.
5. Analyse des compétences (Skill Gap Radar simple).
6. My Future Simulator : l'étudiant renseigne diplôme, spécialité, compétences, projets, expérience, objectif ; l'IA renvoie compétences acquises/manquantes, formations, projets, stages, métiers accessibles et parcours étape par étape, puis recommande des offres et des mentors alumni existants dans les données.
7. Assistant SkillBridge AI réellement connecté à l'API.
8. Les autres idées (Interview Simulator, CV Generator, Marketplace, etc.) sont des « perspectives » : affichées clairement comme « Bientôt disponible ».

## Règles techniques
- HTML5, CSS3, JavaScript pur (pas de framework, pas de build).
- Fichiers séparés (HTML / CSS / JS).
- Données : Supabase (cible) ou `js/data.js` + `localStorage` avec accès isolé dans `js/api.js`.
- IA : fonction serverless dans `api/` (compatible Vercel). Clé API **jamais** dans le frontend. `.env` + `.env.example`.
- Code simple, commenté en français, adapté à des débutants.
- Design : bleu, blanc, touches de violet, style SaaS moderne, cartes arrondies, responsive.

## Contraintes d'honnêteté
- Tous les boutons du MVP ont une vraie action.
- Aucune fonctionnalité simulée présentée comme réellement opérationnelle : marquer « Démo » ou « Bientôt ».
- Données de démonstration réalistes et cohérentes.
