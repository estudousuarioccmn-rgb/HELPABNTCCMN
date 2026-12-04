const modal = document.getElementById('modal');
const modalImg = document.getElementById('modal-image');
const zoomStage = document.getElementById('zoom-stage');
const zoomInButton = document.getElementById('zoom-in');
const zoomOutButton = document.getElementById('zoom-out');
const zoomResetButton = document.getElementById('zoom-reset');
let currentZoom = 1;
let fittedImageWidth = 0;
const MIN_ZOOM = 1;
const MAX_ZOOM = 4;
const ZOOM_STEP = 0.5;

function fitModalImage() {
  if (!modalImg.naturalWidth || !modalImg.naturalHeight || !zoomStage) return;
  const availableWidth = Math.max(200, zoomStage.clientWidth - 12);
  const isMobile = window.matchMedia('(max-width: 760px)').matches;
  const availableHeight = Math.max(200, zoomStage.clientHeight - 12);
  // No celular, ajusta pela largura e preserva a altura integral do infográfico para rolagem vertical.
  const fitScale = isMobile
    ? Math.min(1, availableWidth / modalImg.naturalWidth)
    : Math.min(1, availableWidth / modalImg.naturalWidth, availableHeight / modalImg.naturalHeight);
  fittedImageWidth = Math.max(1, modalImg.naturalWidth * fitScale);
  currentZoom = 1;
  applyZoom();
}

function applyZoom() {
  if (!fittedImageWidth) return;
  modalImg.style.width = (fittedImageWidth * currentZoom) + 'px';
  modalImg.style.maxWidth = 'none';
  modalImg.style.maxHeight = 'none';
  modalImg.style.height = 'auto';
  modalImg.classList.toggle('is-zoomed', currentZoom > 1);
  zoomResetButton.textContent = Math.round(currentZoom * 100) + '%';
  zoomOutButton.disabled = currentZoom <= MIN_ZOOM;
  zoomInButton.disabled = currentZoom >= MAX_ZOOM;
}

function changeZoom(amount) {
  currentZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, currentZoom + amount));
  applyZoom();
}

function resetZoom() {
  currentZoom = 1;
  applyZoom();
}
const modalTitle = document.getElementById('modal-title');
const modalDescription = document.getElementById('modal-description');
const modalDescriptionText = document.getElementById('modal-description-text');
const downloadLink = document.getElementById('download-infographic');
const pageTitle = document.title;
let lastFocusedElement = null;
const cards = Array.from(document.querySelectorAll('.card'));
const searchToggle = document.getElementById('search-toggle');
const searchPanel = document.getElementById('card-search-panel');
const searchInput = document.getElementById('card-search-input');
const clearSearchButton = document.getElementById('clear-card-search');
const searchEmpty = document.getElementById('search-empty');

function normalizeSearchText(value) {
  return (value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}
const searchAliases = {
  capa:['folha de rosto','identificacao do trabalho'], numero:['paginacao','numero da pagina','numeracao'], pagina:['paginacao','numero da pagina','numeracao'],
  paginas:['paginacao','numero da pagina','numeracao'], numerar:['paginacao','numero da pagina','numeracao'],
  margem:['formato e margens','formatacao'], espacamento:['formato e margens','entrelinhas'], fonte:['formato e margens','tipo de letra'],
  sumario:['indice','secoes','subsecoes'], indice:['sumario'], citacao:['citacoes','citar','autor data'], citar:['citacoes','citacao'],
  referencia:['referencias bibliograficas','bibliografia'], bibliografia:['referencias bibliograficas'],
  tabela:['tabelas quadros e figuras','ilustracoes'], quadro:['tabelas quadros e figuras','ilustracoes'],
  figura:['tabelas quadros e figuras','ilustracoes'], imagem:['ilustracoes','figuras'], grafico:['ilustracoes','figuras'],
  sigla:['siglas','abreviaturas'], abreviatura:['siglas','abreviaturas'], equacao:['equacoes e formulas','formula'],
  formula:['equacoes e formulas'], ficha:['ficha catalografica','folha adicional'], catalografica:['ficha catalografica'],
  aprovacao:['folha de aprovacao'], resumo:['resumo em lingua vernacula','abstract'], palavra:['palavras chave'],
  chave:['palavras chave'], trabalho:['estrutura do trabalho academico','elementos pre textuais','elementos textuais'],
  estrutura:['estrutura do trabalho academico','elementos pre textuais','elementos pos textuais'],
  folha:['folha de rosto','folha adicional','folha de aprovacao'], anexo:['apendices e anexos'], apendice:['apendices e anexos']
};
const ignoredSearchWords = new Set(['a','o','as','os','de','da','do','das','dos','em','no','na','nos','nas','para','por','com','um','uma','que','como','onde','qual','quais','me','se','faz','fazer','sobre','e','fica','ficam','coloco','colocar','aparece','devo','numero']);
function filterInfographicCards() {
  const query = normalizeSearchText(searchInput.value);
  const terms = query.split(/\s+/).filter(term => term && !ignoredSearchWords.has(term));
  let visibleCount = 0;
  cards.forEach(card => {
    const corpus = normalizeSearchText([card.dataset.title,card.dataset.accessibleDescription,card.textContent,card.querySelector('.thumb img')?.alt].join(' '));
    const matches = terms.every(term => corpus.includes(term) || (searchAliases[term] || []).some(alias => corpus.includes(normalizeSearchText(alias))));
    card.hidden = !matches;
    if (matches) visibleCount++;
  });
  searchEmpty.hidden = !query || visibleCount > 0;
  document.querySelector('.gallery').setAttribute('aria-label',query ? visibleCount+' infográficos encontrados' : 'Todos os infográficos');
}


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
  modalImg.style.width = '';
  fittedImageWidth = 0;
  currentZoom = 1;
  zoomStage.scrollTop = 0;
  zoomStage.scrollLeft = 0;
  zoomResetButton.textContent = '100%';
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
  if (modalImg.complete) fitModalImage();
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

if (searchToggle && searchPanel && searchInput) {
  searchToggle.addEventListener('click', () => {
    const willOpen = searchPanel.hidden;
    searchPanel.hidden = !willOpen;
    searchToggle.setAttribute('aria-expanded', String(willOpen));
    if (willOpen) searchInput.focus();
  });
  searchInput.addEventListener('input', filterInfographicCards);
  clearSearchButton?.addEventListener('click', () => {
    searchInput.value = '';
    filterInfographicCards();
    searchInput.focus();
  });
}


downloadLink.addEventListener('click', () => {
  const currentSlug = history.state && history.state.helpabntccmnInfografico;
  const currentCard = currentSlug ? findCardBySlug(currentSlug) : null;
  trackEvent('download_infografico', {
    infographic_id: currentSlug || '',
    infographic_title: currentCard?.dataset.title || modalTitle.textContent || 'Infográfico',
    file_name: downloadLink.download || ''
  });
});

modalImg.addEventListener('load', fitModalImage);
zoomInButton.addEventListener('click', () => changeZoom(ZOOM_STEP));
zoomOutButton.addEventListener('click', () => changeZoom(-ZOOM_STEP));
zoomResetButton.addEventListener('click', resetZoom);
modalImg.addEventListener('click', () => {
  currentZoom = currentZoom > 1 ? 1 : 2;
  applyZoom();
});
window.addEventListener('resize', () => {
  if (modal.classList.contains('show')) fitModalImage();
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
    const focusable = [modal.querySelector('.close'), zoomOutButton, zoomResetButton, zoomInButton, downloadLink];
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
