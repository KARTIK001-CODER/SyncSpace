import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

// Context Providers
import { AuthProvider, useAuth } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { ThemeProvider } from './context/ThemeContext';

// Error Boundary
import { ErrorBoundary } from './components/ErrorBoundary';

// Pages
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import WorkspaceLayout from './pages/WorkspaceLayout';
import Dashboard from './pages/Dashboard';
import ChatRoom from './pages/ChatRoom';
import CodeRooms from './pages/CodeRooms';
import TasksPage from './pages/TasksPage';
import Settings from './pages/Settings';
import AdminPanel from './pages/AdminPanel';
import SearchPage from './pages/SearchPage';
import JoinWorkspace from './pages/JoinWorkspace';

// Query Client setup
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: false
    }
  }
});

// Guard Component for Private Routing
const ProtectedRoute: React.FC<{ children: React.ReactElement }> = ({ children }) => {
  const { token, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen w-screen bg-[#090d16] flex items-center justify-center text-slate-400">
        <div className="flex flex-col items-center space-y-2">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#06b6d4] border-t-transparent" />
          <span className="text-xs text-slate-400">Verifying session token...</span>
        </div>
      </div>
    );
  }

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

export const App: React.FC = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <SocketProvider>
            <ErrorBoundary>
            <Router>
              <Routes>
                {/* Public Authentication routes */}
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/reset-password" element={<ResetPassword />} />
                {/* Join Workspace Route */}
                <Route
                  path="/workspaces/join"
                  element={
                    <ProtectedRoute>
                      <JoinWorkspace />
                    </ProtectedRoute>
                  }
                />

                {/* Protected Multi-Pane Workspace routes */}
                <Route
                  path="/"
                  element={
                    <ProtectedRoute>
                      <WorkspaceLayout />
                    </ProtectedRoute>
                  }
                >
                  <Route index element={<div className="flex-1 bg-[#090d16]" />} />
                  <Route path="workspace/:workspaceId" element={<Dashboard />} />
                  <Route path="workspace/:workspaceId/channel/:channelId" element={<ChatRoom />} />
                  <Route path="workspace/:workspaceId/dm/:userId" element={<ChatRoom />} />
                  <Route path="workspace/:workspaceId/coderooms" element={<CodeRooms />} />
                  <Route path="workspace/:workspaceId/coderoom/:roomId" element={<CodeRooms />} />
                  <Route path="workspace/:workspaceId/tasks" element={<TasksPage />} />
                  <Route path="workspace/:workspaceId/search" element={<SearchPage />} />
                  <Route path="workspace/:workspaceId/settings" element={<Settings />} />
                  <Route path="admin" element={<AdminPanel />} />
                </Route>

                {/* Catch-all fallback */}
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Router>
            </ErrorBoundary>
          </SocketProvider>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
};
export default App;
