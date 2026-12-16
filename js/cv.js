
/**
 * cv.js - G?n?rateur de CV (IA + fallback local)
 */
document.addEventListener('DOMContentLoaded', function () {
  const user = initDashboardPage(['student']);
  if (!user) return;

  const profile = getStudentProfile(user.id) || {};
  const form = document.getElementById('cvForm');
  const msg = document.getElementById('cvMsg');

  const fields = {
    name: document.getElementById('cvName'),
    title: document.getElementById('cvTitle'),
    location: document.getElementById('cvLocation'),
    email: document.getElementById('cvEmail'),
    phone: document.getElementById('cvPhone'),
    skills: document.getElementById('cvSkills'),
    education: document.getElementById('cvEducation'),
    projects: document.getElementById('cvProjects'),
    target: document.getElementById('cvTarget')
  };

  // Pr?-remplissage
  fields.name.value = user.name || '';
  fields.title.value = profile.objective ? (profile.degree ? (profile.degree + ' - ' + profile.objective) : profile.objective) : (profile.degree || user.headline || '');
  fields.location.value = user.location || profile.location || '';
  fields.email.value = user.email || '';
  fields.skills.value = Array.isArray(profile.skills) ? profile.skills.join(', ') : '';
  fields.education.value = profile.degree || '';
  fields.projects.value = Array.isArray(profile.projects) ? profile.projects.map(function(p){ return (p.title || 'Projet') + (p.description ? ' : ' + p.description : ''); }).join('\n') : '';
  fields.target.value = profile.objective || '';

  function setMsg(text, isError) {
    msg.textContent = text || '';
    msg.style.color = isError ? '#c0392b' : '';
  }

  function getFormData() {
    return {
      name: fields.name.value.trim(),
      title: fields.title.value.trim(),
      location: fields.location.value.trim(),
      email: fields.email.value.trim(),
      phone: fields.phone.value.trim(),
      skills: fields.skills.value.split(',').map(function(s){ return s.trim(); }).filter(Boolean),
      education: fields.education.value.trim(),
      projects: fields.projects.value.split('\n').map(function(s){ return s.trim(); }).filter(Boolean),
      target: fields.target.value.trim()
    };
  }

  function renderCv(data, summaryText) {
    document.getElementById('cvPName').textContent = data.name || 'Votre nom';
    document.getElementById('cvPTitle').textContent = data.title || 'Titre professionnel';
    document.getElementById('cvPContact').textContent = [data.email, data.phone, data.location].filter(Boolean).join(' ? ') || 'Contact';
    document.getElementById('cvPSummary').textContent = summaryText || buildLocalSummary(data);
    const skillsEl = document.getElementById('cvPSkills');
    skillsEl.innerHTML = '';
    (data.skills.length ? data.skills : ['? compl?ter']).forEach(function (s) {
      const span = document.createElement('span');
      span.textContent = s;
      skillsEl.appendChild(span);
    });
    document.getElementById('cvPEducation').textContent = data.education || 'Formation ? compl?ter.';
    const ul = document.getElementById('cvPProjects');
    ul.innerHTML = '';
    (data.projects.length ? data.projects : ['Projet ? compl?ter.']).forEach(function (p) {
      const li = document.createElement('li'); li.textContent = p; ul.appendChild(li);
    });
  }

  function buildLocalSummary(data) {
    const target = data.target || data.title || 'une opportunit? professionnelle';
    const skills = data.skills.slice(0, 4).join(', ');
    return (data.degree || data.title || 'Profil motiv?') + ', orient?(e) vers ' + target + '. ' +
      (skills ? 'Comp?tences cl?s : ' + skills + '. ' : '') +
      'Je souhaite contribuer ? des projets concrets tout en d?veloppant mes comp?tences techniques et professionnelles.';
  }

  function buildCvPrompt(data) {
    return [
      "G?n?re un contenu de CV professionnel en fran?ais pour un ?tudiant.",
      "R?ponds STRICTEMENT en JSON valide avec les cl?s: summary, skills, projects, education, title.",
      "- summary: 3-4 lignes maximum",
      "- skills: tableau de 6 ? 10 comp?tences (strings)",
      "- projects: tableau de 2 ? 4 puces (strings) reformul?es de fa?on professionnelle",
      "- education: texte court",
      "- title: intitul? de CV",
      "",
      "Donn?es:",
      "Nom: " + data.name,
      "Titre: " + data.title,
      "Cible: " + data.target,
      "Localisation: " + data.location,
      "Email: " + data.email,
      "T?l?phone: " + data.phone,
      "Comp?tences: " + data.skills.join(', '),
      "Formation: " + data.education,
      "Projets/exp?riences:\n- " + data.projects.join('\n- ')
    ].join('\n');
  }

  function tryParseJson(text) {
    if (!text) return null;
    try { return JSON.parse(text); } catch (e) {}
    const m = text.match(/\{[\s\S]*\}/);
    if (m) { try { return JSON.parse(m[0]); } catch (e2) {} }
    return null;
  }

  async function generateWithAI() {
    const data = getFormData();
    if (!data.name || !data.title) { setMsg('Nom et titre/objectif sont requis.', true); return; }
    setMsg('G?n?ration IA en cours...');
    const btn = document.getElementById('cvGenerateBtn');
    if (btn) { btn.disabled = true; btn.textContent = 'G?n?ration...'; }
    try {
      const result = await askSkillBridgeAI({ mode: 'chat', message: buildCvPrompt(data), context: { page: 'cv-generator', profile: data } });
      const parsed = tryParseJson(result.text || '');
      if (parsed && (parsed.summary || parsed.title)) {
        const merged = {
          name: data.name,
          title: parsed.title || data.title,
          location: data.location,
          email: data.email,
          phone: data.phone,
          skills: Array.isArray(parsed.skills) && parsed.skills.length ? parsed.skills : data.skills,
          education: parsed.education || data.education,
          projects: Array.isArray(parsed.projects) && parsed.projects.length ? parsed.projects : data.projects,
          target: data.target
        };
        renderCv(merged, parsed.summary || buildLocalSummary(merged));
        setMsg(result.source === 'local-fallback' ? 'IA non connect?e : CV g?n?r? en mode local (mod?le). ' + (result.notice || '') : 'CV g?n?r? avec l?IA. Vous pouvez ajuster le texte avant impression.', result.source === 'local-fallback');
      } else {
        // Use the text as summary if not JSON
        renderCv(data, (result.text || '').trim() || buildLocalSummary(data));
        setMsg(result.source === 'local-fallback' ? 'IA non connect?e : version locale g?n?r?e.' : 'CV g?n?r? (format texte IA).', result.source === 'local-fallback');
      }
    } catch (err) {
      console.error(err);
      renderCv(getFormData(), buildLocalSummary(getFormData()));
      setMsg('Erreur IA, version locale g?n?r?e ? la place.', true);
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = "G?n?rer avec l'IA"; }
    }
  }

  form.addEventListener('submit', function (e) { e.preventDefault(); generateWithAI(); });
  document.getElementById('cvLocalBtn').addEventListener('click', function () {
    const data = getFormData();
    renderCv(data, buildLocalSummary(data));
    setMsg('CV g?n?r? en mode local (sans IA).');
  });
  document.getElementById('cvPrintBtn').addEventListener('click', function () {
    const content = document.getElementById('cvPreview').innerHTML;
    const win = window.open('', '_blank');
    if (!win) { alert('Popup bloqu?e. Autorisez l\'ouverture pour imprimer le CV.'); return; }
    win.document.write('<!doctype html><html><head><meta charset="utf-8"><title>CV - SkillBridge</title>');
    win.document.write('<style>body{font-family:Arial,sans-serif;padding:32px;color:#1a1f36;max-width:900px;margin:0 auto}h2{margin:0 0 4px}h3{margin:20px 0 8px;font-size:13px;text-transform:uppercase;letter-spacing:.08em;color:#3451d1}p,li{line-height:1.6;color:#444} .muted{color:#666}.tags span{display:inline-block;background:#eef2ff;color:#3451d1;padding:6px 10px;border-radius:999px;margin:4px 6px 0 0;font-size:12px}</style>');
    win.document.write('</head><body>' + content.replace('class="cv-skill-tags"','class="tags"').replace(/class="cv-muted"/g,'class="muted"') + '</body></html>');
    win.document.close();
    win.focus();
    setTimeout(function(){ win.print(); }, 300);
  });

  // initial render
  renderCv(getFormData(), buildLocalSummary(getFormData()));
});
