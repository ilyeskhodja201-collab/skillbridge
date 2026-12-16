/**
 * auth.js - Logique d'inscription et de connexion
 * -----------------------------------------------
 * Gère les formulaires login/register, la session locale
 * et la redirection selon le rôle.
 *
 * Dépend de: data.js, api.js
 */

/** Retourne l'URL du tableau de bord selon le rôle. */
function getDashboardUrl(role) {
  const map = {
    student: "dashboard-student.html",
    company: "dashboard-company.html",
    university: "dashboard-university.html",
    alumni: "dashboard-alumni.html"
  };
  return map[role] || "dashboard-student.html";
}

/** Redirige vers le dashboard du rôle. */
function redirectToDashboard(role) {
  window.location.href = getDashboardUrl(role);
}

/** Affiche un message dans le bloc #formMessage. */
function showFormMessage(text, type) {
  const box = document.getElementById("formMessage");
  if (!box) return;
  box.textContent = text;
  box.className = "form-message show " + (type || "error");
}

/** Cache le message. */
function clearFormMessage() {
  const box = document.getElementById("formMessage");
  if (!box) return;
  box.textContent = "";
  box.className = "form-message";
}

/** Récupère un paramètre de l'URL (?role=student). */
function getUrlParam(name) {
  const params = new URLSearchParams(window.location.search);
  return params.get(name);
}

/** Valide un email simplement. */
function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/* =========================
   Initialisation
   ========================= */
document.addEventListener("DOMContentLoaded", function () {
  // Si déjà connecté, on envoie vers le dashboard
  const current = getCurrentUser();
  const page = window.location.pathname;

  if (current && (page.includes("login.html") || page.includes("register.html"))) {
    // Déjà connecté -> dashboard
    redirectToDashboard(current.role);
    return;
  }

  initLoginForm();
  initRegisterForm();
  initRoleSelector();
  initDemoButtons();
  initPasswordToggles();
});

/* =========================
   Connexion
   ========================= */
function initLoginForm() {
  const form = document.getElementById("loginForm");
  if (!form) return;

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    clearFormMessage();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    // Validation simple
    if (!email || !password) {
      showFormMessage("Veuillez remplir tous les champs.", "error");
      return;
    }
    if (!isValidEmail(email)) {
      showFormMessage("Veuillez entrer une adresse email valide.", "error");
      return;
    }

    // Tentative de connexion via la couche API (localStorage pour le MVP)
    const result = loginUser(email, password);
    if (!result.ok) {
      showFormMessage(result.error, "error");
      return;
    }

    // Succès -> redirection selon le rôle
    showFormMessage("Connexion réussie. Redirection...", "success");
    setTimeout(function () {
      redirectToDashboard(result.user.role);
    }, 500);
  });
}

/* =========================
   Inscription
   ========================= */
function initRegisterForm() {
  const form = document.getElementById("registerForm");
  if (!form) return;

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    clearFormMessage();

    const name = document.getElementById("name").value.trim();
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;
    const passwordConfirm = document.getElementById("passwordConfirm").value;
    const role = getSelectedRole();

    // Champs optionnels selon le rôle
    const degree = getValue("degree");
    const specialty = getValue("specialty");
    const objective = getValue("objective");
    const sector = getValue("sector");
    const department = getValue("department");
    const currentRole = getValue("currentRole");
    const companyName = getValue("companyName");

    // Validations
    if (!name || !email || !password || !passwordConfirm) {
      showFormMessage("Veuillez remplir tous les champs obligatoires.", "error");
      return;
    }
    if (!role) {
      showFormMessage("Veuillez choisir un type de compte.", "error");
      return;
    }
    if (!isValidEmail(email)) {
      showFormMessage("Veuillez entrer une adresse email valide.", "error");
      return;
    }
    if (password.length < 6) {
      showFormMessage("Le mot de passe doit contenir au moins 6 caractères.", "error");
      return;
    }
    if (password !== passwordConfirm) {
      showFormMessage("Les mots de passe ne correspondent pas.", "error");
      return;
    }

    // Petite validation métier par rôle (simple)
    if (role === "student" && !degree) {
      showFormMessage("Indiquez votre diplôme / niveau d'étude.", "error");
      return;
    }
    if (role === "company" && !sector) {
      showFormMessage("Indiquez le secteur de votre entreprise.", "error");
      return;
    }
    if (role === "university" && !department) {
      showFormMessage("Indiquez le département ou la filière.", "error");
      return;
    }
    if (role === "alumni" && !currentRole) {
      showFormMessage("Indiquez votre poste actuel.", "error");
      return;
    }

    // Création du compte via la couche API (localStorage)
    const result = registerUser({
      name: name,
      email: email,
      password: password,
      role: role,
      headline: buildHeadline(role, { degree: degree, sector: sector, department: department, currentRole: currentRole }),
      degree: degree,
      specialty: specialty,
      objective: objective,
      sector: sector,
      department: department,
      currentRole: currentRole,
      companyName: companyName
    });

    if (!result.ok) {
      showFormMessage(result.error, "error");
      return;
    }

    showFormMessage("Compte créé avec succès ! Redirection vers votre espace...", "success");
    setTimeout(function () {
      redirectToDashboard(result.user.role);
    }, 600);
  });
}

