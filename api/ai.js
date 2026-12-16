/**
 * api/ai.js - Fonction serverless IA (compatible Vercel)
 * ------------------------------------------------------
 * Reçoit une requête du frontend et appelle l'API du modèle IA.
 * IMPORTANT : la clé API est lue côté serveur (process.env) uniquement.
 * Elle ne doit JAMAIS être écrite dans le code frontend.
 *
 * Variables d'environnement attendues :
 * - OPENAI_API_KEY : clé API
 * - OPENAI_MODEL   : modèle (optionnel, défaut: gpt-4o-mini)
 */

module.exports = async function handler(req, res) {
  // CORS basique (utile en dev / déploiements)
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS, GET");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  // Petit endpoint de vérification (pratique pour tester le déploiement)
  if (req.method === "GET") {
    return res.status(200).json({
      ok: true,
      service: "skillbridge-ai",
      configured: Boolean(process.env.OPENAI_API_KEY || process.env.AI_GATEWAY_API_KEY),
      model: process.env.OPENAI_MODEL || "gpt-4o-mini"
    });
  }

  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "Méthode non autorisée. Utilisez POST." });
  }

  // Support OPENAI_API_KEY (recommandé pour ce projet) + fallback AI_GATEWAY_API_KEY
  const apiKey = process.env.OPENAI_API_KEY || process.env.AI_GATEWAY_API_KEY;
  if (!apiKey) {
    return res.status(500).json({
      ok: false,
      error: "Clé API manquante côté serveur. Ajoutez OPENAI_API_KEY dans les variables d'environnement Vercel (ou dans .env en local)."
    });
  }

  try {
    // Vercel peut parser le body automatiquement, ou le fournir en string selon le cas
    const body = typeof req.body === "string" ? JSON.parse(req.body) : (req.body || {});
    const mode = body.mode || "chat"; // "chat" | "simulator"
    const messages = Array.isArray(body.messages) ? body.messages : [];
    const context = body.context || {};

    if (messages.length === 0) {
      return res.status(400).json({ ok: false, error: "Aucun message fourni." });
    }

    const model = process.env.OPENAI_MODEL || "gpt-4o-mini";
    const systemPrompt = buildSystemPrompt(mode, context);

    // Appel API OpenAI (Chat Completions)
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + apiKey
      },
      body: JSON.stringify({
        model: model,
        temperature: mode === "simulator" ? 0.4 : 0.7,
        messages: [
          { role: "system", content: systemPrompt },
          ...messages
        ]
      })
    });

    const data = await response.json();

    if (!response.ok) {
      const apiError = (data && data.error && data.error.message) || "Erreur lors de l'appel au modèle IA.";
      return res.status(response.status).json({ ok: false, error: apiError });
    }

    const text = (data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || "";
    return res.status(200).json({ ok: true, text: text, model: model, source: "openai" });
  } catch (error) {
    console.error("Erreur API IA:", error);
    return res.status(500).json({
      ok: false,
      error: "Erreur serveur IA. Vérifiez la configuration de la clé API et le modèle."
    });
  }
};

/**
 * Construit le prompt système selon le mode.
 */
function buildSystemPrompt(mode, context) {
  const base = [
    "Tu es SkillBridge AI, un assistant d'orientation professionnelle et de compétences.",
    "Tu aides les étudiants, entreprises, universités et alumni.",
    "Tu réponds en français, de manière claire, concrète et encourageante.",
    "Tu donnes des conseils réalistes et actionnables.",
    "Ne prétends jamais avoir accès à des données externes que tu ne possèdes pas."
  ].join(" ");

  if (mode === "simulator") {
    return base + "\n\n" +
      "Tu dois produire un plan de parcours professionnel structuré.\n" +
      "Réponds STRICTEMENT en JSON valide (sans markdown, sans texte autour) avec cette structure :\n" +
      "{\n" +
      '  "summary": "résumé court",\n' +
      '  "acquiredSkills": ["..."],\n' +
      '  "missingSkills": ["..."],\n' +
      '  "formations": ["..."],\n' +
      '  "projects": ["..."],\n' +
      '  "internships": ["..."],\n' +
      '  "jobs": ["..."],\n' +
      '  "steps": [{"title":"Étape 1","detail":"..."}],\n' +
      '  "advice": "conseil final"\n' +
      "}\n" +
      "Contexte utilisateur (données fournies) : " + JSON.stringify(context);
  }

  return base + "\n\n" +
    "Si l'utilisateur demande un plan de carrière, donne des étapes concrètes.\n" +
    "Si des données de contexte sont fournies, utilise-les.\n" +
    "Contexte: " + JSON.stringify(context);
}
