"use client";

import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import Navbar from "../../../components/Navbar";
import axios from "axios";
import dynamic from "next/dynamic";

// 1. Dynamically import DraggableMap (Same as DashboardPage)
const DraggableMap = dynamic(() => import("../../../components/DraggableMap"), {
  ssr: false,
});

// Define the Property interface here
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
    street: string;
    zipCode: string;
  };
  features: {
    bedrooms: number;
    bathrooms: number;
    sqft: number;
    yearBuilt?: number;
    parkingSpaces?: number;
    lotSize?: number;
  };
  images: { url: string; isPrimary: boolean }[];
  agent: {
    _id: string;
    name: string;
  };
  location: {
    coordinates: [number, number]; // [longitude, latitude]
  };
  amenities: string[]; // Added amenities for initial load
}

// Define the initial form state type for consistency
interface FormDataState {
  title: string;
  description: string;
  price: string;
  currency: string;
  type: string;
  status: string;
  streetAddress: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
  bedrooms: string;
  bathrooms: string;
  sqft: string;
  yearBuilt: string;
  parkingSpaces: string;
  lotSize: string;
  latitude: string; // Keep as string for form data
  longitude: string; // Keep as string for form data
  amenities: string;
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
          className="px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition"
        >
          Login
        </Link>
        <Link
          href="/register"
          className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
        >
          Sign Up
        </Link>
      </div>
    </div>
  );
}

