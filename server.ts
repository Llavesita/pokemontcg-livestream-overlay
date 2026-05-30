import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import fs from 'fs';
import path from 'path';
import { GameState, PlayerState, PokemonCard } from './src/types';

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
  },
});

app.use(express.json());

const dataDir = process.env.APP_DATA_PATH || process.cwd();
const STATE_FILE = path.join(dataDir, 'gameState.json');

// Initial default state
const p1Deck: PokemonCard[] = [];
const p2Deck: PokemonCard[] = [];

const initialPlayerState = (name: string, countryCode: string, isP1: boolean): PlayerState => ({
  name,
  countryCode,
  record: "0/0/0",
  score: 0,
  prizes: 6,
  deck: isP1 ? p1Deck : p2Deck,
  activePokemonId: null,
  activeDamage: 0,
  activeBonusHp: 0,
  activeEnergies: [],
  activeConditions: {
    poisoned: false,
    burned: false,
    asleep: false,
    paralyzed: false,
    confused: false
  },
  showExtraBench: false,
  showcaseCardId: null,
  bench: Array(8).fill(null).map(() => ({ id: null, damage: 0, bonusHp: 0, energies: [] })),
  statuses: {
    energy: true,
    supporter: true,
    retreat: true,
  }
});

const defaultLayoutConfig = {
  activeExZoom: 105,
  activeExY: 0,
  activeNonExZoom: 125,
  activeNonExY: 16,
  benchExZoom: 105,
  benchExY: 0,
  benchNonExZoom: 100,
  benchNonExY: 0,
  antialias: false
};

let gameState: GameState;
try {
  if (fs.existsSync(STATE_FILE)) {
    gameState = JSON.parse(fs.readFileSync(STATE_FILE, 'utf-8'));
    if (!gameState.layoutConfig) {
      gameState.layoutConfig = defaultLayoutConfig;
    }
  } else {
    gameState = {
      player1: initialPlayerState("Jugador 1", "ES", true),
      player2: initialPlayerState("Jugador 2", "MX", false),
      matchInfo: {
        title: "Finales Masters",
        timer: "00:00"
      },
      layoutConfig: defaultLayoutConfig
    };
  }
} catch (e) {
  console.error("Failed to load state from file", e);
  gameState = {
    player1: initialPlayerState("Jugador 1", "ES", true),
    player2: initialPlayerState("Jugador 2", "MX", false),
    matchInfo: {
      title: "Finales Masters",
      timer: "00:00"
    },
    layoutConfig: defaultLayoutConfig
  };
}


// API Routes
app.get('/api/state', (req, res) => {
  res.json(gameState);
});

app.post('/api/state', (req, res) => {
  gameState = req.body;
  fs.writeFileSync(STATE_FILE, JSON.stringify(gameState));
  io.emit('state-update', gameState);
  res.json({ success: true });
});

app.post('/api/reset', (req, res) => {
  const currentLayoutConfig = gameState?.layoutConfig;
  
  gameState = {
    player1: initialPlayerState("Jugador 1", "ES", true),
    player2: initialPlayerState("Jugador 2", "MX", false),
    matchInfo: {
      title: "Finales Masters",
      timer: "00:00"
    },
    layoutConfig: currentLayoutConfig || defaultLayoutConfig
  };
  fs.writeFileSync(STATE_FILE, JSON.stringify(gameState));
  io.emit('state-update', gameState);
  res.json(gameState);
});

app.post('/api/shutdown', (req, res) => {
  res.json({ success: true });
  setTimeout(() => process.exit(0), 500);
});

// Socket.io for Real-time
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);
  
  // Send current state on connection
  socket.emit('state-update', gameState);

  socket.on('update-state', (newState: GameState) => {
    gameState = newState;
    fs.writeFileSync(STATE_FILE, JSON.stringify(gameState));
    // Broadcast to everyone else
    socket.broadcast.emit('state-update', gameState);
  });

  socket.on('trigger-event', (eventData: any) => {
    // Broadcast generic event (like evolve/faint) to everyone
    io.emit('trigger-event', eventData);
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

// Vite Development Middleware or Static Production Build
if (process.env.NODE_ENV !== "production") {
  (async () => {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  })();
} else {
  const distPath = process.env.APP_ROOT ? path.join(process.env.APP_ROOT, 'dist') : path.join(process.cwd(), 'dist');
  app.use(express.static(distPath));
  app.get('*', (req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

const PORT = 3000;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on http://0.0.0.0:${PORT}`);
});
