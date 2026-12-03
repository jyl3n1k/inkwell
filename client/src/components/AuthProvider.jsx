import { useState } from "react";
import { AuthContext } from "../lib/auth-context";
import { getToken, getUser, saveToken, saveUser, clearToken, clearUser } from "../lib/auth";

function readSession() {
  const token = getToken();
  const user = getUser();
  if (!token || !user) {
    clearToken();
    clearUser();
    return null;
  }
  // Remove private fields retained by older clients.
  saveUser(user);
  return { token, user };
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(readSession);

  function signIn({ accessToken, user }) {
    if (!accessToken || typeof user?.id !== "string" || typeof user?.displayName !== "string") {
      throw new Error("Invalid authentication response.");
    }
    saveToken(accessToken);
    saveUser(user);
    setSession({ token: accessToken, user: { id: user.id, displayName: user.displayName } });
  }

  function signOut() {
    clearToken();
    clearUser();
    setSession(null);
  }

  return (
    <AuthContext.Provider value={{ user: session?.user ?? null, token: session?.token ?? null, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}
