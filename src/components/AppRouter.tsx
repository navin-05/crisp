import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { RootState } from '@/store';
import { LandingPage } from './LandingPage';
import { MainApp } from '../MainApp';

export const AppRouter: React.FC = () => {
  const { spaceId, role } = useSelector((state: RootState) => state.space);

  return (
    <Router>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route 
          path="/app" 
          element={
            spaceId && role ? (
              <MainApp />
            ) : (
              <Navigate to="/" replace />
            )
          } 
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
};