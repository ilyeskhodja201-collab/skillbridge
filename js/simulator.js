/**
 * simulator.js - My Future Simulator
 * ----------------------------------
 * Pré-remplit le formulaire avec le profil étudiant,
 * génère un plan (IA si disponible, sinon mode démo local),
 * puis affiche des recommandations d'offres et mentors depuis les données.
 *
 * Dépend de: data.js, api.js, guard.js, dashboard-common.js, ai.js
 */

document.addEventListener("DOMContentLoaded", function () {
  const user = initDashboardPage(["student"]);
  if (!user) return;

  const profile = getStudentProfile(user.id) || {};
  prefillSimulatorForm(user, profile);

  const form = document.getElementById("simulatorForm");
  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      runSimulation(user);
    });
  }

  const demoBtn = document.getElementById("demoPlanBtn");
  if (demoBtn) {
    demoBtn.addEventListener("click", function () {
      runSimulation(user, { forceDemo: true });
    });
  }
});

/** Pré-remplit le formulaire avec les infos du profil. */
function prefillSimulatorForm(user, profile) {
  setSimValue("simName", user.name || "");
  setSimValue("simDegree", profile.degree || "");
  setSimValue("simSpecialty", profile.specialty || "");
  setSimValue("simObjective", profile.objective || "");
  setSimValue("simExperience", profile.experience || "");
  setSimValue("simSkills", (profile.skills || []).join(", "));
  setSimValue("simProjects", (profile.projects || []).join(", "));
}

function getFormData() {
  return {
    name: getSimValue("simName"),
    degree: getSimValue("simDegree"),
    specialty: getSimValue("simSpecialty"),
    skills: getSimValue("simSkills").split(",").map(function (s) { return s.trim(); }).filter(Boolean),
    projects: getSimValue("simProjects").split(",").map(function (s) { return s.trim(); }).filter(Boolean),
    experience: getSimValue("simExperience"),
    objective: getSimValue("simObjective")
  };
}

/**
 * Lance la simulation.
 * options.forceDemo = true => utilise directement le mode démo local.
 */
async function runSimulation(user, options) {
  const opts = options || {};
  const formData = getFormData();
  clearSimNotice();

  if (!formData.degree || !formData.objective) {
    showSimNotice("Veuillez renseigner au minimum le diplôme et l'objectif métier.", "error");
    return;
  }

  // Afficher un état de chargement
  setLoading(true);
  showResultPlaceholder("Analyse en cours...");

  let plan = null;
  let sourceLabel = "";

  if (opts.forceDemo) {
    // Mode démo local explicite
    plan = buildDemoSimulation(formData);
    sourceLabel = "Mode démo local (règles simples)";
    showSimNotice("Plan généré en mode démo local (sans appel IA).", "info");
  } else {
    // Tentative via API IA
    const prompt = buildSimulatorPrompt(formData);
    const aiResult = await callSkillBridgeAI({
      mode: "simulator",
      messages: [{ role: "user", content: prompt }],
      context: formData
    });

    if (aiResult.ok && aiResult.text) {
      const parsed = tryParsePlanJson(aiResult.text);
      if (parsed) {
        plan = normalizePlan(parsed, formData);
        sourceLabel = "Réponse générée par SkillBridge AI (API)";
        showSimNotice("Analyse IA terminée avec succès.", "success");
      } else {
        // Réponse IA non JSON exploitable => fallback
        plan = buildDemoSimulation(formData);
        sourceLabel = "Mode démo local (réponse IA non exploitable)";
        showSimNotice("L'IA a répondu dans un format inattendu. Affichage d'un plan de démonstration.", "warn");
      }
    } else {
      // Fallback démo clair
      plan = buildDemoSimulation(formData);
      sourceLabel = "Mode démo local (API IA non configurée/disponible)";
      showSimNotice("API IA indisponible : " + (aiResult.error || "erreur inconnue") + " Affichage d'un plan de démonstration cohérent.", "warn");
    }
  }

  // Recommandations basées sur les données réelles de la plateforme
  const profileLike = { skills: formData.skills, objective: formData.objective };
  const offerMatches = getRecommendedOffersForStudent(profileLike, 3);
  const mentorMatches = getRecommendedMentorsForStudent(profileLike, 3);

  renderSimulationResult(plan, formData, sourceLabel, offerMatches, mentorMatches);
  setLoading(false);
}

