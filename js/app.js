/**
 * app.js - Script global de la page d'accueil
 * Gère le menu mobile et les petits comportements d'interface.
 */

document.addEventListener('DOMContentLoaded', function () {
  initMobileMenu();
  initSmoothCloseOnNavClick();
  initSoonModal();
});

/**
 * Ouvre / ferme le menu sur mobile.
 * Sur mobile, on place les boutons d'action dans le menu pour un seul bloc.
 */
function initMobileMenu() {
  var toggle = document.getElementById('navToggle');
  var menu = document.getElementById('navMenu');
  var actions = document.getElementById('navActions');
  var navInner = document.querySelector('.nav-inner');

  if (!toggle || !menu || !actions || !navInner) return;

  // Place les actions au bon endroit selon la taille d'écran
  function placeActions() {
    if (window.innerWidth <= 900) {
      // Sur mobile : mettre les actions dans le menu (un seul bloc)
      if (actions.parentElement !== menu) {
        menu.appendChild(actions);
      }
    } else {
      // Sur desktop : remettre les actions dans la barre
      if (actions.parentElement !== navInner) {
        navInner.appendChild(actions);
      }
      // S'assurer que le menu est fermé proprement
      menu.classList.remove('is-open');
      actions.classList.remove('is-open');
      toggle.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
    }
  }

  // Position initiale
  placeActions();

  toggle.addEventListener('click', function () {
    var isOpen = menu.classList.toggle('is-open');
    actions.classList.toggle('is-open', isOpen);
    toggle.classList.toggle('is-open', isOpen);
    toggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    toggle.setAttribute('aria-label', isOpen ? 'Fermer le menu' : 'Ouvrir le menu');
  });

  // Réajuster si on redimensionne la fenêtre
  window.addEventListener('resize', placeActions);
}

/**
 * Ferme le menu mobile quand on clique sur un lien d'ancrage.
 */
function initSmoothCloseOnNavClick() {
  var toggle = document.getElementById('navToggle');
  var menu = document.getElementById('navMenu');
  var actions = document.getElementById('navActions');
  if (!menu) return;

  var links = menu.querySelectorAll('a[href^="#"]');
  links.forEach(function (link) {
    link.addEventListener('click', function () {
      if (window.innerWidth <= 900) {
        menu.classList.remove('is-open');
        if (actions) actions.classList.remove('is-open');
        if (toggle) {
          toggle.classList.remove('is-open');
          toggle.setAttribute('aria-expanded', 'false');
        }
      }
    });
  });
}

/**
 * Modal "Bientôt disponible"
 * Affiche un message honnête quand on clique sur une fonctionnalité non-MVP.
 */
function initSoonModal() {
  var modal = document.getElementById('soonModal');
  var closeBtn = document.getElementById('soonModalClose');
  var textEl = document.getElementById('soonModalText');
  var titleEl = document.getElementById('soonModalTitle');
  if (!modal) return;

  var buttons = document.querySelectorAll('[data-soon]');
  buttons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var name = btn.getAttribute('data-soon') || 'Cette fonctionnalité';
      if (titleEl) titleEl.textContent = name;
      if (textEl) {
        textEl.textContent = '« ' + name + ' » fait partie de la vision SkillBridge, mais n\'est pas encore active dans ce MVP hackathon. ' +
          'Dans la version actuelle, on se concentre sur les parcours, les offres, le Skill Gap Radar et le My Future Simulator.';
      }
      modal.classList.add('is-open');
      modal.setAttribute('aria-hidden', 'false');
      document.body.classList.add('modal-open');
    });
  });

  function closeModal() {
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
  }

  if (closeBtn) closeBtn.addEventListener('click', closeModal);

  // Fermer en cliquant sur le fond
  modal.addEventListener('click', function (e) {
    if (e.target === modal) closeModal();
  });

  // Fermer avec Echap
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && modal.classList.contains('is-open')) closeModal();
  });
}
