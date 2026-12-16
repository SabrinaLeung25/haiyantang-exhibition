const slides = [...document.querySelectorAll('.slide')];
const stories = [...document.querySelectorAll('.story')];
const marks = [...document.querySelectorAll('.slide-marks span')];
const currentNumber = document.querySelector('#current-number');
const slideStatus = document.querySelector('#slide-status');
const crankButton = document.querySelector('#crank-button');
const crankWheel = document.querySelector('#crank-wheel');
const stage = document.querySelector('#image-stage');
const firstSlide = document.querySelector('#haiyantang-slide');
const card = document.querySelector('#annotation-card');
const closeButton = document.querySelector('.card-close');
const hotspot = document.querySelector('.hotspot');
const waterFlow = document.querySelector('#water-flow');
const placementStatus = document.querySelector('#placement-status');
const pieces = [...document.querySelectorAll('.channel-piece')];
const targets = {
  left: { x: 0.33, y: 0.6 },
  right: { x: 0.658, y: 0.6 }
};

let currentSlide = 0;
let holding = false;
let frameId = 0;
let advanceTimer = 0;
let startedAt = 0;
let previousFrame = 0;
let rotation = 0;
let activeHotspot = null;
let dragState = null;
const interval = 2500;

function closeCard(returnFocus = false) {
  if (card.hidden) return;
  card.hidden = true;
  hotspot.setAttribute('aria-expanded', 'false');
  if (returnFocus && activeHotspot) activeHotspot.focus();
  activeHotspot = null;
}

function positionCard(marker) {
  if (window.matchMedia('(max-width: 780px)').matches) return;
  const markerRect = marker.getBoundingClientRect();
  const stageRect = stage.getBoundingClientRect();
  const markerX = markerRect.left - stageRect.left + markerRect.width / 2;
  const markerY = markerRect.top - stageRect.top + markerRect.height / 2;
  const cardWidth = card.offsetWidth;
  const cardHeight = card.offsetHeight;
  const gap = 22;
  const padding = 12;
  let left = markerX + gap;

  if (left + cardWidth > stageRect.width - padding) {
    left = markerX - cardWidth - gap;
  }

  left = Math.max(padding, Math.min(left, stageRect.width - cardWidth - padding));
  const top = Math.max(padding, Math.min(markerY - cardHeight / 2, stageRect.height - cardHeight - padding));
  card.style.left = `${left}px`;
  card.style.top = `${top}px`;
}

function openCard(marker) {
  if (dragState) cancelDrag();
  closeCard();
  activeHotspot = marker;
  card.hidden = false;
  marker.setAttribute('aria-expanded', 'true');
  positionCard(marker);
  card.focus({ preventScroll: true });
}

function returnPiece() {
  if (!dragState) return;
  const { piece, home } = dragState;
  dragState = null;
  piece.classList.remove('is-dragging');
  piece.style.removeProperty('left');
  piece.style.removeProperty('top');
  piece.style.removeProperty('width');
  home.appendChild(piece);
}

function cancelDrag() {
  returnPiece();
}

function placePiece(piece) {
  const side = piece.dataset.side;
  const target = targets[side];
  firstSlide.appendChild(piece);
  piece.classList.remove('is-dragging');
  piece.classList.add('is-placed');
  piece.style.left = `${target.x * 100}%`;
  piece.style.top = `${target.y * 100}%`;
  piece.style.width = '14%';
  piece.disabled = true;
  piece.setAttribute('aria-label', `${side === 'left' ? '左侧' : '右侧'}引水槽已放置`);
  document.querySelector(`.drop-zone[data-side="${side}"]`).classList.add('is-filled');
  placementStatus.textContent = `${side === 'left' ? '左侧' : '右侧'}引水槽已放置。`;

  if (pieces.every((item) => item.classList.contains('is-placed'))) {
    waterFlow.classList.add('is-flowing');
    placementStatus.textContent = '两件引水槽已放置，水流已开启。';
  }
}

function finishDrag(event) {
  if (!dragState || event.pointerId !== dragState.pointerId) return;
  const { piece } = dragState;
  const side = piece.dataset.side;
  const bounds = stage.getBoundingClientRect();
  const target = targets[side];
  const targetX = bounds.left + target.x * bounds.width;
  const targetY = bounds.top + target.y * bounds.height;
  const distance = Math.hypot(event.clientX - targetX, event.clientY - targetY);
  const threshold = Math.max(55, bounds.width * 0.075);
  const accepted = currentSlide === 0 && distance <= threshold;
  dragState = null;

  if (accepted) {
    placePiece(piece);
  } else {
    piece.classList.remove('is-dragging');
    piece.style.removeProperty('left');
    piece.style.removeProperty('top');
    piece.style.removeProperty('width');
    document.querySelector(`.channel-piece[data-side="${side}"]:not(.is-placed)`)?.blur();
    const home = side === 'left' ? document.querySelectorAll('.channel-slot')[0] : document.querySelectorAll('.channel-slot')[1];
    home.appendChild(piece);
  }
}

