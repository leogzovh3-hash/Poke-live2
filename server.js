/**
 * Pokémon TikTok Live - Servidor
 * Conecta a TikTok Live y reenvía eventos (chat, gifts, likes) al overlay del juego.
 * 
 * Uso:
 *   1. npm install
 *   2. node server.js
 *   3. Abre http://localhost:3000
 *   4. Ingresa el username de TikTok (sin @) de alguien que esté en LIVE
 *   5. Copia la URL del overlay y agrégala como Browser Source en OBS / TikTok LIVE Studio
 */

import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { TikTokLiveConnection, WebcastEvent } from 'tiktok-live-connector';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: '*' }
});

const PORT = process.env.PORT || 3000;

// Estado de conexiones activas por username
const activeConnections = new Map();

app.use(express.static(path.join(__dirname, 'public')));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/overlay', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'overlay.html'));
});

// API simple para estado
app.get('/api/status', (req, res) => {
  const connections = [...activeConnections.keys()];
  res.json({
    online: true,
    activeLives: connections,
    uptime: process.uptime()
  });
});

io.on('connection', (socket) => {
  console.log(`[Socket] Cliente conectado: ${socket.id}`);

  socket.on('join-room', (username) => {
    if (!username) return;
    const room = username.toLowerCase().replace('@', '');
    socket.join(room);
    socket.data.username = room;
    console.log(`[Socket] ${socket.id} se unió a la sala: ${room}`);

    // Si ya hay conexión activa, avisar
    if (activeConnections.has(room)) {
      socket.emit('status', { connected: true, username: room });
    }
  });

  socket.on('connect-tiktok', async (username) => {
    const cleanUser = (username || '').toLowerCase().replace('@', '').trim();
    if (!cleanUser) {
      socket.emit('error', { message: 'Username inválido' });
      return;
    }

    // Evitar múltiples conexiones al mismo live
    if (activeConnections.has(cleanUser)) {
      socket.emit('status', { connected: true, username: cleanUser, message: 'Ya conectado' });
      socket.join(cleanUser);
      return;
    }

    try {
      const connection = new TikTokLiveConnection(cleanUser, {
        processInitialData: false,
        enableExtendedGiftInfo: true,
        requestPollingIntervalMs: 2000
      });

      connection.on(WebcastEvent.CHAT, (data) => {
        const payload = {
          type: 'chat',
          user: data.user?.uniqueId || data.user?.nickname || 'anon',
          nickname: data.user?.nickname || data.user?.uniqueId || 'Anónimo',
          comment: data.comment || '',
          timestamp: Date.now()
        };
        io.to(cleanUser).emit('tiktok-event', payload);
      });

      connection.on(WebcastEvent.GIFT, (data) => {
        // Solo contar el regalo cuando se completa (no streaks intermedios)
        if (data.giftType === 1 && !data.repeatEnd) return;

        const diamondCount = data.diamondCount || data.extendedGiftInfo?.diamond_count || 1;
        const payload = {
          type: 'gift',
          user: data.user?.uniqueId || 'anon',
          nickname: data.user?.nickname || data.user?.uniqueId || 'Anónimo',
          giftName: data.giftName || data.extendedGiftInfo?.name || 'Regalo',
          giftId: data.giftId,
          diamondCount,
          repeatCount: data.repeatCount || 1,
          timestamp: Date.now()
        };
        io.to(cleanUser).emit('tiktok-event', payload);
      });

      connection.on(WebcastEvent.LIKE, (data) => {
        const payload = {
          type: 'like',
          user: data.user?.uniqueId || 'anon',
          nickname: data.user?.nickname || 'Anónimo',
          likeCount: data.likeCount || 1,
          totalLikeCount: data.totalLikeCount || 0,
          timestamp: Date.now()
        };
        io.to(cleanUser).emit('tiktok-event', payload);
      });

      connection.on(WebcastEvent.MEMBER, (data) => {
        const payload = {
          type: 'join',
          user: data.user?.uniqueId || 'anon',
          nickname: data.user?.nickname || 'Anónimo',
          timestamp: Date.now()
        };
        io.to(cleanUser).emit('tiktok-event', payload);
      });

      connection.on(WebcastEvent.SOCIAL, (data) => {
        // Follow / Share
        if (data.displayType?.includes('follow')) {
          io.to(cleanUser).emit('tiktok-event', {
            type: 'follow',
            user: data.user?.uniqueId || 'anon',
            nickname: data.user?.nickname || 'Anónimo',
            timestamp: Date.now()
          });
        }
      });

      connection.on('error', (err) => {
        console.error(`[TikTok] Error en ${cleanUser}:`, err?.message || err);
        io.to(cleanUser).emit('status', { connected: false, error: err?.message });
      });

      connection.on('disconnected', () => {
        console.log(`[TikTok] Desconectado de ${cleanUser}`);
        activeConnections.delete(cleanUser);
        io.to(cleanUser).emit('status', { connected: false });
      });

      const state = await connection.connect();
      activeConnections.set(cleanUser, connection);
      socket.join(cleanUser);

      console.log(`[TikTok] Conectado a @${cleanUser} | roomId: ${state.roomId}`);
      io.to(cleanUser).emit('status', {
        connected: true,
        username: cleanUser,
        roomId: state.roomId
      });

    } catch (err) {
      console.error(`[TikTok] No se pudo conectar a @${cleanUser}:`, err.message);
      socket.emit('error', { message: `No se pudo conectar: ${err.message}` });
      socket.emit('status', { connected: false, error: err.message });
    }
  });

  socket.on('disconnect-tiktok', (username) => {
    const cleanUser = (username || socket.data.username || '').toLowerCase().replace('@', '');
    const conn = activeConnections.get(cleanUser);
    if (conn) {
      conn.disconnect();
      activeConnections.delete(cleanUser);
      io.to(cleanUser).emit('status', { connected: false });
      console.log(`[TikTok] Desconexión manual de @${cleanUser}`);
    }
  });

  socket.on('simulate', (event) => {
    // Modo demo: simular eventos sin TikTok real
    const room = socket.data.username || 'demo';
    io.to(room).emit('tiktok-event', {
      ...event,
      timestamp: Date.now(),
      simulated: true
    });
  });

  socket.on('disconnect', () => {
    console.log(`[Socket] Cliente desconectado: ${socket.id}`);
  });
});

httpServer.listen(PORT, () => {
  console.log(`
╔══════════════════════════════════════════════════════╗
║     🎮  Pokémon TikTok Live - Servidor listo        ║
╠══════════════════════════════════════════════════════╣
║  Panel de control : http://localhost:${PORT}            ║
║  Overlay (OBS)    : http://localhost:${PORT}/overlay    ║
║                                                      ║
║  1. Abre el panel e ingresa el username de TikTok    ║
║  2. Agrega el Overlay como Browser Source en OBS     ║
║  3. ¡Captura Pokémon con tu audiencia!               ║
╚══════════════════════════════════════════════════════╝
  `);
});
