/**
 * Pokémon Live Catcher - Versión Web Móvil
 * + Sistema de Niveles y Logros
 * Soporte: comentarios, likes (tap tap), todos los regalos por diamantes
 */

const socket = io();

// ===== Pokémon =====
const POKEMON = [
  { name: 'Pidgey',     emoji: '🐦', type: 'Volador',   rarity: 'comun',      baseRate: 58 },
  { name: 'Rattata',    emoji: '🐭', type: 'Normal',    rarity: 'comun',      baseRate: 62 },
  { name: 'Caterpie',   emoji: '🐛', type: 'Bicho',     rarity: 'comun',      baseRate: 60 },
  { name: 'Weedle',     emoji: '🐝', type: 'Bicho',     rarity: 'comun',      baseRate: 59 },
  { name: 'Magikarp',   emoji: '🐟', type: 'Agua',      rarity: 'comun',      baseRate: 72 },
  { name: 'Pikachu',    emoji: '⚡', type: 'Eléctrico', rarity: 'poco-comun', baseRate: 36 },
  { name: 'Eevee',      emoji: '🦊', type: 'Normal',    rarity: 'poco-comun', baseRate: 34 },
  { name: 'Growlithe',  emoji: '🐶', type: 'Fuego',     rarity: 'poco-comun', baseRate: 32 },
  { name: 'Poliwag',    emoji: '🐸', type: 'Agua',      rarity: 'poco-comun', baseRate: 33 },
  { name: 'Abra',       emoji: '🔮', type: 'Psíquico',  rarity: 'poco-comun', baseRate: 29 },
  { name: 'Charmander', emoji: '🔥', type: 'Fuego',     rarity: 'raro',       baseRate: 19 },
  { name: 'Squirtle',   emoji: '💧', type: 'Agua',      rarity: 'raro',       baseRate: 19 },
  { name: 'Bulbasaur',  emoji: '🌱', type: 'Planta',    rarity: 'raro',       baseRate: 19 },
  { name: 'Dratini',    emoji: '🐉', type: 'Dragón',    rarity: 'raro',       baseRate: 15 },
  { name: 'Gastly',     emoji: '👻', type: 'Fantasma',  rarity: 'raro',       baseRate: 16 },
  { name: 'Gyarados',   emoji: '🌊', type: 'Agua',      rarity: 'epico',      baseRate: 8  },
  { name: 'Dragonair',  emoji: '✨', type: 'Dragón',    rarity: 'epico',      baseRate: 7  },
  { name: 'Alakazam',   emoji: '🧠', type: 'Psíquico',  rarity: 'epico',      baseRate: 6  },
  { name: 'Gengar',     emoji: '😈', type: 'Fantasma',  rarity: 'epico',      baseRate: 6  },
  { name: 'Mewtwo',     emoji: '🧬', type: 'Psíquico',  rarity: 'legendario', baseRate: 2  },
  { name: 'Mew',        emoji: '🌸', type: 'Psíquico',  rarity: 'legendario', baseRate: 1.5},
  { name: 'Lugia',      emoji: '🪽', type: 'Psíquico',  rarity: 'legendario', baseRate: 1.5},
  { name: 'Ho-Oh',      emoji: '🌈', type: 'Fuego',     rarity: 'legendario', baseRate: 1.5},
];

const RARITY_WEIGHTS = { comun: 42, 'poco-comun': 28, raro: 16, epico: 9, legendario: 5 };
const POINTS = { comun: 1, 'poco-comun': 3, raro: 8, epico: 20, legendario: 50 };

// ===== NIVELES =====
// XP necesaria para subir de nivel (acumulada)
function xpForLevel(level) {
  // Nivel 1 = 0, Nivel 2 = 8, Nivel 3 = 20, Nivel 4 = 36... crece suave
  return Math.floor(4 * Math.pow(level - 1, 1.65) + (level - 1) * 3);
}

function getLevelFromPoints(points) {
  let level = 1;
  while (xpForLevel(level + 1) <= points) level++;
  return level;
}

