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
      const db = JSON.parse(raw);
      return migrateDB(db);
    } catch (e) {
      // Si les données sont cassées, on réinitialise proprement
      console.warn("Données locales invalides, réinitialisation.");
    }
  }
  // Copie des données de démo (deep copy simple)
  const initialDB = migrateDB(JSON.parse(JSON.stringify(SKILLBRIDGE_DEMO_DATA)));
  localStorage.setItem(DB_KEY, JSON.stringify(initialDB));
  return initialDB;
}

/** Migration douce pour ajouter les nouvelles collections sans casser les données existantes. */
function migrateDB(db) {
  const defaults = {
    users: [], studentProfiles: [], companyProfiles: [], universityProfiles: [], alumniProfiles: [],
    offers: [], applications: [], promotions: [], partnerships: [], messages: [], posts: [], pendingVerifications: [], teacherProfiles: []
  };
  Object.keys(defaults).forEach(function (k) { if (!Array.isArray(db[k])) db[k] = JSON.parse(JSON.stringify(defaults[k])); });
  db.offers = db.offers.map(function (o) {
    return Object.assign({ hiringProcess: "Entretien", hiringDetails: "" }, o);
  });
  // Démo initiale pour les nouvelles fonctions
  if (db.promotions.length === 0 && db.users.some(function(u){return u.role==='university';})) {
    db.promotions = [
      { id:"promo_1", universityId:"u_university_1", name:"Licence Génie Industriel 2025-2026", year:"2025-2026", studentsCount:42, employmentRate:78, topSkills:["Automatisme","C","Gestion de projet"], notes:"Suivi semestriel en cours (démo)." },
      { id:"promo_2", universityId:"u_university_1", name:"Master Systèmes Embarqués 2025-2026", year:"2025-2026", studentsCount:28, employmentRate:84, topSkills:["C","STM32","RTOS"], notes:"Bonne insertion en stage (démo)." }
    ];
  }
  if (db.partnerships.length === 0 && db.users.some(function(u){return u.role==='university';})) {
    db.partnerships = [
      { id:"part_1", universityId:"u_university_1", companyName:"Atlas Tech Industries", contact:"contact@atlastech.com", type:"Stage / Alternance", status:"Actif", notes:"2 stages proposés cette année (démo)." },
      { id:"part_2", universityId:"u_university_1", companyName:"NovaIoT", contact:"rh@novaiot.example", type:"Projet + Stage", status:"En discussion", notes:"Partenariat sur projets IoT (démo)." }
    ];
  }
  if (db.posts.length === 0) {
    db.posts = [
      { id:"post_1", authorId:"u_alumni_1", authorName:"Yassine El Amrani", authorRole:"alumni", authorAvatar:"YA", content:"Conseil aux étudiants : commencez par un projet simple en C + capteur, puis documentez-le sur GitHub. C'est ce qui a fait la différence pour mon premier stage.", fileName:"", fileDataUrl:"", createdAt:"2026-04-08", likes:4 },
      { id:"post_2", authorId:"u_company_1", authorName:"Atlas Tech Industries", authorRole:"company", authorAvatar:"AT", content:"Nous recherchons des profils motivés en systèmes embarqués. Montrez vos projets concrets, même académiques. #emploi #stage", fileName:"", fileDataUrl:"", createdAt:"2026-04-09", likes:2 }
    ];
  }
  if (db.messages.length === 0) {
    db.messages = [
      { id:"msg_1", fromUserId:"u_student_1", toUserId:"u_alumni_1", content:"Bonjour Yassine, auriez-vous un conseil pour préparer un stage en systèmes embarqués ?", createdAt:"2026-04-10T09:30:00.000Z", read:false },
      { id:"msg_2", fromUserId:"u_alumni_1", toUserId:"u_student_1", content:"Bonjour Nadia ! Oui : travaille un petit projet STM32 + Git, et prépare un CV clair orienté projet.", createdAt:"2026-04-10T10:05:00.000Z", read:false }
    ];
  }
  // s'assurer qu'un compte démo est marqué vérifié
  db.users = db.users.map(function(u){ return Object.assign({ emailVerified: true }, u); });
  return db;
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
  if (user.emailVerified === false) {
    return { ok: false, error: "Email non vérifié. Veuillez saisir le code reçu.", needsVerification: true, email: user.email };
  }
  const session = setSession(user);
  return { ok: true, user: session };
}