function startDrag(event) {
  const piece = event.currentTarget;
  if (piece.disabled || currentSlide !== 0 || dragState || event.button !== 0) return;
  event.preventDefault();
  closeCard();
  dragState = {
    piece,
    home: piece.parentElement,
    pointerId: event.pointerId
  };
  document.body.appendChild(piece);
  piece.classList.add('is-dragging');
  piece.style.width = `${Math.min(150, window.innerWidth * 0.34)}px`;
  piece.style.left = `${event.clientX}px`;
  piece.style.top = `${event.clientY}px`;
}

function moveDrag(event) {
  if (!dragState || event.pointerId !== dragState.pointerId) return;
  event.preventDefault();
  dragState.piece.style.left = `${event.clientX}px`;
  dragState.piece.style.top = `${event.clientY}px`;

  if (event.clientY < 70) window.scrollBy(0, -10);
  if (event.clientY > window.innerHeight - 70) window.scrollBy(0, 10);
}

function showSlide(index) {
  if (dragState) cancelDrag();
  currentSlide = (index + slides.length) % slides.length;
  closeCard();

  slides.forEach((slide, slideIndex) => {
    const active = slideIndex === currentSlide;
    slide.classList.toggle('is-active', active);
    slide.setAttribute('aria-hidden', String(!active));
    slide.querySelectorAll('button').forEach((button) => {
      button.tabIndex = active ? 0 : -1;
    });
  });

  stories.forEach((story, storyIndex) => {
    const active = storyIndex === currentSlide;
    story.classList.toggle('is-active', active);
    story.setAttribute('aria-hidden', String(!active));
  });

  marks.forEach((mark, markIndex) => mark.classList.toggle('is-active', markIndex === currentSlide));
  currentNumber.textContent = String(currentSlide + 1).padStart(2, '0');
  slideStatus.textContent = `第 ${currentSlide + 1} 张，共 ${slides.length} 张`;
}

function animateCrank(now) {
  if (!holding) return;
  const elapsed = now - startedAt;
  const progress = Math.min(elapsed / interval, 1);
  rotation += (now - previousFrame) * (360 / interval);
  previousFrame = now;
  crankWheel.style.transform = `rotate(${rotation}deg)`;
  crankButton.style.setProperty('--progress', `${progress * 360}deg`);

  if (elapsed >= interval) startedAt = now;
  frameId = requestAnimationFrame(animateCrank);
}

function startHolding() {
  if (holding) return;
  if (dragState) cancelDrag();
  closeCard();
  holding = true;
  startedAt = performance.now();
  previousFrame = startedAt;
  crankButton.classList.add('is-holding');
  crankButton.setAttribute('aria-pressed', 'true');
  advanceTimer = window.setInterval(() => {
    if (!holding) return;
    showSlide(currentSlide + 1);
    startedAt = performance.now();
  }, interval);
  frameId = requestAnimationFrame(animateCrank);
}

function stopHolding() {
  if (!holding) return;
  holding = false;
  cancelAnimationFrame(frameId);
  clearInterval(advanceTimer);
  crankButton.classList.remove('is-holding');
  crankButton.setAttribute('aria-pressed', 'false');
  crankButton.style.setProperty('--progress', '0deg');
}

crankButton.addEventListener('pointerdown', (event) => {
  if (event.button !== 0) return;
  event.preventDefault();
  crankButton.setPointerCapture(event.pointerId);
  startHolding();
});

crankButton.addEventListener('pointerup', stopHolding);
crankButton.addEventListener('pointercancel', stopHolding);
crankButton.addEventListener('lostpointercapture', stopHolding);
crankButton.addEventListener('contextmenu', (event) => event.preventDefault());

crankButton.addEventListener('keydown', (event) => {
  if ((event.key === ' ' || event.key === 'Enter') && !event.repeat) {
    event.preventDefault();
    startHolding();
  }
});

crankButton.addEventListener('keyup', (event) => {
  if (event.key === ' ' || event.key === 'Enter') {
    event.preventDefault();
    stopHolding();
  }
});

hotspot.setAttribute('aria-expanded', 'false');
hotspot.setAttribute('aria-controls', 'annotation-card');
hotspot.addEventListener('click', () => openCard(hotspot));
closeButton.addEventListener('click', () => closeCard(true));

pieces.forEach((piece) => {
  piece.addEventListener('pointerdown', startDrag);
  piece.addEventListener('contextmenu', (event) => event.preventDefault());
  piece.addEventListener('keydown', (event) => {
    if ((event.key === ' ' || event.key === 'Enter') && !piece.disabled && currentSlide === 0) {
      event.preventDefault();
      placePiece(piece);
    }
  });
});

document.addEventListener('pointermove', moveDrag, { passive: false });
document.addEventListener('pointerup', finishDrag);
document.addEventListener('pointercancel', cancelDrag);

document.addEventListener('pointerdown', (event) => {
  if (!card.hidden && !card.contains(event.target) && !event.target.closest('.hotspot')) closeCard();
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    closeCard(true);
    cancelDrag();
  }
});

window.addEventListener('blur', () => {
  stopHolding();
  cancelDrag();
});

window.addEventListener('resize', () => {
  if (activeHotspot && !card.hidden) positionCard(activeHotspot);
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    stopHolding();
    cancelDrag();
  }
});

showSlide(0);
