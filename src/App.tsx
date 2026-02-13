
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import LandingPage from './features/landing/LandingPage';
import InterviewWorkspace from './features/interview/InterviewWorkspace';
import PrepWorkspace from './features/prep/PrepWorkspace';
import HistoryPage from './features/history/HistoryPage';
import HistoryDetail from './features/history/HistoryDetail';
import LanguageSelectionPage from './features/prep/LanguageSelectionPage';
import TopicSelectionPage from './features/prep/TopicSelectionPage';
import './App.css';

function App() {
  return (
    <BrowserRouter>
      <div className="app-container">
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/prep" element={<LanguageSelectionPage />} />
          <Route path="/prep/:languageId" element={<TopicSelectionPage />} />
          <Route path="/prep-session" element={<PrepWorkspace />} />
          <Route path="/interview" element={<InterviewWorkspace />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/history/:sessionId" element={<HistoryDetail />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}

export default App;