function registerUser(payload) {
  const db = getDB();
  const email = payload.email.trim().toLowerCase();
  const exists = findUserByEmail(email);
  if (exists) {
    return { ok: false, error: "Un compte existe déjà avec cet email." };
  }
  db.pendingVerifications = (db.pendingVerifications || []).filter(function (p) { return p.email !== email; });

  const code = String(Math.floor(100000 + Math.random() * 900000));
  const pending = {
    id: generateId("ver"),
    email: email,
    code: code,
    createdAt: new Date().toISOString(),
    payload: {
      role: payload.role,
      name: payload.name.trim(),
      email: email,
      password: payload.password, // MVP démo uniquement
      avatar: getInitials(payload.name),
      headline: payload.headline || "",
      degree: payload.degree || "",
      objective: payload.objective || "",
      companyName: payload.companyName || payload.name.trim(),
      sector: payload.sector || "",
      location: payload.location || "",
      department: payload.department || "",
      currentRole: payload.currentRole || "",
      company: payload.company || "",
      gradYear: payload.gradYear || "",
      bio: payload.bio || ""
    }
  };
  db.pendingVerifications.push(pending);
  saveDB(db);
  console.info("[SkillBridge démo] Code de vérification pour", email, ":", code);
  return { ok: true, verificationRequired: true, email: email, pendingId: pending.id, demoCode: code };
}

/** Vérifie le code email et crée le compte. */
function verifyEmailCode(email, code) {
  const db = getDB();
  const pending = (db.pendingVerifications || []).find(function (p) {
    return p.email === String(email).trim().toLowerCase();
  });
  if (!pending) return { ok: false, error: "Aucune demande d'inscription trouvée pour cet email." };
  if (String(pending.code) !== String(code).trim()) return { ok: false, error: "Code invalide. Vérifiez le code reçu." };
  const ageMin = (Date.now() - new Date(pending.createdAt).getTime()) / 60000;
  if (ageMin > 30) return { ok: false, error: "Code expiré. Veuillez recommencer l'inscription." };

  const payload = pending.payload;
  if (findUserByEmail(payload.email)) return { ok: false, error: "Ce compte existe déjà. Connectez-vous." };

  const user = {
    id: generateId("u_" + payload.role),
    role: payload.role,
    name: payload.name,
    email: payload.email,
    password: payload.password,
    avatar: payload.avatar || getInitials(payload.name),
    headline: payload.headline || "",
    emailVerified: true,
    createdAt: new Date().toISOString().slice(0, 10)
  };
  db.users.push(user);

  if (user.role === "student") {
    db.studentProfiles.push({ userId: user.id, degree: payload.degree || "", objective: payload.objective || "", skills: [], projects: [] });
  } else if (user.role === "company") {
    db.companyProfiles.push({ userId: user.id, companyName: payload.companyName || user.name, sector: payload.sector || "", location: payload.location || "", website: "", description: "" });
  } else if (user.role === "university") {
    db.universityProfiles.push({ userId: user.id, institutionName: user.name, department: payload.department || "", focusAreas: [] });
  } else if (user.role === "alumni") {
    db.alumniProfiles.push({ userId: user.id, currentRole: payload.currentRole || "", company: payload.company || "", degree: payload.degree || "", gradYear: payload.gradYear || "", location: payload.location || "", bio: payload.bio || "", skills: [], mentoring: true });
  } else if (user.role === "teacher") {
    if (!Array.isArray(db.teacherProfiles)) db.teacherProfiles = [];
    db.teacherProfiles.push({ userId: user.id, department: payload.department || "", institution: payload.companyName || "", subjects: [], bio: payload.bio || "" });
  }

  db.pendingVerifications = db.pendingVerifications.filter(function (p) { return p.id !== pending.id; });
  saveDB(db);
  const session = setSession(user);
  return { ok: true, user: session };
}

/** Renvoyer un code (démo). */
function resendVerificationCode(email) {
  const db = getDB();
  const pending = (db.pendingVerifications || []).find(function (p) { return p.email === String(email).trim().toLowerCase(); });
  if (!pending) return { ok:false, error:"Aucune demande en attente pour cet email." };
  pending.code = String(Math.floor(100000 + Math.random() * 900000));
  pending.createdAt = new Date().toISOString();
  saveDB(db);
  console.info("[SkillBridge démo] Nouveau code pour", pending.email, ":", pending.code);
  return { ok:true, email: pending.email, demoCode: pending.code };
}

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
    hiringProcess: offerData.hiringProcess || "Entretien",
    hiringDetails: offerData.hiringDetails || "",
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


/* =========================
   Promotions / Partenariats (Université)
   ========================= */
