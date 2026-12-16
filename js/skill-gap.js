/**
 * skill-gap.js - Profil étudiant + Skill Gap Radar (MVP)
 * ------------------------------------------------------
 * - Charge le profil étudiant
 * - Permet d'ajouter/supprimer compétences et projets
 * - Sauvegarde dans localStorage via api.js
 * - Calcule un radar de compétences simple (règles JS)
 *
 * Dépend de: data.js, api.js, guard.js, dashboard-common.js
 */

let currentSkills = [];
let currentProjects = [];

document.addEventListener("DOMContentLoaded", function () {
  const user = initDashboardPage(["student"]);
  if (!user) return;

  const profile = getStudentProfile(user.id) || {};
  prefillProfileForm(user, profile);
  bindProfileEvents(user);
  refreshRadar(user);
});

/** Pré-remplit le formulaire avec les données existantes. */
function prefillProfileForm(user, profile) {
  setValue("profileName", user.name || "");
  setValue("profileDegree", profile.degree || "");
  setValue("profileSpecialty", profile.specialty || "");
  setValue("profileObjective", profile.objective || "");
  setValue("profileExperience", profile.experience || "");
  setValue("profileLookingFor", profile.lookingFor || "");

  currentSkills = Array.isArray(profile.skills) ? profile.skills.slice() : [];
  currentProjects = Array.isArray(profile.projects) ? profile.projects.slice() : [];
  renderSkillTags();
  renderProjectTags();
}

/** Attache les événements du formulaire. */
function bindProfileEvents(user) {
  const form = document.getElementById("profileForm");
  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      saveProfile(user);
    });
  }

  bindTagInput("skillInput", "addSkillBtn", function (value) {
    addSkill(value, user);
  });
  bindTagInput("projectInput", "addProjectBtn", function (value) {
    addProject(value, user);
  });

  // Mettre à jour le radar quand certains champs changent
  ["profileObjective", "profileDegree", "profileSpecialty"].forEach(function (id) {
    const el = document.getElementById(id);
    if (el) el.addEventListener("input", function () { refreshRadar(getCurrentUser()); });
  });

  // Délégation suppression tags
  const skillsList = document.getElementById("skillsList");
  if (skillsList) {
    skillsList.addEventListener("click", function (e) {
      const btn = e.target.closest("[data-remove-skill]");
      if (!btn) return;
      removeSkill(btn.getAttribute("data-remove-skill"), user);
    });
  }
  const projectsList = document.getElementById("projectsList");
  if (projectsList) {
    projectsList.addEventListener("click", function (e) {
      const btn = e.target.closest("[data-remove-project]");
      if (!btn) return;
      removeProject(btn.getAttribute("data-remove-project"), user);
    });
  }
}

/** Lie un input + bouton + touche Entrée pour ajouter un tag. */
function bindTagInput(inputId, buttonId, onAdd) {
  const input = document.getElementById(inputId);
  const btn = document.getElementById(buttonId);
  if (!input) return;

  function triggerAdd() {
    const value = input.value.trim();
    if (!value) return;
    onAdd(value);
    input.value = "";
    input.focus();
  }

  if (btn) btn.addEventListener("click", triggerAdd);
  input.addEventListener("keydown", function (e) {
    if (e.key === "Enter") {
      e.preventDefault();
      triggerAdd();
    }
  });
}

/* =========================
   Compétences / Projets
   ========================= */

function addSkill(skill, user) {
  const clean = skill.trim();
  if (!clean) return;
  const exists = currentSkills.some(function (s) { return s.toLowerCase() === clean.toLowerCase(); });
  if (exists) {
    showProfileNotice("Cette compétence est déjà dans votre liste.", "warn");
    return;
  }
  currentSkills.push(clean);
  renderSkillTags();
  persistProfile(user, { silent: true });
  refreshRadar(user);
}

function removeSkill(skill, user) {
  currentSkills = currentSkills.filter(function (s) { return s !== skill; });
  renderSkillTags();
  persistProfile(user, { silent: true });
  refreshRadar(user);
}

function addProject(project, user) {
  const clean = project.trim();
  if (!clean) return;
  const exists = currentProjects.some(function (p) { return p.toLowerCase() === clean.toLowerCase(); });
  if (exists) {
    showProfileNotice("Ce projet est déjà dans votre liste.", "warn");
    return;
  }
  currentProjects.push(clean);
  renderProjectTags();
  persistProfile(user, { silent: true });
  refreshRadar(user);
}

