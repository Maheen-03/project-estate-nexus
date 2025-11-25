"use client";

import React, { useState, ChangeEvent, FormEvent } from "react";
import { useRouter } from "next/navigation";
import api from "../../lib/api";

export default function LoginPage() {
  const [form, setForm] = useState({ username: "", password: "" });
  const [errors, setErrors] = useState<{
    username?: string;
    password?: string;
  }>({});
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const router = useRouter();

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const validate = () => {
    const newErrors: { username?: string; password?: string } = {};
    if (!form.username.trim()) {
      newErrors.username = "Email is required";
    }
    if (!form.password) {
      newErrors.password = "Password is required";
    } else if (form.password.length < 6) {
      newErrors.password = "Password must be at least 6 characters";
    }
    return newErrors;
  };

  const handleLogin = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setMessage(null);
    const validationErrors = validate();

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setLoading(true);

    try {
      const res = await api.post("/auth/login", {
        email: form.username, // 🔹 backend expects this key
        password: form.password,
      });

      const token = res.data?.data?.token;
      const user = res.data?.data?.user;

      if (token) {
        // NOTE: Keeping localStorage here as full Firestore auth replacement is out of scope.
        localStorage.setItem("token", token);
        localStorage.setItem("user", JSON.stringify(user));

        setMessage("✅ Login successful! Redirecting...");

        setTimeout(() => {
          router.push("/mainPage"); // redirect after login
        }, 1500);
      } else {
        setMessage("❌ Login failed: No authorization token received.");
      }
    } catch (err: any) {
      console.error("API login error:", err);
      const backendMessage = err.response?.data?.message;
      setMessage(
        `❌ Login failed: ${
          backendMessage || "A network or server error occurred."
        }`
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="flex min-h-screen items-center justify-center p-4 sm:p-6 lg:p-8 
      bg-gradient-to-br from-gray-950 via-gray-900 to-black"
    >
      {/* Gray form card (Matching SignupPage.jsx) */}
      <div className="w-full max-w-md rounded-2xl bg-gray-200 p-10 shadow-3xl shadow-blue-500/50">
        {/* Header (Matching SignupPage.jsx) */}
        <h2 className="text-3xl font-extrabold text-blue-600 text-center mb-6">
          Welcome Back!
        </h2>

        <form onSubmit={handleLogin} noValidate className="space-y-4">
          <div className="mb-4">
            <label
              className="block text-sm font-semibold text-gray-700 mb-1"
              htmlFor="username"
            >
              Email Address
            </label>
            <input
              id="username"
              name="username"
              type="email"
              value={form.username}
              onChange={handleChange}
              className="w-full p-3 border border-gray-400 rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 transition duration-150 bg-white text-gray-900"
              placeholder="Your email address"
            />
            {errors.username && (
              <p className="mt-1 text-xs text-red-600 font-medium">
                {errors.username}
              </p>
            )}
          </div>

          <div className="mb-6">
            <label
              className="block text-sm font-semibold text-gray-700 mb-1"
              htmlFor="password"
            >
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              value={form.password}
              onChange={handleChange}
              // Input styling matching SignupPage.jsx
              className="w-full p-3 border border-gray-400 rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 transition duration-150 bg-white text-gray-900"
              placeholder="Your password"
            />
            {errors.password && (
              <p className="mt-1 text-xs text-red-600 font-medium">
                {errors.password}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            // Button styling matching SignupPage.jsx
            className="w-full mt-6 bg-blue-700 text-white font-bold py-3.5 px-4 rounded-xl shadow-lg shadow-blue-500/30 hover:bg-blue-600 focus:outline-none focus:ring-4 focus:ring-blue-300 transition disabled:opacity-50 disabled:cursor-not-allowed transform hover:scale-[1.005]"
          >
            {loading ? "Logging In..." : "Login"}
          </button>
        </form>

        {/* Message Alert (Matching SignupPage.jsx) */}
        {message && (
          <div
            className={`mt-6 p-3 rounded-xl border text-center text-sm font-medium ${
              message.startsWith("✅")
                ? "bg-green-100 text-green-700 border-green-300"
                : "bg-red-100 text-red-700 border-red-300"
            }`}
          >
            {message}
          </div>
        )}

        <p className="mt-6 text-center text-sm text-gray-600">
          Don’t have an account?{" "}
          <a
            href="/signup"
            // Link styling matching SignupPage.jsx
            className="font-semibold text-blue-600 hover:text-blue-800 transition"
          >
            Sign up
          </a>
        </p>
      </div>
    </div>
  );
}
