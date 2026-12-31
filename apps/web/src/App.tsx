import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { AuthLayout } from '@/layouts/AuthLayout';
import { NonAuthLayout } from '@/layouts/NonAuthLayout';
import { AuthPage } from '@/pages/AuthPage';
import { GroupDetailPage } from '@/pages/GroupDetailPage';
import { GroupsPage } from '@/pages/GroupsPage';
import { HomePage } from '@/pages/HomePage';
import { JoinPage } from '@/pages/JoinPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { UserProfilePage } from '@/pages/UserProfilePage';
import { UserSearchPage } from '@/pages/UserSearchPage';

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

        <Route element={<AuthLayout />}>
          <Route path="/users" element={<Navigate to="/users/me" replace />} />
          <Route path="/users/me" element={<UserProfilePage isMe />} />
          <Route path="/users/search" element={<UserSearchPage />} />
          <Route path="/users/:id" element={<UserProfilePage />} />
          <Route path="/groups" element={<GroupsPage />} />
          <Route path="/groups/:id" element={<GroupDetailPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
