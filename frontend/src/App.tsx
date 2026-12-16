import React from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { LandingPage } from './pages/LandingPage';
import { LiveTranslatorPage } from './pages/LiveTranslatorPage';
import { TwoWayConversationPage } from './pages/TwoWayConversationPage';
import { AiTutorPage } from './pages/AiTutorPage';
import { DictionaryPage } from './pages/DictionaryPage';
import { EmergencyPage } from './pages/EmergencyPage';
import { CalibrationPage } from './pages/CalibrationPage';
import { HistoryPage } from './pages/HistoryPage';
import { SettingsPage } from './pages/SettingsPage';
import { AboutPage } from './pages/AboutPage';

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/translate" element={<LiveTranslatorPage />} />
          <Route path="/conversation" element={<TwoWayConversationPage />} />
          <Route path="/tutor" element={<AiTutorPage />} />
          <Route path="/dictionary" element={<DictionaryPage />} />
          <Route path="/emergency" element={<EmergencyPage />} />
          <Route path="/calibration" element={<CalibrationPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/about" element={<AboutPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
};

export default App;