function removeProject(project, user) {
  currentProjects = currentProjects.filter(function (p) { return p !== project; });
  renderProjectTags();
  persistProfile(user, { silent: true });
  refreshRadar(user);
}

function renderSkillTags() {
  const container = document.getElementById("skillsList");
  if (!container) return;
  if (currentSkills.length === 0) {
    container.innerHTML = '<p class="form-hint" style="margin:0;">Aucune compétence ajoutée pour l\'instant.</p>';
    return;
  }
  container.innerHTML = currentSkills.map(function (skill) {
    return '<span class="tag-chip">' + escapeHtml(skill) +
      ' <button type="button" aria-label="Supprimer ' + escapeHtml(skill) + '" data-remove-skill="' + escapeHtml(skill) + '">×</button></span>';
  }).join("");
}

function renderProjectTags() {
  const container = document.getElementById("projectsList");
  if (!container) return;
  if (currentProjects.length === 0) {
    container.innerHTML = '<p class="form-hint" style="margin:0;">Aucun projet ajouté pour l\'instant.</p>';
    return;
  }
  container.innerHTML = currentProjects.map(function (project) {
    return '<span class="tag-chip">' + escapeHtml(project) +
      ' <button type="button" aria-label="Supprimer ' + escapeHtml(project) + '" data-remove-project="' + escapeHtml(project) + '">×</button></span>';
  }).join("");
}

/* =========================
   Sauvegarde
   ========================= */

function saveProfile(user) {
  clearProfileNotice();
  const degree = getValue("profileDegree");
  const specialty = getValue("profileSpecialty");
  const objective = getValue("profileObjective");
  const experience = getValue("profileExperience");
  const lookingFor = getValue("profileLookingFor");

  if (!degree || !objective) {
    showProfileNotice("Veuillez renseigner au minimum votre diplôme et votre objectif métier.", "error");
    return;
  }

  persistProfile(user, {
    silent: false,
    extra: {
      degree: degree,
      specialty: specialty,
      objective: objective,
      experience: experience,
      lookingFor: lookingFor
    }
  });
  refreshRadar(user);
}

function persistProfile(user, options) {
  const opts = options || {};
  const updates = Object.assign({
    degree: getValue("profileDegree"),
    specialty: getValue("profileSpecialty"),
    objective: getValue("profileObjective"),
    experience: getValue("profileExperience"),
    lookingFor: getValue("profileLookingFor"),
    skills: currentSkills.slice(),
    projects: currentProjects.slice()
  }, opts.extra || {});

  updateStudentProfile(user.id, updates);

  // Mettre aussi à jour le nom en session/DB utilisateur (simple)
  const newName = getValue("profileName");
  if (newName) {
    const db = getDB();
    const dbUser = db.users.find(function (u) { return u.id === user.id; });
    if (dbUser) {
      dbUser.name = newName;
      dbUser.avatar = makeAvatar(newName);
      saveDB(db);
      // Mettre à jour la session
      setSession(dbUser);
      // Mettre à jour l'affichage badge
      renderUserBadge(getCurrentUser());
    }
  }

  if (!opts.silent) {
    showProfileNotice("Profil enregistré avec succès. Vos recommandations et le radar ont été mis à jour.", "success");
  }
}

/* =========================
   Skill Gap Radar (simple)
   ========================= */

function refreshRadar(user) {
  if (!user) user = getCurrentUser();
  const profile = getStudentProfile(user.id) || {};
  // Utiliser les valeurs actuelles du formulaire
  profile.skills = currentSkills.slice();
  profile.projects = currentProjects.slice();
  profile.objective = getValue("profileObjective") || profile.objective || "";
  profile.degree = getValue("profileDegree") || profile.degree || "";
  profile.experience = getValue("profileExperience") || profile.experience || "";

  const result = computeSkillGap(profile);
  renderRadar(result);
  renderGapLists(result);
  renderScore(result);
}

/**
 * Calcule des scores simples (0-100) par dimension.
 * Logique volontairement simple et explicable aux débutants.
 */