export default function EditPropertyPage() {
  const { id } = useParams();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [userToken, setUserToken] = useState<string | null>(null);
  const [formData, setFormData] = useState<FormDataState>({
    title: "",
    description: "",
    price: "",
    currency: "",
    type: "",
    status: "",
    streetAddress: "",
    city: "",
    state: "",
    zipCode: "",
    country: "",
    bedrooms: "",
    bathrooms: "",
    sqft: "",
    yearBuilt: "",
    parkingSpaces: "",
    lotSize: "",
    // Default coordinates in case fetch fails
    latitude: "33.6844",
    longitude: "73.0479",
    amenities: "",
  });
  const [images, setImages] = useState<FileList | null>(null);
  // Renamed to alertMessage for clarity and consistent styling
  const [alertMessage, setAlertMessage] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("token");
    setUserToken(token);
    if (!token) {
      // Allow navigation to /login, but keep this logic for initial render
      // to prevent flashing content if user is unauthenticated.
      setLoading(false);
      return;
    }

    const fetchProperty = async () => {
      if (typeof id !== "string") {
        setLoading(false);
        return;
      }

      try {
        // Use environment variable for base URL
        const apiUrl =
          process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000/api";
        const res = await fetch(`${apiUrl}/properties/${id}`);
        const data = await res.json();

        if (res.ok && data.success) {
          const prop: Property = data.data.property;
          setFormData({
            title: prop.title || "",
            description: prop.description || "",
            price: prop.price.toString() || "",
            currency: prop.currency || "PKR",
            type: prop.type || "Apartment",
            status: prop.status || "available",
            streetAddress: prop.address?.street || "",
            city: prop.address?.city || "",
            state: prop.address?.state || "",
            zipCode: prop.address?.zipCode || "",
            country: prop.address?.country || "",
            bedrooms: prop.features?.bedrooms?.toString() || "",
            bathrooms: prop.features?.bathrooms?.toString() || "",
            sqft: prop.features?.sqft?.toString() || "",
            yearBuilt: prop.features?.yearBuilt?.toString() || "",
            parkingSpaces: prop.features?.parkingSpaces?.toString() || "",
            lotSize: prop.features?.lotSize?.toString() || "",
            // Coordinates from API are [Lng, Lat]
            latitude: prop.location?.coordinates?.[1]?.toString() || "33.6844",
            longitude: prop.location?.coordinates?.[0]?.toString() || "73.0479",
            amenities: prop.amenities?.join(", ") || "",
          });
        } else {
          setAlertMessage(
            "Failed to fetch property: " +
              (data.message || "Property not found.")
          );
        }
      } catch (err) {
        setAlertMessage("Error fetching property data.");
      } finally {
        setLoading(false);
      }
    };

    if (typeof id === "string") {
      fetchProperty();
    }
  }, [id, router]);

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >
  ) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setImages(e.target.files);
    }
  };

  // 2. New handler to receive location and structured address from DraggableMap (Same as DashboardPage)
  const handleMapLocationPick = (location: {
    lat: string;
    lng: string;
    streetAddress: string;
    city: string;
    state: string;
    country: string;
    zipCode: string;
  }) => {
    setFormData((prev) => ({
      ...prev,
      latitude: location.lat,
      longitude: location.lng,
      streetAddress: location.streetAddress,
      city: location.city,
      state: location.state,
      zipCode: location.zipCode,
      country: location.country,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (typeof id !== "string" || !userToken) return;

    // Basic validation check (similar to DashboardPage)
    if (
      !formData.title ||
      !formData.description ||
      !formData.price ||
      !formData.sqft ||
      !formData.bedrooms ||
      !formData.bathrooms ||
      !formData.streetAddress ||
      !formData.city ||
      !formData.state ||
      !formData.country
    ) {
      setAlertMessage("Please fill in all required fields.");
      return;
    }

    setSubmitting(true);
    const payload = new FormData();

    // 3. REMOVE the explicit Geocoding call (It's now handled by the map component on drag/load)
    // The latitude and longitude in formData are already updated by handleMapLocationPick.

    try {
      // Append all form fields (using values from state)
      payload.append("title", formData.title);
      payload.append("description", formData.description);
      payload.append("price", formData.price);
      payload.append("currency", formData.currency);
      payload.append("type", formData.type);
      payload.append("status", formData.status);

      // Address fields (updated by map, but user can tweak)
      payload.append("address.street", formData.streetAddress);
      payload.append("address.city", formData.city);
      payload.append("address.state", formData.state);
      // Conditionally append zipCode if it exists
      if (formData.zipCode) {
        payload.append("address.zipCode", formData.zipCode);
      }
      payload.append("address.country", formData.country);

      // Location (from DraggableMap/state)
      payload.append("location.type", "Point");
      // Coordinates are [Longitude, Latitude] for GeoJSON
      payload.append("location.coordinates[0]", formData.longitude);
      payload.append("location.coordinates[1]", formData.latitude);

      // Features
      payload.append("features.bedrooms", formData.bedrooms);
      payload.append("features.bathrooms", formData.bathrooms);
      payload.append("features.sqft", formData.sqft);
      if (formData.yearBuilt)
        payload.append("features.yearBuilt", formData.yearBuilt);
      if (formData.parkingSpaces)
        payload.append("features.parkingSpaces", formData.parkingSpaces);
      if (formData.lotSize)
        payload.append("features.lotSize", formData.lotSize);

      // Amenities
      if (formData.amenities.trim()) {
        const amenitiesArray = formData.amenities
          .split(",")
          .map((a) => a.trim())
          .filter((a) => a);
        amenitiesArray.forEach((amenity, index) => {
          payload.append(`amenities[${index}]`, amenity);
        });
      }

      // Images
      if (images) {
        Array.from(images).forEach((file) => {
          payload.append("images", file);
        });
      }

      const apiUrl =
        process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000/api";

      // Final PUT API call
      const res = await fetch(`${apiUrl}/properties/${id}`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${userToken}`,
        },
        body: payload,
      });

      const data = await res.json();
      if (data.success) {
        setAlertMessage("Property updated successfully!");
        setTimeout(() => router.push("/myproperties"), 1500);
      } else {
        setAlertMessage(
          "Update failed: " +
            (data.message || "Validation failed, check inputs.")
        );
      }
    } catch (err: any) {
      console.error(
        "Error updating property:",
        err.response?.data || err.message
      );
      setAlertMessage(
        `Failed: ${err.response?.data?.message || "Unknown error."}`
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!userToken) {
    // Show login required component if token is missing
    return (
      <div className="min-h-screen bg-gray-50 font-sans">
        <Navbar />
        <div className="max-w-5xl mx-auto p-10 bg-white rounded-2xl shadow-xl mt-8 mb-12">
          <LoginRequired />
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <p className="text-xl text-gray-700">Loading property data...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 font-sans">
      <Navbar />
      <div className="max-w-5xl mx-auto p-10 bg-white rounded-2xl shadow-2xl mt-8 mb-12">
        <h1 className="text-4xl font-extrabold mb-10 text-indigo-700 border-b pb-4">
          Edit Property: {formData.title || "Loading..."}
        </h1>
        {/* Consistent alert message styling */}
        {alertMessage && (
          <div
            className={`text-center p-3 rounded-xl mb-6 font-medium ${
              alertMessage.includes("successfully")
                ? "bg-green-100 text-green-700 border border-green-300"
                : "bg-red-100 text-red-700 border border-red-300"
            }`}
          >
            {alertMessage}
          </div>
        )}
        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 md:grid-cols-2 gap-8"
        >
          {/* Property Details Section */}
          <div className="col-span-1 md:col-span-2 space-y-4">
            <h2 className="text-2xl font-bold text-gray-800">
              Property Details
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input
                type="text"
                name="title"
                placeholder="Property Title (e.g., Luxury 1 Kanal House)"
                value={formData.title}
                onChange={handleChange}
                className="border border-gray-300 p-3 rounded-xl focus:ring-indigo-500 focus:border-indigo-500 transition duration-150 text-black"
                required
                maxLength={100}
                minLength={10}
              />
              <input
                type="number"
                name="price"
                placeholder="Price (in PKR)"
                value={formData.price}
                onChange={handleChange}
                className="border border-gray-300 p-3 rounded-xl focus:ring-indigo-500 focus:border-indigo-500 transition duration-150 text-black"
                required
                min="0"
              />
            </div>
            <textarea
              name="description"
              placeholder="Description (50-2000 chars)"
              value={formData.description}
              onChange={handleChange}
              className="border border-gray-300 p-3 rounded-xl w-full mt-4 focus:ring-indigo-500 focus:border-indigo-500 transition duration-150 text-black"
              rows={4}
              required
              maxLength={2000}
              minLength={50}
            ></textarea>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <select
                name="type"
                value={formData.type}
                onChange={handleChange}
                className="border border-gray-300 p-3 rounded-xl focus:ring-indigo-500 focus:border-indigo-500 transition duration-150 text-black"
              >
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
              {/* Currency - Read-Only, using fetched value */}
              <input
                type="text"
                value={`Currency: ${formData.currency}`}
                readOnly
                className="border border-gray-300 p-3 rounded-xl bg-gray-100 text-gray-700 cursor-default"
              />
              {/* Status - Read-Only, using fetched value */}
              <input
                type="text"
                value={`Status: ${formData.status}`}
                readOnly
                className="border border-gray-300 p-3 rounded-xl bg-gray-100 text-gray-700 cursor-default"
              />
            </div>
          </div>

          {/* Address & Location Section (Integrated Map) */}
          <div className="col-span-1 md:col-span-2 space-y-4">
            <h2 className="text-2xl font-bold text-gray-800 border-t pt-4">
              Address & Location
            </h2>

            {/* Draggable Map Component */}
            <p className="text-sm text-gray-600 mb-2 font-medium">
              Drag the marker to set the precise location. Fields below will
              auto-fill.
            </p>
            <div className="w-full rounded-xl shadow-lg overflow-hidden">
              <DraggableMap
                initialLat={formData.latitude}
                initialLng={formData.longitude}
                onLocationPick={handleMapLocationPick}
              />
            </div>

            {/* Address fields (Auto-populated by map's Reverse Geocoding) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t">
              <input
                type="text"
                name="streetAddress"
                placeholder="Street Address (e.g., 12-B, Street 1)"
                value={formData.streetAddress}
                onChange={handleChange}
                className="border border-gray-300 p-3 rounded-xl focus:ring-indigo-500 focus:border-indigo-500 transition duration-150 text-black"
                required
              />
              <input
                type="text"
                name="city"
                placeholder="City (e.g., Lahore)"
                value={formData.city}
                onChange={handleChange}
                className="border border-gray-300 p-3 rounded-xl focus:ring-indigo-500 focus:border-indigo-500 transition duration-150 text-black"
                required
              />
              <input
                type="text"
                name="state"
                placeholder="Province/State (e.g., Punjab)"
                value={formData.state}
                onChange={handleChange}
                className="border border-gray-300 p-3 rounded-xl focus:ring-indigo-500 focus:border-indigo-500 transition duration-150 text-black"
                required
              />
              <input
                type="text"
                name="zipCode"
                placeholder="Zip Code/Postal Code (Optional)"
                value={formData.zipCode}
                onChange={handleChange}
                className="border border-gray-300 p-3 rounded-xl focus:ring-indigo-500 focus:border-indigo-500 transition duration-150 text-black"
              />
              <input
                type="text"
                name="country"
                placeholder="Country (e.g., Pakistan)"
                value={formData.country}
                onChange={handleChange}
                className="border border-gray-300 p-3 rounded-xl focus:ring-indigo-500 focus:border-indigo-500 transition duration-150 text-black"
                required
              />
            </div>
          </div>

          {/* Features Section */}
          <div className="col-span-1 md:col-span-2 space-y-4">
            <h2 className="text-2xl font-bold text-gray-800 border-t pt-4">
              Property Features
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <input
                type="number"
                name="bedrooms"
                placeholder="Bedrooms"
                value={formData.bedrooms}
                onChange={handleChange}
                className="border border-gray-300 p-3 rounded-xl focus:ring-indigo-500 focus:border-indigo-500 transition duration-150 text-black"
                required
                min="0"
              />
              <input
                type="number"
                name="bathrooms"
                placeholder="Bathrooms"
                value={formData.bathrooms}
                onChange={handleChange}
                className="border border-gray-300 p-3 rounded-xl focus:ring-indigo-500 focus:border-indigo-500 transition duration-150 text-black"
                required
                min="0"
                step="1"
              />
              <input
                type="number"
                name="sqft"
                placeholder="Square Footage"
                value={formData.sqft}
                onChange={handleChange}
                className="border border-gray-300 p-3 rounded-xl focus:ring-indigo-500 focus:border-indigo-500 transition duration-150 text-black"
                required
                min="1"
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
              <input
                type="number"
                name="yearBuilt"
                placeholder="Year Built (optional)"
                value={formData.yearBuilt}
                onChange={handleChange}
                className="border border-gray-300 p-3 rounded-xl focus:ring-indigo-500 focus:border-indigo-500 transition duration-150 text-black"
                min="1800"
                max={new Date().getFullYear()}
              />
              <input
                type="number"
                name="parkingSpaces"
                placeholder="Parking Spaces (optional)"
                value={formData.parkingSpaces}
                onChange={handleChange}
                className="border border-gray-300 p-3 rounded-xl focus:ring-indigo-500 focus:border-indigo-500 transition duration-150 text-black"
                min="0"
              />
              <input
                type="number"
                name="lotSize"
                placeholder="Lot Size (sq ft, optional)"
                value={formData.lotSize}
                onChange={handleChange}
                className="border border-gray-300 p-3 rounded-xl focus:ring-indigo-500 focus:border-indigo-500 transition duration-150 text-black"
                min="0"
              />
            </div>
          </div>

          {/* Amenities and Images Section */}
          <div className="col-span-1 md:col-span-2 space-y-4 border-t pt-4">
            <h2 className="text-2xl font-bold text-gray-800">Amenities</h2>
            <input
              type="text"
              name="amenities"
              placeholder="Enter amenities separated by commas (e.g., Swimming Pool, Gym)"
              value={formData.amenities}
              onChange={handleChange}
              className="border border-gray-300 p-3 rounded-xl w-full focus:ring-indigo-500 focus:border-indigo-500 transition duration-150 text-black"
            />
            <p className="text-gray-500 text-sm mt-1">
              Separate multiple amenities with commas.
            </p>
          </div>

          <div className="col-span-1 md:col-span-2 space-y-4">
            <h2 className="text-2xl font-bold text-gray-800">New Images</h2>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={handleImageChange}
              className="border border-gray-300 p-3 rounded-xl w-full file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 transition duration-150 cursor-pointer"
            />
            <p className="text-gray-500 text-sm mt-1">
              Upload new images to add to your property. Existing images will
              remain unless you explicitly delete them on the backend.
            </p>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={submitting}
            className="col-span-1 md:col-span-2 bg-indigo-600 text-white font-bold py-3 rounded-xl shadow-lg hover:bg-indigo-700 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed tracking-wider uppercase"
          >
            {submitting ? (
              <span className="flex items-center justify-center">
                <svg
                  className="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  ></circle>
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  ></path>
                </svg>
                Updating...
              </span>
            ) : (
              "Update Property"
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
