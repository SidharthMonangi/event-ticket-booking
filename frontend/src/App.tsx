import { createBrowserRouter, RouterProvider } from 'react-router';
import { appRoutes } from './app-routes';
import { AuthProvider } from './auth/auth-context';

const router = createBrowserRouter(appRoutes);

export function App() {
  return (
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  );
}
