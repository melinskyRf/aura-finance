import React, { useState } from 'react';
import { FinanceProvider, useFinance } from './context/FinanceContext';
import { Sidebar, PageId } from './components/layout/Sidebar';
import { TopHeader } from './components/layout/TopHeader';
import { LoginModal } from './components/auth/LoginModal';
import { QuickAddModal } from './components/modals/QuickAddModal';
import { Plus } from 'lucide-react';

// Pages
import { DashboardPage } from './components/pages/DashboardPage';
import { TransactionsPage } from './components/pages/TransactionsPage';
import { IncomesPage } from './components/pages/IncomesPage';
import { ExpensesPage } from './components/pages/ExpensesPage';
import { BudgetsPage } from './components/pages/BudgetsPage';
import { FixedBillsPage } from './components/pages/FixedBillsPage';
import { SubscriptionsPage } from './components/pages/SubscriptionsPage';
import { InstallmentsPage } from './components/pages/InstallmentsPage';
import { GoalsPage } from './components/pages/GoalsPage';
import { ForecastsPage } from './components/pages/ForecastsPage';
import { CalendarPage } from './components/pages/CalendarPage';
import { AnalyticsPage } from './components/pages/AnalyticsPage';
import { ReportsPage } from './components/pages/ReportsPage';
import { SettingsPage } from './components/pages/SettingsPage';

const AppContent: React.FC = () => {
  const { isAuthenticated, settings } = useFinance();
  const [currentPage, setCurrentPage] = useState<PageId>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);

  // If not authenticated, show Vault Lock Screen
  if (!isAuthenticated) {
    return <LoginModal />;
  }

  const renderCurrentPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return (
          <DashboardPage
            onNavigatePage={(p) => setCurrentPage(p)}
            onOpenQuickAdd={() => setQuickAddOpen(true)}
          />
        );
      case 'transactions':
        return <TransactionsPage />;
      case 'incomes':
        return <IncomesPage />;
      case 'expenses':
        return <ExpensesPage />;
      case 'budgets':
        return <BudgetsPage />;
      case 'fixed-bills':
        return <FixedBillsPage />;
      case 'subscriptions':
        return <SubscriptionsPage />;
      case 'installments':
        return <InstallmentsPage />;
      case 'goals':
        return <GoalsPage />;
      case 'forecasts':
        return <ForecastsPage />;
      case 'calendar':
        return <CalendarPage />;
      case 'analytics':
        return <AnalyticsPage />;
      case 'reports':
        return <ReportsPage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return (
          <DashboardPage
            onNavigatePage={(p) => setCurrentPage(p)}
            onOpenQuickAdd={() => setQuickAddOpen(true)}
          />
        );
    }
  };

  return (
    <div
      className={`min-h-screen transition-colors duration-200 ${
        settings.theme === 'dark'
          ? 'dark bg-neutral-950 text-neutral-100'
          : 'bg-slate-50 text-slate-900'
      } ${settings.privacyMode ? 'privacy-mode' : ''} theme-${settings.themeColor || 'emerald'}`}
    >
      {/* Sidebar Navigation */}
      <Sidebar
        currentPage={currentPage}
        setCurrentPage={setCurrentPage}
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
      />

      {/* Main Content Area */}
      <div className="lg:pl-64 flex flex-col min-h-screen">
        <TopHeader
          currentPage={currentPage}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenQuickAdd={() => setQuickAddOpen(true)}
          onNavigatePage={(p) => setCurrentPage(p)}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {renderCurrentPage()}
        </main>
      </div>

      {/* Floating Quick Action Button on Mobile */}
      <div className="fixed right-5 bottom-5 z-30 lg:hidden">
        <button
          onClick={() => setQuickAddOpen(true)}
          className="btn-luminous w-13 h-13 rounded-full shadow-2xl flex items-center justify-center cursor-pointer active:scale-95"
          aria-label="Lançamento Rápido"
        >
          <Plus className="w-6 h-6 stroke-[2.5]" />
        </button>
      </div>

      {/* Quick Add Modal */}
      <QuickAddModal isOpen={quickAddOpen} onClose={() => setQuickAddOpen(false)} />
    </div>
  );
};

export default function App() {
  return (
    <FinanceProvider>
      <AppContent />
    </FinanceProvider>
  );
}
