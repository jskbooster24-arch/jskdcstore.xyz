import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { Loader2, Eye, EyeOff, Zap, AlertTriangle } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { discordLoginUrl, googleLoginUrl } from "@/lib/keyManager";

export default function Login() {
  const { user, login, acceptOAuthToken, loading } = useAuth();
  const [, navigate] = useLocation();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [capturingOAuth, setCapturingOAuth] = useState(false);

  // Capture #token=... dropped here after a Discord/Google redirect
  useEffect(() => {
    const hash = window.location.hash;
    if (hash.startsWith("#token=")) {
      setCapturingOAuth(true);
      const token = decodeURIComponent(hash.slice(7));
      void acceptOAuthToken(token).then(() => {
        window.history.replaceState(null, "", window.location.pathname);
        navigate("/dashboard");
      });
      return;
    }
    const params = new URLSearchParams(window.location.search);
    if (params.get("error")) {
      setError("That sign-in method didn't work. Please try again or use your username and password.");
    }
  }, [acceptOAuthToken, navigate]);

  useEffect(() => {
    if (!loading && user && !capturingOAuth) navigate("/dashboard");
  }, [loading, user, capturingOAuth, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) return;
    setSubmitting(true);
    setError("");
    const res = await login(username.trim(), password);
    setSubmitting(false);
    if (res.ok) navigate("/dashboard");
    else setError(res.error || "Invalid username or password");
  };

  if (loading || capturingOAuth) {
    return (
      <div className="pt-16 min-h-screen flex items-center justify-center">
        <Loader2 size={32} className="text-purple-400 animate-spin" />
      </div>
    );
  }

  return (
    <div className="pt-16 min-h-screen flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 gradient-purple">
            <Zap size={28} className="text-white" />
          </div>
          <h2 className="text-2xl font-black text-white mb-2">Welcome Back</h2>
          <p className="text-gray-400 text-sm">Sign in to access your tools and dashboard.</p>
        </div>

        <form onSubmit={handleSubmit} className="card-dark rounded-2xl p-6 space-y-4">
          <div>
            <label className="block text-sm font-semibold text-gray-300 mb-2">Username</label>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="your username"
              className="w-full px-4 py-3 rounded-xl text-sm text-white placeholder-gray-600 outline-none"
              style={{ background: "rgba(179,26,255,0.07)", border: "1px solid rgba(179,26,255,0.2)" }}
              autoComplete="username"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-300 mb-2">Password</label>
            <div className="relative">
              <input
                type={show ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-3 pr-12 rounded-xl text-sm text-white placeholder-gray-600 outline-none"
                style={{ background: "rgba(179,26,255,0.07)", border: `1px solid ${error ? "rgba(239,68,68,0.5)" : "rgba(179,26,255,0.2)"}` }}
                autoComplete="current-password"
              />
              <button type="button" onClick={() => setShow(!show)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 transition-colors">
                {show ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {error && (
              <div className="flex items-center gap-1.5 mt-2">
                <AlertTriangle size={13} className="text-red-400 shrink-0" />
                <p className="text-red-400 text-xs">{error}</p>
              </div>
            )}
          </div>

          <button type="submit" disabled={submitting || !username.trim() || !password}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold text-white gradient-purple glow-btn transition-all hover:scale-105 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:scale-100">
            {submitting ? <Loader2 size={16} className="animate-spin" /> : <Zap size={16} />}
            {submitting ? "Signing in..." : "Sign In"}
          </button>

          <div className="flex items-center gap-3 py-1">
            <div className="flex-1 h-px" style={{ background: "rgba(179,26,255,0.15)" }} />
            <span className="text-gray-600 text-xs">or</span>
            <div className="flex-1 h-px" style={{ background: "rgba(179,26,255,0.15)" }} />
          </div>

          <a href={discordLoginUrl()}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold text-white transition-colors"
            style={{ background: "#5865F2" }}>
            Continue with Discord
          </a>
          <a href={googleLoginUrl()}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold text-gray-900 bg-white transition-colors hover:bg-gray-100">
            Continue with Google
          </a>

          <p className="text-center text-gray-600 text-xs pt-1">
            Don't have an account yet? Contact the owner on Discord to get one set up.
          </p>
        </form>
      </div>
    </div>
  );
}
