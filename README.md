# Parlo — tuteur IA avatar pour apprendre les langues

App web mobile-first inspirée du concept « tuteur IA en avatar » : tu parles à voix haute avec un personnage animé qui te répond, te corrige et t'entraîne sur des scénarios réels.

## Fonctionnalités
- **Avatar animé original** (SVG) : lip-sync par visèmes synchronisé sur la voix, clignement, regard qui suit le curseur, états écoute / réflexion / parole.
- **Conversation vocale** : reconnaissance vocale (Web Speech API, Chrome/Edge/Safari) + synthèse vocale dans la langue cible, mode lent 🐢.
- **IA tuteur** (AI SDK 7 + Vercel AI Gateway) avec sortie structurée : réplique, traduction, correction expliquée dans ta langue, 3 réponses suggérées, mots à retenir, détection d'objectif atteint.
- **4 tuteurs** aux personnalités différentes, **8 langues**, niveaux **A1→C1**.
- **9 scénarios** (café, aéroport, hôtel, médecin, entretien d'embauche, débat…).
- **Vocabulaire** collecté automatiquement + flashcards à répétition espacée.
- XP, série de jours 🔥, bilan de fin de leçon. Progression stockée en local.
- **Mode démo hors-ligne** si aucune clé n'est configurée.

## Démarrer
```bash
npm install
cp .env.example .env.local   # ajoute AI_GATEWAY_API_KEY
npm run dev                  # http://localhost:3000
```
Utilise Chrome ou Edge pour la reconnaissance vocale (autorise le micro).

## Stack
Next.js 16 (App Router) · React 19 · Tailwind CSS 4 · AI SDK 7 · Zod.

## Structure
- `src/components/Avatar.tsx` — avatar SVG animé + visèmes
- `src/components/Session.tsx` — appel vidéo avec le tuteur
- `src/lib/speech.ts` — TTS, STT, mapping lettres → visèmes
- `src/app/api/tutor/route.ts` — endpoint IA (sortie structurée)
- `src/lib/data.ts` — langues, tuteurs, scénarios
