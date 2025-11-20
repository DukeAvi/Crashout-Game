import React, { useEffect, useState } from 'react';
import './Leaderboard.css';
import { api } from '../services/api.js';

function Leaderboard() {
  const [activeTab, setActiveTab] = useState('points');
  const [leaderboard, setLeaderboard] = useState({ points: [], used: [], wins: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchLeaders = async () => {
      try {
        setLoading(true);
        const data = await api.get('/leaderboard?limit=10');
        setLeaderboard(data);
        setError('');
      } catch (err) {
        setError(err.message || 'Failed to load leaderboard');
      } finally {
        setLoading(false);
      }
    };

    fetchLeaders();
  }, []);

  const leaders = leaderboard[activeTab] || [];

  const getRankIcon = (rank) => {
    if (rank === 1) return '#1';
    if (rank === 2) return '#2';
    if (rank === 3) return '#3';
    return `#${rank}`;
  };

  const getRankClass = (rank) => {
    if (rank === 1) return 'rank-gold';
    if (rank === 2) return 'rank-silver';
    if (rank === 3) return 'rank-bronze';
    return '';
  };

  const formatPoints = (value) => {
    const amount = Number(value || 0);
    const formatted = amount.toFixed(2);
    return `${amount > 0 ? '+' : ''}${formatted}`;
  };

  return (
    <div className="leaderboard-page">
      <div className="leaderboard-header">
        <div className="header-icon">
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" strokeWidth="2" fill="currentColor"/>
          </svg>
        </div>
        <h1>Leaderboard</h1>
      </div>

      <div className="leaderboard-tabs">
        <button
          className={`tab-btn ${activeTab === 'points' ? 'active' : ''}`}
          onClick={() => setActiveTab('points')}
        >
          Highest Points Won
        </button>
        <button
          className={`tab-btn ${activeTab === 'used' ? 'active' : ''}`}
          onClick={() => setActiveTab('used')}
        >
          Most Points Used
        </button>
        <button
          className={`tab-btn ${activeTab === 'wins' ? 'active' : ''}`}
          onClick={() => setActiveTab('wins')}
        >
          Most Wins
        </button>
      </div>

      <div className="leaderboard-table-container">
        <table className="leaderboard-table">
          <thead>
            <tr>
              <th>Rank</th>
              <th>Player</th>
              <th>Points Won</th>
              <th>Points Used</th>
              <th>Wins</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan="5" className="empty-state">Loading leaderboard...</td>
              </tr>
            )}
            {leaders.map((leader, index) => (
              <tr key={`${leader.username}-${activeTab}`} className={getRankClass(leader.rank || index + 1)}>
                <td className="rank-cell">
                  <span className="rank-badge">{getRankIcon(leader.rank || index + 1)}</span>
                </td>
                <td className="player-cell">{leader.username}</td>
                <td className={`points-won ${leader.pointsWon > 0 ? 'positive' : leader.pointsWon < 0 ? 'negative' : ''}`}>
                  {formatPoints(leader.pointsWon)}
                </td>
                <td className="points-used">{Number(leader.pointsUsed || 0).toFixed(2)}</td>
                <td className="wins">{leader.wins ?? 0}</td>
              </tr>
            ))}
            {!loading && leaders.length === 0 && (
              <tr>
                <td colSpan="5" className="empty-state">No data yet. Be the first to hit the leaderboard!</td>
              </tr>
            )}
          </tbody>
        </table>
        {error && <div className="leaderboard-error">{error}</div>}
      </div>
    </div>
  );
}

export default Leaderboard;
