/**
 * api.js - Couche d'accès aux données (abstraction)
 * -------------------------------------------------
 * Toutes les pages passent par ce fichier pour lire/écrire les données.
 * Aujourd'hui : données de démonstration + localStorage.
 * Plus tard : remplacer l'intérieur des fonctions par des appels Supabase
 * sans changer le reste de l'application.
 */

const DB_KEY = "skillbridge_db_v1";
const SESSION_KEY = "skillbridge_session";

/* =========================
   Initialisation / stockage
   ========================= */

/**
 * Charge la base locale. Si elle n'existe pas, on initialise avec les données de démo.
 */
function getDB() {
  const raw = localStorage.getItem(DB_KEY);
  if (raw) {
    try {
      return JSON.parse(raw);
    } catch (e) {
      // Si les données sont cassées, on réinitialise proprement
      console.warn("Données locales invalides, réinitialisation.");
    }
  }
  // Copie des données de démo (deep copy simple)
  const initialDB = JSON.parse(JSON.stringify(SKILLBRIDGE_DEMO_DATA));
  localStorage.setItem(DB_KEY, JSON.stringify(initialDB));
  return initialDB;
}

/** Sauvegarde la base locale. */
function saveDB(db) {
  localStorage.setItem(DB_KEY, JSON.stringify(db));
}

/** Génère un ID simple (suffisant pour un MVP local). */
function generateId(prefix) {
  return prefix + "_" + Date.now() + "_" + Math.floor(Math.random() * 10000);
}

/* =========================
   Session (utilisateur connecté)
   ========================= */