function getLevelProgress(points) {
  const level = getLevelFromPoints(points);
  const currentXp = xpForLevel(level);
  const nextXp = xpForLevel(level + 1);
  const progress = nextXp === currentXp ? 100 : ((points - currentXp) / (nextXp - currentXp)) * 100;
  return { level, progress: Math.min(100, Math.max(0, progress)), currentXp, nextXp };
}

// ===== LOGROS =====
const ACHIEVEMENTS = [
  { id: 'first_catch',    name: 'Primera Captura',     emoji: '🎯', desc: 'Captura tu primer Pokémon', check: (u) => u.catches >= 1 },
  { id: 'catch_5',        name: 'Cazador Novato',      emoji: '🥉', desc: 'Captura 5 Pokémon', check: (u) => u.catches >= 5 },
  { id: 'catch_15',       name: 'Cazador Experto',     emoji: '🥈', desc: 'Captura 15 Pokémon', check: (u) => u.catches >= 15 },
  { id: 'catch_30',       name: 'Maestro Cazador',     emoji: '🥇', desc: 'Captura 30 Pokémon', check: (u) => u.catches >= 30 },
  { id: 'catch_50',       name: 'Leyenda Viviente',    emoji: '👑', desc: 'Captura 50 Pokémon', check: (u) => u.catches >= 50 },
  { id: 'rare_catch',     name: 'Cazador de Raros',    emoji: '💎', desc: 'Captura un Pokémon raro o superior', check: (u) => u.rareCatches >= 1 },
  { id: 'epic_catch',     name: 'Cazador Épico',       emoji: '💜', desc: 'Captura un Pokémon épico', check: (u) => u.epicCatches >= 1 },
  { id: 'legendary',      name: 'Cazador de Legendarios', emoji: '🌟', desc: 'Captura un Pokémon legendario', check: (u) => u.legendaryCatches >= 1 },
  { id: 'master_ball',    name: 'Usuario de Master Ball', emoji: '🟣', desc: 'Captura usando Master Ball (500+💎)', check: (u) => u.masterBallUses >= 1 },
  { id: 'level_5',        name: 'Entrenador Nivel 5',  emoji: '⭐', desc: 'Alcanza el nivel 5', check: (u) => getLevelFromPoints(u.points) >= 5 },
  { id: 'level_10',       name: 'Entrenador Nivel 10', emoji: '✨', desc: 'Alcanza el nivel 10', check: (u) => getLevelFromPoints(u.points) >= 10 },
  { id: 'level_20',       name: 'Campeón',             emoji: '🏆', desc: 'Alcanza el nivel 20', check: (u) => getLevelFromPoints(u.points) >= 20 },
  { id: 'gift_catch',     name: 'Generoso',            emoji: '🎁', desc: 'Captura usando un regalo', check: (u) => u.giftCatches >= 1 },
  { id: 'multi_rarity',   name: 'Coleccionista',       emoji: '📚', desc: 'Captura al menos 3 rarezas distintas', check: (u) => (u.raritiesCaught?.size || 0) >= 3 },
];

// ===== Estado =====
let currentPokemon = null;
let catchAttempts = new Map();
let scores = new Map(); // user -> { nickname, catches, points, rareCatches, epicCatches, legendaryCatches, masterBallUses, giftCatches, raritiesCaught: Set, achievements: Set }
let likeBuff = 0;
let likeBuffTimeout = null;
let spawnTimeout = null;
let totalLikesSession = 0;

const COOLDOWN_MS = 3500;
const SPAWN_INTERVAL = 16000;

// ===== DOM =====
const $encounter    = document.getElementById('encounter');
const $sprite       = document.getElementById('pokemonSprite');
const $name         = document.getElementById('pokemonName');
const $type         = document.getElementById('pokemonType');
const $rate         = document.getElementById('catchRate');
const $rarity       = document.getElementById('rarityTag');
const $meter        = document.getElementById('meterFill');
const $feed         = document.getElementById('feed');
const $leaderboard  = document.getElementById('leaderboardList');
const $announce     = document.getElementById('catchAnnounce');
const $announceUser = document.getElementById('announceUser');
const $announcePoke = document.getElementById('announcePokemon');
const $badge        = document.getElementById('connectionBadge');
const $likeBuff     = document.getElementById('likeBuff');
const $buffPercent  = document.getElementById('buffPercent');
const $ballInd      = document.getElementById('ballIndicator');
const $achieveToast = document.getElementById('achieveToast');
const $achieveText  = document.getElementById('achieveText');

