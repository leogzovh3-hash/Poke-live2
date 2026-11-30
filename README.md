# ⚡ Pokémon Live Catcher

Juego interactivo de temática **Pokémon** para **TikTok Live**.  
Los viewers capturan Pokémon usando **comentarios**, **regalos** y **likes (Tap Tap)**.

Optimizado para usarse **desde el celular** (sin PC) con *Mobile gaming* o compartir pantalla.

---

## Características

- 🎮 Pokémon salvajes de distintas rarezas (Común → Legendario)
- 💬 Comandos de chat: `captura`, `catch`, `atrapar` o el nombre del Pokémon
- 🎁 **Todos los regalos** de TikTok se convierten en Balls según diamantes
- ❤️ Tap Tap / Likes dan buff de captura
- 📈 Sistema de **Niveles** y **XP**
- 🏅 Sistema de **Logros** (14 logros)
- 🏆 Ranking de entrenadores en tiempo real
- 📱 Interfaz 100% móvil + modo Demo

### Sistema de Balls (por diamantes)

| Diamantes | Ball | Efecto |
|-----------|------|--------|
| 1–9 | Poké Ball | Probabilidad baja |
| 10–49 | Super / Poké Ball+ | Mejor probabilidad |
| 50–199 | Ultra Ball | Alta probabilidad |
| 200–499 | Ultra Ball fuerte | Muy alta |
| **500+** | **Master Ball** | Casi / garantizado |

---

## Cómo usarlo (sin PC)

1. Hostea el proyecto (Render, Railway, etc.)
2. Abre la URL del **Overlay** (`/overlay`) en el navegador del teléfono
3. En TikTok → LIVE → elige **Mobile gaming** o **Compartir pantalla**
4. Selecciona la pestaña del juego
5. En el panel escribe el username de TikTok y conecta

---

## Instalación local

```bash
git clone https://github.com/TU_USUARIO/pokemon-tiktok-live.git
cd pokemon-tiktok-live
npm install
npm start
```

- Panel: http://localhost:3000  
- Overlay: http://localhost:3000/overlay  

---

## Deploy gratis en Render

1. Sube este repositorio a GitHub
2. Entra a [render.com](https://render.com) → **New** → **Web Service**
3. Conecta el repo
4. Configuración:
   - **Build Command:** `npm install`
   - **Start Command:** `node server.js`
   - **Plan:** Free
5. ¡Listo! Te dará una URL pública

También puedes usar el archivo `render.yaml` incluido (Blueprint).

---

## Estructura del proyecto

```
pokemon-tiktok-live/
├── server.js              # Servidor Express + Socket.IO + TikTok connector
├── package.json
├── render.yaml            # Config para Render
├── .gitignore
├── README.md
└── public/
    ├── index.html         # Panel de control
    ├── overlay.html       # Overlay del juego (para OBS / pantalla compartida)
    ├── game.js            # Lógica del juego + niveles + logros
    ├── panel.js
    ├── style.css
    └── manifest.json      # PWA (añadir a inicio)
```

---

## Logros incluidos

- Primera Captura, Cazador Novato/Experto/Maestro
- Cazador de Raros / Épicos / Legendarios
- Usuario de Master Ball
- Niveles 5, 10 y 20
- Generoso (captura con regalo)
- Coleccionista (3+ rarezas)

---

## Notas

- Proyecto **fan-made**. No afiliado a Nintendo, The Pokémon Company ni TikTok.
- Usa la librería no oficial [`tiktok-live-connector`](https://github.com/zerodytrash/TikTok-Live-Connector).
- El plan free de Render se duerme tras inactividad. Entra al overlay de vez en cuando durante el live.

---

## Licencia

MIT
