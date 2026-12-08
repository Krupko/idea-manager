import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import './App.scss';
import { Layout } from '@/components/layout/Layout';
import { AuthProvider } from '@/contexts/AuthProvider';
import { PrivateRoute } from '@/routes/PrivateRoute';
import { RootRedirect } from '@/components/RootRedirect/RootRedirect';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { ThemeProvider } from '@/contexts/ThemeProvider';

const LoginPage = lazy(() =>
  import('@/pages/Auth/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const RegisterPage = lazy(() =>
  import('@/pages/Auth/RegisterPage').then((m) => ({ default: m.RegisterPage }))
);
const CheckEmailPage = lazy(() =>
  import('@/pages/Auth/CheckEmailPage').then((m) => ({ default: m.CheckEmailPage }))
);
const Board = lazy(() =>
  import('@/components/board/Board/Board').then((m) => ({ default: m.Board }))
);
const ProfilePage = lazy(() =>
  import('@/pages/Profile/ProfilePage').then((m) => ({ default: m.ProfilePage }))
);

const PageLoader = () => (
  <div style={{ padding: '40px', height: '100vh', background: '#1e1e1e' }}>
    <Skeleton
      width={200}
      height={40}
      style={{ marginBottom: '20px' }}
    />
    <Skeleton
      width='100%'
      height={200}
    />
  </div>
);

function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <Suspense fallback={<PageLoader />}>
            <Routes>
              {/*Публичныу роуты*/}
              <Route
                path='/login'
                element={<LoginPage />}
              />
              <Route
                path='/register'
                element={<RegisterPage />}
              />
              <Route
                path='/check-email'
                element={<CheckEmailPage />}
              />

              {/* Защищенные роут */}
              <Route
                path='/'
                element={
                  <PrivateRoute>
                    <Layout>
                      <RootRedirect />
                    </Layout>
                  </PrivateRoute>
                }
              />

              <Route
                path='/board/:boardId'
                element={
                  <PrivateRoute>
                    <Layout>
                      <Board />
                    </Layout>
                  </PrivateRoute>
                }
              />

              <Route
                path='/profile'
                element={
                  <PrivateRoute>
                    <Layout>
                      <ProfilePage />
                    </Layout>
                  </PrivateRoute>
                }
              />

              <Route
                path='*'
                element={
                  <Navigate
                    to='/'
                    replace
                  />
                }
              />
            </Routes>
          </Suspense>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}

export default App;
