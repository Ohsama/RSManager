import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';

import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import RegisterSession from './pages/RegisterSession';
import Inventory from './pages/Inventory';
import POS from './pages/POS';
import Repairs from './pages/Repairs';
import Customers from './pages/Customers';
import Suppliers from './pages/Suppliers';
import Purchases from './pages/Purchases';
import Devices from './pages/Devices';
import Reports from './pages/Reports';
import Settings from './pages/Settings';

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/login" element={<Login />} />
          
          <Route path="/" element={
            <ProtectedRoute>
              <Layout>
                <Dashboard />
              </Layout>
            </ProtectedRoute>
          } />

          <Route path="/register" element={
            <ProtectedRoute>
              <Layout>
                <RegisterSession />
              </Layout>
            </ProtectedRoute>
          } />

          <Route path="/inventory" element={
            <ProtectedRoute requiredRoles={['owner', 'manager', 'technician', 'cashier']}>
              <Layout>
                <Inventory />
              </Layout>
            </ProtectedRoute>
          } />

          <Route path="/pos" element={
            <ProtectedRoute requiredRoles={['owner', 'manager', 'cashier']}>
              <Layout>
                <POS />
              </Layout>
            </ProtectedRoute>
          } />

          <Route path="/repairs" element={
            <ProtectedRoute requiredRoles={['owner', 'manager', 'technician']}>
              <Layout>
                <Repairs />
              </Layout>
            </ProtectedRoute>
          } />

          <Route path="/customers" element={
            <ProtectedRoute requiredRoles={['owner', 'manager', 'technician', 'cashier']}>
              <Layout>
                <Customers />
              </Layout>
            </ProtectedRoute>
          } />

          <Route path="/suppliers" element={
            <ProtectedRoute requiredRoles={['owner', 'manager']}>
              <Layout>
                <Suppliers />
              </Layout>
            </ProtectedRoute>
          } />

          <Route path="/purchases" element={
            <ProtectedRoute requiredRoles={['owner', 'manager']}>
              <Layout>
                <Purchases />
              </Layout>
            </ProtectedRoute>
          } />

          <Route path="/devices" element={
            <ProtectedRoute requiredRoles={['owner', 'manager', 'technician', 'cashier']}>
              <Layout>
                <Devices />
              </Layout>
            </ProtectedRoute>
          } />

          <Route path="/reports" element={
            <ProtectedRoute requiredRoles={['owner', 'manager']}>
              <Layout>
                <Reports />
              </Layout>
            </ProtectedRoute>
          } />

          <Route path="/settings" element={
            <ProtectedRoute requiredRoles={['owner']}>
              <Layout>
                <Settings />
              </Layout>
            </ProtectedRoute>
          } />
          
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