/** Construit le prompt envoyé à l'IA. */
function buildSimulatorPrompt(formData) {
  return [
    "Analyse ce profil étudiant et propose un plan de carrière réaliste.",
    "Diplôme: " + formData.degree,
    "Spécialité: " + (formData.specialty || "Non précisée"),
    "Compétences: " + (formData.skills.join(", ") || "Non précisées"),
    "Projets: " + (formData.projects.join(", ") || "Non précisés"),
    "Expérience: " + (formData.experience || "Non précisée"),
    "Objectif métier: " + formData.objective,
    "Réponds en JSON strict avec les clés: summary, acquiredSkills, missingSkills, formations, projects, internships, jobs, steps (title, detail), advice."
  ].join("\n");
}

/** Tente d'extraire un JSON du texte IA. */
function tryParsePlanJson(text) {
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch (e) {
    // Essayer d'extraire un bloc JSON si le modèle a ajouté du texte
    const match = text.match(/\{[\s\S]*\}/);
    if (match) {
      try { return JSON.parse(match[0]); } catch (e2) { return null; }
    }
    return null;
  }
}

/** Normalise le plan pour éviter les erreurs d'affichage. */
function normalizePlan(plan, formData) {
  const safeArray = function (v) { return Array.isArray(v) ? v : (v ? [String(v)] : []); };
  const steps = Array.isArray(plan.steps) ? plan.steps.map(function (s, i) {
    if (typeof s === "string") return { title: "Étape " + (i + 1), detail: s };
    return { title: s.title || ("Étape " + (i + 1)), detail: s.detail || s.description || "" };
  }) : [];

  return {
    summary: plan.summary || "Plan personnalisé pour " + (formData.objective || "votre objectif."),
    acquiredSkills: safeArray(plan.acquiredSkills),
    missingSkills: safeArray(plan.missingSkills),
    formations: safeArray(plan.formations),
    projects: safeArray(plan.projects),
    internships: safeArray(plan.internships),
    jobs: safeArray(plan.jobs),
    steps: steps.length ? steps : buildDemoSimulation(formData).steps,
    advice: plan.advice || "Avancez étape par étape et consolidez vos compétences par des projets concrets."
  };
}

