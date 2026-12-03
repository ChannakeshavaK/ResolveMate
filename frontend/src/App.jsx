import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import DashboardLayout from './layouts/DashboardLayout';
import AIAssistantPage from './pages/AIAssistantPage';
import DashboardPage from './pages/DashboardPage';
import DisputeReportPage from './pages/DisputeReportPage';
import LandingPage from './pages/LandingPage';
import MyDisputesPage from './pages/MyDisputesPage';
import NewDisputePage from './pages/NewDisputePage';
import SettingsPage from './pages/SettingsPage';
import TransactionHistoryPage from './pages/TransactionHistoryPage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route element={<DashboardLayout />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/new-dispute" element={<NewDisputePage />} />
          <Route path="/disputes" element={<MyDisputesPage />} />
          <Route path="/disputes/:disputeId" element={<DisputeReportPage />} />
          <Route path="/transactions" element={<TransactionHistoryPage />} />
          <Route path="/assistant" element={<AIAssistantPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
