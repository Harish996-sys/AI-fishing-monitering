import { BrowserRouter as Router, Routes, Route, NavLink } from "react-router-dom";
import Home from "./pages/Home";
import Results from "./pages/Results";
import Dashboard from "./pages/Dashboard";

function App() {
  return (
    <div className="min-h-screen bg-[#030712] text-slate-50 flex flex-col">
      <Router>
        <header className="border-b border-slate-800/80 bg-slate-900/70 backdrop-blur-xl">
          <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500 text-slate-950 font-bold">
                AI
              </span>
              <div>
                <div className="font-semibold text-sm">
                  AI Phishing Threat Monitor
                </div>
                <div className="text-xs text-slate-400">
                  Email · URL · Deepfake detection
                </div>
              </div>
            </div>

            <nav className="flex gap-3 text-xs md:text-sm">
              <NavLink
                to="/"
                className={({ isActive }) =>
                  `px-3 py-1.5 rounded-full transition ${
                    isActive
                      ? "bg-emerald-500 text-slate-950"
                      : "text-slate-300 hover:bg-slate-800"
                  }`
                }
              >
                Home
              </NavLink>
              <NavLink
                to="/results"
                className={({ isActive }) =>
                  `px-3 py-1.5 rounded-full transition ${
                    isActive
                      ? "bg-emerald-500 text-slate-950"
                      : "text-slate-300 hover:bg-slate-800"
                  }`
                }
              >
                Analysis Result
              </NavLink>
              <NavLink
                to="/dashboard"
                className={({ isActive }) =>
                  `px-3 py-1.5 rounded-full transition ${
                    isActive
                      ? "bg-emerald-500 text-slate-950"
                      : "text-slate-300 hover:bg-slate-800"
                  }`
                }
              >
                Admin Dashboard
              </NavLink>
            </nav>
          </div>
        </header>

        <main className="flex-1">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/results" element={<Results />} />
            <Route path="/dashboard" element={<Dashboard />} />
          </Routes>
        </main>

        <footer className="border-t border-slate-800 text-[11px] text-slate-500 py-2 text-center">
          Hackathon demo · AI-powered phishing & deepfake monitor
        </footer>
      </Router>
    </div>
  );
}

export default App;
