"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

export default function Navbar() {
  const [userToken, setUserToken] = useState<string | null>(null);
  const [user, setUser] = useState<any>(null);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    const token = localStorage.getItem("token");
    const userData = localStorage.getItem("user");
    setUserToken(token);
    if (userData) {
      try {
        setUser(JSON.parse(userData));
      } catch (e) {
        console.error("Error parsing user data:", e);
      }
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    router.push("/login");
  };

  return (
    <header className="bg-blue-950 shadow-md p-4">
      <div className="max-w-6xl mx-auto flex justify-between items-center">
        <h1 className="text-2xl font-bold text-white">Estate Nexus</h1>
        <nav className="flex gap-4">
          <Link
            href="/propertyListing"
            className={`px-4 py-2 rounded-lg font-medium transition ${
              pathname === "/propertyListing"
                ? "bg-blue-600 text-white"
                : "text-gray-300 hover:bg-blue-800 hover:text-white"
            }`}
          >
            Browse Properties
          </Link>
          {userToken ? (
            <>
              <Link
                href="/dashboard"
                className={`px-4 py-2 rounded-lg font-medium transition ${
                  pathname === "/dashboard"
                    ? "bg-green-600 text-white"
                    : "text-gray-300 hover:bg-blue-800 hover:text-white"
                }`}
              >
                Sell Property
              </Link>
              <Link
                href="/myproperties"
                className={`px-4 py-2 rounded-lg font-medium transition ${
                  pathname === "/myproperties"
                    ? "bg-purple-600 text-white"
                    : "text-gray-300 hover:bg-blue-800 hover:text-white"
                }`}
              >
                My Properties
              </Link>
              <Link
                href="/chat"
                className={`px-4 py-2 rounded-lg font-medium transition ${
                  pathname === "/chat"
                    ? "bg-indigo-600 text-white"
                    : "text-gray-300 hover:bg-blue-800 hover:text-white"
                }`}
              >
                My Chats
              </Link>
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-300 px-3 py-2">
                  Welcome, {user?.name || "User"}
                </span>
                <button
                  onClick={handleLogout}
                  className="px-4 py-2 text-red-400 hover:bg-blue-800 rounded-lg"
                >
                  Logout
                </button>
              </div>
            </>
          ) : (
            <div className="flex gap-2">
              <Link
                href="/login"
                className="px-4 py-2 text-white hover:bg-blue-800 rounded-lg"
              >
                Login
              </Link>
              <Link
                href="/register"
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Sign Up
              </Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
