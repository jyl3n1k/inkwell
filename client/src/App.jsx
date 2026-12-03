import { BrowserRouter, Routes, Route } from "react-router-dom";
import { NavBar } from "./components/NavBar";
import { Feed } from "./components/Feed";
import { PostEditor } from "./components/PostEditor";
import { LoginForm } from "./components/LoginForm";
import { RegisterForm } from "./components/RegisterForm";
import { AuthProvider } from "./components/AuthProvider";

export default function App() {
  return (
    <AuthProvider><BrowserRouter>
      <NavBar />
      <main className="w-full px-4 py-6 md:max-w-2xl md:mx-auto md:px-6 md:py-8">
        <Routes>
          <Route path="/" element={<Feed />} />
          <Route path="/write" element={<PostEditor />} />
          <Route path="/login" element={<LoginForm />} />
          <Route path="/register" element={<RegisterForm />} />
        </Routes>
      </main>
    </BrowserRouter></AuthProvider>
  );
}
