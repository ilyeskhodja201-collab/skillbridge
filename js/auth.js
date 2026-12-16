/**
 * auth.js - Logique d'inscription et de connexion
 * G?re les formulaires login/register, la session locale,
 * la redirection selon le r?le, et la v?rification email (d?mo).
 *
 * D?pend de: data.js, api.js
 */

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

function redirectToDashboard(role) {
  window.location.href = getDashboardUrl(role);
}

function showFormMessage(text, type) {
  const box = document.getElementById("formMessage");
  if (!box) return;
  box.textContent = text;
  box.className = "form-message show " + (type || "error");
}

function clearFormMessage() {
  const box = document.getElementById("formMessage");
  if (!box) return;
  box.textContent = "";
  box.className = "form-message";
}

function getUrlParam(name) {
  const params = new URLSearchParams(window.location.search);
  return params.get(name);
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

document.addEventListener("DOMContentLoaded", function () {
  const current = getCurrentUser();
  const page = window.location.pathname;
  if (current && (page.includes("login.html") || page.includes("register.html"))) {
    redirectToDashboard(current.role);
    return;
  }
  initLoginForm();
  initRegisterForm();
  initRoleSelector();
  initDemoButtons();
  initPasswordToggles();
});

function initLoginForm() {
  const form = document.getElementById("loginForm");
  if (!form) return;
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    clearFormMessage();
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value.trim();

    if (!email || !password) { showFormMessage("Veuillez remplir tous les champs.", "error"); return; }
    if (!isValidEmail(email)) { showFormMessage("Veuillez entrer une adresse email valide.", "error"); return; }

    const result = loginUser(email, password);
    if (!result.ok) { showFormMessage(result.error, "error"); return; }

    showFormMessage("Connexion r?ussie. Redirection...", "success");
    setTimeout(function () { redirectToDashboard(result.user.role); }, 400);
  });
}

function initRegisterForm() {
  const form = document.getElementById("registerForm");
  if (!form) return;

  let pendingEmail = "";

  function showVerifyBox(email, demoCode) {
    pendingEmail = email;
    const box = document.getElementById("verifyBox");
    const label = document.getElementById("verifyEmailLabel");
    const demo = document.getElementById("verifyDemoCode");
    if (label) label.textContent = email;
    if (demo) {
      demo.style.display = demoCode ? "block" : "none";
      demo.textContent = demoCode ? ("Code de v?rification (d?mo) : " + demoCode) : "";
    }
    if (box) box.style.display = "block";
    form.style.display = "none";
    clearFormMessage();
    const codeInput = document.getElementById("verifyCode");
    if (codeInput) codeInput.focus();
  }

  function hideVerifyBox() {
    const box = document.getElementById("verifyBox");
    if (box) box.style.display = "none";
    form.style.display = "block";
  }

  const verifyBtn = document.getElementById("verifyCodeBtn");
  if (verifyBtn) {
    verifyBtn.addEventListener("click", function () {
      const code = (document.getElementById("verifyCode") || {}).value || "";
      if (!pendingEmail) { showFormMessage("Aucune inscription en attente.", "error"); return; }
      if (!String(code).trim()) { showFormMessage("Veuillez saisir le code de v?rification.", "error"); return; }
      const result = verifyEmailCode(pendingEmail, code);
      if (!result.ok) { showFormMessage(result.error, "error"); return; }
      showFormMessage("Email v?rifi?. Compte cr?? ! Redirection...", "success");
      setTimeout(function () { redirectToDashboard(result.user.role); }, 600);
    });
  }

  const resendBtn = document.getElementById("resendCodeBtn");
  if (resendBtn) {
    resendBtn.addEventListener("click", function () {
      if (!pendingEmail) return;
      const r = resendVerificationCode(pendingEmail);
      if (!r.ok) { showFormMessage(r.error, "error"); return; }
      const demo = document.getElementById("verifyDemoCode");
      if (demo) { demo.style.display = "block"; demo.textContent = "Nouveau code (d?mo) : " + r.demoCode; }
      showFormMessage("Nouveau code g?n?r? (d?mo).", "success");
    });
  }

  const editBtn = document.getElementById("editRegisterBtn");
  if (editBtn) {
    editBtn.addEventListener("click", function () {
      hideVerifyBox();
      showFormMessage("Vous pouvez modifier votre email puis relancer l'inscription.", "success");
    });
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    clearFormMessage();

    const name = document.getElementById("name").value.trim();
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;
    const passwordConfirm = document.getElementById("passwordConfirm").value;
    const role = getSelectedRole();

    const degree = getValue("degree");
    const specialty = getValue("specialty");
    const objective = getValue("objective");
    const sector = getValue("sector");
    const department = getValue("department") || getValue("teacherDept");
    const currentRole = getValue("currentRole");
    const companyName = getValue("companyName") || getValue("teacherInstitution");

    if (!name || !email || !password || !passwordConfirm) { showFormMessage("Veuillez remplir tous les champs obligatoires.", "error"); return; }
    if (!role) { showFormMessage("Veuillez choisir un type de compte.", "error"); return; }
    if (!isValidEmail(email)) { showFormMessage("Veuillez entrer une adresse email valide.", "error"); return; }
    if (password.length < 6) { showFormMessage("Le mot de passe doit contenir au moins 6 caract?res.", "error"); return; }
    if (password !== passwordConfirm) { showFormMessage("Les mots de passe ne correspondent pas.", "error"); return; }

    if (role === "student" && !degree) { showFormMessage("Indiquez votre dipl?me / niveau d'?tude.", "error"); return; }
    if (role === "company" && !sector) { showFormMessage("Indiquez le secteur de votre entreprise.", "error"); return; }
    if (role === "university" && !department) { showFormMessage("Indiquez le d?partement ou la fili?re.", "error"); return; }
    if (role === "alumni" && !currentRole) { showFormMessage("Indiquez votre poste actuel.", "error"); return; }
    if (role === "teacher" && !department) { showFormMessage("Indiquez votre d?partement / mati?re.", "error"); return; }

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

    if (!result.ok) { showFormMessage(result.error, "error"); return; }

    if (result.verificationRequired) {
      showFormMessage("Code de v?rification g?n?r? (d?mo). Saisissez-le pour activer le compte.", "success");
      showVerifyBox(result.email, result.demoCode);
      return;
    }

    showFormMessage("Compte cr?? avec succ?s ! Redirection vers votre espace...", "success");
    setTimeout(function () { redirectToDashboard(result.user.role); }, 600);
  });
}

