import express from 'express';
import User from '../models/User.js';

const router = express.Router();

const formatLeaders = (records = []) =>
  records.map((player, index) => ({
    rank: index + 1,
    username: player.username,
    pointsWon: player.totalPointsWon ?? 0,
    pointsUsed: player.totalPointsUsed ?? 0,
    wins: player.totalWins ?? 0
  }));

router.get('/', async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit, 10) || 10, 50);

    const [pointsWonLeaders, pointsUsedLeaders, winsLeaders] = await Promise.all([
      User.find().sort({ totalPointsWon: -1 }).limit(limit).select('username totalPointsWon totalPointsUsed totalWins').lean(),
      User.find().sort({ totalPointsUsed: -1 }).limit(limit).select('username totalPointsWon totalPointsUsed totalWins').lean(),
      User.find().sort({ totalWins: -1 }).limit(limit).select('username totalPointsWon totalPointsUsed totalWins').lean()
    ]);

    res.json({
      points: formatLeaders(pointsWonLeaders),
      used: formatLeaders(pointsUsedLeaders),
      wins: formatLeaders(winsLeaders)
    });
  } catch (error) {
    console.error('ERROR: Leaderboard fetch failed:', error);
    res.status(500).json({ error: 'Server error fetching leaderboard' });
  }
});

export default router;
