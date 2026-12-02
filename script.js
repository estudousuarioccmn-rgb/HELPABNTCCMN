const modal = document.getElementById('modal');
const modalImg = document.getElementById('modal-image');
const modalTitle = document.getElementById('modal-title');
const modalDescription = document.getElementById('modal-description');
const modalDescriptionText = document.getElementById('modal-description-text');
const downloadLink = document.getElementById('download-infographic');
const pageTitle = document.title;
let lastFocusedElement = null;
const cards = Array.from(document.querySelectorAll('.card'));

function trackEvent(name, parameters = {}) {
  if (typeof window.gtag === 'function') {
    window.gtag('event', name, parameters);
  }
}

function trackPageView() {
  trackEvent('page_view', {
    page_title: document.title,
    page_location: window.location.href,
    page_path: window.location.pathname
  });
}

function legacyInfographicSlug(title, card = null) {
  const image = card?.dataset.image?.split('?')[0].split('/').pop() || '';
  const referenceRoutes = {
    'Referências.png': 'referencias-definicao-e-orientacoes-gerais',
    'Referências0.png': 'referencias-livro-no-todo-e-partes-de-monografias',
    'Referências1.png': 'referencias-trabalhos-academicos',
    'Referências2.png': 'referencias-eventos'
  };
  if (referenceRoutes[image]) return referenceRoutes[image];
  return (title || 'infografico')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'infografico';
}

function infographicSlug(title, card = null) {
  const analyticsId = card?.dataset.analyticsId || '';
  if (/^\d{2}$/.test(analyticsId)) return analyticsId;
  return legacyInfographicSlug(title, card);
}

function findCardBySlug(slug) {
  if (/^\d{2}$/.test(slug)) {
    return cards.find(card => card.dataset.analyticsId === slug) || null;
  }
  return cards.find(card => legacyInfographicSlug(card.dataset.title, card) === slug)
    || (slug === 'referencias'
      ? cards.find(card => card.dataset.image?.split('?')[0].split('/').pop() === 'Referências.png')
      : null);
}

function configureDownload(card, title) {
  const imagePath = card.dataset.image || '';
  const imageUrl = new URL('/' + imagePath.replace(/^\/+/, ''), window.location.origin);
  const filename = decodeURIComponent(imageUrl.pathname.split('/').pop() || 'infografico');
  downloadLink.href = imageUrl.href;
  downloadLink.download = filename;
  downloadLink.setAttribute('aria-label', 'Baixar infográfico: ' + title);
}

function showModal(card) {
  if (!modal.classList.contains('show')) {
    lastFocusedElement = document.activeElement;
  }
  const title = card.dataset.title || 'Infográfico';
  modalImg.src = card.dataset.image;
  modalImg.alt = card.querySelector('.thumb img')?.alt || title;
  modalTitle.textContent = title;
  configureDownload(card, title);
  const accessibleDescription = card.dataset.accessibleDescription || '';
  modalDescription.hidden = !accessibleDescription;
  modalDescriptionText.replaceChildren();
  const observationLabel = 'Observação:';
  const observationIndex = accessibleDescription.indexOf(observationLabel);
  if (observationIndex >= 0) {
    modalDescriptionText.append(document.createTextNode(accessibleDescription.slice(0, observationIndex)));
    const strong = document.createElement('strong');
    strong.textContent = observationLabel;
    modalDescriptionText.append(strong);
    modalDescriptionText.append(document.createTextNode(accessibleDescription.slice(observationIndex + observationLabel.length)));
  } else {
    modalDescriptionText.textContent = accessibleDescription;
  }
  modal.classList.add('show');
  modal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  document.title = title + ' | HELPABNTCCMN';
  document.querySelector('.close').focus();
}

function hideModal() {
  modal.classList.remove('show');
  modal.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
  document.title = pageTitle;
  if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
    lastFocusedElement.focus();
  }
  lastFocusedElement = null;
}

function openInfographic(card, trackNavigation = true) {
  const slug = infographicSlug(card.dataset.title, card);
  showModal(card);
  trackEvent('infographic_open', {
    infographic_id: slug,
    infographic_title: card.dataset.title || 'Infográfico'
  });
  if (trackNavigation) {
    const route = '/infografico/' + slug;
    if (window.location.pathname !== route) {
      history.pushState({ helpabntccmnInfografico: slug }, '', route);
      trackPageView();
    }
  }
}

function closeModal() {
  const state = history.state;
  if (state && state.helpabntccmnInfografico) {
    if (state.helpabntccmnDirect) {
      window.location.assign('/');
    } else {
      history.back();
    }
    return;
  }
  hideModal();
}

cards.forEach(card => {
  card.addEventListener('click', () => openInfographic(card));
});

downloadLink.addEventListener('click', () => {
  const currentSlug = history.state && history.state.helpabntccmnInfografico;
  const currentCard = currentSlug ? findCardBySlug(currentSlug) : null;
  trackEvent('download_infografico', {
    infographic_id: currentSlug || '',
    infographic_title: currentCard?.dataset.title || modalTitle.textContent || 'Infográfico',
    file_name: downloadLink.download || ''
  });
});

document.querySelector('.close').addEventListener('click', closeModal);
modal.addEventListener('click', event => {
  if (event.target === modal) closeModal();
});

document.addEventListener('keydown', event => {
  if (!modal.classList.contains('show')) return;
  if (event.key === 'Escape') {
    event.preventDefault();
    closeModal();
    return;
  }
  if (event.key === 'Tab') {
    const focusable = [modal.querySelector('.close'), downloadLink];
    const first = focusable[0];
    const last = focusable[1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }
});

window.addEventListener('popstate', () => {
  const slug = history.state && history.state.helpabntccmnInfografico;
  if (slug) {
    const card = findCardBySlug(slug);
    if (card) {
      showModal(card);
      trackPageView();
      return;
    }
  }
  hideModal();
  trackPageView();
});

const routeMatch = window.location.pathname.match(/^\/infografico\/([^/]+)\/?$/);
if (routeMatch) {
  const slug = decodeURIComponent(routeMatch[1]);
  const card = findCardBySlug(slug);
  if (card) {
    history.replaceState(
      { helpabntccmnInfografico: slug, helpabntccmnDirect: true },
      '',
      window.location.pathname
    );
    showModal(card);
    trackEvent('infographic_open', {
      infographic_id: slug,
      infographic_title: card.dataset.title || 'Infográfico'
    });
  } else {
    window.history.replaceState({}, '', '/');
  }
}


// Registra a visualização depois de identificar uma rota direta, com o título correto.
trackPageView();