// ===== Conexión =====
const params = new URLSearchParams(window.location.search);
const targetUser = (params.get('user') || params.get('username') || 'demo').toLowerCase().replace('@', '');

socket.emit('join-room', targetUser);

socket.on('status', (data) => {
  if (data.connected) {
    $badge.textContent = `● @${data.username}`;
    $badge.className = 'badge online';
  } else {
    $badge.textContent = data.error ? '● Error' : '● Offline';
    $badge.className = 'badge offline';
  }
});

socket.on('tiktok-event', (event) => handleEvent(event));

// ===== Balls =====
function getBallFromDiamonds(diamonds) {
  if (diamonds >= 1500) return { name: 'MASTER BALL', mult: 12, guarantee: true, color: '#ff00aa', emoji: '🟣', isMaster: true };
  if (diamonds >= 500)  return { name: 'MASTER BALL', mult: 9,  guarantee: true, color: '#ff00aa', emoji: '🟣', isMaster: true };
  if (diamonds >= 200)  return { name: 'ULTRA BALL',  mult: 4.5, guarantee: false, color: '#fbbf24', emoji: '🟡' };
  if (diamonds >= 99)   return { name: 'ULTRA BALL',  mult: 3.8, guarantee: false, color: '#fbbf24', emoji: '🟡' };
  if (diamonds >= 50)   return { name: 'SUPER BALL',  mult: 2.6, guarantee: false, color: '#3b82f6', emoji: '🔵' };
  if (diamonds >= 20)   return { name: 'SUPER BALL',  mult: 2.1, guarantee: false, color: '#3b82f6', emoji: '🔵' };
  if (diamonds >= 10)   return { name: 'POKÉ BALL+',  mult: 1.7, guarantee: false, color: '#ef4444', emoji: '🔴' };
  if (diamonds >= 5)    return { name: 'POKÉ BALL',   mult: 1.35,guarantee: false, color: '#ef4444', emoji: '🔴' };
  return                     { name: 'POKÉ BALL',   mult: 1.15,guarantee: false, color: '#ef4444', emoji: '🔴' };
}

// ===== Pokémon spawn =====
function pickPokemon(forceRarity = null) {
  if (forceRarity) {
    const pool = POKEMON.filter(p => p.rarity === forceRarity);
    return pool[Math.floor(Math.random() * pool.length)] || POKEMON[0];
  }
  const total = Object.values(RARITY_WEIGHTS).reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  let chosen = 'comun';
  for (const [rar, w] of Object.entries(RARITY_WEIGHTS)) {
    r -= w;
    if (r <= 0) { chosen = rar; break; }
  }
  const pool = POKEMON.filter(p => p.rarity === chosen);
  return pool[Math.floor(Math.random() * pool.length)];
}

function spawnPokemon(forceRarity = null) {
  currentPokemon = pickPokemon(forceRarity);
  catchAttempts.clear();

  $sprite.textContent = currentPokemon.emoji;
  $name.textContent = currentPokemon.name;
  $type.textContent = currentPokemon.type;
  $rate.textContent = `Base: ${currentPokemon.baseRate}%`;
  $rarity.textContent = currentPokemon.rarity.replace('-', ' ').toUpperCase();
  $rarity.className = 'rarity-tag ' + currentPokemon.rarity;
  $meter.style.width = '0%';
  $ballInd.textContent = '';

  $encounter.classList.remove('hidden');

  clearTimeout(spawnTimeout);
  spawnTimeout = setTimeout(() => {
    if (currentPokemon) {
      addFeed(`💨 ${currentPokemon.name} escapó...`, 'escape');
      currentPokemon = null;
      $encounter.classList.add('hidden');
      setTimeout(() => spawnPokemon(), 2200);
    }
  }, SPAWN_INTERVAL);
}

