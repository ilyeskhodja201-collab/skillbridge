/**
 * assistant.js - Assistant SkillBridge AI (chat)
 * ----------------------------------------------
 * Chat simple connecté à /api/ai via callSkillBridgeAI().
 * Si l'API n'est pas disponible, affiche un fallback "Mode démo".
 *
 * Dépend de: data.js, api.js, guard.js, dashboard-common.js, ai.js
 */

const chatHistory = [];

document.addEventListener("DOMContentLoaded", function () {
  const user = initDashboardPage(["student", "company", "university", "alumni"]);
  if (!user) return;

  setupAssistantByRole(user);
  bindAssistantEvents(user);
  renderWelcomeMessage(user);
});

function setupAssistantByRole(user) {
  const back = document.getElementById("backDashboardLink");
  if (back) back.href = getDashboardUrl(user.role);
}

function bindAssistantEvents(user) {
  const form = document.getElementById("chatForm");
  const input = document.getElementById("chatInput");

  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      sendChatMessage(user);
    });
  }

  // Entrée pour envoyer (Shift+Entrée = nouvelle ligne)
  if (input) {
    input.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        sendChatMessage(user);
      }
    });
  }

  // Suggestions
  document.querySelectorAll("[data-suggestion]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      const text = btn.getAttribute("data-suggestion") || "";
      const inputEl = document.getElementById("chatInput");
      if (inputEl) {
        inputEl.value = text;
        inputEl.focus();
      }
    });
  });
}

function renderWelcomeMessage(user) {
  const name = (user.name || "").split(" ")[0] || "là";
  appendMessage("bot",
    "Bonjour " + name + " 👋\n" +
    "Je suis SkillBridge AI. Je peux t'aider à analyser ton parcours, identifier des compétences à renforcer et proposer des prochaines étapes.\n\n" +
    "Exemples :\n- Quelles compétences me manquent pour mon objectif ?\n- Comment améliorer mon profil ?\n- Quel stage viser en priorité ?"
  );
}

async function sendChatMessage(user) {
  const input = document.getElementById("chatInput");
  const sendBtn = document.getElementById("sendChatBtn");
  if (!input) return;

  const message = input.value.trim();
  if (!message) return;

  // Afficher le message utilisateur
  appendMessage("user", message);
  input.value = "";

  // Préparer contexte (profil si étudiant)
  const context = buildUserContext(user);

  // Historique pour l'API (format chat)
  chatHistory.push({ role: "user", content: message });

  // UI chargement
  const loadingId = appendMessage("bot", "Réflexion en cours...");
  if (sendBtn) { sendBtn.disabled = true; sendBtn.textContent = "Envoi..."; }

  const result = await callSkillBridgeAI({
    mode: "chat",
    messages: chatHistory.slice(-10), // limiter la taille
    context: context
  });

  removeMessageById(loadingId);

  if (result.ok && result.text) {
    appendMessage("bot", result.text);
    chatHistory.push({ role: "assistant", content: result.text });
    showChatNotice("Réponse générée par l'API IA.", "success");
  } else {
    // Fallback démo clair
    const demoReply = buildDemoChatReply(message, context);
    appendMessage("bot", demoReply);
    chatHistory.push({ role: "assistant", content: demoReply });
    showChatNotice("API IA non connectée : affichage d'une réponse de démonstration locale. " + (result.error ? "(" + result.error + ")" : ""), "warn");
  }

  if (sendBtn) { sendBtn.disabled = false; sendBtn.textContent = "Envoyer"; }
}

function buildUserContext(user) {
  const context = { user: { name: user.name, role: user.role } };
  if (user.role === "student") {
    const profile = getStudentProfile(user.id) || {};
    context.profile = {
      degree: profile.degree || "",
      specialty: profile.specialty || "",
      objective: profile.objective || "",
      skills: profile.skills || [],
      projects: profile.projects || [],
      experience: profile.experience || ""
    };
    context.availableOffers = getAllOffers().slice(0, 5).map(function (o) {
      return { title: o.title, company: o.companyName, skills: o.skills, type: o.type };
    });
    context.availableMentors = getAllAlumni().map(function (a) {
      return { name: a.name, role: a.currentRole, skills: a.skills };
    });
  }
  if (user.role === "company") {
    const company = getCompanyProfile(user.id) || {};
    context.company = { name: company.companyName || user.name, sector: company.sector || "" };
  }
  return context;
}

/* ---------- UI messages ---------- */
function appendMessage(role, text) {
  const container = document.getElementById("chatMessages");
  if (!container) return null;
  const id = "msg_" + Date.now() + "_" + Math.random().toString(16).slice(2);
  const div = document.createElement("div");
  div.className = "chat-bubble " + (role === "user" ? "user" : "bot");
  div.id = id;
  div.textContent = text;
  container.appendChild(div);
  container.scrollTop = container.scrollHeight;
  return id;
}

function removeMessageById(id) {
  if (!id) return;
  const el = document.getElementById(id);
  if (el) el.remove();
}

function showChatNotice(message, type) {
  const el = document.getElementById("chatNotice");
  if (!el) return;
  el.className = "notice " + (type || "info");
  el.textContent = message;
  el.style.display = "block";
}
