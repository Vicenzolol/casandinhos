import { useCallback, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router';
import { AuthProvider } from './context/AuthContext';
import { AvisoProvider } from './context/AvisoContext';
import { EnxovalProvider } from './context/EnxovalContextAPI';
import { PresentesProvider } from './context/PresentesContext';
import { useAuth } from './hooks/useAuth';
import { useEnxoval } from './hooks/useEnxoval';
import { Dashboard } from './components/Dashboard';
import { ItemList } from './components/ItemList';
import { ListaCasamento } from './components/ListaCasamento';
import { ItemForm, DeleteConfirmation } from './components/ItemForm';
import { Convites } from './components/Convites';
import { ListaPublica } from './components/ListaPublica';
import { MeusPresentes } from './components/MeusPresentes';
import { Carrinho } from './components/Carrinho';
import { LoginModal } from './components/LoginModal';
import PrismaTest from './components/PrismaTest';
import DiagnosticoProd from './components/DiagnosticoProd';
import { SitePrincipal } from './pages/SitePrincipal';
import { Convite } from './pages/Convite';
import { Confirmar } from './pages/Confirmar';
// Bundle único de propósito: na Vercel o @vercel/node converte para CommonJS os .js
// com "export" servidos pelo Express, e chunks com import()/export quebram no navegador.
import { Cotas } from './pages/Cotas';
import { Mural, MuralTelao } from './pages/Mural';
import { Quiz, QuizTelao } from './pages/Quiz';
import { Fotos, FotosTelao } from './pages/Fotos';
import { AdminInterativos } from './components/AdminInterativos';
import { MusicaFundo } from './components/MusicaFundo';
import { MenuConvidado } from './components/MenuConvidado';
import type { EnxovalItem } from './types';
import './App.css';
import './styles/Publico.css';
import { Database, Eye, Gift, LayoutDashboard, ListChecks, LogOut, PartyPopper, Plus, Users } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

type AdminView = 'dashboard' | 'list' | 'casamento' | 'convites' | 'interativos' | 'prisma-test';

function AdminApp({ onVerListaPublica }: { onVerListaPublica: () => void }) {
  const { user, logout } = useAuth();
  const { removerItem } = useEnxoval();
  const [currentView, setCurrentView] = useState<AdminView>('dashboard');
  const [showForm, setShowForm] = useState(false);
  const [editingItem, setEditingItem] = useState<EnxovalItem | undefined>();
  const [deletingItem, setDeletingItem] = useState<EnxovalItem | undefined>();

  const handleEditItem = (item: EnxovalItem) => {
    setEditingItem(item);
    setShowForm(true);
  };

  const handleConfirmDelete = async () => {
    if (deletingItem) {
      await removerItem(deletingItem.id);
      setDeletingItem(undefined);
    }
  };

  const handleCloseForm = () => {
    setShowForm(false);
    setEditingItem(undefined);
  };

  const navBtn = (view: AdminView, label: string, Icone: LucideIcon) => (
    <button
      className={`nav-btn ${currentView === view ? 'active' : ''}`}
      onClick={() => setCurrentView(view)}
    >
      <Icone size={16} aria-hidden="true" /> {label}
    </button>
  );

  return (
    <div className="app">
      <nav className="app-nav">
        <div className="nav-brand">
          <img src="/assets/brand/monograma-dusty.png" alt="" />
          <div>
            <h1>Enxoval Casandinhos</h1>
            <p>Vicenzo & Flaviana</p>
          </div>
        </div>

        <div className="nav-menu">
          {navBtn('dashboard', 'Dashboard', LayoutDashboard)}
          {navBtn('list', 'Lista de Itens', ListChecks)}
          {navBtn('casamento', 'Reservas', Gift)}
          {navBtn('convites', 'Convites', Users)}
          {navBtn('interativos', 'Interativos', PartyPopper)}
          {navBtn('prisma-test', 'Teste Prisma', Database)}
          <button className="nav-btn add-btn" onClick={() => setShowForm(true)}>
            <Plus size={16} aria-hidden="true" /> Adicionar Item
          </button>
        </div>

        <div className="nav-user">
          <span>Olá, {user?.nome}!</span>
          <span className="admin-badge">Admin</span>
          <button className="nav-btn" onClick={onVerListaPublica}><Eye size={16} aria-hidden="true" /> Ver como convidado</button>
          <button className="nav-btn logout-btn" onClick={logout}><LogOut size={16} aria-hidden="true" /> Sair</button>
        </div>
      </nav>

      <main className="app-main">
        {currentView === 'dashboard' && <Dashboard onNavigateToList={() => setCurrentView('list')} />}
        {currentView === 'list' && (
          <ItemList onEditItem={handleEditItem} onDeleteItem={setDeletingItem} />
        )}
        {currentView === 'casamento' && <ListaCasamento />}
        {currentView === 'convites' && <Convites />}
        {currentView === 'interativos' && <AdminInterativos />}
        {currentView === 'prisma-test' && <PrismaTest />}
      </main>

      {showForm && (
        <ItemForm item={editingItem} onClose={handleCloseForm} />
      )}

      {deletingItem && (
        <DeleteConfirmation
          item={deletingItem}
          onConfirm={handleConfirmDelete}
          onCancel={() => setDeletingItem(undefined)}
        />
      )}
    </div>
  );
}

function PublicoApp({ onPainel }: { onPainel?: () => void }) {
  const { user, logout } = useAuth();
  const [view, setView] = useState<'lista' | 'meus'>('lista');
  const [categoria, setCategoria] = useState('todas');
  const [entrando, setEntrando] = useState(false);

  const irParaLista = useCallback((novaCategoria?: string) => {
    if (novaCategoria) setCategoria(novaCategoria);
    setView('lista');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const sair = () => {
    logout();
    setView('lista');
  };

  return (
    <div className="pub-app">
      <header className="pub-topo">
        <button type="button" className="pub-marca" onClick={() => irParaLista()}>
          <img src="/assets/brand/monograma-dusty.png" alt="" />
          <span>V &amp; F</span>
        </button>

        <MenuConvidado onPresentes={() => irParaLista()} presentesAtivo={view === 'lista' || !user}>
          {user && (
            <button type="button" className={view === 'meus' ? 'ativo' : ''} onClick={() => setView('meus')}>
              Meus presentes
            </button>
          )}
        </MenuConvidado>

        <div className="pub-conta">
          {onPainel && <button type="button" className="pub-btn pub-btn-secundario" onClick={onPainel}>Painel</button>}
          {user ? (
            <>
              <span className="pub-conta-nome">Olá, {user.nome.split(' ')[0]}</span>
              <button type="button" className="pub-btn pub-btn-link" onClick={sair}>Sair</button>
            </>
          ) : (
            <button type="button" className="pub-btn pub-btn-secundario" onClick={() => setEntrando(true)}>Entrar</button>
          )}
        </div>
      </header>

      <main className="pub-main">
        {view === 'lista' || !user ? (
          <ListaPublica categoria={categoria} onCategoria={setCategoria} onVerMeusPresentes={() => setView('meus')} />
        ) : (
          <MeusPresentes onVoltar={() => irParaLista()} />
        )}
      </main>

      <Carrinho onTrocar={irParaLista} onConfirmado={() => setView('meus')} />

      {entrando && <LoginModal onClose={() => setEntrando(false)} />}
    </div>
  );
}

function AppWithAuth() {
  const { loading, isAdmin } = useAuth();
  const [verComoConvidado, setVerComoConvidado] = useState(false);

  if (loading) {
    return (
      <div className="app-loading">
        <div className="loading-spinner">
          <img src="/assets/brand/monograma-sky.png" alt="" />
          <h2>Carregando...</h2>
        </div>
      </div>
    );
  }

  if (isAdmin() && !verComoConvidado) {
    return (
      <EnxovalProvider>
        <AdminApp onVerListaPublica={() => setVerComoConvidado(true)} />
      </EnxovalProvider>
    );
  }

  return (
    <PresentesProvider>
      <PublicoApp onPainel={isAdmin() ? () => setVerComoConvidado(false) : undefined} />
    </PresentesProvider>
  );
}

function App() {
  return (
    <AvisoProvider>
      <AuthProvider>
        <Routes>
          {/* A home (/) continua sendo a lista de presentes por enquanto.
              /presentes já fica pronta para quando o site principal virar a home. */}
          <Route path="/inicio" element={<SitePrincipal />} />
          <Route path="/convite" element={<Convite />} />
          <Route path="/confirmar" element={<Confirmar />} />
          <Route path="/cotas" element={<Cotas />} />
          <Route path="/fotos" element={<Fotos />} />
          <Route path="/fotos/telao" element={<FotosTelao />} />
          <Route path="/mural" element={<Mural />} />
          <Route path="/mural/telao" element={<MuralTelao />} />
          {/* Pedidos de música: desistimos da página; links antigos caem no início */}
          <Route path="/musicas/*" element={<Navigate to="/inicio" replace />} />
          <Route path="/quiz" element={<Quiz />} />
          <Route path="/quiz/telao" element={<QuizTelao />} />
          <Route path="/diagnostico" element={<DiagnosticoProd />} />
          <Route path="*" element={<AppWithAuth />} />
        </Routes>
        <MusicaFundo />
      </AuthProvider>
    </AvisoProvider>
  );
}

export default App;