// ===== Usuario / Stats =====
function getOrCreateUser(user, nickname) {
  if (!scores.has(user)) {
    scores.set(user, {
      nickname: nickname || user,
      catches: 0,
      points: 0,
      rareCatches: 0,
      epicCatches: 0,
      legendaryCatches: 0,
      masterBallUses: 0,
      giftCatches: 0,
      raritiesCaught: new Set(),
      achievements: new Set()
    });
  }
  const u = scores.get(user);
  u.nickname = nickname || u.nickname;
  return u;
}

function checkAchievements(userKey, userData) {
  const newly = [];
  for (const ach of ACHIEVEMENTS) {
    if (userData.achievements.has(ach.id)) continue;
    if (ach.check(userData)) {
      userData.achievements.add(ach.id);
      newly.push(ach);
    }
  }
  return newly;
}

function showAchievementToast(ach, nickname) {
  if (!$achieveToast || !$achieveText) return;
  $achieveText.innerHTML = `${ach.emoji} <b>${nickname}</b> desbloqueó<br><span class="ach-name">${ach.name}</span>`;
  $achieveToast.classList.remove('hidden');
  clearTimeout(showAchievementToast._t);
  showAchievementToast._t = setTimeout(() => {
    $achieveToast.classList.add('hidden');
  }, 4200);
}

// ===== Captura =====
function attemptCatch(user, nickname, ball = null) {
  if (!currentPokemon) return false;

  const now = Date.now();
  if (now - (catchAttempts.get(user) || 0) < COOLDOWN_MS) return false;
  catchAttempts.set(user, now);

  const mult = ball ? ball.mult : 1;
  const guarantee = ball ? ball.guarantee : false;
  const rate = Math.min(96, currentPokemon.baseRate * mult + likeBuff);
  const success = guarantee || (Math.random() * 100 < rate);

  $meter.style.width = Math.min(100, rate) + '%';
  if (ball) {
    $ballInd.innerHTML = `${ball.emoji} <b style="color:${ball.color}">${ball.name}</b>`;
  }

  if (!success) {
    addFeed(`❌ <span class="user">${nickname}</span> falló (${Math.round(rate)}%)`, 'fail');
    return false;
  }

  // ¡Éxito!
  const pts = POINTS[currentPokemon.rarity] || 1;
  const u = getOrCreateUser(user, nickname);
  const oldLevel = getLevelFromPoints(u.points);

  u.catches += 1;
  u.points += pts;
  u.raritiesCaught.add(currentPokemon.rarity);

  if (currentPokemon.rarity === 'raro' || currentPokemon.rarity === 'epico' || currentPokemon.rarity === 'legendario') {
    u.rareCatches += 1;
  }
  if (currentPokemon.rarity === 'epico') u.epicCatches += 1;
  if (currentPokemon.rarity === 'legendario') u.legendaryCatches += 1;
  if (ball && ball.isMaster) u.masterBallUses += 1;
  if (ball) u.giftCatches += 1;

  const newLevel = getLevelFromPoints(u.points);
  const leveledUp = newLevel > oldLevel;

  // Logros
  const newAchs = checkAchievements(user, u);

  addFeed(`🎉 <span class="user">${nickname}</span> capturó <b>${currentPokemon.emoji} ${currentPokemon.name}</b> (+${pts} XP)`, 'catch');
  if (leveledUp) {
    addFeed(`🆙 <span class="user">${nickname}</span> subió a <b>Nivel ${newLevel}</b>!`, 'levelup');
  }
  for (const ach of newAchs) {
    addFeed(`🏅 <span class="user">${nickname}</span> → ${ach.emoji} <b>${ach.name}</b>`, 'achieve');
    showAchievementToast(ach, nickname);
  }

  showAnnounce(nickname, currentPokemon, newLevel, leveledUp);
  updateLeaderboard();

  currentPokemon = null;
  $encounter.classList.add('hidden');
  clearTimeout(spawnTimeout);
  setTimeout(() => spawnPokemon(), 3800);
  return true;
}

