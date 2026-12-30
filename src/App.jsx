import React, { useState, Suspense, lazy } from 'react';
import { DatabaseProvider, useDatabase } from './context/DatabaseContext';
import Sidebar from './components/Sidebar';
import Header from './components/Header';

const Dashboard = lazy(() => import('./pages/Dashboard'));
const Members = lazy(() => import('./pages/Members'));
const Plans = lazy(() => import('./pages/Plans'));
const Reports = lazy(() => import('./pages/Reports'));
const Settings = lazy(() => import('./pages/Settings'));
const SetupAuth = lazy(() => import('./pages/SetupAuth'));
const Login = lazy(() => import('./pages/Login'));

const SkeletonFallback = () => (
  <div className="space-y-6 animate-pulse p-4">
    <div className="h-10 bg-slate-900 border border-slate-800 rounded-xl w-1/4" />
    <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
      <div className="h-32 bg-slate-900 border border-slate-800 rounded-xl" />
      <div className="h-32 bg-slate-900 border border-slate-800 rounded-xl" />
      <div className="h-32 bg-slate-900 border border-slate-800 rounded-xl" />
      <div className="h-32 bg-slate-900 border border-slate-800 rounded-xl" />
    </div>
    <div className="h-96 bg-slate-900 border border-slate-800 rounded-xl" />
  </div>
);

const AuthLoading = () => (
  <div className="min-h-screen bg-slate-950 flex items-center justify-center">
    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500" />
  </div>
);

function AppContent() {
  const { pinsSetup, currentUser } = useDatabase();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [searchQuery, setSearchQuery] = useState('');

  // 1. If security PIN codes have not been initialized, load the setup wizard
  if (!pinsSetup) {
    return (
      <Suspense fallback={<AuthLoading />}>
        <SetupAuth />
      </Suspense>
    );
  }

  // 2. If PINs are initialized but no active user session is logged in, load the Login page
  if (!currentUser) {
    return (
      <Suspense fallback={<AuthLoading />}>
        <Login />
      </Suspense>
    );
  }

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <Dashboard searchQuery={searchQuery} />;
      case 'members':
        return <Members searchQuery={searchQuery} />;
      case 'plans':
        return <Plans />;
      case 'reports':
        return <Reports />;
      case 'settings':
        return <Settings />;
      default:
        return <Dashboard searchQuery={searchQuery} />;
    }
  };

  return (
    <div className="flex h-screen w-screen bg-slate-950 text-slate-100 overflow-hidden font-sans">
      {/* Navigation Sidebar */}
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />

      {/* Main Panel Viewport */}
      <div className="flex flex-col flex-1 h-full overflow-hidden bg-slate-950">
        {/* Top Header Search */}
        <Header searchQuery={searchQuery} setSearchQuery={setSearchQuery} />

        {/* Dynamic Page Content */}
        <main className="flex-1 overflow-y-auto p-6 md:p-8 scrollbar-thin">
          <div className="max-w-6xl mx-auto">
            <Suspense fallback={<SkeletonFallback />}>
              {renderContent()}
            </Suspense>
          </div>
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <DatabaseProvider>
      <AppContent />
    </DatabaseProvider>
  );
}
