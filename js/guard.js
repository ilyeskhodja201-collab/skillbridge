/**
 * guard.js - Protection des pages par rôle
 * ----------------------------------------
 * À inclure sur les pages privées (dashboards, profil, offres, etc.).
 * - Redirige vers login si l'utilisateur n'est pas connecté.
 * - Redirige vers le bon dashboard si le rôle ne correspond pas.
 *
 * Dépend de: api.js
 */

/**
 * Protège une page.
 * @param {string[]} allowedRoles - rôles autorisés (ex: ["student"])
 * @returns {object|null} l'utilisateur connecté, ou null si redirection
 */
function protectPage(allowedRoles) {
  const user = getCurrentUser();

  // Pas connecté -> page de connexion
  if (!user) {
    // On mémorise la page demandée (optionnel, simple)
    window.location.href = "login.html";
    return null;
  }

  // Connecté mais mauvais rôle -> son propre dashboard
  if (allowedRoles && allowedRoles.length > 0 && allowedRoles.indexOf(user.role) === -1) {
    window.location.href = getDashboardUrl(user.role);
    return null;
  }

  return user;
}

/** URL du dashboard selon le rôle (copie utilitaire pour les pages privées). */
function getDashboardUrl(role) {
  const map = {
    student: "dashboard-student.html",
    company: "dashboard-company.html",
    university: "dashboard-university.html",
    alumni: "dashboard-alumni.html",
    teacher: "dashboard-teacher.html"
  };
  return map[role] || "dashboard-student.html";
}

/**
 * Affiche les infos utilisateur dans le layout (nom, avatar, rôle).
 * Attend des éléments avec les IDs/classes :
 * - #userName, #userRole, #userAvatar
 */
function renderUserBadge(user) {
  if (!user) return;
  const nameEl = document.getElementById("userName");
  const roleEl = document.getElementById("userRole");
  const avatarEl = document.getElementById("userAvatar");

  if (nameEl) nameEl.textContent = user.name;
  if (roleEl) roleEl.textContent = getRoleLabel(user.role);
  if (avatarEl) avatarEl.textContent = user.avatar || "SB";
}

/** Libellé lisible du rôle. */
function getRoleLabel(role) {
  const labels = {
    student: "Étudiant",
    company: "Entreprise",
    university: "Université",
    alumni: "Alumni"
  };
  return labels[role] || role;
}

/** Déconnexion (accessible globalement). */
function logout() {
  clearSession();
  window.location.href = "login.html";
}

/**
 * Initialise le bouton de déconnexion s'il existe (#logoutBtn).
 */
function initLogoutButton() {
  const btn = document.getElementById("logoutBtn");
  if (!btn) return;
  btn.addEventListener("click", function (e) {
    e.preventDefault();
    logout();
  });
}
