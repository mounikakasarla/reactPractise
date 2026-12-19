// Q86. Permission-based route guard
//
// Input:  <RequirePermission permission="users:edit"><EditUsers /></RequirePermission>
// Output: viewer -> "403: you don't have access", and the link is hidden in the menu
//         admin  -> the page
//
// Key points:
// - Check permissions ("users:edit"), not roles ("admin").
//   Then a new role only changes the mapping, not every page.
// - One usePermissions hook for routes, menus and buttons
// - Not logged in -> login page (Q87). Logged in but not allowed -> 403.
// - This only improves the UI. The SERVER must check every request too,
//   because anyone can change code running in their own browser.
//
// With React Router:
//   function RequirePermission({ permission }) {
//     return usePermissions().can(permission) ? <Outlet /> : <Forbidden />;
//   }
//   <Route element={<RequirePermission permission="users:edit" />}>
//     <Route path="/users/edit" element={<EditUsers />} />
//   </Route>
import { createContext, useContext, useState } from 'react';

const ROLE_PERMISSIONS = {
  viewer: ['reports:view'],
  manager: ['reports:view', 'users:view'],
  admin: ['reports:view', 'users:view', 'users:edit'],
};

const UserContext = createContext(null);

function usePermissions() {
  const user = useContext(UserContext);
  const permissions = ROLE_PERMISSIONS[user?.role] ?? []; // unknown role: no access
  return { can: (permission) => permissions.includes(permission) };
}

function RequirePermission({ permission, fallback = <Forbidden />, children }) {
  return usePermissions().can(permission) ? children : fallback;
}

function Forbidden() {
  return <p className="mc-error">403: you don't have access</p>;
}

function UsersPage() {
  return (
    <>
      <p>User list</p>
      {/* The same guard works for a single button */}
      <RequirePermission permission="users:edit" fallback={null}>
        <button>Delete user</button>
      </RequirePermission>
    </>
  );
}

const ROUTES = {
  '/reports': { label: 'Reports', permission: 'reports:view', page: <p>Reports page</p> },
  '/users': { label: 'Users', permission: 'users:view', page: <UsersPage /> },
  '/users/edit': { label: 'Edit users', permission: 'users:edit', page: <p>Edit users page</p> },
};

function Menu({ onNavigate }) {
  const { can } = usePermissions();
  return (
    <nav aria-label="Demo menu" className="mc-row">
      {Object.entries(ROUTES)
        .filter(([, route]) => can(route.permission))
        .map(([path, route]) => (
          <button key={path} onClick={() => onNavigate(path)}>
            {route.label}
          </button>
        ))}
    </nav>
  );
}

export default function Q86PermissionGuard() {
  const [role, setRole] = useState('viewer');
  const [path, setPath] = useState('/reports');
  const route = ROUTES[path];

  return (
    <UserContext value={{ name: 'Sam', role }}>
      <main className="app mc">
        <h1>Permission guard</h1>
        <div className="mc-row">
          <label>
            Role{' '}
            <select value={role} onChange={(e) => setRole(e.target.value)}>
              {Object.keys(ROLE_PERMISSIONS).map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </label>
          <label>
            URL bar{' '}
            <select value={path} onChange={(e) => setPath(e.target.value)}>
              {Object.keys(ROUTES).map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </label>
        </div>
        <Menu onNavigate={setPath} />
        <section className="mc-card" aria-label="Page">
          <RequirePermission permission={route.permission}>{route.page}</RequirePermission>
        </section>
      </main>
    </UserContext>
  );
}
