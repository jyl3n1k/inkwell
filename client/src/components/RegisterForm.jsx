import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../lib/auth-context";

export function RegisterForm() {
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState("idle");
  const [errorMessage, setErrorMessage] = useState(null);
  const { signIn } = useAuth();
  const navigate = useNavigate();

  async function handleRegister(event) {
    event.preventDefault();
    setStatus("submitting");
    setErrorMessage(null);
    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, displayName, password }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error?.message || "Registration failed.");
      signIn(data);
      navigate("/");
    } catch (error) {
      setErrorMessage(error.message || "Something went wrong. Please try again.");
      setStatus("idle");
    }
  }

  return (
    <section aria-labelledby="register-heading">
      <h1 id="register-heading" className="mb-6 text-2xl font-bold">Register</h1>
      <form className="space-y-4" onSubmit={handleRegister}>
        <div>
          <label htmlFor="register-name" className="block font-medium">Display name</label>
          <input id="register-name" autoComplete="nickname" required value={displayName}
            onChange={(event) => setDisplayName(event.target.value)} className="mt-1 block w-full rounded" />
        </div>
        <div>
          <label htmlFor="register-email" className="block font-medium">Email</label>
          <input id="register-email" type="email" autoComplete="username" required value={email}
            aria-describedby={errorMessage ? "register-error" : undefined}
            onChange={(event) => setEmail(event.target.value)} className="mt-1 block w-full rounded" />
        </div>
        <div>
          <label htmlFor="register-password" className="block font-medium">Password</label>
          <input id="register-password" type="password" autoComplete="new-password" minLength={8}
            required value={password} onChange={(event) => setPassword(event.target.value)}
            className="mt-1 block w-full rounded" />
        </div>
        {errorMessage && <p id="register-error" role="alert" className="text-red-600">{errorMessage}</p>}
        <button type="submit" disabled={status === "submitting"}
          className="min-h-[44px] rounded bg-indigo-600 px-4 py-2 text-white disabled:opacity-50">
          {status === "submitting" ? "Registering..." : "Register"}
        </button>
      </form>
    </section>
  );
}
