import React, { useState, useEffect, useRef, memo } from 'react';
import { io } from 'socket.io-client';
import api from '../services/api';
import './Crash.css';

const SOCKET_URL = import.meta.env.VITE_API_BASE_URL?.replace('/api', '') || 'http://localhost:8080';

// Memoized graph component for isolated rendering
const GameGraph = memo(({ 
  gameState, 
  multiplier, 
  countdown,
  finalMultiplier,
  userWon
}) => {
  const canvasRef = useRef(null);
  const multiplierRef = useRef(1.00);

  // Sync multiplier ref with state
  useEffect(() => {
    multiplierRef.current = multiplier;
  }, [multiplier]);

  // Draw canvas effect
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    let animationFrameId;
    
    const draw = () => {
      const width = canvas.width;
      const height = canvas.height;

      // Clear canvas
      ctx.clearRect(0, 0, width, height);

      // Draw grid
      ctx.strokeStyle = 'rgba(71, 85, 105, 0.3)';
      ctx.lineWidth = 1;
      
      for (let i = 0; i < 10; i++) {
        ctx.beginPath();
        ctx.moveTo(0, (height / 10) * i);
        ctx.lineTo(width, (height / 10) * i);
        ctx.stroke();
      }

      // Draw crash line
      if (gameState === 'playing' || gameState === 'crashed' || gameState === 'completed') {
        // Green for completed, red for crashed, blue for playing
        if (gameState === 'crashed') {
          ctx.strokeStyle = '#ef4444'; // Red for crash
        } else if (userWon) {
          ctx.strokeStyle = '#10b981'; // Green for win
        } else {
          ctx.strokeStyle = '#3B82F6'; // Blue for playing
        }
        
        ctx.lineWidth = 3;
        ctx.beginPath();
        
        const maxScale = 3.5; // Max 3x multiplier
        const currentMultiplier = multiplierRef.current;
        const progress = Math.min(currentMultiplier / maxScale, 1);
        const points = 100;
        
        // Prevent division by zero
        if (progress > 0 && points * progress > 0 && currentMultiplier) {
          for (let i = 0; i <= points * progress; i++) {
            const x = (width / points) * i;
            const mult = 1 + ((currentMultiplier - 1) * (i / (points * progress)));
            const y = height - (height * (mult / maxScale));
            
            if (i === 0) {
              ctx.moveTo(x, y);
            } else {
              ctx.lineTo(x, y);
            }
          }
          
          ctx.stroke();

          // Draw current point
          if (gameState === 'playing') {
            const lastX = (width / points) * (points * progress);
            const lastY = height - (height * (currentMultiplier / maxScale));
            
            ctx.fillStyle = '#3B82F6';
            ctx.beginPath();
            ctx.arc(lastX, lastY, 6, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    };

    // Animate during playing/completed, draw once otherwise
    if (gameState === 'playing' || gameState === 'completed') {
      animationFrameId = requestAnimationFrame(draw);
    } else {
      draw();
    }

    return () => {
      if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
      }
    };
  }, [multiplier, gameState, finalMultiplier, userWon]);

  return (
    <div className="game-canvas-wrapper">
      <canvas ref={canvasRef} width={700} height={400} className="game-canvas" />
      <div className="multiplier-display">
        {gameState === 'idle' && <div className="ready-text">Place your entry to start</div>}
        {gameState === 'countdown' && (
          <>
            <div className="countdown">{countdown}</div>
            <div className="countdown-text">Starting in...</div>
          </>
        )}
        {(gameState === 'playing' || gameState === 'crashed' || gameState === 'completed') && (
          <>
            <div className={`multiplier ${gameState === 'crashed' ? 'crashed' : gameState === 'completed' ? 'completed' : ''}`}>
              {multiplier.toFixed(2)}x
            </div>
            {/* Show win message if user cashed out */}
            {userWon && (
              <div className="result-text win-text">You Won! (Cashed out at {finalMultiplier?.toFixed(2)}x)</div>
            )}
            {/* Show crash message when game crashes */}
            {gameState === 'crashed' && (
              <div className="result-text crash-text">Crashed at {multiplier.toFixed(2)}x!</div>
            )}
          </>
        )}
      </div>
    </div>
  );
});

GameGraph.displayName = 'GameGraph';

// Form component for placing entries
const BetForm = memo(({
  pointsAmount, 
  setPointsAmount, 
  autoCashoutMultiplier, 
  setAutoCashoutMultiplier,
  gameState,
  handlePlaceBet,
  userBet,
  handleCashout,
  currentMultiplier
}) => {
  return (
    <div className="game-controls">
      <div className="control-group">
        <label>entry Amount (Points)</label>
        <input
          type="number"
          min="1"
          step="1"
          value={pointsAmount}
          onChange={(e) => setPointsAmount(Number(e.target.value))}
          disabled={gameState === 'playing' || gameState === 'countdown'}
          placeholder="Enter entry amount"
        />
      </div>

      <div className="control-group">
        <label>Auto Cashout At (Multiplier)</label>
        <input
          type="number"
          min="1.01"
          step="0.01"
          value={autoCashoutMultiplier}
          onChange={(e) => setAutoCashoutMultiplier(Number(e.target.value))}
          disabled={gameState === 'playing' || gameState === 'countdown'}
          placeholder="Min 1.01x"
        />
      </div>

      {/* Show cashout button during active game, otherwise show place entry button */}
      {userBet && gameState === 'playing' ? (
        <button 
          className="btn-cashout"
          onClick={handleCashout}
        >
          Cash Out at {currentMultiplier.toFixed(2)}x
        </button>
      ) : (
        <button 
          className="btn-use-points"
          onClick={handlePlaceBet}
          disabled={gameState === 'playing' || gameState === 'countdown' || gameState === 'completed'}
        >
          {gameState === 'countdown' ? 'entry Placed (Starting...)' : 
           gameState === 'completed' ? 'Waiting for crash...' :
           gameState === 'crashed' ? 'Place New entry' : 
           'Place entry'}
        </button>
      )}
    </div>
  );
});

BetForm.displayName = 'BetForm';

const Crash = memo(function Crash() {
  const [multiplier, setMultiplier] = useState(1.00);
  const [isPlaying, setIsPlaying] = useState(false);
  const [countdown, setCountdown] = useState(null);
  const [pointsAmount, setPointsAmount] = useState(100);
  const [autoCashoutMultiplier, setAutoCashoutMultiplier] = useState(2.00);
  const [gameState, setGameState] = useState('idle'); // idle, countdown, playing, crashed, completed
  const [crashPoint, setCrashPoint] = useState(null);
  const [userBet, setUserBet] = useState(null);
  const [showPlayAgain, setShowPlayAgain] = useState(false);
  const [finalMultiplier, setFinalMultiplier] = useState(null); // Final multiplier for completed state
  const [userWon, setUserWon] = useState(false); // Win flag to keep line green
  const [winnings, setWinnings] = useState(0); // Winnings to display
  const multiplierRef = useRef(1.00);
  const socketRef = useRef(null);
  const userIdRef = useRef(null);
  const pointsAmountRef = useRef(pointsAmount);
  const autoCashoutMultiplierRef = useRef(autoCashoutMultiplier);
  const userWonRef = useRef(false); // Win state for closures

  // Sync refs with state
  useEffect(() => {
    pointsAmountRef.current = pointsAmount;
  }, [pointsAmount]);

  useEffect(() => {
    autoCashoutMultiplierRef.current = autoCashoutMultiplier;
  }, [autoCashoutMultiplier]);

  // Setup Socket.IO connection
  useEffect(() => {
    // Prevent multiple connections
    if (socketRef.current?.connected) {
      return;
    }

    console.log('Connecting to server:', SOCKET_URL);
    const socket = io(SOCKET_URL, {
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 5
    });
    socketRef.current = socket;

    // Get user ID from localStorage
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    userIdRef.current = user._id || user.id;

    // Setup socket event listeners
    socket.on('connect', () => {
    });

    socket.on('gameState', (data) => {
      if (data.state === 'countdown') {
        setGameState('countdown');
        setCountdown(data.countdown);
      } else if (data.state === 'playing') {
        setGameState('playing');
        setCountdown(null);
      } else if (data.state === 'crashed') {
        setCrashPoint(data.crashPoint);
        setMultiplier(data.crashPoint);
        multiplierRef.current = data.crashPoint;
        setGameState('crashed');
      }
    });

    socket.on('multiplierUpdate', (data) => {
      setMultiplier(data.multiplier);
      multiplierRef.current = data.multiplier;
    });

    socket.on('betPlaced', (result) => {
      if (!result.success) {
        alert(result.error || 'Failed to place entry');
        // Refund the entry
        const refundAmount = pointsAmountRef.current;
        const user = JSON.parse(localStorage.getItem('user') || '{}');
        user.points = (user.points || 1000) + refundAmount;
        localStorage.setItem('user', JSON.stringify(user));
        window.dispatchEvent(new Event('localStorageUpdated'));
        setUserBet(null);
      }
    });

    socket.on('gameResult', (result) => {
      if (result.status === 'won') {
        const roundedWinnings = Math.round(result.winnings * 100) / 100;
        // Total payout = bet + profit (since bet was already deducted)
        const totalPayout = Math.round((result.bet + roundedWinnings) * 100) / 100;
        console.log(`WIN! Bet: ${result.bet}, Multiplier: ${result.multiplier}x, Profit: ${roundedWinnings.toFixed(2)}, Total Payout: ${totalPayout.toFixed(2)}`);
        
        setFinalMultiplier(result.multiplier);
        setMultiplier(result.multiplier);
        multiplierRef.current = result.multiplier;
        setUserWon(true); // Mark that user won - keeps line green
        userWonRef.current = true; // Also update ref for use in closures
        setWinnings(roundedWinnings); // Store profit to display
        setGameState('completed');
        setUserBet(null);
        
        console.log(`Set finalMultiplier to ${result.multiplier}, userWon to true, gameState to completed`);
        
        // Add total payout (bet + profit) to user's points locally (since bet was already deducted)
        const user = JSON.parse(localStorage.getItem('user') || '{}');
        const oldBalance = typeof user.points === 'number' ? user.points : 1000; // Explicitly check for number type, not falsy value
        const newBalance = Math.round((oldBalance + totalPayout) * 100) / 100;
        user.points = newBalance;
        
        console.log(`Balance update: ${oldBalance} + ${totalPayout} (bet ${result.bet} + profit ${roundedWinnings}) = ${newBalance}`);
        
        localStorage.setItem('user', JSON.stringify(user));
        window.dispatchEvent(new Event('localStorageUpdated'));
        
        saveGameRecord({
          pointsUsed: result.bet,
          multiplier: result.multiplier,
          autoCashout: autoCashoutMultiplierRef.current,
          status: 'won',
          crashPoint: result.crashPoint,
          currentBalance: newBalance
        });
      } else if (result.status === 'lost') {
        setUserBet(null);
        
        const user = JSON.parse(localStorage.getItem('user') || '{}');
        saveGameRecord({
          pointsUsed: result.bet,
          multiplier: null,
          autoCashout: autoCashoutMultiplierRef.current,
          status: 'lost',
          crashPoint: result.crashPoint,
          currentBalance: user.points // Send current balance to sync with DB
        });
      }
    });

    socket.on('cashoutSuccess', (data) => {
    });

    socket.on('cashoutFailed', (data) => {
      alert(data.error || 'Cashout failed');
    });

    socket.on('disconnect', (reason) => {
    });

    socket.on('connect_error', (error) => {
    });

    socket.on('error', (error) => {
    });

    // Don't disconnect socket on re-render
    return () => {
    };
  }, []);

  const placeBet = async () => {
    if (gameState === 'idle' || gameState === 'countdown' || gameState === 'crashed' || gameState === 'completed') {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      
      // Reset game state on new entry
      if (gameState === 'crashed' || gameState === 'completed') {
        setGameState('idle');
        setMultiplier(1.00);
        multiplierRef.current = 1.00;
        setCrashPoint(null);
        setFinalMultiplier(null);
        setUserWon(false);
        userWonRef.current = false;
        setWinnings(0);
      }
      
      // Validate entry amount
      if (!pointsAmount || pointsAmount <= 0) {
        alert('Please enter a valid entry amount greater than 0');
        return;
      }
      
      if (!Number.isFinite(pointsAmount)) {
        alert('Please enter a valid number for entry amount');
        return;
      }

      // Validate auto cashout
      if (!autoCashoutMultiplier || autoCashoutMultiplier < 1.01) {
        alert('Auto cashout multiplier must be at least 1.01x');
        return;
      }

      if (!Number.isFinite(autoCashoutMultiplier)) {
        alert('Please enter a valid number for auto cashout multiplier');
        return;
      }
      
      if (user.points >= pointsAmount) {
        try {
          const response = await api.post('/game/bet', { pointsUsed: pointsAmount });
          
          localStorage.setItem('user', JSON.stringify(response.user));
          window.dispatchEvent(new Event('localStorageUpdated'));
          
          setUserBet({ amount: pointsAmount, multiplier: 1.00 });
          
          socketRef.current.emit('placeBet', {
            userId: userIdRef.current,
            bet: pointsAmount,
            autoCashout: autoCashoutMultiplier
          });
        } catch (error) {
          alert(error.details?.error || 'Failed to place entry. Please try again.');
        }
      } else {
        alert(`Insufficient points! You have ${user.points.toFixed(2)} but need ${pointsAmount}`);
      }
    }
  };

  const saveGameRecord = async (gameData) => {
    try {
      const response = await api.post('/game/save', gameData);
      
      if (response.user) {
        localStorage.setItem('user', JSON.stringify(response.user));
        window.dispatchEvent(new Event('localStorageUpdated'));
      }
    } catch (error) {
      // Silent failure for background operation
    }
  };

  const cashout = () => {
    if (userBet && gameState === 'playing') {
      socketRef.current.emit('cashout', {
        userId: userIdRef.current
      });
    }
  };

  const playAgain = () => {
    setShowPlayAgain(false);
    setGameState('idle');
    setMultiplier(1.00);
    multiplierRef.current = 1.00;
    setCrashPoint(null);
    setUserBet(null);
    setCountdown(null);
  };

  const updateUserPoints = (change) => {
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    user.points = (user.points || 1000) + change;
    localStorage.setItem('user', JSON.stringify(user));
    window.dispatchEvent(new Event('localStorageUpdated'));
  };

  return (
    <div className="crash-page">
      <div className="crash-game-container">
        <GameGraph 
          gameState={gameState}
          multiplier={multiplier}
          countdown={countdown}
          finalMultiplier={finalMultiplier}
          userWon={userWon}
        />

        {userWon && winnings > 0 && (
          <div className="winnings-display">
            <span className="winnings-text">You won {winnings.toFixed(2)} points!</span>
          </div>
        )}

        <BetForm 
          pointsAmount={pointsAmount}
          setPointsAmount={setPointsAmount}
          autoCashoutMultiplier={autoCashoutMultiplier}
          setAutoCashoutMultiplier={setAutoCashoutMultiplier}
          gameState={gameState}
          handlePlaceBet={placeBet}
          userBet={userBet}
          handleCashout={cashout}
          currentMultiplier={multiplier}
        />
      </div>
    </div>
  );
});

export default Crash;
