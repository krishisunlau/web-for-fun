// ---------- player name ----------
const ctx = {
  name: () => store.get('name') || '',
};

const greeting = document.getElementById('greeting');
const profileBtn = document.getElementById('profile-btn');
const profileInitial = document.getElementById('profile-initial');
const profilePanel = document.getElementById('profile-panel');
const profileForm = document.getElementById('profile-form');
const nameInput = document.getElementById('name-input');

function refreshName() {
  const name = store.get('name');
  greeting.textContent = name ? `hi ${name} 👋` : 'pick a game ✨';
  profileInitial.textContent = name ? name[0].toUpperCase() : '🙂';
}

profileBtn.onclick = () => {
  profilePanel.hidden = !profilePanel.hidden;
  if (!profilePanel.hidden) {
    nameInput.value = store.get('name') || '';
    nameInput.focus();
  }
};

profileForm.onsubmit = (e) => {
  e.preventDefault();
  const name = nameInput.value.trim();
  if (name) store.set('name', name);
  else store.remove('name');
  refreshName();
  profilePanel.hidden = true;
};

// click outside the panel closes it
document.addEventListener('click', (e) => {
  if (!profilePanel.hidden && !profilePanel.contains(e.target) && !profileBtn.contains(e.target)) {
    profilePanel.hidden = true;
  }
});

// ---------- game popup ----------
const modal = document.getElementById('modal');
const modalTitle = document.getElementById('modal-title');
const modalBody = document.getElementById('modal-body');
let cleanup = null;

function openGame(key) {
  const game = GAMES[key];
  modalTitle.textContent = game.title;
  modal.querySelector('.modal-box').classList.toggle('wide', !!game.wide);
  modalBody.innerHTML = '';
  modal.hidden = false;
  cleanup = game.start(modalBody, ctx) || null;
}

function closeGame() {
  if (cleanup) cleanup();
  cleanup = null;
  modal.hidden = true;
  modalBody.innerHTML = '';
}

document.querySelectorAll('.card').forEach((card) => {
  card.onclick = () => openGame(card.dataset.game);
});
document.getElementById('modal-close').onclick = closeGame;
modal.addEventListener('click', (e) => { if (e.target === modal) closeGame(); });
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (!modal.hidden) closeGame();
  else profilePanel.hidden = true;
});

refreshName();
