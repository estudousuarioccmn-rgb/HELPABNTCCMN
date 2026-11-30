const modal = document.getElementById('modal');
const modalImg = document.getElementById('modal-image');
const modalTitle = document.getElementById('modal-title');
const modalDescription = document.getElementById('modal-description');
const downloadLink = document.getElementById('download-infographic');
const pageTitle = document.title;
const cards = Array.from(document.querySelectorAll('.card'));

function infographicSlug(title) {
  return (title || 'infografico')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'infografico';
}

function getCardSlug(card) {
  return card.dataset.slug || infographicSlug(card.dataset.title);
}

function findCardBySlug(slug) {
  return cards.find(card => getCardSlug(card) === slug);
}

function trackPageView(path) {
  if (typeof window.gtag === 'function') {
    window.gtag('event', 'page_view', {
      page_title: document.title,
      page_location: window.location.origin + path,
      page_path: path
    });
  }
}

function showModal(card) {
  const title = card.dataset.title || 'Infográfico';
  modalImg.src = card.dataset.image;
  modalImg.alt = title;
  modalTitle.textContent = title;
  const cardDescription = card.querySelector('.card-body p');
  modalDescription.textContent = cardDescription ? cardDescription.textContent.trim() : '';
  modalDescription.hidden = !modalDescription.textContent;

  // O download aponta para o próprio arquivo do infográfico no portal.
  const imageUrl = new URL(card.dataset.image, window.location.href);
  const fileName = decodeURIComponent(imageUrl.pathname.split('/').pop() || 'infografico');
  downloadLink.href = card.dataset.image;
  downloadLink.download = fileName;
  downloadLink.setAttribute('aria-label', 'Baixar infográfico: ' + title);

  modal.classList.add('show');
  modal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  document.title = title + ' | HELPABNTCCMN';
}

function hideModal() {
  modal.classList.remove('show');
  modal.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
  document.title = pageTitle;
}

function openInfographic(card, trackNavigation = true) {
  const slug = getCardSlug(card);
  showModal(card);

  if (typeof window.gtag === 'function') {
    window.gtag('event', 'infographic_open', {
      infographic_title: card.dataset.title || 'Infográfico',
      infographic_slug: slug
    });
  }

  if (trackNavigation) {
    const route = '/infografico/' + slug;
    if (window.location.pathname !== route) {
      // O Cloudflare Web Analytics acompanha mudanças de rota via History API.
      history.pushState({ helpabntccmnInfografico: slug }, '', route);
      trackPageView(route);
    }
  }
}

function closeModal() {
  const state = history.state;

  if (state && state.helpabntccmnInfografico) {
    // Ao abrir um link direto, voltar à página inicial em vez de sair do portal.
    if (state.helpabntccmnDirect) {
      window.location.assign('/');
    } else {
      history.back();
    }
    return;
  }

  hideModal();
}

// Evento oficial de download no GA4: manter somente este nome para os relatórios.
downloadLink.addEventListener('click', () => {
  if (typeof window.gtag === 'function') {
    const slugFromRoute = history.state && history.state.helpabntccmnInfografico;
    const card = (slugFromRoute && findCardBySlug(slugFromRoute)) ||
      cards.find(item => (item.dataset.title || '') === modalTitle.textContent);
    const imageUrl = new URL(downloadLink.href, window.location.href);
    const fileName = decodeURIComponent(imageUrl.pathname.split('/').pop() || 'infografico');

    window.gtag('event', 'download_infografico', {
      infographic_title: modalTitle.textContent || 'Infográfico',
      infographic_slug: card ? getCardSlug(card) : infographicSlug(modalTitle.textContent),
      file_name: fileName,
      file_url: imageUrl.href
    });
  }
});

cards.forEach(card => {
  card.addEventListener('click', () => openInfographic(card));
});

document.querySelector('.close').addEventListener('click', closeModal);
modal.addEventListener('click', event => {
  if (event.target === modal) closeModal();
});

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && modal.classList.contains('show')) {
    closeModal();
  }
});

// Mantém o modal sincronizado com os botões Voltar e Avançar do navegador.
window.addEventListener('popstate', () => {
  const slug = history.state && history.state.helpabntccmnInfografico;

  if (slug) {
    const card = findCardBySlug(slug);
    if (card) {
      showModal(card);
      trackPageView(window.location.pathname);
      return;
    }
  }

  hideModal();
});

// Permite abrir diretamente ou compartilhar o endereço de um infográfico.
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
  } else {
    window.history.replaceState({}, '', '/');
  }
}