// ===== Eventos TikTok =====
function handleEvent(event) {
  const { type, user, nickname, comment, diamondCount, giftName, likeCount, repeatCount } = event;
  const displayName = nickname || user || 'Anónimo';

  if (type === 'chat') {
    const text = (comment || '').toLowerCase().trim();
    if (!currentPokemon) return;
    const isCatch =
      text === 'captura' || text === 'catch' || text === 'atrapar' || text === 'capturar' ||
      text.includes('captura') || text.includes('catch') ||
      text === currentPokemon.name.toLowerCase() ||
      text.includes(currentPokemon.name.toLowerCase());
    if (isCatch) attemptCatch(user, displayName, null);
    return;
  }

  if (type === 'gift') {
    const diamonds = (diamondCount || 1) * (repeatCount || 1);
    const ball = getBallFromDiamonds(diamonds);
    addFeed(`🎁 <span class="user">${displayName}</span> → ${giftName || 'Regalo'} (${diamonds}💎) ${ball.emoji}`, 'gift');

    if (currentPokemon) {
      attemptCatch(user, displayName, ball);
    } else {
      let force = null;
      if (diamonds >= 500) force = 'legendario';
      else if (diamonds >= 100) force = 'epico';
      else if (diamonds >= 30) force = 'raro';
      spawnPokemon(force);
      setTimeout(() => attemptCatch(user, displayName, ball), 600);
    }
    return;
  }

  if (type === 'like') {
    const amount = likeCount || 1;
    totalLikesSession += amount;
    const add = Math.floor(amount / 15);
    if (add > 0) {
      likeBuff = Math.min(30, likeBuff + add);
      $buffPercent.textContent = likeBuff;
      $likeBuff.classList.remove('hidden');
      clearTimeout(likeBuffTimeout);
      likeBuffTimeout = setTimeout(() => {
        likeBuff = Math.max(0, likeBuff - 4);
        $buffPercent.textContent = likeBuff;
        if (likeBuff <= 0) $likeBuff.classList.add('hidden');
      }, 14000);
    }
    return;
  }

  if (type === 'join') {
    addFeed(`👋 <span class="user">${displayName}</span> entró`, 'join');
  }
  if (type === 'follow') {
    addFeed(`⭐ <span class="user">${displayName}</span> te siguió!`, 'follow');
    likeBuff = Math.min(30, likeBuff + 2);
    $buffPercent.textContent = likeBuff;
    $likeBuff.classList.remove('hidden');
  }
}

// ===== UI =====
function addFeed(html, cls = '') {
  const item = document.createElement('div');
  item.className = 'feed-item ' + cls;
  item.innerHTML = html;
  $feed.prepend(item);
  while ($feed.children.length > 8) $feed.lastChild.remove();
  setTimeout(() => {
    item.style.opacity = '0';
    item.style.transition = 'opacity 0.4s';
    setTimeout(() => item.remove(), 400);
  }, 9000);
}

function updateLeaderboard() {
  const sorted = [...scores.entries()]
    .sort((a, b) => b[1].points - a[1].points)
    .slice(0, 7);

  if (!sorted.length) {
    $leaderboard.innerHTML = '<li class="empty">Nadie ha capturado aún...</li>';
    return;
  }

  $leaderboard.innerHTML = sorted.map(([, d]) => {
    const { level } = getLevelProgress(d.points);
    const achCount = d.achievements?.size || 0;
    return `<li>
      <span class="lb-name">Lv${level} ${d.nickname}</span>
      <span class="score">${d.points} XP</span>
    </li>`;
  }).join('');
}

function showAnnounce(user, pokemon, level, leveledUp) {
  $announceUser.textContent = user + (leveledUp ? ` · Nv.${level}` : '');
  $announcePoke.textContent = `${pokemon.emoji} ${pokemon.name}`;
  $announce.classList.remove('hidden');
  setTimeout(() => $announce.classList.add('hidden'), 3200);
}

// Controles móviles
document.getElementById('btnForceSpawn')?.addEventListener('click', () => {
  clearTimeout(spawnTimeout);
  spawnPokemon();
});
document.getElementById('btnDemoCatch')?.addEventListener('click', () => {
  if (!currentPokemon) spawnPokemon();
  setTimeout(() => {
    attemptCatch('demo_' + Math.floor(Math.random() * 40), 'EntrenadorDemo', getBallFromDiamonds(30));
  }, 400);
});

if (targetUser === 'demo') {
  $badge.textContent = '● Demo';
  $badge.className = 'badge online';
}
setTimeout(() => spawnPokemon(), 1200);
