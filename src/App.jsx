import { useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { Footer, Header } from './ui.jsx';
import Landing from './pages/Landing.jsx';
import Catalog from './pages/Catalog.jsx';
import CourseDetail from './pages/CourseDetail.jsx';
import LessonPage from './pages/Lesson.jsx';
import QuizPage from './pages/Quiz.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Profile from './pages/Profile.jsx';
import Premium from './pages/Premium.jsx';
import PremiumSuccess from './pages/PremiumSuccess.jsx';
import PremiumCancel from './pages/PremiumCancel.jsx';
import RobloxLab from './pages/RobloxLab.jsx';
import RobloxTrack from './pages/RobloxTrack.jsx';
import RobloxChallenge from './pages/RobloxChallenge.jsx';
import NotFound from './pages/NotFound.jsx';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <>
      <a className="skip-link" href="#contenu">
        Aller au contenu
      </a>
      <Header />
      <ScrollToTop />
      <main id="contenu">
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/cours" element={<Catalog />} />
          <Route path="/cours/:slug" element={<CourseDetail />} />
          <Route path="/lecon/:id" element={<LessonPage />} />
          <Route path="/quiz/:id" element={<QuizPage />} />
          <Route path="/connexion" element={<Login />} />
          <Route path="/inscription" element={<Register />} />
          <Route path="/espace" element={<Dashboard />} />
          <Route path="/profil" element={<Profile />} />
          <Route path="/premium" element={<Premium />} />
          <Route path="/premium/merci" element={<PremiumSuccess />} />
          <Route path="/premium/annule" element={<PremiumCancel />} />
          <Route path="/roblox" element={<RobloxLab />} />
          <Route path="/roblox/:trackSlug" element={<RobloxTrack />} />
          <Route path="/roblox/:trackSlug/:challengeSlug" element={<RobloxChallenge />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
    </>
  );
}
