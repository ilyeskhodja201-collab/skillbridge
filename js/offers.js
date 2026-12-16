/**
 * offers.js - Logique des pages Offres / Création / Candidatures
 * --------------------------------------------------------------
 * Dépend de: data.js, api.js, guard.js, dashboard-common.js
 */

document.addEventListener("DOMContentLoaded", function () {
  const page = window.location.pathname;

  if (page.includes("offers.html")) initOffersPage();
  if (page.includes("offer-create.html")) initOfferCreatePage();
  if (page.includes("applications.html")) initApplicationsPage();
});

/* =========================
   PAGE: Liste des offres
   ========================= */
function initOffersPage() {
  const user = initDashboardPage(["student", "company", "university", "alumni"]);
  if (!user) return;

  // Adapter le lien retour / actions selon le rôle
  setupOffersPageByRole(user);

  // Remplir le filtre type
  populateTypeFilter();

  // Écouteurs filtres
  ["offerSearch", "offerType", "offerLocation"].forEach(function (id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener("input", function () { renderOffersList(user); });
    el.addEventListener("change", function () { renderOffersList(user); });
  });

  // Délégation pour le bouton Postuler
  const container = document.getElementById("offersList");
  if (container) {
    container.addEventListener("click", function (e) {
      const btn = e.target.closest("[data-apply-offer]");
      if (!btn) return;
      handleApplyClick(btn.getAttribute("data-apply-offer"), user);
    });
  }

  renderOffersList(user);
}

function setupOffersPageByRole(user) {
  const backLink = document.getElementById("backDashboardLink");
  if (backLink) backLink.href = getDashboardUrl(user.role);

  const createBtn = document.getElementById("createOfferBtn");
  if (createBtn) createBtn.style.display = user.role === "company" ? "inline-flex" : "none";

  const roleNote = document.getElementById("offersRoleNote");
  if (roleNote) {
    if (user.role === "student") {
      roleNote.className = "notice info";
      roleNote.textContent = "Consultez les offres et postulez en un clic. Votre candidature sera visible par l'entreprise (données démo locales).";
    } else if (user.role === "company") {
      roleNote.className = "notice info";
      roleNote.textContent = "Vous voyez toutes les offres de la plateforme. Pour publier une nouvelle offre, utilisez le bouton « Publier une offre ».";
    } else {
      roleNote.className = "notice info";
      roleNote.textContent = "Vue lecture : vous pouvez consulter les offres du marché pour suivre les besoins des entreprises.";
    }
  }
}

function populateTypeFilter() {
  const select = document.getElementById("offerType");
  if (!select) return;
  const offers = getAllOffers();
  const types = [];
  offers.forEach(function (o) {
    if (o.type && types.indexOf(o.type) === -1) types.push(o.type);
  });
  types.forEach(function (t) {
    const opt = document.createElement("option");
    opt.value = t;
    opt.textContent = t;
    select.appendChild(opt);
  });
}

function getOfferFilters() {
  return {
    search: (document.getElementById("offerSearch")?.value || "").trim().toLowerCase(),
    type: (document.getElementById("offerType")?.value || "").trim(),
    location: (document.getElementById("offerLocation")?.value || "").trim().toLowerCase()
  };
}

function renderOffersList(user) {
  const container = document.getElementById("offersList");
  const countEl = document.getElementById("offersCount");
  if (!container) return;

  const filters = getOfferFilters();
  let offers = getAllOffers();

  // Filtrage
  offers = offers.filter(function (o) {
    const hay = [o.title, o.companyName, o.description, (o.skills || []).join(" ")].join(" ").toLowerCase();
    const matchSearch = !filters.search || hay.indexOf(filters.search) !== -1;
    const matchType = !filters.type || o.type === filters.type;
    const matchLoc = !filters.location || (o.location || "").toLowerCase().indexOf(filters.location) !== -1;
    return matchSearch && matchType && matchLoc;
  });

  if (countEl) countEl.textContent = offers.length + " offre(s)";

  if (offers.length === 0) {
    container.innerHTML = '<div class="empty-state">Aucune offre ne correspond à votre recherche.</div>';
    return;
  }

  container.innerHTML = offers.map(function (offer) {
    return renderOfferCard(offer, user);
  }).join("");
}

