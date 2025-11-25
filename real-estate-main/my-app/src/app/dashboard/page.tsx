"use client";

import React, { useState } from "react";
import axios from "axios";
import Navbar from "../components/Navbar"; // Uses the actual Navbar component
import dynamic from "next/dynamic";

// Dynamically import DraggableMap
const DraggableMap = dynamic(() => import("../components/DraggableMap"), {
  ssr: false,
});

// Define the structure for the main property form data
interface FormDataState {
  title: string;
  description: string;
  price: string;
  type:
    | "House"
    | "Apartment"
    | "Condo"
    | "Villa"
    | "Townhouse"
    | "Land"
    | "Commercial"
    | "Office"
    | "Other";
  // Address fields
  streetAddress: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
  // Features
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

type FileListState = FileList | null;

export default function DashboardPage() {
  const [formData, setFormData] = useState<
    Omit<FormDataState, "currency" | "status">
  >({
    title: "",
    description: "",
    price: "",
    type: "Apartment",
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
    // FIX: Set default coordinates to valid strings for DraggableMap component
    latitude: "33.6844",
    longitude: "73.0479",
    amenities: "",
  });

  const [images, setImages] = useState<FileListState>(null);
  const [loading, setLoading] = useState(false);
  // NOTE: isMapLoading is not used in this version but can be added if needed:
  // const [isMapLoading, setIsMapLoading] = useState(true);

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

  // FIX: New handler to receive location and structured address from DraggableMap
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
      !formData.country ||
      !images ||
      images.length === 0
    ) {
      alert("Please fill in all required fields and upload images.");
      return;
    }