function computeSkillGap(profile) {
  const skills = (profile.skills || []).map(function (s) { return s.toLowerCase(); });
  const objective = (profile.objective || "").toLowerCase();
  const projectsCount = (profile.projects || []).length;
  const hasExperience = (profile.experience || "").trim().length > 10;

  // Cible selon l'objectif (MVP: on gère surtout embarqué/IoT, sinon cible générique)
  const isEmbedded = objective.indexOf("embar") !== -1 || objective.indexOf("électron") !== -1 || objective.indexOf("electron") !== -1;
  const isIot = objective.indexOf("iot") !== -1 || objective.indexOf("objet connecté") !== -1;

  let target = {
    label: "Objectif professionnel",
    skillsNeeded: ["Communication", "Gestion de projet", "Outils numériques", "Anglais pro", "Résolution de problèmes"]
  };

  if (isEmbedded) {
    target = {
      label: "Ingénieur systèmes embarqués",
      skillsNeeded: ["C", "Microcontrôleurs (STM32)", "RTOS", "Électronique", "Protocoles (I2C/SPI/CAN)", "Linux embarqué", "Git"]
    };
  } else if (isIot) {
    target = {
      label: "Développeur IoT",
      skillsNeeded: ["C/C++", "Capteurs", "IoT", "Python", "Réseaux", "Cloud basics", "Git"]
    };
  }

  function hasSkill(keyword) {
    const k = keyword.toLowerCase();
    return skills.some(function (s) {
      return s.indexOf(k) !== -1 || k.indexOf(s) !== -1 ||
        (k.includes("stm32") && s.includes("stm32")) ||
        (k.includes("rtos") && s.includes("rtos")) ||
        (k.includes("git") && s.includes("git")) ||
        (k.includes("c/c++") && (s === "c" || s.includes("c++"))) ||
        (k.includes("linux") && s.includes("linux")) ||
        (k.includes("protocoles") && (s.includes("i2c") || s.includes("spi") || s.includes("can") || s.includes("uart"))) ||
        (k.includes("microcontr") && (s.includes("microcontr") || s.includes("stm32") || s.includes("arduino"))) ||
        (k.includes("électron") && (s.includes("elect") || s.includes("électron")));
    });
  }

  const matched = target.skillsNeeded.filter(hasSkill);
  const missing = target.skillsNeeded.filter(function (s) { return !hasSkill(s); });

  // Scores par axe (simples)
  const techScore = Math.min(100, Math.round((matched.length / Math.max(target.skillsNeeded.length, 1)) * 100));
  const toolsScore = Math.min(100, (skills.some(s => s.includes("git")) ? 40 : 0) + (skills.some(s => s.includes("linux")) ? 30 : 0) + (skills.some(s => s.includes("python") || s.includes("matlab")) ? 30 : 0) + (isEmbedded ? 0 : 20));
  const projectScore = Math.min(100, projectsCount * 35);
  const softScore = Math.min(100, (skills.some(s => s.includes("gestion")) ? 40 : 0) + (skills.some(s => s.includes("communication") || s.includes("anglais")) ? 30 : 0) + (hasExperience ? 30 : 10));
  const objectiveScore = Math.min(100, (profile.objective ? 40 : 0) + (profile.degree ? 20 : 0) + (skills.length > 0 ? 20 : 0) + (projectsCount > 0 ? 20 : 0));

  // Normaliser toolsScore un peu pour le cas embarqué
  let tools = toolsScore;
  if (isEmbedded) {
    tools = Math.min(100, (skills.some(s => s.includes("git")) ? 35 : 0) + (skills.some(s => s.includes("linux")) ? 35 : 0) + (skills.some(s => s.includes("stm32") || s.includes("arduino") || s.includes("microcontr")) ? 30 : 0));
  }

  const axes = [
    { label: "Technique", value: techScore },
    { label: "Outils", value: tools },
    { label: "Projets", value: projectScore },
    { label: "Soft skills", value: softScore },
    { label: "Clarté objectif", value: objectiveScore }
  ];

  const global = Math.round(axes.reduce((sum, a) => sum + a.value, 0) / axes.length);

  return { axes, global, matched, missing, targetLabel: target.label, isEmbedded, isIot };
}

