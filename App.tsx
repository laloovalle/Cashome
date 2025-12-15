import React from 'react';
import { HashRouter, Routes, Route, Outlet } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { Layout } from './components/Layout';
import { Home } from './pages/Home';
import { VoiceEntry } from './pages/VoiceEntry';
import { ManualEntry } from './pages/ManualEntry';
import { Reports } from './pages/Reports';
import { Users } from './pages/Users';
import { Categories } from './pages/Categories';
import { ExpenseList } from './pages/ExpenseList';
import { Settings } from './pages/Settings';

const MainLayout = () => (
  <Layout>
    <Outlet />
  </Layout>
);

const App: React.FC = () => {
  return (
    <AppProvider>
      <HashRouter>
        <Routes>
          {/* Routes with Navigation Bar */}
          <Route element={<MainLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/list" element={<ExpenseList />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/users" element={<Users />} />
            <Route path="/categories" element={<Categories />} />
          </Route>

          {/* Full Screen Routes (No Nav) */}
          <Route path="/voice" element={<VoiceEntry />} />
          <Route path="/manual" element={<ManualEntry />} />
        </Routes>
      </HashRouter>
    </AppProvider>
  );
};

export default App;