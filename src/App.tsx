import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { HelpCircle, Info } from 'lucide-react';
import { SnackStopProvider } from './context/SnackStopContext';
import { useSnackStop } from './context/useSnackStop';
import { MainLayout } from './components/layout/MainLayout';
import { StudentHomePage } from './pages/StudentHomePage';

const LandingPage = lazy(() =>
  import('./pages/LandingPage').then((m) => ({ default: m.LandingPage }))
);

const VanMenuPage = lazy(() =>
  import('./pages/VanMenuPage').then((m) => ({ default: m.VanMenuPage }))
);
const CheckoutPage = lazy(() =>
  import('./pages/CheckoutPage').then((m) => ({ default: m.CheckoutPage }))
);
const OrderConfirmationPage = lazy(() =>
  import('./pages/OrderConfirmationPage').then((m) => ({
    default: m.OrderConfirmationPage,
  }))
);
const OrdersPage = lazy(() =>
  import('./pages/OrdersPage').then((m) => ({ default: m.OrdersPage }))
);
const OrderTrackingPage = lazy(() =>
  import('./pages/OrderTrackingPage').then((m) => ({
    default: m.OrderTrackingPage,
  }))
);
const StudentAuthPage = lazy(() =>
  import('./pages/StudentAuthPage').then((m) => ({
    default: m.StudentAuthPage,
  }))
);
const OperatorLoginPage = lazy(() =>
  import('./pages/OperatorLoginPage').then((m) => ({
    default: m.OperatorLoginPage,
  }))
);
const OperatorDashboardPage = lazy(() =>
  import('./pages/OperatorDashboardPage').then((m) => ({
    default: m.OperatorDashboardPage,
  }))
);
const AdminLoginPage = lazy(() =>
  import('./pages/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage }))
);
const AdminDashboardPage = lazy(() =>
  import('./pages/AdminDashboardPage').then((m) => ({
    default: m.AdminDashboardPage,
  }))
);
const CallTheVanPage = lazy(() =>
  import('./pages/CallTheVanPage').then((m) => ({ default: m.CallTheVanPage }))
);
const PlaceholderPage = lazy(() =>
  import('./pages/PlaceholderPage').then((m) => ({
    default: m.PlaceholderPage,
  }))
);

function RouteLoadingFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="min-h-[60vh] flex flex-col items-center justify-center gap-3 px-4"
    >
      <div className="w-9 h-9 rounded-full border-3 border-[#FC8019]/25 border-t-[#FC8019] animate-spin" />
      <p className="text-xs font-semibold text-neutral-500">
        Loading Swiggy SnackStop...
      </p>
    </div>
  );
}

function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname, hash]);

  return null;
}

function OperatorEntryRedirect() {
  const { operatorSession } = useSnackStop();
  return (
    <Navigate
      to={operatorSession ? '/operator/dashboard' : '/operator/login'}
      replace
    />
  );
}

function AdminEntryRedirect() {
  const { adminSession } = useSnackStop();
  return (
    <Navigate
      to={adminSession ? '/admin/dashboard' : '/admin/login'}
      replace
    />
  );
}

export function AppRoutes() {
  const { pathname } = useLocation();
  const isLanding = pathname === '/';

  return (
    <>
      <ScrollToTop />
      {isLanding ? (
        <Suspense fallback={<RouteLoadingFallback />}>
          <Routes>
            <Route path="/" element={<LandingPage />} />
          </Routes>
        </Suspense>
      ) : (
        <MainLayout>
          <Suspense fallback={<RouteLoadingFallback />}>
            <Routes>
              <Route path="/explore" element={<StudentHomePage />} />
              <Route path="/van/:vanId" element={<VanMenuPage />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route
              path="/order-confirmation/:orderId"
              element={<OrderConfirmationPage />}
            />
            <Route path="/orders" element={<OrdersPage />} />
            <Route path="/orders/:orderId" element={<OrderTrackingPage />} />

            {/* Student Auth & Profile */}
            <Route path="/profile" element={<StudentAuthPage />} />
            <Route path="/login" element={<StudentAuthPage />} />
            <Route path="/register" element={<StudentAuthPage />} />

            {/* Operator Portal Routes */}
            <Route path="/operator" element={<OperatorEntryRedirect />} />
            <Route path="/operator/login" element={<OperatorLoginPage />} />
            <Route path="/operator/register" element={<OperatorLoginPage />} />
            <Route
              path="/operator/dashboard"
              element={<OperatorDashboardPage />}
            />

            {/* Super Admin Routes */}
            <Route path="/admin" element={<AdminEntryRedirect />} />
            <Route path="/admin/login" element={<AdminLoginPage />} />
            <Route
              path="/admin/dashboard"
              element={
                <AdminDashboardPage key="overview" initialTab="overview" />
              }
            />
            <Route
              path="/admin/demand-intelligence"
              element={
                <AdminDashboardPage
                  key="demand-intelligence"
                  initialTab="demand-intelligence"
                />
              }
            />

            {/* Call the Van & Student Request Tracking */}
            <Route path="/call-a-van" element={<CallTheVanPage />} />
            <Route
              path="/call-requests/:requestId"
              element={<CallTheVanPage />}
            />

            <Route
              path="/about"
              element={
                <PlaceholderPage
                  stageLabel="Swiggy Food for Thought 2.0"
                  title="About Swiggy SnackStop"
                  description="Swiggy SnackStop is a mobile food retail and campus pickup prototype built around college campuses and hostel clusters. Local operators run the vans, while Swiggy provides digital discovery, preordering, and demand management."
                  plannedFeatures={[
                    'Hyperlocal campus food-van discovery & pickup workflow',
                    'Affordable student-focused menus and combos',
                    'Operator demand intelligence to reduce idle hours',
                  ]}
                  icon={<Info className="w-6 h-6" />}
                />
              }
            />
            <Route
              path="/support"
              element={
                <PlaceholderPage
                  stageLabel="Prototype Support"
                  title="Help & Campus Pickup Support"
                  description="Swiggy SnackStop supports local demo mode out of the box and optional Supabase PostgreSQL + Realtime sync. Check your order status, pickup code, or campus stop details anytime."
                  plannedFeatures={[
                    'Pickup window guidance & van counter directions',
                    'Order modification & cancellation help',
                    'Campus feedback for SnackStop operators',
                  ]}
                  icon={<HelpCircle className="w-6 h-6" />}
                />
              }
            />
            <Route path="*" element={<StudentHomePage />} />
          </Routes>
        </Suspense>
      </MainLayout>
      )}
    </>
  );
}

export function App() {
  return (
    <SnackStopProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </SnackStopProvider>
  );
}

export default App;
