import { useEffect, useState } from 'react';
import { LogOut } from 'lucide-react';
import { supabase } from './lib/supabase';
import { useTaskStore } from './store/taskStore';
import { Auth } from './components/Auth';
import { KanbanBoard } from './components/KanbanBoard';

function App() {
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const setUserId = useTaskStore(state => state.setUserId);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUserId(session?.user?.id || null);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      (async () => {
        setSession(session);
        setUserId(session?.user?.id || null);
      })();
    });

    return () => subscription.unsubscribe();
  }, [setUserId]);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!session) {
    return <Auth onAuthSuccess={() => {}} />;
  }

  return (
    <div className="relative">
      <button
        onClick={handleSignOut}
        className="fixed top-4 right-4 z-10 flex items-center gap-2 bg-white text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-100 transition-colors shadow-md font-medium"
      >
        <LogOut size={18} />
        Sign Out
      </button>
      <KanbanBoard />
    </div>
  );
}

export default App;