/** Dessine le radar en SVG (simple, sans librairie). */
function renderRadar(result) {
  const svg = document.getElementById("radarSvg");
  if (!svg) return;

  const cx = 140, cy = 140, radius = 95;
  const axes = result.axes;
  const n = axes.length;
  const angleStep = (Math.PI * 2) / n;
  const start = -Math.PI / 2;

  function pointAt(index, valueRatio) {
    const angle = start + index * angleStep;
    const r = radius * valueRatio;
    return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) };
  }

  function polygonPoints(ratioFn) {
    return axes.map(function (_, i) {
      const p = pointAt(i, ratioFn(i));
      return p.x.toFixed(1) + "," + p.y.toFixed(1);
    }).join(" ");
  }

  // Grille
  let grid = "";
  [0.25, 0.5, 0.75, 1].forEach(function (level) {
    grid += '<polygon points="' + polygonPoints(function () { return level; }) + '" fill="none" stroke="#dbe2fb" stroke-width="1" />';
  });

  // Axes
  let axisLines = "";
  let labels = "";
  axes.forEach(function (axis, i) {
    const p = pointAt(i, 1);
    axisLines += '<line x1="' + cx + '" y1="' + cy + '" x2="' + p.x.toFixed(1) + '" y2="' + p.y.toFixed(1) + '" stroke="#e6e9f2" />';
    const lp = pointAt(i, 1.18);
    const anchor = Math.abs(lp.x - cx) < 10 ? "middle" : (lp.x > cx ? "start" : "end");
    labels += '<text x="' + lp.x.toFixed(1) + '" y="' + lp.y.toFixed(1) + '" text-anchor="' + anchor + '" font-size="10" fill="#5f6b85" font-family="Inter, sans-serif">' + escapeHtml(axis.label) + '</text>';
  });

  // Zone cible (100%)
  const targetPoly = polygonPoints(function () { return 1; });
  // Zone actuelle
  const currentPoly = polygonPoints(function (i) { return Math.max(0.05, axes[i].value / 100); });

  // Points
  const dots = axes.map(function (axis, i) {
    const p = pointAt(i, Math.max(0.05, axis.value / 100));
    return '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="4" fill="#4F6AF5" />';
  }).join("");

  svg.innerHTML =
    '<g>' + grid + axisLines +
    '<polygon points="' + targetPoly + '" fill="rgba(124,92,252,0.04)" stroke="#cfd8f5" stroke-width="1.2" />' +
    '<polygon points="' + currentPoly + '" fill="rgba(79,106,245,0.18)" stroke="#4F6AF5" stroke-width="2" />' +
    dots + labels + '</g>';
}

/** Affiche les listes acquis / à renforcer. */
function renderGapLists(result) {
  const acquired = document.getElementById("acquiredList");
  const missing = document.getElementById("missingList");
  if (acquired) {
    acquired.innerHTML = result.matched.length
      ? result.matched.map(function (s) { return "<li>" + escapeHtml(s) + "</li>"; }).join("")
      : "<li>Ajoutez vos compétences pour voir vos points forts.</li>";
  }
  if (missing) {
    missing.innerHTML = result.missing.length
      ? result.missing.map(function (s) { return "<li>" + escapeHtml(s) + "</li>"; }).join("")
      : "<li>Excellent ! Votre profil couvre les compétences clés de cette cible (MVP).</li>";
  }

  const targetLabel = document.getElementById("targetLabel");
  if (targetLabel) targetLabel.textContent = result.targetLabel;
}

function renderScore(result) {
  setText("globalScore", result.global + "%");
  const hint = document.getElementById("scoreHint");
  if (!hint) return;
  if (result.global >= 75) hint.textContent = "Très bon niveau de préparation. Consolidez avec un projet concret.";
  else if (result.global >= 50) hint.textContent = "Bonne base. Quelques compétences clés restent à renforcer.";
  else hint.textContent = "Début prometteur. Concentrez-vous sur les compétences prioritaires ci-dessous.";
}

/* =========================
   Helpers UI
   ========================= */
function setValue(id, value) {
  const el = document.getElementById(id);
  if (el) el.value = value;
}
function getValue(id) {
  const el = document.getElementById(id);
  return el ? el.value.trim() : "";
}
function showProfileNotice(message, type) {
  const el = document.getElementById("profileNotice");
  if (!el) return;
  el.className = "notice " + (type || "info");
  el.textContent = message;
  el.style.display = "block";
}
function clearProfileNotice() {
  const el = document.getElementById("profileNotice");
  if (!el) return;
  el.style.display = "none";
  el.textContent = "";
}
