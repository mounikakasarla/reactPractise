// Q87. Protected routes with authentication state
//
// Input:  logged out, open /account
// Output: redirected to /login -> log in -> back on /account (not the home page)
//         reload while logged in -> "Checking session...", then the page
//
// Key points:
// - Auth has THREE states: loading, authenticated, guest. With only a boolean,
//   a logged-in user sees the login page for a moment on every reload.
// - Save where the user wanted to go, and return there after login
// - Redirect with replace, so the Back button doesn't return to the redirect
// - Keep the session in an httpOnly cookie: scripts can't read it, unlike localStorage
//
// With React Router:
//   function ProtectedRoute() {
//     const { status } = useAuth();
//     const location = useLocation();
//     if (status === 'loading') return <Spinner />;
//     if (status === 'guest') return <Navigate to="/login" replace state={{ from: location }} />;
//     return <Outlet />;
//   }
import { createContext, useContext, useEffect, useState } from 'react';

// --- Auth -------------------------------------------------------------------
const AuthContext = createContext(null);
const useAuth = () => useContext(AuthContext);

// Stands in for the server. A real app would call GET /me with a cookie.
const fakeServer = {
  wait: () => new Promise((resolve) => setTimeout(resolve, 500)),
  async getSession() {
    await this.wait();
    return sessionStorage.getItem('q87-user');
  },
  async login(name) {
    await this.wait();
    sessionStorage.setItem('q87-user', name);
    return name;
  },
  logout() {
    sessionStorage.removeItem('q87-user');
  },
};

function AuthProvider({ children }) {
  const [auth, setAuth] = useState({ status: 'loading', user: null });

  useEffect(() => {
    let ignore = false;
    fakeServer.getSession().then((user) => {
      if (!ignore) setAuth({ status: user ? 'authenticated' : 'guest', user });
    });
    return () => {
      ignore = true;
    };
  }, []);

  const login = async (name) => {
    const user = await fakeServer.login(name);
    setAuth({ status: 'authenticated', user });
  };
  const logout = () => {
    fakeServer.logout();
    setAuth({ status: 'guest', user: null });
  };

  return <AuthContext value={{ ...auth, login, logout }}>{children}</AuthContext>;
}

// --- A tiny router, only so this demo needs no extra package -----------------
const RouterContext = createContext(null);
const useRouter = () => useContext(RouterContext);

function Navigate({ to, from }) {
  const { navigate } = useRouter();
  useEffect(() => {
    navigate(to, from);
  }, [navigate, to, from]);
  return null;
}

// --- The answer --------------------------------------------------------------
function ProtectedRoute({ children }) {
  const { status } = useAuth();
  const { path } = useRouter();
  if (status === 'loading') return <p>Checking session...</p>;
  if (status === 'guest') return <Navigate to="/login" from={path} />;
  return children;
}

function LoginPage() {
  const { status, login } = useAuth();
  const { from } = useRouter();
  const [submitting, setSubmitting] = useState(false);

  // Runs after login, and also when a logged-in user opens /login
  if (status === 'authenticated') return <Navigate to={from ?? '/'} />;

  const handleLogin = async () => {
    setSubmitting(true);
    await login('Sam');
  };
  return (
    <button disabled={submitting || status === 'loading'} onClick={handleLogin}>
      Log in as Sam
    </button>
  );
}

function AccountPage() {
  const { user, logout } = useAuth();
  return (
    <>
      <p>Account of {user}</p>
      <button onClick={logout}>Log out</button>
    </>
  );
}

const PAGES = {
  '/': <p>Home: everyone can see this</p>,
  '/login': <LoginPage />,
  '/account': (
    <ProtectedRoute>
      <AccountPage />
    </ProtectedRoute>
  ),
  '/orders': (
    <ProtectedRoute>
      <p>Your orders</p>
    </ProtectedRoute>
  ),
};

export default function Q87ProtectedRoutes() {
  const [location, setLocation] = useState({ path: '/', from: null });
  const [navigate] = useState(() => (path, from = null) => setLocation({ path, from }));

  return (
    <AuthProvider>
      <RouterContext value={{ ...location, navigate }}>
        <main className="app mc">
          <h1>Protected routes</h1>
          <nav aria-label="Demo pages" className="mc-row">
            {Object.keys(PAGES).map((path) => (
              <button key={path} onClick={() => navigate(path)}>
                {path}
              </button>
            ))}
          </nav>
          <p>Current URL: {location.path}</p>
          <section className="mc-card">{PAGES[location.path]}</section>
        </main>
      </RouterContext>
    </AuthProvider>
  );
}
