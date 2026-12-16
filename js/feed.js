
/**
 * feed.js - Fil professionnel (publications + fichiers) - MVP local
 */
document.addEventListener('DOMContentLoaded', function () {
  const user = initDashboardPage(['student','company','university','alumni','teacher']);
  if (!user) return;

  const dash = document.getElementById('navDashboard');
  if (dash) dash.href = getDashboardUrl(user.role);
  const navCv = document.getElementById('navCv');
  if (navCv && user.role === 'student') navCv.style.display = 'flex';

  const form = document.getElementById('postForm');
  const contentEl = document.getElementById('postContent');
  const fileEl = document.getElementById('postFile');
  const msgEl = document.getElementById('postMsg');
  const listEl = document.getElementById('postsList');

  function showMsg(text, type) {
    msgEl.textContent = text;
    msgEl.className = 'form-message show ' + (type || 'error');
  }
  function clearMsg() { msgEl.textContent = ''; msgEl.className = 'form-message'; }

  function roleLabel(role){
    const map = {student:'?tudiant', company:'Entreprise', university:'Universit?', alumni:'Alumni', teacher:'Professeur'};
    return map[role] || role;
  }

  function renderPosts() {
    const posts = getPosts();
    if (!posts.length) {
      listEl.innerHTML = '<div class="empty-state">Aucune publication pour le moment.</div>';
      return;
    }
    listEl.innerHTML = posts.map(function (p) {
      const fileHtml = p.fileName ? (
        '<div class="post-file">' +
          (p.fileDataUrl ? '<a class="btn btn-ghost btn-sm" href="'+escapeHtml(p.fileDataUrl)+'" download="'+escapeHtml(p.fileName)+'">?? T?l?charger '+escapeHtml(p.fileName)+'</a>'
                         : '<span class="form-hint">?? '+escapeHtml(p.fileName)+'</span>') +
        '</div>'
      ) : '';
      return '<article class="post-card">' +
        '<div class="post-head">' +
          '<div class="post-avatar">'+escapeHtml(p.authorAvatar || '?')+'</div>' +
          '<div>' +
            '<p class="post-author">'+escapeHtml(p.authorName || 'Utilisateur')+' <span class="badge badge-info" style="margin-left:6px;">'+escapeHtml(roleLabel(p.authorRole))+'</span></p>' +
            '<p class="post-date">'+escapeHtml(formatDate(p.createdAt))+'</p>' +
          '</div>' +
        '</div>' +
        '<p class="post-content">'+escapeHtml(p.content || '').replace(/\n/g,'<br>')+'</p>' +
        fileHtml +
        '<div class="post-actions">' +
          '<button type="button" class="btn btn-ghost btn-sm" data-like-post="'+escapeHtml(p.id)+'">?? Utile ('+Number(p.likes||0)+')</button>' +
          (p.authorId !== user.id ? '<a class="btn btn-ghost btn-sm" href="messages.html?to='+encodeURIComponent(p.authorId)+'">Contacter</a>' : '') +
        '</div>' +
      '</article>';
    }).join('');
  }

  listEl.addEventListener('click', function (e) {
    const btn = e.target.closest('[data-like-post]');
    if (!btn) return;
    const id = btn.getAttribute('data-like-post');
    // simple like increment (demo)
    const db = getDB();
    const post = (db.posts||[]).find(function(p){ return p.id === id; });
    if (post) { post.likes = Number(post.likes||0) + 1; saveDB(db); renderPosts(); }
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    clearMsg();
    const content = (contentEl.value || '').trim();
    const file = fileEl.files && fileEl.files[0];

    function doCreate(fileName, fileDataUrl) {
      const res = createPost(user, content, fileName || '', fileDataUrl || '');
      if (!res.ok) { showMsg(res.error || 'Erreur lors de la publication.', 'error'); return; }
      form.reset();
      showMsg('Publication ajout?e au fil (d?mo locale).', 'success');
      renderPosts();
    }

    if (!content && !file) { showMsg('Ajoutez un texte ou un fichier.', 'error'); return; }

    if (file) {
      if (file.size > 700 * 1024) { // limit for localStorage demo
        showMsg('Fichier trop volumineux pour la d?mo locale (max ~700 Ko). Ajoutez un fichier plus petit ou publiez sans fichier.', 'error');
        return;
      }
      const reader = new FileReader();
      reader.onload = function (ev) { doCreate(file.name, String(ev.target.result || '')); };
      reader.onerror = function () { showMsg('Impossible de lire le fichier.', 'error'); };
      reader.readAsDataURL(file);
    } else {
      doCreate('', '');
    }
  });

  renderPosts();
});
