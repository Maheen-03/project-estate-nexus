"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Navbar from "../components/Navbar";

/* --------------------- Types --------------------- */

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

/* --------------------- Main Page --------------------- */

export default function PropertyListingPage() {
  const [userToken, setUserToken] = useState<string | null>(null);
  const [user, setUser] = useState<any>(null);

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

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar />

      <main className="max-w-6xl mx-auto p-6">
        <BrowseProperties />
      </main>
    </div>
  );
}

/* --------------------- Browse All Properties --------------------- */

function BrowseProperties() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState("all");

  useEffect(() => {
    const fetchProperties = async () => {
      try {
        const res = await fetch("http://localhost:5000/api/properties");
        const data = await res.json();
        if (data.success) {
          setProperties(data.data.properties || []);
        } else {
          console.error("Failed:", data.message);
        }
      } catch (err) {
        console.error("Error fetching properties:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchProperties();
  }, []);

  const filteredProperties = properties.filter((prop) => {
    const matchesSearch =
      (prop.title?.toLowerCase() || "").includes(searchTerm.toLowerCase()) ||
      (prop.address?.city?.toLowerCase() || "").includes(
        searchTerm.toLowerCase()
      );
    const matchesType = filterType === "all" || prop.type === filterType;
    return matchesSearch && matchesType;
  });

  if (loading)
    return <p className="text-center text-gray-600">Loading properties...</p>;

  return (
    <div>
      <div className="mb-6 flex gap-4 flex-wrap">
        <input
          type="text"
          placeholder="Search properties or location..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="flex-1 min-w-64 p-3 border border-gray-300 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-blue-400 text-gray-800 bg-white shadow-sm transition duration-150"
        />
        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          className="p-3 border border-gray-300 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-blue-400 text-gray-800 bg-white shadow-sm transition duration-150"
        >
          <option value="all">All Types</option>
          {/* All possible types from Mongoose Schema */}
          <option value="House">House</option>
          <option value="Apartment">Apartment</option>
          <option value="Condo">Condo</option>
          <option value="Villa">Villa</option>
          <option value="Townhouse">Townhouse</option>
          <option value="Land">Land</option>
          <option value="Commercial">Commercial</option>
          <option value="Office">Office</option>
          <option value="Other">Other</option>
        </select>
      </div>
      <h2 className="text-2xl font-bold mb-6 text-gray-800">
        Available Properties ({filteredProperties.length})
      </h2>
      {filteredProperties.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-gray-500 text-lg">No properties found.</p>
          <p className="text-gray-400">Try adjusting your search or filters.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProperties.map((prop) => (
            <Link href={`/property/${prop._id}`} key={prop._id}>
              <div className="bg-white p-4 rounded-xl shadow-lg hover:shadow-2xl transition-shadow cursor-pointer">
                <img
                  src={
                    prop.images?.find((img) => img.isPrimary)?.url ||
                    prop.images?.[0]?.url ||
                    "https://via.placeholder.com/400x250"
                  }
                  alt={prop.title}
                  className="w-full h-48 object-cover rounded-lg"
                />
                <h3 className="text-lg font-semibold mt-3 line-clamp-2 text-gray-900">
                  {prop.title}
                </h3>
                <p className="text-gray-600 text-sm mt-1 line-clamp-2">
                  {prop.description}
                </p>
                <p className="mt-2 font-bold text-blue-700 text-lg">
                  {prop.price?.toLocaleString() || "Price on request"}{" "}
                  {prop.currency || ""}
                </p>
                <p className="text-sm text-gray-500">
                  {prop.address?.city},{" "}
                  {prop.address?.state || prop.address?.country}
                </p>
                <div className="flex gap-4 mt-2 text-xs text-gray-500">
                  {prop.features?.bedrooms && (
                    <span>{prop.features.bedrooms} beds</span>
                  )}
                  {prop.features?.bathrooms && (
                    <span>{prop.features.bathrooms} baths</span>
                  )}
                  {prop.features?.sqft && (
                    <span>{prop.features.sqft} sqft</span>
                  )}
                </div>
                <p className="text-xs text-gray-400 mt-1">
                  Listed by: {prop.agent?.name}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
