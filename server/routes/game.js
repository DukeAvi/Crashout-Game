/* eslint-env node */
import express from 'express';
import User from '../models/User.js';
import GameHistory from '../models/GameHistory.js';
import jwt from 'jsonwebtoken';

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-this-in-production';

// Middleware to verify JWT token
const authMiddleware = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    
    if (!token) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    req.userId = decoded.userId;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid token' });
  }
};

// Save game result
router.post('/save', authMiddleware, async (req, res) => {
  try {
    const { pointsUsed, multiplier, status, crashPoint, currentBalance, autoCashout } = req.body;

    const normalizedStatus = typeof status === 'string' ? status.toLowerCase() : '';
    const parsedPoints = Number(pointsUsed);
    const parsedCrashPoint = Number(crashPoint);
    const normalizedMultiplier = multiplier !== undefined && multiplier !== null ? Number(multiplier) : null;
    const parsedBalance = currentBalance !== undefined && currentBalance !== null ? Number(currentBalance) : null;
    const normalizedAutoCashout = autoCashout !== undefined && autoCashout !== null ? Number(autoCashout) : null;

    if (!['won', 'lost'].includes(normalizedStatus)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    if (!Number.isFinite(parsedPoints) || parsedPoints <= 0 || !Number.isFinite(parsedCrashPoint) || parsedCrashPoint < 1) {
      return res.status(400).json({ error: 'Invalid numeric values' });
    }

    if (normalizedStatus === 'won' && (!Number.isFinite(normalizedMultiplier) || normalizedMultiplier < 1)) {
      return res.status(400).json({ error: 'Invalid multiplier for winning round' });
    }

    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const payout = normalizedStatus === 'won' && normalizedMultiplier
      ? Math.round(parsedPoints * normalizedMultiplier * 100) / 100
      : 0;
    const netResult = normalizedStatus === 'won'
      ? payout - parsedPoints
      : -parsedPoints;
    const roundedNetResult = Math.round(netResult * 100) / 100;

    // Update user statistics (but not points - already handled by bet/cashout flow)
    if (normalizedStatus === 'won') {
      user.totalWins += 1;
    } else if (normalizedStatus === 'lost') {
      user.totalLosses += 1;
    }

    user.totalPointsWon = Math.round((user.totalPointsWon + roundedNetResult) * 100) / 100;
    user.totalPointsUsed += parsedPoints;

    if (parsedBalance !== null && Number.isFinite(parsedBalance)) {
      const oldBalance = user.points;
      user.points = Math.round(parsedBalance * 100) / 100;
      console.log(`-> Balance updated: ${oldBalance} -> ${user.points}`);
    }

    await user.save();
    console.log(`-- User saved. Final balance: ${user.points}`);

    const gameHistory = new GameHistory({
      userId: user._id,
      username: user.username,
      pointsUsed: parsedPoints,
      multiplier: normalizedStatus === 'won' ? normalizedMultiplier : null,
      autoCashout: normalizedAutoCashout,
      pointsWon: roundedNetResult,
      status: normalizedStatus,
      crashPoint: parsedCrashPoint
    });

    await gameHistory.save();

    res.json({
      message: 'Game saved successfully',
      user: user.toJSON(),
      game: gameHistory
    });
  } catch (error) {
    console.error('ERROR: Save game failed:', error);
    res.status(500).json({ error: 'Server error saving game' });
  }
});

// Get user's game history
router.get('/history', authMiddleware, async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const skip = parseInt(req.query.skip) || 0;

    const history = await GameHistory.find({ userId: req.userId })
      .sort({ playedAt: -1 })
      .limit(limit)
      .skip(skip);

    const total = await GameHistory.countDocuments({ userId: req.userId });

    res.json({
      history,
      total,
      hasMore: skip + history.length < total
    });
  } catch (error) {
    console.error('ERROR: Get history failed:', error);
    res.status(500).json({ error: 'Server error fetching history' });
  }
});

// Get user statistics
router.get('/stats', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      totalWins: user.totalWins,
      totalLosses: user.totalLosses,
      totalPointsWon: user.totalPointsWon,
      totalPointsUsed: user.totalPointsUsed,
      points: user.points
    });
  } catch (error) {
    console.error('ERROR: Get stats failed:', error);
    res.status(500).json({ error: 'Server error fetching stats' });
  }
});

// Place bet (reserve points)
router.post('/bet', authMiddleware, async (req, res) => {
  try {
    const { pointsUsed } = req.body;

    if (!pointsUsed || pointsUsed <= 0) {
      return res.status(400).json({ error: 'Invalid bet amount' });
    }    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (pointsUsed > user.points) {
      return res.status(400).json({ error: 'Insufficient points' });
    }

    user.points = Math.round((user.points - pointsUsed) * 100) / 100;
    await user.save();

    res.json({
      message: 'Bet placed successfully',
      user: user.toJSON()
    });
  } catch (error) {
    console.error('ERROR: Place bet failed:', error);
    res.status(500).json({ error: 'Server error placing bet' });
  }
});

export default router;
