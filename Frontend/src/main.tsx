import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, Link } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { Layout } from './app/Layout';
import { ConfirmEmailPage, LoginPage, RegisterPage, RequireSession } from './features/auth/AuthPages';
import { CheckoutPage } from './features/checkout/CheckoutPage';
import { PurchasesPage } from './features/checkout/PurchasesPage';
import { HomePage } from './features/products/HomePage';
import { ProductPage } from './features/products/ProductPage';
import { SellPage } from './features/products/SellPage';
import { StorePage } from './features/products/StorePage';
import './styles.css';

const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/loja', element: <StorePage /> },
      { path: '/produto/:id', element: <ProductPage /> },
      { path: '/entrar', element: <LoginPage /> },
      { path: '/criar-conta', element: <RegisterPage /> },
      { path: '/auth/confirm-email', element: <ConfirmEmailPage /> },
      {
        element: <RequireSession />,
        children: [
          { path: '/comprar/:id', element: <CheckoutPage /> },
          { path: '/compras', element: <PurchasesPage /> },
          { path: '/vender', element: <SellPage /> },
        ],
      },
      { path: '*', element: <NotFound /> },
    ],
  },
]);

function NotFound() {
  return (
    <div className="notice">
      <h1>Página não encontrada</h1>
      <Link className="link" to="/loja">
        Ir para a loja
      </Link>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
