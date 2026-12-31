import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { NonAuthLayout } from '@/layouts/NonAuthLayout';
import { AuthPage } from '@/pages/AuthPage';
import { HomePage } from '@/pages/HomePage';
import { JoinPage } from '@/pages/JoinPage';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<NonAuthLayout />}>
          <Route index element={<HomePage />} />
          <Route path="/login" element={<AuthPage key="login" initialMode="login" />} />
          <Route path="/signup" element={<AuthPage key="signup" initialMode="signup" />} />
          <Route path="/join" element={<Navigate to="/" replace />} />
          <Route path="/join/:code" element={<JoinPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
