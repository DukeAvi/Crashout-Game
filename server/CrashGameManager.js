/* eslint-env node */

/**
 * CrashGameManager - Manages server-side crash game logic
 * Handles crash point generation, multiplier updates, and game state
 */
class CrashGameManager {
  constructor(io) {
    this.io = io;
    this.gameState = 'idle'; // idle, countdown, playing, crashed
    this.multiplier = 1.00;
    this.crashPoint = null;
    this.gameInterval = null;
    this.countdownInterval = null;
    this.activePlayers = new Map(); // userId -> { bet, autoCashout, socket }
    this.startTime = null;
  }

  // Generate random crash point - Between 1.00x and 3.00x
  generateCrashPoint() {
    const rand = Math.random();
    // 8% chance of instant crash at exactly 1.00x (increased from 5%)
    if (rand < 0.08) return 1.00;
    // Erratic distribution between 1.00x and 3.00x for remaining 92%
    if (rand < 0.45) return 1.00 + Math.random() * 0.30; // ~37% chance: 1.00x - 1.30x (instant crash zone)
    if (rand < 0.68) return 1.30 + Math.random() * 0.40; // ~23% chance: 1.30x - 1.70x (early crash)
    if (rand < 0.85) return 1.70 + Math.random() * 0.50; // ~17% chance: 1.70x - 2.20x (medium)
    return 2.20 + Math.random() * 0.80; // ~15% chance: 2.20x - 3.00x (decent win)
  }

  // Start a new game when a player places a bet
  startGame() {
    if (this.gameState !== 'idle') {
      return false;
    }

    console.log('-- Starting new crash game');
    
    this.clearIntervals();

    this.gameState = 'countdown';
    let countdown = 5;
    this.crashPoint = this.generateCrashPoint();
    
    console.log(`-> Crash point set to: ${this.crashPoint.toFixed(2)}x`);

    this.io.emit('gameState', {
      state: 'countdown',
      countdown: countdown
    });

    this.countdownInterval = setInterval(() => {
      countdown--;
      
      if (countdown <= 0) {
        clearInterval(this.countdownInterval);
        this.countdownInterval = null;
        this.startRound();
      } else {
        this.io.emit('gameState', {
          state: 'countdown',
          countdown: countdown
        });
      }
    }, 1000);

    return true;
  }

  startRound() {
    console.log('-> Round started');
    this.gameState = 'playing';
    this.multiplier = 1.00;
    this.startTime = Date.now();

    this.io.emit('gameState', {
      state: 'playing',
      multiplier: this.multiplier
    });

    this.gameInterval = setInterval(() => {
      // Much slower increment for stable gameplay (10-25 second rounds)
      const baseIncrement = 0.006 + (Math.random() * 0.004); // 0.006 to 0.01 per tick
      
      // Very gentle acceleration
      const accelerationFactor = 1 + (this.multiplier * 0.015);
      
      this.multiplier += baseIncrement * accelerationFactor;
      
      // IMPORTANT: Check for auto cashouts BEFORE checking crash
      // This ensures players cash out at their target even if crash point equals their target
      this.checkAutoCashouts();
      
      if (this.multiplier >= this.crashPoint) {
        // Game crashes
        this.multiplier = this.crashPoint;
        this.crashGame();
      } else {
        // Send multiplier update to all clients
        this.io.emit('multiplierUpdate', {
          multiplier: this.multiplier
        });
      }
    }, 100); // 100ms interval for smooth gameplay
  }

  // Check if any players should auto cashout
  checkAutoCashouts() {
    for (const [userId, playerData] of this.activePlayers.entries()) {
      if (playerData.autoCashout) {
        // Debug logging
        if (this.multiplier >= (playerData.autoCashout - 0.05)) { // Log when getting close
          console.log(`-- Auto cashout check for ${userId}: current=${this.multiplier.toFixed(2)}x, target=${playerData.autoCashout}x`);
        }
        
        if (this.multiplier >= playerData.autoCashout) {
          console.log(`>> Auto-cashing out ${userId} at target ${playerData.autoCashout}x (current: ${this.multiplier.toFixed(2)}x)`);
          this.cashout(userId, playerData.socket, playerData.autoCashout);
        }
      }
    }
  }