function renderOfferCard(offer, user) {
  const skills = (offer.skills || []).slice(0, 6).map(function (s) {
    return '<span class="skill-tag">' + escapeHtml(s) + '</span>';
  }).join("");

  // Action selon le rôle
  let actionHtml = "";
  if (user.role === "student") {
    const already = hasStudentApplied(user.id, offer.id);
    if (already) {
      actionHtml = '<span class="offer-applied">✓ Candidature envoyée</span>';
    } else {
      actionHtml = '<button class="btn btn-primary btn-sm" data-apply-offer="' + escapeHtml(offer.id) + '">Postuler</button>';
    }
  } else if (user.role === "company" && offer.companyId === user.id) {
    const appCount = getApplicationsForOffer(offer.id).length;
    actionHtml = '<span class="badge badge-info">' + appCount + ' candidature(s)</span><a class="btn btn-outline btn-sm" href="applications.html">Voir candidatures</a>';
  } else if (user.role === "company") {
    actionHtml = '<span class="badge badge-soon">Offre d\'une autre entreprise</span>';
  } else {
    actionHtml = '<span class="badge badge-info">Lecture seule</span>';
  }

  return '<article class="offer-card">' +
    '<div class="offer-card-top">' +
      '<div>' +
        '<p class="offer-company">' + escapeHtml(offer.companyName) + '</p>' +
        '<h3 class="offer-title">' + escapeHtml(offer.title) + '</h3>' +
      '</div>' +
      '<span class="badge ' + (offer.status === "open" ? "badge-success" : "badge-soon") + '">' + (offer.status === "open" ? "Ouverte" : escapeHtml(offer.status)) + '</span>' +
    '</div>' +
    '<div class="offer-meta">' +
      '<span>📍 ' + escapeHtml(offer.location || "Non précisé") + '</span>' +
      '<span>🕒 ' + escapeHtml(offer.duration || "Durée non précisée") + '</span>' +
      '<span>📄 ' + escapeHtml(offer.type || "Type") + '</span>' +
    '</div>' +
    '<p class="offer-desc">' + escapeHtml(offer.description || "") + '</p>' +
                    '<p class="offer-meta" style="margin-top:8px;"><strong>Mode de s?lection :</strong> ' + escapeHtml(offer.hiringProcess || "Entretien") + (offer.hiringDetails ? ' ? ' + escapeHtml(offer.hiringDetails) : '') + '</p>' +
    '<div class="skills-tags">' + skills + '</div>' +
    '<div class="offer-actions">' + actionHtml + '</div>' +
  '</article>';
}

function handleApplyClick(offerId, user) {
  if (user.role !== "student") return;
  const offer = getOfferById(offerId);
  if (!offer) {
    showPageNotice("Offre introuvable.", "error");
    return;
  }
  if (hasStudentApplied(user.id, offerId)) {
    showPageNotice("Vous avez déjà postulé à cette offre.", "warn");
    return;
  }

  // Message simple (prompt natif = action réelle sans UI complexe)
  const defaultMsg = "Bonjour, votre offre correspond à mon profil et à mon objectif. Je serais ravi(e) d'échanger avec vous.";
  const message = window.prompt("Message de candidature (optionnel) :", defaultMsg);
  if (message === null) return; // Annulé

  const result = createApplication({
    offerId: offer.id,
    studentId: user.id,
    companyId: offer.companyId,
    message: message.trim()
  });

  if (!result.ok) {
    showPageNotice(result.error, "error");
    return;
  }

  showPageNotice("Candidature envoyée avec succès pour « " + offer.title + " ». L'entreprise pourra la consulter dans son espace.", "success");
  renderOffersList(user);
}

/* =========================
   PAGE: Création d'offre
   ========================= */
