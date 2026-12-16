import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Home from "@/pages/Home";
import Products from "@/pages/Products";
import CategoryDetail from "@/pages/CategoryDetail";
import OrderStatus from "@/pages/OrderStatus";
import Tools from "@/pages/Tools";
import Contact from "@/pages/Contact";
import PrivacyPolicy from "@/pages/PrivacyPolicy";
import TermsOfService from "@/pages/TermsOfService";
import Admin from "@/pages/Admin";
import Login from "@/pages/Login";
import Dashboard from "@/pages/Dashboard";
import MassDM from "@/pages/tools/MassDM";
import TokenChecker from "@/pages/tools/TokenChecker";
import Onliner from "@/pages/tools/Onliner";
import ServerJoiner from "@/pages/tools/ServerJoiner";
import Booster from "@/pages/tools/Booster";
import NotFound from "@/pages/NotFound";
import { CurrencyProvider } from "@/lib/currency";
import { AuthProvider } from "@/lib/auth";

const queryClient = new QueryClient();

// Dashboard and the Owner Panel are a dedicated "app" with their own sidebar
// shell (see AppShell.tsx) — they don't use the marketing site's chrome.
const APP_SHELL_PREFIXES = ["/dashboard", "/admin"];

function Router() {
  const [location] = useLocation();
  const isAppShell = APP_SHELL_PREFIXES.some((p) => location === p || location.startsWith(p + "/"));

  return (
    <>
      {!isAppShell && <Navbar />}
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/products" component={Products} />
        <Route path="/products/:category" component={CategoryDetail} />
        <Route path="/order-status" component={OrderStatus} />
        <Route path="/tools" component={Tools} />
        <Route path="/tools/mass-dm" component={MassDM} />
        <Route path="/tools/token-checker" component={TokenChecker} />
        <Route path="/tools/onliner" component={Onliner} />
        <Route path="/tools/server-joiner" component={ServerJoiner} />
        <Route path="/tools/booster" component={Booster} />
        <Route path="/admin" component={Admin} />
        <Route path="/login" component={Login} />
        <Route path="/dashboard" component={Dashboard} />
        <Route path="/contact" component={Contact} />
        <Route path="/privacy-policy" component={PrivacyPolicy} />
        <Route path="/terms-of-service" component={TermsOfService} />
        <Route component={NotFound} />
      </Switch>
      {!isAppShell && <Footer />}
    </>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <CurrencyProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
        </CurrencyProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