function getSession() {
  const raw = localStorage.getItem(SESSION_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch (e) {
    return null;
  }
}

function setSession(user) {
  // On ne stocke que le nécessaire en session (pas le mot de passe)
  const safeUser = {
    id: user.id,
    role: user.role,
    name: user.name,
    email: user.email,
    avatar: user.avatar,
    headline: user.headline || ""
  };
  localStorage.setItem(SESSION_KEY, JSON.stringify(safeUser));
  return safeUser;
}

function clearSession() {
  localStorage.removeItem(SESSION_KEY);
}

function getCurrentUser() {
  return getSession();
}

/* =========================
   Utilisateurs / Auth (démo)
   ========================= */

function findUserByEmail(email) {
  const db = getDB();
  return db.users.find(function (u) {
    return u.email.toLowerCase() === String(email).toLowerCase();
  }) || null;
}

function getUserById(userId) {
  const db = getDB();
  return db.users.find(function (u) { return u.id === userId; }) || null;
}

/**
 * Connexion (mode démo local).
 * Retourne { ok, user|error }.
 */
function loginUser(email, password) {
  const user = findUserByEmail(email);
  if (!user) {
    return { ok: false, error: "Aucun compte trouvé avec cet email." };
  }
  if (user.password !== password) {
    return { ok: false, error: "Mot de passe incorrect." };
  }
  const sessionUser = setSession(user);
  return { ok: true, user: sessionUser };
}

/**
 * Inscription (mode démo local).
 * payload: { name, email, password, role, headline }
 */
function registerUser(payload) {
  const db = getDB();
  const exists = findUserByEmail(payload.email);
  if (exists) {
    return { ok: false, error: "Un compte existe déjà avec cet email." };
  }

  const user = {
    id: generateId("u_" + payload.role),
    role: payload.role,
    name: payload.name.trim(),
    email: payload.email.trim().toLowerCase(),
    password: payload.password, // Démo uniquement (en vrai: Supabase Auth)
    avatar: makeAvatar(payload.name),
    headline: payload.headline ? payload.headline.trim() : "",
    location: payload.location ? payload.location.trim() : ""
  };

  db.users.push(user);

  // Crée un profil vide selon le rôle
  createEmptyProfileForUser(db, user, payload);

  saveDB(db);
  const sessionUser = setSession(user);
  return { ok: true, user: sessionUser };
}

/** Crée les initiales pour l'avatar. */
function makeAvatar(name) {
  if (!name) return "SB";
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map(function (p) { return p[0].toUpperCase(); }).join("");
}

/** Crée un profil par défaut selon le rôle. */
function createEmptyProfileForUser(db, user, payload) {
  if (user.role === "student") {
    db.studentProfiles.push({
      userId: user.id,
      degree: payload.degree || "",
      specialty: payload.specialty || "",
      experience: "",
      objective: payload.objective || "",
      skills: [],
      projects: [],
      lookingFor: ""
    });
  } else if (user.role === "company") {
    db.companyProfiles.push({
      userId: user.id,
      companyName: user.name,
      sector: payload.sector || "",
      size: "",
      about: "",
      website: ""
    });
  } else if (user.role === "university") {
    db.universityProfiles.push({
      userId: user.id,
      institutionName: user.name,
      department: payload.department || "",
      about: ""
    });
  } else if (user.role === "alumni") {
    db.alumniProfiles.push({
      userId: user.id,
      degree: payload.degree || "",
      currentRole: payload.currentRole || "",
      company: payload.companyName || "",
      yearsExperience: 0,
      skills: [],
      mentoring: true,
      bio: ""
    });
  }
}

/* =========================
   Profils
   ========================= */

function getStudentProfile(userId) {
  const db = getDB();
  return db.studentProfiles.find(function (p) { return p.userId === userId; }) || null;
}
function getCompanyProfile(userId) {
  const db = getDB();
  return db.companyProfiles.find(function (p) { return p.userId === userId; }) || null;
}
function getUniversityProfile(userId) {
  const db = getDB();
  return db.universityProfiles.find(function (p) { return p.userId === userId; }) || null;
}
function getAlumniProfile(userId) {
  const db = getDB();
  return db.alumniProfiles.find(function (p) { return p.userId === userId; }) || null;
}

function updateStudentProfile(userId, updates) {
  const db = getDB();
  const profile = db.studentProfiles.find(function (p) { return p.userId === userId; });
  if (!profile) return null;
  Object.assign(profile, updates);
  saveDB(db);
  return profile;
}

/* =========================
   Offres & candidatures
   ========================= */

function getAllOffers() {
  const db = getDB();
  // On renvoie une copie pour éviter les modifications accidentelles
  return db.offers.slice().sort(function (a, b) {
    return (b.createdAt || "").localeCompare(a.createdAt || "");
  });
}

function getOfferById(offerId) {
  const db = getDB();
  return db.offers.find(function (o) { return o.id === offerId; }) || null;
}

function getOffersByCompany(companyId) {
  return getAllOffers().filter(function (o) { return o.companyId === companyId; });
}

function createOffer(offerData) {
  const db = getDB();
  const offer = {
    id: generateId("off"),
    companyId: offerData.companyId,
    companyName: offerData.companyName,
    title: offerData.title.trim(),
    type: offerData.type,
    location: offerData.location.trim(),
    duration: offerData.duration.trim(),
    description: offerData.description.trim(),
    skills: offerData.skills || [],
    status: "open",
    createdAt: new Date().toISOString().slice(0, 10)
  };
  db.offers.unshift(offer);
  saveDB(db);
  return offer;
}

function getApplicationsByStudent(studentId) {
  const db = getDB();
  return db.applications.filter(function (a) { return a.studentId === studentId; });
}

function getApplicationsByCompany(companyId) {
  const db = getDB();
  return db.applications.filter(function (a) { return a.companyId === companyId; });
}

function getApplicationsForOffer(offerId) {
  const db = getDB();
  return db.applications.filter(function (a) { return a.offerId === offerId; });
}

function hasStudentApplied(studentId, offerId) {
  const db = getDB();
  return db.applications.some(function (a) {
    return a.studentId === studentId && a.offerId === offerId;
  });
}

function createApplication({ offerId, studentId, companyId, message }) {
  const db = getDB();
  if (hasStudentApplied(studentId, offerId)) {
    return { ok: false, error: "Vous avez déjà postulé à cette offre." };
  }
  const app = {
    id: generateId("app"),
    offerId: offerId,
    studentId: studentId,
    companyId: companyId,
    status: "Envoyée",
    message: message || "",
    createdAt: new Date().toISOString().slice(0, 10)
  };
  db.applications.push(app);
  saveDB(db);
  return { ok: true, application: app };
}

/** Met à jour le statut d'une candidature (côté entreprise). */
function updateApplicationStatus(applicationId, newStatus) {
  const db = getDB();
  const app = db.applications.find(function (a) { return a.id === applicationId; });
  if (!app) return { ok: false, error: "Candidature introuvable." };
  app.status = newStatus;
  saveDB(db);
  return { ok: true, application: app };
}

/* =========================
   Alumni / recommandations
   ========================= */

function getAllAlumni() {
  const db = getDB();
  // On joint le profil alumni avec les infos utilisateur
  return db.alumniProfiles.map(function (profile) {
    const user = db.users.find(function (u) { return u.id === profile.userId; });
    return Object.assign({}, profile, {
      name: user ? user.name : "Alumni",
      email: user ? user.email : "",
      avatar: user ? user.avatar : "AL"
    });
  });
}

/* =========================
   Dashboard helpers
   ========================= */

function getStudentDashboardData(studentId) {
  const profile = getStudentProfile(studentId);
  const applications = getApplicationsByStudent(studentId);
  const offers = getAllOffers();
  return { profile: profile, applications: applications, offers: offers };
}

function getCompanyDashboardData(companyId) {
  return {
    offers: getOffersByCompany(companyId),
    applications: getApplicationsByCompany(companyId)
  };
}