function getPromotionsByUniversity(universityUserId) {
  const db = getDB();
  return (db.promotions || []).filter(function (p) { return p.universityId === universityUserId; })
    .sort(function(a,b){ return String(b.year||'').localeCompare(String(a.year||'')); });
}
function addPromotion(universityUserId, payload) {
  const db = getDB();
  const item = {
    id: generateId("promo"),
    universityId: universityUserId,
    name: payload.name,
    year: payload.year,
    studentsCount: Number(payload.studentsCount || 0),
    employmentRate: Number(payload.employmentRate || 0),
    topSkills: Array.isArray(payload.topSkills) ? payload.topSkills : [],
    notes: payload.notes || ""
  };
  db.promotions.push(item); saveDB(db); return item;
}
function deletePromotion(id, universityUserId) {
  const db = getDB();
  db.promotions = (db.promotions || []).filter(function(p){ return !(p.id===id && p.universityId===universityUserId); });
  saveDB(db);
}
function getPartnershipsByUniversity(universityUserId) {
  const db = getDB();
  return (db.partnerships || []).filter(function (p) { return p.universityId === universityUserId; });
}
function addPartnership(universityUserId, payload) {
  const db = getDB();
  const item = {
    id: generateId("part"), universityId: universityUserId,
    companyName: payload.companyName, contact: payload.contact || '', type: payload.type || 'Autre',
    status: payload.status || 'En discussion', notes: payload.notes || ''
  };
  db.partnerships.push(item); saveDB(db); return item;
}
function deletePartnership(id, universityUserId) {
  const db = getDB();
  db.partnerships = (db.partnerships || []).filter(function(p){ return !(p.id===id && p.universityId===universityUserId); });
  saveDB(db);
}

/* =========================
   Messagerie (démo locale)
   ========================= */
function getAllContacts() {
  const db = getDB();
  return (db.users || []).map(function(u){
    const label = u.role === 'company' ? (getCompanyProfile(u.id)?.companyName || u.name)
      : u.role === 'university' ? (getUniversityProfile(u.id)?.institutionName || u.name)
      : u.role === 'teacher' ? (u.name + ' (Professeur)')
      : u.name;
    return { id:u.id, name:label, role:u.role, avatar:u.avatar || getInitials(label), headline:u.headline || '' };
  });
}
function getConversation(userA, userB) {
  const db = getDB();
  return (db.messages || []).filter(function(m){
    return (m.fromUserId===userA && m.toUserId===userB) || (m.fromUserId===userB && m.toUserId===userA);
  }).sort(function(a,b){ return new Date(a.createdAt)-new Date(b.createdAt); });
}
function sendMessage(fromUserId, toUserId, content) {
  const db = getDB();
  const msg = { id: generateId('msg'), fromUserId, toUserId, content: String(content||'').trim(), createdAt: new Date().toISOString(), read:false };
  if(!msg.content) return { ok:false, error:'Message vide.' };
  db.messages.push(msg); saveDB(db); return { ok:true, message: msg };
}
function getInboxSummary(userId) {
  const db = getDB();
  const msgs = (db.messages || []).filter(function(m){ return m.fromUserId===userId || m.toUserId===userId; });
  const byOther = {};
  msgs.forEach(function(m){
    const other = m.fromUserId===userId ? m.toUserId : m.fromUserId;
    if(!byOther[other] || new Date(m.createdAt) > new Date(byOther[other].createdAt)) byOther[other]=m;
  });
  return Object.keys(byOther).map(function(otherId){
    const other = getUserById(otherId);
    const last = byOther[otherId];
    return { otherId: otherId, otherName: other?other.name:'Utilisateur', otherRole: other?other.role:'', otherAvatar: other?(other.avatar||getInitials(other.name)):'?', lastMessage:last.content, lastAt:last.createdAt };
  }).sort(function(a,b){ return new Date(b.lastAt)-new Date(a.lastAt); });
}

/* =========================
   Fil professionnel (posts/fichiers)
   ========================= */
function getPosts() {
  const db = getDB();
  return (db.posts || []).slice().sort(function(a,b){ return new Date(b.createdAt)-new Date(a.createdAt); });
}
function createPost(author, content, fileName, fileDataUrl) {
  const db = getDB();
  const post = {
    id: generateId('post'), authorId: author.id, authorName: author.name, authorRole: author.role,
    authorAvatar: author.avatar || getInitials(author.name), content: String(content||'').trim(),
    fileName: fileName || '', fileDataUrl: fileDataUrl || '', createdAt: new Date().toISOString().slice(0,10), likes: 0
  };
  if(!post.content && !post.fileName) return { ok:false, error:'Ajoutez un texte ou un fichier.' };
  db.posts.push(post); saveDB(db); return { ok:true, post };
}
