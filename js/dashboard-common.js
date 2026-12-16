/**
 * dashboard-common.js - Comportements communs aux tableaux de bord
 * ---------------------------------------------------------------
 * Initialise la protection, affiche l'utilisateur, gère la déconnexion.
 * À inclure après data.js, api.js, guard.js.
 */

/**
 * Initialise une page dashboard protégée.
 * @param {string[]} allowedRoles
 * @returns {object|null} user
 */
function initDashboardPage(allowedRoles) {
  const user = protectPage(allowedRoles);
  if (!user) return null;

  renderUserBadge(user);
  initLogoutButton();
  initMobileSidebar();
  return user;
}

/**
 * Menu sidebar sur mobile (bouton optionnel).
 */
function initMobileSidebar() {
  const btn = document.getElementById("sidebarToggle");
  const sidebar = document.getElementById("dashSidebar");
  if (!btn || !sidebar) return;

  btn.addEventListener("click", function () {
    sidebar.classList.toggle("is-open");
  });
}

/** Petit utilitaire pour afficher un texte dans un élément. */
function setText(id, value) {
  const el = document.getElementById(id);
  if (el) el.textContent = value;
}

/** Formate une date AAAA-MM-JJ en format FR court. */
function formatDate(dateStr) {
  if (!dateStr) return "-";
  const parts = String(dateStr).split("-");
  if (parts.length !== 3) return dateStr;
  return parts[2] + "/" + parts[1] + "/" + parts[0];
}

/** Échappe le HTML (sécurité basique pour l'affichage). */
function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

/** Calcule un pourcentage de complétion du profil étudiant. */
function computeStudentProfileCompletion(user, profile) {
  if (!profile) return 20;
  let score = 0;
  if (user && user.name) score += 15;
  if (profile.degree) score += 15;
  if (profile.specialty) score += 10;
  if (profile.objective) score += 15;
  if ((profile.skills || []).length > 0) score += 20;
  if ((profile.projects || []).length > 0) score += 15;
  if (profile.experience) score += 10;
  return Math.min(score, 100);
}

/** Retourne les offres recommandées pour un profil étudiant (matching simple). */
function getRecommendedOffersForStudent(profile, limit) {
  const offers = getAllOffers();
  const skills = ((profile && profile.skills) || []).map(function (s) { return s.toLowerCase(); });
  const objective = ((profile && profile.objective) || "").toLowerCase();

  const scored = offers.map(function (offer) {
    let score = 0;
    const offerSkills = (offer.skills || []).map(function (s) { return s.toLowerCase(); });
    offerSkills.forEach(function (os) {
      if (skills.some(function (ss) { return os.indexOf(ss) !== -1 || ss.indexOf(os) !== -1; })) {
        score += 2;
      }
    });
    // Bonus simple si l'objectif correspond au domaine
    if (objective.indexOf("embar") !== -1 && (offer.title.toLowerCase().indexOf("embar") !== -1 || offerSkills.join(" ").indexOf("stm32") !== -1)) {
      score += 2;
    }
    if (objective.indexOf("iot") !== -1 && (offer.title.toLowerCase().indexOf("iot") !== -1)) {
      score += 1;
    }
    return { offer: offer, score: score };
  });

  scored.sort(function (a, b) { return b.score - a.score || (b.offer.createdAt || "").localeCompare(a.offer.createdAt || ""); });
  return scored.slice(0, limit || 3).map(function (item) {
    return { offer: item.offer, score: item.score };
  });
}

/** Trouve des mentors alumni compatibles avec un profil étudiant. */
function getRecommendedMentorsForStudent(profile, limit) {
  const alumni = getAllAlumni().filter(function (a) { return a.mentoring; });
  const skills = ((profile && profile.skills) || []).map(function (s) { return s.toLowerCase(); });
  const objective = ((profile && profile.objective) || "").toLowerCase();

  const scored = alumni.map(function (a) {
    let score = 0;
    const aSkills = (a.skills || []).map(function (s) { return s.toLowerCase(); });
    aSkills.forEach(function (as) {
      if (skills.some(function (ss) { return as.indexOf(ss) !== -1 || ss.indexOf(as) !== -1; })) score += 2;
    });
    const role = (a.currentRole || "").toLowerCase();
    if (objective && role && (objective.indexOf("embar") !== -1 && role.indexOf("embar") !== -1)) score += 3;
    return { mentor: a, score: score };
  });

  scored.sort(function (a, b) { return b.score - a.score; });
  return scored.slice(0, limit || 2);
}

/** Compte les compétences demandées dans les offres (pour dashboard université). */
function getTopMarketSkills(limit) {
  const offers = getAllOffers();
  const counts = {};
  offers.forEach(function (o) {
    (o.skills || []).forEach(function (skill) {
      const key = skill.trim();
      if (!key) return;
      counts[key] = (counts[key] || 0) + 1;
    });
  });
  return Object.keys(counts)
    .map(function (k) { return { skill: k, count: counts[k] }; })
    .sort(function (a, b) { return b.count - a.count; })
    .slice(0, limit || 6);
}

/** Initialise les boutons/éléments [data-soon] avec une alerte honnête. */
function initSoonButtons() {
  document.querySelectorAll("[data-soon]").forEach(function (el) {
    el.addEventListener("click", function (e) {
      e.preventDefault();
      alert("Fonctionnalité « " + el.getAttribute("data-soon") + " » : bientôt disponible (hors MVP).");
    });
  });
}
