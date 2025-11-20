import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Header from './components/Header';
import Login from './pages/Login';
import Crash from './pages/Crash';
import Leaderboard from './pages/Leaderboard';
import History from './pages/History';
import FAQ from './pages/FAQ';
import Profile from './pages/Profile';
import './App.css';
import { useAuth } from './context/AuthContext.jsx';

// Move ProtectedRoute OUTSIDE of App to prevent remounting on re-renders
const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  
  if (loading) {
    return (
      <div className="app-loading-state">
        <div className="spinner" />
        <p>Loading your session...</p>
      </div>
    );
  }
  return user ? children : <Navigate to="/login" replace />;
};

function App() {
  const isAuthenticated = () => {
    const user = localStorage.getItem('user');
    return user && JSON.parse(user).username;
  };

  const { user, loading } = useAuth();

  return (
    <Router>
      <div className="app">
        <Header />
        <main className="main-content">
          <Routes>
            <Route
              path="/login"
              element={user ? <Navigate to="/" replace /> : <Login />}
            />
            <Route path="/" element={
              <ProtectedRoute>
                <Crash />
              </ProtectedRoute>
            } />
            <Route path="/leaderboard" element={
              <ProtectedRoute>
                <Leaderboard />
              </ProtectedRoute>
            } />
            <Route path="/history" element={
              <ProtectedRoute>
                <History />
              </ProtectedRoute>
            } />
            <Route path="/faq" element={
              <ProtectedRoute>
                <FAQ />
              </ProtectedRoute>
            } />
            <Route path="/profile" element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            } />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
