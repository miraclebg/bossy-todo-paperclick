import { useState, useEffect } from 'react';
import { api } from './api/client.js';
import LoginPage from './pages/LoginPage.jsx';
import TasksPage from './pages/TasksPage.jsx';
import SettingsPage from './pages/SettingsPage.jsx';

export default function App() {
  const [authed, setAuthed] = useState(null); // null = checking
  const [page, setPage] = useState('tasks');

  useEffect(() => {
    api.auth.check().then(() => setAuthed(true)).catch(() => setAuthed(false));
    const handler = () => setAuthed(false);
    window.addEventListener('auth:expired', handler);
    return () => window.removeEventListener('auth:expired', handler);
  }, []);

  if (authed === null) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (!authed) {
    return <LoginPage onLogin={() => setAuthed(true)} />;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
          <h1 className="text-xl font-bold text-indigo-600">Bossy TODO</h1>
          <div className="flex items-center gap-3">
            <nav className="flex gap-1">
              <button
                onClick={() => setPage('tasks')}
                className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                  page === 'tasks'
                    ? 'bg-indigo-100 text-indigo-700'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                }`}
              >
                Tasks
              </button>
              <button
                onClick={() => setPage('settings')}
                className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                  page === 'settings'
                    ? 'bg-indigo-100 text-indigo-700'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                }`}
              >
                Settings
              </button>
            </nav>
            <button
              onClick={async () => { await api.auth.logout(); setAuthed(false); }}
              className="text-sm text-gray-500 hover:text-gray-700 ml-2"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6">
        {page === 'tasks' ? <TasksPage /> : <SettingsPage />}
      </main>
    </div>
  );
}