/** Récupère la valeur d'un champ par id (ou chaîne vide). */
function getValue(id) {
  const el = document.getElementById(id);
  return el ? el.value.trim() : "";
}

/** Rôle sélectionné dans le formulaire. */
function getSelectedRole() {
  const checked = document.querySelector('input[name="role"]:checked');
  return checked ? checked.value : "";
}

/** Construit un titre court selon le rôle. */
function buildHeadline(role, data) {
  if (role === "student") return data.degree || "Étudiant";
  if (role === "company") return data.sector ? "Entreprise · " + data.sector : "Entreprise";
  if (role === "university") return data.department ? "Université · " + data.department : "Université";
  if (role === "alumni") return data.currentRole || "Alumni";
  return "";
}

/* =========================
   Sélecteur de rôle (affiche les champs adaptés)
   ========================= */
function initRoleSelector() {
  const radios = document.querySelectorAll('input[name="role"]');
  if (!radios.length) return;

  // Pré-sélection depuis l'URL ?role=student
  const roleFromUrl = getUrlParam("role");
  if (roleFromUrl) {
    const target = document.querySelector('input[name="role"][value="' + roleFromUrl + '"]');
    if (target) target.checked = true;
  }

  radios.forEach(function (radio) {
    radio.addEventListener("change", updateRoleFields);
  });

  // Appliquer au chargement
  updateRoleFields();
}

/** Affiche/masque les groupes de champs selon le rôle. */
function updateRoleFields() {
  const role = getSelectedRole();
  const allGroups = document.querySelectorAll("[data-role-group]");
  allGroups.forEach(function (group) {
    const roles = group.getAttribute("data-role-group").split(",");
    const visible = role && roles.indexOf(role) !== -1;
    group.style.display = visible ? "" : "none";

    // Gérer required sur les inputs à l'intérieur
    const inputs = group.querySelectorAll("[data-required-for]");
    inputs.forEach(function (input) {
      const forRoles = input.getAttribute("data-required-for").split(",");
      input.required = visible && forRoles.indexOf(role) !== -1;
    });
  });
}

/* =========================
   Boutons "Comptes démo"
   ========================= */
function initDemoButtons() {
  const buttons = document.querySelectorAll("[data-demo-email]");
  if (!buttons.length) return;

  buttons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      const email = btn.getAttribute("data-demo-email");
      const password = btn.getAttribute("data-demo-password") || "demo123";
      const emailInput = document.getElementById("email");
      const passInput = document.getElementById("password");
      if (emailInput) emailInput.value = email;
      if (passInput) passInput.value = password;
      clearFormMessage();
      // Petit feedback visuel
      showFormMessage("Compte démo pré-rempli. Cliquez sur « Se connecter ».", "success");
    });
  });
}

/* =========================
   Afficher / masquer mot de passe
   ========================= */
function initPasswordToggles() {
  const toggles = document.querySelectorAll("[data-toggle-password]");
  toggles.forEach(function (btn) {
    btn.addEventListener("click", function () {
      const targetId = btn.getAttribute("data-toggle-password");
      const input = document.getElementById(targetId);
      if (!input) return;
      const isHidden = input.type === "password";
      input.type = isHidden ? "text" : "password";
      btn.setAttribute("aria-label", isHidden ? "Masquer le mot de passe" : "Afficher le mot de passe");
      btn.textContent = isHidden ? "Masquer" : "Voir";
    });
  });
}

/* =========================
   Déconnexion (utilisée sur les dashboards)
   ========================= */
function logout() {
  clearSession();
  // Depuis une page dans /pages
  window.location.href = "login.html";
}