function getValue(id) {
  const el = document.getElementById(id);
  return el ? el.value.trim() : "";
}

function getSelectedRole() {
  const checked = document.querySelector('input[name="role"]:checked');
  return checked ? checked.value : "";
}

function buildHeadline(role, data) {
  if (role === "student") return data.degree || "?tudiant";
  if (role === "company") return data.sector ? "Entreprise ? " + data.sector : "Entreprise";
  if (role === "university") return data.department ? "Universit? ? " + data.department : "Universit?";
  if (role === "alumni") return data.currentRole || "Alumni";
  if (role === "teacher") return "Professeur / Encadrant";
  return "";
}

function initRoleSelector() {
  const radios = document.querySelectorAll('input[name="role"]');
  if (!radios.length) return;
  const preset = getUrlParam("role");
  if (preset) {
    const target = document.querySelector('input[name="role"][value="' + preset + '"]');
    if (target) target.checked = true;
  }
  radios.forEach(function (radio) { radio.addEventListener("change", updateRoleFields); });
  updateRoleFields();
}

function updateRoleFields() {
  const role = getSelectedRole();
  const allGroups = document.querySelectorAll("[data-role-group]");
  allGroups.forEach(function (group) {
    const roles = group.getAttribute("data-role-group").split(",").map(function (s) { return s.trim(); });
    const visible = role && roles.indexOf(role) !== -1;
    group.style.display = visible ? "" : "none";
    const inputs = group.querySelectorAll("[data-required-for]");
    inputs.forEach(function (input) {
      const neededRoles = input.getAttribute("data-required-for").split(",").map(function (s) { return s.trim(); });
      input.required = !!(role && neededRoles.indexOf(role) !== -1);
    });
  });
}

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
      showFormMessage("Compte d?mo pr?-rempli. Cliquez sur ? Se connecter ?.", "success");
    });
  });
}

function initPasswordToggles() {
  const toggles = document.querySelectorAll("[data-toggle-password]");
  toggles.forEach(function (btn) {
    btn.addEventListener("click", function () {
      const targetId = btn.getAttribute("data-toggle-password");
      const input = document.getElementById(targetId);
      if (!input) return;
      const isHidden = input.type === "password";
      input.type = isHidden ? "text" : "password";
      btn.textContent = isHidden ? "Masquer" : "Voir";
    });
  });
}

function logout() {
  clearSession();
  window.location.href = "../index.html";
}