function initOfferCreatePage() {
  const user = initDashboardPage(["company"]);
  if (!user) return;

  // Pré-remplir le nom d'entreprise
  const companyProfile = getCompanyProfile(user.id);
  const companyNameInput = document.getElementById("companyName");
  if (companyNameInput) companyNameInput.value = (companyProfile && companyProfile.companyName) || user.name;

  const form = document.getElementById("offerCreateForm");
  if (!form) return;

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    clearPageNotice();

    const title = document.getElementById("offerTitle").value.trim();
    const type = document.getElementById("offerType").value.trim();
    const location = document.getElementById("offerLocation").value.trim();
    const duration = document.getElementById("offerDuration").value.trim();
    const description = document.getElementById("offerDescription").value.trim();
  const hiringProcess = ((document.getElementById("offerHiringProcess") || {}).value || "Entretien").trim();
  const hiringDetails = ((document.getElementById("offerHiringDetails") || {}).value || "").trim();
    const skillsRaw = document.getElementById("offerSkills").value.trim();

    if (!title || !type || !location || !duration || !description || !skillsRaw) {
      showPageNotice("Veuillez remplir tous les champs obligatoires.", "error");
      return;
    }

    const skills = skillsRaw.split(",").map(function (s) { return s.trim(); }).filter(Boolean);
    if (skills.length === 0) {
      showPageNotice("Ajoutez au moins une compétence (séparées par des virgules).", "error");
      return;
    }

    const companyName = (companyProfile && companyProfile.companyName) || user.name;
    const offer = createOffer({
      companyId: user.id,
      companyName: companyName,
      title: title,
      type: type,
      location: location,
      duration: duration,
      description: description,
      skills: skills
    });

    // Afficher succès + lien
    form.reset();
    document.getElementById("companyName").value = companyName;
    showPageNotice("Offre publiée avec succès : « " + offer.title + " ». Elle est maintenant visible dans la liste des offres.", "success");

    // Ajouter un aperçu rapide
    const preview = document.getElementById("createdOfferPreview");
    if (preview) {
      preview.style.display = "block";
      preview.innerHTML =
        '<div class="panel-header"><div><h2>Offre publiée</h2><p>Votre offre a été enregistrée (localStorage).</p></div><span class="badge badge-success">Publiée</span></div>' +
        '<div class="list-item" style="background:#fff;">' +
          '<div>' +
            '<p class="list-item-title">' + escapeHtml(offer.title) + '</p>' +
            '<p class="list-item-meta">' + escapeHtml(offer.companyName) + ' · ' + escapeHtml(offer.location) + ' · ' + escapeHtml(offer.type) + '</p>' +
            '<p class="list-item-meta" style="margin-top:4px;">Compétences : ' + escapeHtml(offer.skills.join(", ")) + '</p>' +
          '</div>' +
          '<div class="list-item-right"><a class="btn btn-sm btn-outline" href="offers.html">Voir dans les offres</a></div>' +
        '</div>';
    }
  });
}

/* =========================
   PAGE: Candidatures (entreprise)
   ========================= */
function initApplicationsPage() {
  const user = initDashboardPage(["company"]);
  if (!user) return;

  // Filtre offre
  populateCompanyOfferFilter(user.id);

  const filter = document.getElementById("filterOffer");
  if (filter) {
    filter.addEventListener("change", function () { renderApplicationsList(user); });
  }

  // Délégation changement de statut
  const container = document.getElementById("applicationsList");
  if (container) {
    container.addEventListener("change", function (e) {
      const select = e.target.closest("[data-app-status]");
      if (!select) return;
      handleStatusChange(select.getAttribute("data-app-status"), select.value, user);
    });
  }

  renderApplicationsList(user);
}

function populateCompanyOfferFilter(companyId) {
  const select = document.getElementById("filterOffer");
  if (!select) return;
  const offers = getOffersByCompany(companyId);
  offers.forEach(function (o) {
    const opt = document.createElement("option");
    opt.value = o.id;
    opt.textContent = o.title;
    select.appendChild(opt);
  });
}