/** Affiche le résultat complet. */
function renderSimulationResult(plan, formData, sourceLabel, offerMatches, mentorMatches) {
  const container = document.getElementById("simulationResult");
  if (!container) return;

  const skillsAcquiredHtml = renderList(plan.acquiredSkills, "Aucune compétence détectée.");
  const skillsMissingHtml = renderList(plan.missingSkills, "Aucun écart majeur détecté.");
  const formationsHtml = renderList(plan.formations, "Aucune formation suggérée.");
  const projectsHtml = renderList(plan.projects, "Aucun projet suggéré.");
  const internshipsHtml = renderList(plan.internships, "Aucune suggestion de stage.");
  const jobsHtml = renderList(plan.jobs, "Aucun métier suggéré.");

  const stepsHtml = (plan.steps || []).map(function (step, index) {
    return '<div class="step-card">' +
      '<strong>' + escapeHtml(step.title || ("Étape " + (index + 1))) + '</strong>' +
      '<p>' + escapeHtml(step.detail || "") + '</p>' +
    '</div>';
  }).join("");

  const offersHtml = offerMatches.length ? offerMatches.map(function (item) {
    const o = item.offer;
    const match = item.score >= 4 ? "Très compatible" : (item.score >= 2 ? "Compatible" : "À découvrir");
    const badge = item.score >= 4 ? "badge-success" : (item.score >= 2 ? "badge-info" : "badge-soon");
    return '<div class="mini-card">' +
      '<p class="title">' + escapeHtml(o.title) + '</p>' +
      '<p class="meta">' + escapeHtml(o.companyName) + ' • ' + escapeHtml(o.location) + ' • ' + escapeHtml(o.type) + '</p>' +
      '<p class="meta" style="margin-top:6px;"><span class="badge ' + badge + '">' + match + '</span></p>' +
    '</div>';
  }).join("") : '<p class="form-hint">Aucune offre correspondante pour le moment.</p>';

  const mentorsHtml = mentorMatches.length ? mentorMatches.map(function (item) {
    const m = item.mentor;
    return '<div class="mini-card">' +
      '<p class="title">' + escapeHtml(m.name) + '</p>' +
      '<p class="meta">' + escapeHtml(m.currentRole || "Alumni") + (m.company ? " chez " + escapeHtml(m.company) : "") + '</p>' +
      '<p class="meta" style="margin-top:4px;">Compétences : ' + escapeHtml((m.skills || []).slice(0,5).join(", ")) + '</p>' +
    '</div>';
  }).join("") : '<p class="form-hint">Aucun mentor correspondant pour le moment.</p>';

  container.innerHTML =
    '<div class="panel-header" style="margin-bottom:8px;">' +
      '<div>' +
        '<h2>Votre plan de parcours</h2>' +
        '<p>Objectif : <strong>' + escapeHtml(formData.objective) + '</strong></p>' +
      '</div>' +
      '<span class="badge ' + (sourceLabel.indexOf("API") !== -1 ? "badge-success" : "badge-demo") + '">' + escapeHtml(sourceLabel) + '</span>' +
    '</div>' +

    '<div class="result-stack">' +
      '<div class="result-block">' +
        '<h3>Résumé</h3>' +
        '<p>' + escapeHtml(plan.summary) + '</p>' +
      '</div>' +

      '<div class="gap-columns" style="margin-top:0;">' +
        '<div class="gap-box good"><h3>✓ Compétences acquises</h3><ul>' + skillsAcquiredHtml + '</ul></div>' +
        '<div class="gap-box warn"><h3>+ Compétences à renforcer</h3><ul>' + skillsMissingHtml + '</ul></div>' +
      '</div>' +

      '<div class="result-block"><h3>Formations recommandées</h3><ul>' + formationsHtml + '</ul></div>' +
      '<div class="result-block"><h3>Projets à réaliser</h3><ul>' + projectsHtml + '</ul></div>' +
      '<div class="result-block"><h3>Stages / expériences à viser</h3><ul>' + internshipsHtml + '</ul></div>' +
      '<div class="result-block"><h3>Métiers accessibles</h3><ul>' + jobsHtml + '</ul></div>' +

      '<div class="result-block">' +
        '<h3>Parcours étape par étape</h3>' +
        '<div class="step-cards">' + stepsHtml + '</div>' +
      '</div>' +

      '<div class="result-block">' +
        '<h3>Conseil personnalisé</h3>' +
        '<p>' + escapeHtml(plan.advice) + '</p>' +
      '</div>' +

      '<div class="result-block">' +
        '<h3>Offres recommandées (données SkillBridge)</h3>' +
        '<div class="mini-cards">' + offersHtml + '</div>' +
        '<p style="margin-top:10px;"><a href="offers.html" style="color:var(--blue-600); font-weight:600;">Voir toutes les offres</a></p>' +
      '</div>' +

      '<div class="result-block">' +
        '<h3>Mentors alumni recommandés (données SkillBridge)</h3>' +
        '<div class="mini-cards">' + mentorsHtml + '</div>' +
      '</div>' +
    '</div>';
}

function renderList(items, emptyText) {
  if (!items || items.length === 0) return "<li>" + escapeHtml(emptyText) + "</li>";
  return items.map(function (item) { return "<li>" + escapeHtml(String(item)) + "</li>"; }).join("");
}

function showResultPlaceholder(text) {
  const container = document.getElementById("simulationResult");
  if (!container) return;
  container.innerHTML = '<div class="loading-line">' + escapeHtml(text) + '</div>';
}

function setLoading(isLoading) {
  const btn = document.getElementById("runSimulatorBtn");
  const demoBtn = document.getElementById("demoPlanBtn");
  if (btn) {
    btn.disabled = isLoading;
    btn.textContent = isLoading ? "Analyse en cours..." : "Analyser avec l'IA";
  }
  if (demoBtn) demoBtn.disabled = isLoading;
}

/* Helpers */
function setSimValue(id, value) {
  const el = document.getElementById(id);
  if (el) el.value = value;
}
function getSimValue(id) {
  const el = document.getElementById(id);
  return el ? el.value.trim() : "";
}
function showSimNotice(message, type) {
  const el = document.getElementById("simNotice");
  if (!el) return;
  el.className = "notice " + (type || "info");
  el.textContent = message;
  el.style.display = "block";
}
function clearSimNotice() {
  const el = document.getElementById("simNotice");
  if (!el) return;
  el.style.display = "none";
  el.textContent = "";
}