  crashGame() {
    console.log(`-- Game crashed at ${this.multiplier.toFixed(2)}x`);
    
    this.clearIntervals();
    this.gameState = 'crashed';

    this.io.emit('gameState', {
      state: 'crashed',
      crashPoint: this.multiplier
    });
    for (const [userId, playerData] of this.activePlayers.entries()) {
      playerData.socket.emit('gameResult', {
        status: 'lost',
        bet: playerData.bet,
        crashPoint: this.multiplier
      });
    }

    // Clear active players
    this.activePlayers.clear();

    // Reset to idle after 3 seconds
    setTimeout(() => {
      this.resetGame();
    }, 3000);
  }

  // Player places a bet
  placeBet(userId, bet, autoCashout, socket) {
    if (this.gameState !== 'idle' && this.gameState !== 'countdown') {
      return { success: false, error: 'Cannot place bet during active game' };
    }

    this.activePlayers.set(userId, {
      bet,
      autoCashout,
      socket
    });

    console.log(`-- Player ${userId} placed bet: ${bet} points (auto cashout: ${autoCashout || 'none'}x)`);

    if (this.gameState === 'idle') {
      this.startGame();
    }

    return { success: true };
  }

  cashout(userId, socket, targetMultiplier = null) {
    const playerData = this.activePlayers.get(userId);
    
    if (!playerData || this.gameState !== 'playing') {
      console.log(`ERROR: Cashout failed for ${userId} (playerData=${!!playerData}, state=${this.gameState})`);
      return { success: false, error: 'Cannot cashout now' };
    }

    const cashoutMultiplier = targetMultiplier || this.multiplier;
    const totalPayout = playerData.bet * cashoutMultiplier;
    const profit = Math.round((totalPayout - playerData.bet) * 100) / 100; // Only the profit, rounded to 2 decimals
    
    console.log(`💸 Player ${userId} cashing out at ${cashoutMultiplier.toFixed(2)}x - Total Payout: ${totalPayout.toFixed(2)}, Profit: ${profit.toFixed(2)}`);
    console.log(`📡 Socket connected: ${socket.connected}, Socket ID: ${socket.id}`);

    this.activePlayers.delete(userId);

    const resultData = {
      status: 'won',
      bet: playerData.bet,
      multiplier: cashoutMultiplier,
      winnings: profit, // Send profit, not total payout
      crashPoint: this.crashPoint
    };
    
    console.log(`-> Emitting gameResult to ${socket.id}`);
    socket.emit('gameResult', resultData);

    return { success: true, winnings: profit };
  }

  resetGame() {
    console.log('-- Resetting game to idle');
    this.gameState = 'idle';
    this.multiplier = 1.00;
    this.crashPoint = null;
    this.clearIntervals();
    
    this.io.emit('gameState', {
      state: 'idle'
    });
  }

  // Clear all intervals
  clearIntervals() {
    if (this.gameInterval) {
      clearInterval(this.gameInterval);
      this.gameInterval = null;
    }
    if (this.countdownInterval) {
      clearInterval(this.countdownInterval);
      this.countdownInterval = null;
    }
  }

  // Get current game state
  getState() {
    return {
      state: this.gameState,
      multiplier: this.multiplier,
      crashPoint: this.gameState === 'crashed' ? this.crashPoint : null
    };
  }

  handleDisconnect(userId) {
    if (this.activePlayers.has(userId)) {
      console.log(`-- Player ${userId} disconnected`);
      this.activePlayers.delete(userId);
    }
  }
}

export default CrashGameManager;