function renderApplicationsList(user) {
  const container = document.getElementById("applicationsList");
  const countEl = document.getElementById("applicationsCount");
  if (!container) return;

  const offerFilter = document.getElementById("filterOffer")?.value || "";
  let apps = getApplicationsByCompany(user.id);

  if (offerFilter) {
    apps = apps.filter(function (a) { return a.offerId === offerFilter; });
  }

  // Plus récentes d'abord
  apps.sort(function (a, b) { return (b.createdAt || "").localeCompare(a.createdAt || ""); });

  if (countEl) countEl.textContent = apps.length + " candidature(s)";

  if (apps.length === 0) {
    container.innerHTML = '<div class="empty-state">Aucune candidature reçue pour le moment. <br><span style="font-size:0.84rem;">Astuce : connectez-vous en tant qu\'étudiant (nadia@student.com / demo123) puis postulez à une offre.</span></div>';
    return;
  }

  container.innerHTML = apps.map(function (app) {
    return renderApplicationCard(app);
  }).join("");
}

function renderApplicationCard(app) {
  const offer = getOfferById(app.offerId);
  const student = getUserById(app.studentId);
  const profile = getStudentProfile(app.studentId) || {};
  const skills = (profile.skills || []).slice(0, 6);

  const statusOptions = ["Envoyée", "En cours d'étude", "Entretien", "Retenue", "Refusée"];
  const optionsHtml = statusOptions.map(function (s) {
    return '<option value="' + escapeHtml(s) + '"' + (app.status === s ? " selected" : "") + '>' + escapeHtml(s) + '</option>';
  }).join("");

  return '<article class="application-card">' +
    '<div class="app-top">' +
      '<div>' +
        '<p class="app-name">' + escapeHtml(student ? student.name : "Candidat") + '</p>' +
        '<p class="app-meta">' + escapeHtml(student ? student.email : "") + '</p>' +
        '<p class="app-meta"><strong>Offre :</strong> ' + escapeHtml(offer ? offer.title : "Offre supprimée") + '</p>' +
        '<p class="app-meta"><strong>Profil :</strong> ' + escapeHtml(profile.degree || "Diplôme non renseigné") +
          (profile.objective ? ' · Objectif : ' + escapeHtml(profile.objective) : '') + '</p>' +
      '</div>' +
      '<span class="badge ' + getStatusBadgeClass(app.status) + '">' + escapeHtml(app.status) + '</span>' +
    '</div>' +
    '<div class="skills-tags" style="margin-bottom:8px;">' +
      (skills.length ? skills.map(function (s) { return '<span class="skill-tag">' + escapeHtml(s) + '</span>'; }).join("") : '<span class="app-meta">Aucune compétence renseignée</span>') +
    '</div>' +
    (app.message ? '<div class="app-message"><strong>Message du candidat :</strong><br>' + escapeHtml(app.message) + '</div>' : '') +
    '<div class="app-footer">' +
      '<span class="app-meta">Candidature du ' + escapeHtml(formatDate(app.createdAt)) + '</span>' +
      '<div class="status-row">' +
        '<label class="app-meta" for="status-' + escapeHtml(app.id) + '">Statut :</label>' +
        '<select class="status-select" id="status-' + escapeHtml(app.id) + '" data-app-status="' + escapeHtml(app.id) + '">' + optionsHtml + '</select>' +
      '</div>' +
    '</div>' +
  '</article>';
}

function getStatusBadgeClass(status) {
  if (status === "Envoyée") return "badge-info";
  if (status === "En cours d'étude" || status === "Entretien") return "badge-warning";
  if (status === "Retenue") return "badge-success";
  if (status === "Refusée") return "badge-soon";
  return "badge-info";
}

function handleStatusChange(appId, newStatus, user) {
  const result = updateApplicationStatus(appId, newStatus);
  if (!result.ok) {
    showPageNotice(result.error, "error");
    return;
  }
  showPageNotice("Statut mis à jour : « " + newStatus + " ».", "success");
  renderApplicationsList(user);
}

/* =========================
   Notices (messages page)
   ========================= */
function showPageNotice(message, type) {
  const el = document.getElementById("pageNotice");
  if (!el) {
    alert(message);
    return;
  }
  el.className = "notice " + (type || "info");
  el.textContent = message;
  el.style.display = "block";
  // Scroll léger vers le message
  el.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function clearPageNotice() {
  const el = document.getElementById("pageNotice");
  if (!el) return;
  el.style.display = "none";
  el.textContent = "";
  el.className = "notice";
}
