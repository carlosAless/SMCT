import "./App.css";
import { useCallback, useEffect, useState } from "react";
import Dashboard from "./pages/Dashboard";
import Login from "./pages/Login";

export interface SessionUser {
  id: string;
  nome: string;
  email: string;
}

const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:3030";

function App() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [currentPath, setCurrentPath] = useState(window.location.pathname);
  const [sessionError, setSessionError] = useState<string | null>(null);

  const navigate = useCallback((path: string, replace = false) => {
    if (replace) {
      window.history.replaceState(null, "", path);
    } else {
      window.history.pushState(null, "", path);
    }
    setCurrentPath(path);
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname;

      if (user && path !== "/dashboard") {
        window.history.replaceState(null, "", "/dashboard");
        setCurrentPath("/dashboard");
        return;
      }

      if (!user && path === "/dashboard") {
        window.history.replaceState(null, "", "/");
        setCurrentPath("/");
        return;
      }

      setCurrentPath(path);
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [user]);

  useEffect(() => {
    const verifySession = async () => {
      try {
        const response = await fetch(`${apiUrl}/auth/me`, {
          credentials: "include",
        });

        if (response.status === 401) {
          setUser(null);
          if (window.location.pathname === "/dashboard") {
            navigate("/", true);
          }
          return;
        }

        if (!response.ok) {
          throw new Error("Não foi possível verificar sua sessão.");
        }

        const session = (await response.json()) as { user: SessionUser };
        setUser(session.user);
        if (window.location.pathname !== "/dashboard") {
          navigate("/dashboard", true);
        }
      } catch (error) {
        if (error instanceof TypeError) {
          setSessionError(
            "Não foi possível conectar ao servidor para verificar sua sessão.",
          );
          return;
        }
        setSessionError(
          error instanceof Error
            ? error.message
            : "Não foi possível verificar sua sessão.",
        );
      } finally {
        setIsLoading(false);
      }
    };

    void verifySession();
  }, [navigate]);

  const handleLogin = (loggedInUser: SessionUser) => {
    setUser(loggedInUser);
    setSessionError(null);
    navigate("/dashboard");
  };

  const handleLogout = async () => {
    const response = await fetch(`${apiUrl}/auth/logout`, {
      method: "POST",
      credentials: "include",
    });
    if (!response.ok) {
      throw new Error("Não foi possível encerrar a sessão.");
    }

    setUser(null);
    navigate("/");
  };

  if (isLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p>Verificando sessão...</p>
      </main>
    );
  }

  if (sessionError) {
    return (
      <main className="flex min-h-screen items-center justify-center p-6">
        <p role="alert" className="text-red-700">
          {sessionError}
        </p>
      </main>
    );
  }

  if (user && currentPath === "/dashboard") {
    return <Dashboard user={user} onLogout={handleLogout} />;
  }

  return <Login onLogin={handleLogin} />;
}

export default App;
