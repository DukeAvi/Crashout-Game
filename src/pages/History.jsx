import React, { useCallback, useEffect, useState } from 'react';
import './History.css';
import { api } from '../services/api.js';

function History() {
  const [history, setHistory] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [hasMore, setHasMore] = useState(false);
  const pageSize = 10;

  const loadStats = useCallback(async () => {
    try {
      const data = await api.get('/game/stats');
      setStats({
        totalUsed: data.totalPointsUsed,
        totalWon: data.totalPointsWon,
        totalWins: data.totalWins,
        totalLosses: data.totalLosses
      });
    } catch (err) {
      setError(err.message || 'Unable to load stats');
    }
  }, []);

  const loadHistory = useCallback(async ({ reset = false, skip = 0 } = {}) => {
    try {
      if (reset) {
        setLoading(true);
      } else {
        setLoadingMore(true);
      }
      const data = await api.get(`/game/history?limit=${pageSize}&skip=${skip}`);
      setHistory((prev) => (reset ? data.history : [...prev, ...data.history]));
      setHasMore(data.hasMore);
      setError('');
    } catch (err) {
      setError(err.message || 'Unable to load history');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [pageSize]);

  useEffect(() => {
    loadStats();
    loadHistory({ reset: true, skip: 0 });
  }, [loadStats, loadHistory]);

  const formatDate = (date) => {
    if (!date) return '—';
    const parsed = new Date(date);
    return Number.isNaN(parsed.getTime()) ? '—' : parsed.toLocaleString();
  };

  const formatPoints = (value) => {
    const number = Number(value || 0);
    const formatted = number.toFixed(2);
    return number > 0 ? `+${formatted}` : formatted;
  };

  return (
    <div className="history-page">
      <div className="history-header">
        <div className="header-icon">
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <circle cx="12" cy="12" r="10" strokeWidth="2"/>
            <polyline points="12 6 12 12 16 14" strokeWidth="2"/>
          </svg>
        </div>
        <h1>Game History</h1>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Points Used</div>
          <div className="stat-value">{(stats?.totalUsed ?? 0).toFixed(2)}</div>
        </div>
        <div className={`stat-card ${(stats?.totalWon ?? 0) >= 0 ? 'positive' : 'negative'}`}>
          <div className="stat-label">Total Points Won</div>
          <div className="stat-value">
            {(stats?.totalWon ?? 0) >= 0 ? '+' : ''}{(stats?.totalWon ?? 0).toFixed(2)}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Wins</div>
          <div className="stat-value wins">{stats?.totalWins ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Losses</div>
          <div className="stat-value losses">{stats?.totalLosses ?? 0}</div>
        </div>
      </div>

      <div className="history-table-container">
        {error && <div className="history-error">{error}</div>}
        <table className="history-table">
          <thead>
            <tr>
              <th>Date & Time</th>
              <th>Points Used</th>
              <th>Multiplier</th>
              <th>Points Won/Lost</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan="5" className="empty-state">Loading history...</td>
              </tr>
            )}
            {history.map((record) => (
              <tr key={record._id}>
                <td>{formatDate(record.playedAt)}</td>
                <td>{Number(record.pointsUsed).toFixed(2)}</td>
                <td className="multiplier">
                  {record.multiplier 
                    ? `${Number(record.multiplier).toFixed(2)}x` 
                    : record.autoCashout 
                      ? `${Number(record.autoCashout).toFixed(2)}x` 
                      : '—'}
                </td>
                <td className={Number(record.pointsWon) > 0 ? 'positive' : 'negative'}>
                  {formatPoints(record.pointsWon)}
                </td>
                <td>
                  <span className={`status-badge ${record.status}`}>
                    {record.status === 'won' ? 'Won' : 'Lost'}
                  </span>
                </td>
              </tr>
            ))}
            {!loading && history.length === 0 && (
              <tr>
                <td colSpan="5" className="empty-state">No games recorded yet. Place a bet to get started!</td>
              </tr>
            )}
          </tbody>
        </table>

        {hasMore && (
          <button
            className="btn-load-more"
            onClick={() => loadHistory({ skip: history.length })}
            disabled={loadingMore}
          >
            {loadingMore ? 'Loading...' : 'Load More'}
          </button>
        )}
      </div>
    </div>
  );
}

export default History;
