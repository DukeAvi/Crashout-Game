import mongoose from 'mongoose';

const gameHistorySchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  username: {
    type: String,
    required: true
  },
  pointsUsed: {
    type: Number,
    required: true
  },
  multiplier: {
    type: Number,
    default: null
  },
  autoCashout: {
    type: Number,
    default: null
  },
  pointsWon: {
    type: Number,
    required: true
  },
  status: {
    type: String,
    enum: ['won', 'lost'],
    required: true
  },
  crashPoint: {
    type: Number,
    required: true
  },
  playedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Index for faster queries
gameHistorySchema.index({ userId: 1, playedAt: -1 });
gameHistorySchema.index({ playedAt: -1 });

const GameHistory = mongoose.model('GameHistory', gameHistorySchema);

export default GameHistory;
