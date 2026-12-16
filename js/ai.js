/**
 * ai.js - Appels IA côté frontend (via serverless /api/ai)
 * ---------------------------------------------------------
 * IMPORTANT : aucune clé API ici. On appelle notre endpoint serveur.
 * Si l'endpoint n'est pas disponible (mode démo local), on bascule
 * sur une réponse de secours (fallback) clairement identifiée.
 */

const AI_ENDPOINT = "/api/ai";

/**
 * Appelle l'API IA serveur.
 * @param {Object} payload { mode, messages, context }
 * @returns {Promise<{ok:boolean, text?:string, error?:string, source?:string, fallback?:boolean}>}
 */
async function callSkillBridgeAI(payload) {
  try {
    const response = await fetch(AI_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    // Si on reçoit du HTML (ex: serveur statique sans API), on force le fallback
    const contentType = response.headers.get("content-type") || "";
    if (!contentType.includes("application/json")) {
      return { ok: false, error: "API IA non disponible en local (endpoint /api/ai introuvable).", fallback: true };
    }

    const data = await response.json();

    if (!response.ok || !data.ok) {
      return {
        ok: false,
        error: data.error || "Erreur lors de l'appel IA.",
        fallback: true
      };
    }

    return { ok: true, text: data.text, source: "api" };
  } catch (error) {
    // Cas typique en local avec Live Server : /api/ai n'existe pas
    return {
      ok: false,
      error: "Impossible de contacter l'API IA (mode local sans backend).",
      fallback: true
    };
  }
}

/**
 * Réponse de secours (démo) pour le chat.
 * On l'affiche clairement comme "Mode démo" pour ne pas tromper.
 */
function buildDemoChatReply(message, context) {
  const msg = (message || "").toLowerCase();
  const profile = context.profile || {};
  const objective = profile.objective || "votre objectif";
  const skills = (profile.skills || []).slice(0, 5);

  let tips = [];
  if (msg.includes("embarq")) {
    tips = [
      "Renforce les bases en C et sur microcontrôleur (STM32).",
      "Apprends les notions RTOS et les protocoles (I2C, SPI, UART/CAN).",
      "Réalise un projet concret (capteurs + documentation GitHub)."
    ];
  } else if (msg.includes("cv") || msg.includes("stage") || msg.includes("altern")) {
    tips = [
      "Mets en avant 2-3 projets concrets avec les compétences utilisées.",
      "Adapte ton CV à chaque offre (mots-clés des compétences).",
      "Prépare un pitch court : diplôme, objectif, projet, ce que tu cherches."
    ];
  } else if (msg.includes("compétence") || msg.includes("competence")) {
    tips = [
      "Identifie 3 compétences prioritaires liées à ton objectif.",
      "Travaille-les avec un mini-projet par compétence.",
      "Utilise le Skill Gap Radar puis le simulateur pour un plan détaillé."
    ];
  } else {
    tips = [
      "Commence par clarifier ton objectif métier et tes compétences actuelles.",
      "Utilise le Skill Gap Radar pour voir les écarts.",
      "Lance le My Future Simulator pour obtenir un plan étape par étape."
    ];
  }

  return "Mode démo (IA non connectée) — voici une réponse utile basée sur votre profil :\n\n" +
    "Objectif visé : " + objective + "\n" +
    (skills.length ? "Compétences détectées : " + skills.join(", ") + "\n\n" : "\n") +
    "Actions recommandées :\n- " + tips.join("\n- ") +
    "\n\nPour une réponse IA réellement générée, configurez OPENAI_API_KEY et lancez l'API /api/ai (voir README).";
}

/**
 * Génère un plan de simulation local (fallback) pour le My Future Simulator.
 */
function buildDemoSimulation(formData) {
  const objective = (formData.objective || "Développeur systèmes embarqués").trim();
  const skills = (formData.skills || []).map(function (s) { return s.toLowerCase(); });
  const hasC = skills.some(function (s) { return s.includes("c"); });
  const hasEmbedded = skills.some(function (s) { return s.includes("stm32") || s.includes("microcontr") || s.includes("arduino"); });
  const hasRtos = skills.some(function (s) { return s.includes("rtos"); });
  const hasLinux = skills.some(function (s) { return s.includes("linux"); });
  const hasGit = skills.some(function (s) { return s.includes("git"); });

  const acquired = [];
  if (hasC) acquired.push("Programmation C (bases)");
  if (skills.some(function (s) { return s.includes("elect"); })) acquired.push("Bases en électronique");
  if (skills.some(function (s) { return s.includes("automat"); })) acquired.push("Logique automatisme / industriel");
  if (skills.some(function (s) { return s.includes("gestion"); })) acquired.push("Gestion de projet");
  if (formData.projects && formData.projects.length) acquired.push("Expérience projet (pratique)");
  if (acquired.length === 0) acquired.push("Motivation et objectif professionnel défini");

  const missing = [];
  if (!hasC) missing.push("Langage C (niveau solide)");
  if (!hasEmbedded) missing.push("Microcontrôleurs (STM32 / Arduino)");
  if (!hasRtos) missing.push("RTOS / programmation temps réel");
  if (!hasLinux) missing.push("Bases Linux embarqué");
  if (!hasGit) missing.push("Git / gestion de versions");
  if (missing.length === 0) missing.push("Approfondissement sur des projets industriels réels");

  return {
    summary: "Plan de progression vers « " + objective + " » basé sur votre profil actuel (mode démo).",
    acquiredSkills: acquired,
    missingSkills: missing,
    formations: [
      "Formation C embarqué (pointeurs, mémoire, registres)",
      "Initiation STM32 (GPIO, timers, UART/I2C/SPI)",
      "Bases RTOS (tâches, interruptions, synchronisation)"
    ],
    projects: [
      "Station capteurs (température/humidité) avec affichage et logs",
      "Projet STM32 : lecture capteur + communication série",
      "Mini-projet avec gestion de versions Git + README"
    ],
    internships: [
      "Stage assistant ingénieur systèmes embarqués",
      "Stage IoT industriel / capteurs connectés"
    ],
    jobs: objective.toLowerCase().includes("embar")
      ? ["Ingénieur systèmes embarqués junior", "Développeur firmware junior", "Ingénieur validation embarquée junior"]
      : ["Développeur IoT junior", "Intégrateur systèmes", "Technicien systèmes connectés"],
    steps: [
      { title: "Étape 1 (2-4 semaines)", detail: "Consolider les bases C + électronique et structurer un projet sur GitHub." },
      { title: "Étape 2 (1-2 mois)", detail: "Réaliser un projet microcontrôleur (STM32/Arduino) avec capteurs et communication." },
      { title: "Étape 3 (1-2 mois)", detail: "Apprendre les notions RTOS et protocoles, puis améliorer le projet (qualité, tests, doc)." },
      { title: "Étape 4", detail: "Postuler aux stages/alternances ciblées et préparer un pitch + CV orienté compétences." }
    ],
    advice: "Concentrez-vous sur un projet concret et mesurable. Un bon projet embarqué bien documenté augmente fortement vos chances."
  };
}
