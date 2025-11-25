"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Navbar from "../components/Navbar";

// Define the Property interface
interface Property {
  _id: string;
  title: string;
  description: string;
  price: number;
  currency: string;
  type: string;
  status: string;
  address: {
    city: string;
    state: string;
    country: string;
  };
  features?: {
    bedrooms?: number;
    bathrooms?: number;
    sqft?: number;
  };
  images: { url: string; isPrimary: boolean }[];
  agent: {
    _id: string;
    name: string;
  };
}

function LoginRequired() {
  return (
    <div className="text-center py-12">
      <h2 className="text-2xl font-bold text-gray-800 mb-4">Login Required</h2>
      <p className="text-gray-600 mb-6">
        Please log in to access this feature.
      </p>
      <div className="flex gap-4 justify-center">
        <Link
          href="/login"
          className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          Login
        </Link>
        <Link
          href="/register"
          className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700"
        >
          Sign Up
        </Link>
      </div>
    </div>
  );
}

export default function MyPropertiesPage() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [userToken, setUserToken] = useState<string | null>(null);

  const fetchMyProperties = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(
        "http://localhost:5000/api/properties/user/my-properties",
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      const data = await res.json();
      if (data.success) {
        setProperties(data.data.properties || []);
      } else {
        console.error("Failed to fetch properties:", data.message);
      }
    } catch (err) {
      console.error("Error fetching my properties:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const token = localStorage.getItem("token");
    setUserToken(token);
    if (token) {
      fetchMyProperties();
    } else {
      setLoading(false);
    }
  }, []);

  const handleDelete = async (propertyId: string) => {
    if (!window.confirm("Are you sure you want to delete this property?")) {
      return;
    }
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(
        `http://localhost:5000/api/properties/${propertyId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      const data = await res.json();
      if (data.success) {
        setProperties(properties.filter((prop) => prop._id !== propertyId));
        alert("Property deleted successfully!");
      } else {
        console.error("Failed to delete property:", data.message);
        alert("Failed to delete property.");
      }
    } catch (err) {
      console.error("Error deleting property:", err);
      alert("An error occurred while deleting the property.");
    }
  };

  if (!userToken) {
    return (
      <div>
        <Navbar />
        <main className="max-w-6xl mx-auto p-6">
          <LoginRequired />
        </main>
      </div>
    );
  }

  if (loading)
    return (
      <div>
        <Navbar />
        <main className="max-w-6xl mx-auto p-6">
          <p className="text-center text-gray-600">
            Loading your properties...
          </p>
        </main>
      </div>
    );

  return (
    <div>
      <Navbar />
      <main className="max-w-6xl mx-auto p-6">
        <h2 className="text-2xl font-bold mb-6 text-gray-800">
          My Properties ({properties.length})
        </h2>
        {properties.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500 text-lg">
              You haven't listed any properties yet.
            </p>
            <Link
              href="/dashboard"
              className="mt-4 px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
            >
              List Your First Property
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {properties.map((prop) => (
              <div
                key={prop._id}
                className="bg-white p-4 rounded-xl shadow hover:shadow-lg transition-shadow"
              >
                <img
                  src={
                    prop.images?.[0]?.url ||
                    "https://via.placeholder.com/400x250"
                  }
                  alt={prop.title}
                  className="w-full h-48 object-cover rounded-lg"
                />
                <h3 className="text-lg font-semibold mt-3">{prop.title}</h3>
                <p className="text-gray-600 text-sm mt-1 line-clamp-2">
                  {prop.description}
                </p>
                <p className="mt-2 font-bold text-blue-700">
                  {prop.price?.toLocaleString()} {prop.currency}
                </p>
                <p className="text-sm text-gray-500">
                  {prop.address?.city}, {prop.address?.country}
                </p>
                <div className="mt-4 flex gap-2">
                  <Link
                    href={`/property/${prop._id}`}
                    className="px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700"
                  >
                    View
                  </Link>
                  <Link
                    href={`/dashboard/edit/${prop._id}`}
                    className="px-4 py-2 bg-gray-600 text-white text-sm rounded-lg hover:bg-gray-700"
                  >
                    Edit
                  </Link>
                  <button
                    onClick={() => handleDelete(prop._id)}
                    className="px-4 py-2 bg-red-600 text-white text-sm rounded-lg hover:bg-red-700"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
