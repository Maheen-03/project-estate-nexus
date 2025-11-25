// src/components/DraggableMap.tsx
"use client";

import React, { useState, useEffect, useRef } from "react";
import { MapContainer, TileLayer, Marker, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L, { LatLng } from "leaflet";
import axios from "axios";

// ✅ FIX: Proper Leaflet Marker Icon Setup for Next.js
const icon = L.icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

// Default center (Islamabad)
const DEFAULT_CENTER: L.LatLngTuple = [33.6844, 73.0479];

interface LocationPickData {
  lat: string;
  lng: string;
  streetAddress: string;
  city: string;
  state: string;
  country: string;
  zipCode: string;
}

interface DraggableMapProps {
  initialLat: string;
  initialLng: string;
  onLocationPick: (location: LocationPickData) => void;
}

export default function DraggableMap({
  initialLat,
  initialLng,
  onLocationPick,
}: DraggableMapProps) {
  const [position, setPosition] = useState<L.LatLngTuple>([
    parseFloat(initialLat) || DEFAULT_CENTER[0],
    parseFloat(initialLng) || DEFAULT_CENTER[1],
  ]);

  // --- CLICK HANDLER ---
  function ClickHandler() {
    useMapEvents({
      async click(e) {
        const { lat, lng } = e.latlng;
        const newLat = lat.toFixed(6);
        const newLng = lng.toFixed(6);
        setPosition([lat, lng]);

        // --- Reverse Geocoding ---
        try {
          const res = await axios.get(
            `${process.env.NEXT_PUBLIC_API_BASE_URL}/reverse-geocode?lat=${newLat}&lng=${newLng}`
          );

          if (res.data.success) {
            const address = res.data.data;
            onLocationPick({
              lat: newLat,
              lng: newLng,
              streetAddress: address.street || "",
              city: address.city || "",
              state: address.state || "",
              country: address.country || "",
              zipCode: address.zipCode || "",
            });
          } else {
            alert("Could not determine address. Try another spot.");
            onLocationPick({
              lat: newLat,
              lng: newLng,
              streetAddress: "",
              city: "",
              state: "",
              country: "",
              zipCode: "",
            });
          }
        } catch (error) {
          console.error("Error during reverse geocoding:", error);
          alert("Failed to connect to geocoding service.");
          onLocationPick({
            lat: newLat,
            lng: newLng,
            streetAddress: "",
            city: "",
            state: "",
            country: "",
            zipCode: "",
          });
        }
      },
    });

    return null;
  }

  return (
    <div className="w-full h-96 rounded-xl shadow-lg overflow-hidden border border-gray-300">
      <MapContainer
        center={position}
        zoom={13}
        scrollWheelZoom={true}
        style={{ height: "100%", width: "100%" }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <ClickHandler />
        <Marker position={position} icon={icon} />
      </MapContainer>
    </div>
  );
}
