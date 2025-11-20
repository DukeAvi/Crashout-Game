/* eslint-env node */
import express from "express";
import { dirname, join } from "path";
import { fileURLToPath } from "url";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
import { createServer } from "http";
import { Server } from "socket.io";
import authRoutes from "./routes/auth.js";
import gameRoutes from "./routes/game.js";
import leaderboardRoutes from "./routes/leaderboard.js";
import CrashGameManager from "./CrashGameManager.js";

dotenv.config({quiet : true});

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const server = express();
const httpServer = createServer(server);
const io = new Server(httpServer, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// Initialize crash game manager
const crashGame = new CrashGameManager(io);

// Middleware
server.use(cors());
server.use(express.json());
server.use(express.urlencoded({ extended: true }));

// MongoDB connection
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/crashout';

mongoose.connect(MONGODB_URI)
  .then(() => console.log('-> MongoDB connected successfully'))
  .catch((err) => {
    console.error('ERROR: MongoDB connection failed:', err);
    process.exit(1);
  });

// API Routes
server.use('/api/auth', authRoutes);
server.use('/api/game', gameRoutes);
server.use('/api/leaderboard', leaderboardRoutes);

// Socket.IO event handlers
io.on('connection', (socket) => {
  console.log(`>< Client connected: ${socket.id}`);
  
  socket.emit('gameState', crashGame.getState());

  socket.on('placeBet', ({ userId, bet, autoCashout }) => {
    console.log(`-- Received bet from ${userId}: ${bet} points`);
    const result = crashGame.placeBet(userId, bet, autoCashout, socket);
    socket.emit('betPlaced', result);
  });

  socket.on('cashout', ({ userId }) => {
    console.log(`-- Cashout request from ${userId}`);
    const result = crashGame.cashout(userId, socket);
    if (result.success) {
      socket.emit('cashoutSuccess', { winnings: result.winnings });
    } else {
      socket.emit('cashoutFailed', { error: result.error });
    }
  });

  socket.on('disconnect', () => {
    console.log(`>< Client disconnected: ${socket.id}`);
  });
});

// Serve static files (production build)
server.use(express.static(join(__dirname, "../dist/")));

// SPA fallback - serve index.html for non-API routes
server.use((req, res, next) => {
    // Skip if it's an API route or a file request
    if (req.path.startsWith('/api') || req.path.includes('.')) {
        return next();
    }
    res.sendFile(join(dirname(__dirname), "dist", "index.html"));
});

const PORT = process.env.PORT || 8080;
httpServer.listen(PORT, () => {
    console.log(`-> Server running at port ${PORT}`);
    console.log(`   Open: http://127.0.0.1:${PORT}/`);
    console.log(`   API: http://127.0.0.1:${PORT}/api`);
    console.log(`   Socket.IO ready`);
});



