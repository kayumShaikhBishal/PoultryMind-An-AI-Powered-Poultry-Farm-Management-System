// frontend/src/App.jsx
import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import EggProduction from './pages/EggProduction';
import FeedManagement from './pages/FeedManagement';
import Mortality from './pages/Mortality';
import Inventory from './pages/Inventory';
import Finance from './pages/Finance';
import AIForecast from './pages/AIForecast';
import AIAnomalies from './pages/AIAnomalies';
import FeedOptimizer from './pages/FeedOptimizer';
import Biosecurity from './pages/Biosecurity';

function PrivateRoute({ children }) {
  const { user } = useAuth();
  return user ? children : <Navigate to="/login" />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/" element={<PrivateRoute><Layout /></PrivateRoute>}>
            <Route index element={<Dashboard />} />
            <Route path="eggs" element={<EggProduction />} />
            <Route path="feed" element={<FeedManagement />} />
            <Route path="mortality" element={<Mortality />} />
            <Route path="inventory" element={<Inventory />} />
            <Route path="finance" element={<Finance />} />
            <Route path="ai-forecast" element={<AIForecast />} />
            <Route path="ai-anomalies" element={<AIAnomalies />} />
            <Route path="feed-optimizer" element={<FeedOptimizer />} />
            <Route path="biosecurity" element={<Biosecurity />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}