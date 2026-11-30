const socket = io();

const $username = document.getElementById('username');
const $btnConnect = document.getElementById('btnConnect');
const $btnDisconnect = document.getElementById('btnDisconnect');
const $status = document.getElementById('status');
const $overlayUrl = document.getElementById('overlayUrl');
const $btnCopy = document.getElementById('btnCopy');
const $openOverlay = document.getElementById('openOverlay');

const base = window.location.origin;
$overlayUrl.textContent = `${base}/overlay`;
$openOverlay.href = `${base}/overlay`;

$btnConnect.addEventListener('click', () => {
  const user = $username.value.trim().replace('@', '');
  if (!user) {
    setStatus('Escribe un username válido', 'error');
    return;
  }
  socket.emit('connect-tiktok', user);
  setStatus('Conectando a @' + user + '...', '');
});

$btnDisconnect.addEventListener('click', () => {
  const user = $username.value.trim().replace('@', '');
  socket.emit('disconnect-tiktok', user);
  setStatus('Desconectado', '');
  $btnConnect.disabled = false;
  $btnDisconnect.disabled = true;
});

$btnCopy.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText($overlayUrl.textContent);
    $btnCopy.textContent = '¡Copiado!';
    setTimeout(() => { $btnCopy.textContent = 'Copiar'; }, 1600);
  } catch {
    $btnCopy.textContent = 'Error';
  }
});

document.querySelectorAll('.btn.demo').forEach(btn => {
  btn.addEventListener('click', () => {
    const type = btn.dataset.type;
    let event = { type };

    if (type === 'chat') {
      event = {
        type: 'chat',
        user: 'demo' + Math.floor(Math.random() * 90),
        nickname: 'ViewerDemo',
        comment: btn.dataset.comment || 'captura'
      };
    } else if (type === 'gift') {
      event = {
        type: 'gift',
        user: 'gifter' + Math.floor(Math.random() * 50),
        nickname: 'FanGeneroso',
        giftName: btn.dataset.gift || 'Regalo',
        diamondCount: parseInt(btn.dataset.diamonds || '1', 10),
        repeatCount: 1
      };
    } else if (type === 'like') {
      event = {
        type: 'like',
        user: 'tapper',
        nickname: 'TapMaster',
        likeCount: 40 + Math.floor(Math.random() * 80)
      };
    } else if (type === 'follow') {
      event = {
        type: 'follow',
        user: 'nuevo',
        nickname: 'NuevoFan'
      };
    }

    socket.emit('join-room', 'demo');
    socket.emit('simulate', event);
  });
});

socket.on('status', (data) => {
  if (data.connected) {
    setStatus(`✅ Conectado a @${data.username}`, 'connected');
    $btnConnect.disabled = true;
    $btnDisconnect.disabled = false;
    socket.emit('join-room', data.username);
  } else {
    setStatus(data.error ? `❌ ${data.error}` : 'Desconectado', data.error ? 'error' : '');
    $btnConnect.disabled = false;
    $btnDisconnect.disabled = true;
  }
});

socket.on('error', (data) => {
  setStatus(`❌ ${data.message}`, 'error');
});

function setStatus(text, cls) {
  $status.textContent = text;
  $status.className = 'status' + (cls ? ' ' + cls : '');
}

socket.emit('join-room', 'demo');
