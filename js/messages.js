
/**
 * messages.js - Messagerie interne (d?mo locale)
 */
document.addEventListener('DOMContentLoaded', function () {
  const user = initDashboardPage(['student','company','university','alumni','teacher']);
  if (!user) return;

  // nav dashboard link by role
  const dash = document.getElementById('navDashboard');
  if (dash) dash.href = getDashboardUrl(user.role);
  const navCv = document.getElementById('navCv');
  if (navCv && user.role === 'student') navCv.style.display = 'flex';

  const contactsList = document.getElementById('contactsList');
  const threadMessages = document.getElementById('threadMessages');
  const threadTitle = document.getElementById('threadTitle');
  const threadSubtitle = document.getElementById('threadSubtitle');
  const form = document.getElementById('messageForm');
  const input = document.getElementById('messageInput');
  const search = document.getElementById('contactSearch');

  let activeContactId = null;

  function roleLabel(role){
    const map = {student:'?tudiant', company:'Entreprise', university:'Universit?', alumni:'Alumni', teacher:'Professeur'};
    return map[role] || role;
  }

  function getContacts(){
    return getAllContacts().filter(function(c){ return c.id !== user.id; });
  }

  function renderContacts(){
    const q = (search.value || '').toLowerCase().trim();
    const contacts = getContacts().filter(function(c){
      if(!q) return true;
      return (c.name||'').toLowerCase().includes(q) || (roleLabel(c.role)||'').toLowerCase().includes(q) || (c.headline||'').toLowerCase().includes(q);
    });
    if(!contacts.length){
      contactsList.innerHTML = '<div class="empty-state">Aucun contact trouv?.</div>';
      return;
    }
    contactsList.innerHTML = contacts.map(function(c){
      const active = c.id === activeContactId ? ' is-active' : '';
      return '<button type="button" class="contact-item'+active+'" data-contact-id="'+escapeHtml(c.id)+'">' +
        '<div class="contact-avatar">'+escapeHtml(c.avatar || '?')+'</div>' +
        '<div class="contact-meta">' +
          '<p class="contact-name">'+escapeHtml(c.name)+'</p>' +
          '<p class="contact-role">'+escapeHtml(roleLabel(c.role)) + (c.headline ? ' ? '+escapeHtml(c.headline) : '') + '</p>' +
        '</div>' +
      '</button>';
    }).join('');
  }

  function renderThread(){
    if(!activeContactId){
      threadTitle.textContent = 'S?lectionnez un contact';
      threadSubtitle.textContent = 'Choisissez une personne pour d?marrer une conversation.';
      threadMessages.innerHTML = '<div class="empty-state">Aucun message s?lectionn?.</div>';
      form.style.display = 'none';
      return;
    }
    const contact = getAllContacts().find(function(c){ return c.id === activeContactId; });
    if(!contact){ activeContactId = null; renderThread(); return; }
    threadTitle.textContent = contact.name;
    threadSubtitle.textContent = roleLabel(contact.role) + (contact.headline ? ' ? ' + contact.headline : '') + ' ? messagerie d?mo locale';
    form.style.display = 'block';

    const msgs = getConversation(user.id, activeContactId);
    if(!msgs.length){
      threadMessages.innerHTML = '<div class="empty-state">Aucun message pour le moment. Envoyez le premier message (question, conseil, opportunit?...).</div>';
      return;
    }
    threadMessages.innerHTML = msgs.map(function(m){
      const mine = m.fromUserId === user.id;
      return '<div class="msg-row '+(mine?'mine':'theirs')+'">' +
        '<div class="msg-bubble">' +
          '<p class="msg-text">'+escapeHtml(m.content)+'</p>' +
          '<p class="msg-time">'+escapeHtml(formatDateTime(m.createdAt))+'</p>' +
        '</div>' +
      '</div>';
    }).join('');
    threadMessages.scrollTop = threadMessages.scrollHeight;
  }

  function formatDateTime(iso){
    if(!iso) return '';
    try {
      const d = new Date(iso);
      return d.toLocaleString('fr-FR', { day:'2-digit', month:'2-digit', hour:'2-digit', minute:'2-digit' });
    } catch(e){ return iso; }
  }

  contactsList.addEventListener('click', function(e){
    const btn = e.target.closest('[data-contact-id]');
    if(!btn) return;
    activeContactId = btn.getAttribute('data-contact-id');
    renderContacts();
    renderThread();
  });

  search.addEventListener('input', renderContacts);

  form.addEventListener('submit', function(e){
    e.preventDefault();
    if(!activeContactId) return;
    const text = (input.value || '').trim();
    if(!text) return;
    const res = sendMessage(user.id, activeContactId, text);
    if(!res.ok){ alert(res.error || 'Erreur lors de l\'envoi.'); return; }
    input.value = '';
    renderContacts();
    renderThread();
  });

  // preselect from query ?to=
  const params = new URLSearchParams(window.location.search);
  const to = params.get('to');
  if(to && getContacts().some(function(c){ return c.id === to; })) activeContactId = to;

  renderContacts();
  renderThread();
});
