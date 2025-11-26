import { useEffect } from 'react';
import { HashRouter, Routes, Route } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Dashboard } from './pages/Dashboard';
import { LessonExplanation } from './pages/LessonExplanation';
import { Typing } from './pages/Typing';
import { Vim } from './pages/Vim';
import { Steno } from './pages/Steno';
import { Dictation } from './pages/Dictation';
import { Settings } from './pages/Settings';
import { useUserStore } from './store/useUserStore';

function App() {
  const { init, isLoading } = useUserStore();

  useEffect(() => {
    init();
  }, [init]);

  if (isLoading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-background text-primary">
        <div className="animate-pulse text-2xl font-mono">Initializing Coach...</div>
      </div>
    );
  }

  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="lesson/:lessonId" element={<LessonExplanation />} />
          <Route path="typing" element={<Typing />} />
          <Route path="dictation" element={<Dictation />} />
          <Route path="vim" element={<Vim />} />
          <Route path="steno" element={<Steno />} />
          <Route path="settings" element={<Settings />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}

export default App;
