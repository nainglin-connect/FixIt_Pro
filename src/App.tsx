import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import StatusSearch from './components/StatusSearch';
import IntakeForm from './components/IntakeForm';
import Voucher from './components/Voucher';
import AdminDashboard from './components/AdminDashboard';
import Login from './components/Login';
import ProtectedRoute from './components/ProtectedRoute';
import NotFound from './components/NotFound';
import { SettingsProvider } from './context/SettingsContext';
import { AuthProvider } from './context/AuthContext';

export default function App() {
  return (
    <AuthProvider>
      <SettingsProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<StatusSearch />} />
            <Route path="login" element={<Login />} />
            <Route path="voucher/:id" element={<Voucher />} />
            
            {/* Protected Routes */}
            <Route 
              path="intake" 
              element={
                <ProtectedRoute>
                  <IntakeForm />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="admin" 
              element={
                <ProtectedRoute>
                  <AdminDashboard />
                </ProtectedRoute>
              } 
            />

            {/* Catch-all Route */}
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </SettingsProvider>
  </AuthProvider>
  );
}