    try {
      const token =
        typeof window !== "undefined" ? localStorage.getItem("token") : null;
      if (!token) {
        alert("You must login first before creating a property.");
        return;
      }

      setLoading(true);

      // --- Geocoding is now handled by the DraggableMap component's reverse geocoding ---
      // We will skip the forward geocoding API call here and use the coordinates from state.

      const payload = new FormData();
      payload.append("title", formData.title);
      payload.append("description", formData.description);
      payload.append("price", formData.price);
      payload.append("type", formData.type);

      // Setting Currency and Status as constants
      payload.append("currency", "PKR");
      payload.append("status", "available");

      // Address fields (using form inputs, potentially auto-filled by map)
      payload.append("address.street", formData.streetAddress);
      payload.append("address.city", formData.city);
      payload.append("address.state", formData.state);
      // Conditionally append zipCode if it exists
      if (formData.zipCode) {
        payload.append("address.zipCode", formData.zipCode);
      }
      payload.append("address.country", formData.country);

      // Location (from DraggableMap)
      payload.append("location.type", "Point");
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

      // 3. Final API call
      const res = await axios.post(
        process.env.NEXT_PUBLIC_API_BASE_URL + "/properties",
        payload,
        {
          headers: {
            "Content-Type": "multipart/form-data",
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (res.data.success) {
        alert("Property added successfully!");
        // Reset form or navigate
      }
    } catch (err: any) {
      console.error("Full error:", err.response?.data || err.message);
      alert(
        `Failed: ${
          err.response?.data?.message || "Validation failed, check inputs"
        }`
      );
    } finally {
      setLoading(false);
    }
  };

  // --- JSX Rendering ---
  return (
    <div className="min-h-screen bg-gray-50 font-sans">
      <Navbar />
      <div className="max-w-5xl mx-auto p-10 bg-white rounded-2xl shadow-2xl mt-8 mb-12">
        <h1 className="text-4xl font-extrabold mb-10 text-indigo-700 border-b pb-4">
          Add New Property Listing
        </h1>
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
                className="border border-gray-300 p-3 rounded-xl focus:ring-indigo-500 focus:border-indigo-500 transition duration-150"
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
                className="border border-gray-300 p-3 rounded-xl focus:ring-indigo-500 focus:border-indigo-500 transition duration-150"
                required
                min="0"
              />
            </div>
            <textarea
              name="description"
              placeholder="Description (50-2000 chars)"
              value={formData.description}
              onChange={handleChange}
              className="border border-gray-300 p-3 rounded-xl w-full mt-4 focus:ring-indigo-500 focus:border-indigo-500 transition duration-150"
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
                className="border border-gray-300 p-3 rounded-xl focus:ring-indigo-500 focus:border-indigo-500 transition duration-150"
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
              {/* Currency - Now Read-Only */}
              <input
                type="text"
                value="Currency: PKR"
                readOnly
                className="border border-gray-300 p-3 rounded-xl bg-gray-100 text-gray-700 cursor-default"
              />
              {/* Status - Now Read-Only */}
              <input
                type="text"
                value="Status: Available"
                readOnly
                className="border border-gray-300 p-3 rounded-xl bg-gray-100 text-gray-700 cursor-default"
              />
            </div>
          </div>

          {/* Address Section */}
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
                className="border border-gray-300 p-3 rounded-xl focus:ring-indigo-500 focus:border-indigo-500 transition duration-150"
                required
              />
              <input
                type="text"
                name="city"
                placeholder="City (e.g., Lahore)"
                value={formData.city}
                onChange={handleChange}
                className="border border-gray-300 p-3 rounded-xl focus:ring-indigo-500 focus:border-indigo-500 transition duration-150"
                required
              />
              <input
                type="text"
                name="state"
                placeholder="Province/State (e.g., Punjab)"
                value={formData.state}
                onChange={handleChange}
                className="border border-gray-300 p-3 rounded-xl focus:ring-indigo-500 focus:border-indigo-500 transition duration-150"
                required
              />
              <input
                type="text"
                name="zipCode"
                placeholder="Zip Code/Postal Code (Optional)"
                value={formData.zipCode}
                onChange={handleChange}
                className="border border-gray-300 p-3 rounded-xl focus:ring-indigo-500 focus:border-indigo-500 transition duration-150"
              />
              <input
                type="text"
                name="country"
                placeholder="Country (e.g., Pakistan)"
                value={formData.country}
                onChange={handleChange}
                className="border border-gray-300 p-3 rounded-xl focus:ring-indigo-500 focus:border-indigo-500 transition duration-150"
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
                className="border border-gray-300 p-3 rounded-xl focus:ring-indigo-500 focus:border-indigo-500 transition duration-150"
                required
                min="0"
              />
              <input
                type="number"
                name="bathrooms"
                placeholder="Bathrooms"
                value={formData.bathrooms}
                onChange={handleChange}
                className="border border-gray-300 p-3 rounded-xl focus:ring-indigo-500 focus:border-indigo-500 transition duration-150"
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
                className="border border-gray-300 p-3 rounded-xl focus:ring-indigo-500 focus:border-indigo-500 transition duration-150"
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
                className="border border-gray-300 p-3 rounded-xl focus:ring-indigo-500 focus:border-indigo-500 transition duration-150"
                min="1800"
                max={new Date().getFullYear()}
              />
              <input
                type="number"
                name="parkingSpaces"
                placeholder="Parking Spaces (optional)"
                value={formData.parkingSpaces}
                onChange={handleChange}
                className="border border-gray-300 p-3 rounded-xl focus:ring-indigo-500 focus:border-indigo-500 transition duration-150"
                min="0"
              />
              <input
                type="number"
                name="lotSize"
                placeholder="Lot Size (sq ft, optional)"
                value={formData.lotSize}
                onChange={handleChange}
                className="border border-gray-300 p-3 rounded-xl focus:ring-indigo-500 focus:border-indigo-500 transition duration-150"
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
              className="border border-gray-300 p-3 rounded-xl w-full focus:ring-indigo-500 focus:border-indigo-500 transition duration-150"
            />
            <p className="text-gray-500 text-sm mt-1">
              Separate multiple amenities with commas.
            </p>
          </div>

          <div className="col-span-1 md:col-span-2 space-y-4">
            <h2 className="text-2xl font-bold text-gray-800">
              Property Images
            </h2>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={handleImageChange}
              className="border border-gray-300 p-3 rounded-xl w-full file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 transition duration-150 cursor-pointer"
              required
            />
            <p className="text-gray-500 text-sm mt-1">
              Upload at least one image (PNG, JPG).
            </p>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="col-span-1 md:col-span-2 bg-indigo-600 text-white font-bold py-3 rounded-xl shadow-lg hover:bg-indigo-700 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed tracking-wider uppercase"
          >
            {loading ? (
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
                Processing...
              </span>
            ) : (
              "Add Property Listing"
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
