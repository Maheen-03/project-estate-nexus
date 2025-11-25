
"use client";

import React, { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Fix Leaflet marker icons
// @ts-ignore
delete L.Icon.Default.prototype._getIconUrl;

L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png",
});

interface MapProps {
  lat: number;
  lng: number;
}

export default function Map({ lat, lng }: MapProps) {
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);

  useEffect(() => {
    if (!lat || !lng) return;

    if (!mapRef.current) {
      // Initialize once
      const map = L.map("map-container").setView([lat, lng], 13);
      mapRef.current = map;

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map);

      markerRef.current = L.marker([lat, lng]).addTo(map);
    } else {
      // Recenter and move marker
      mapRef.current.setView([lat, lng], 13);
      if (markerRef.current) {
        markerRef.current.setLatLng([lat, lng]);
      }
    }
  }, [lat, lng]);

  return <div id="map-container" className="h-64 rounded-lg" />;
}





























// "use client";

// import React, { useEffect, useRef } from "react";
// // Correct import: 'leaflet', not 'map'
// import L from "leaflet";
// import "leaflet/dist/leaflet.css";

// // This is a fix for the default icon issue with Webpack
// // @ts-ignore
// delete L.Icon.Default.prototype._getIconUrl;

// L.Icon.Default.mergeOptions({
//   iconRetinaUrl:
//     "https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png",
//   iconUrl: "https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png",
//   shadowUrl: "https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png",
// });

// interface MapProps {
//   lat: number;
//   lng: number;
// }

// export default function Map({ lat, lng }: MapProps) {
//   // Corrected line: Explicitly define the type for mapRef
//   const mapRef = useRef<L.Map | null>(null);

//   useEffect(() => {
//     // Check if the map has already been initialized
//     if (mapRef.current) {
//       // Re-center the existing map
//       const map = mapRef.current as any;
//       map.setView([lat, lng], 13);

//       // Update the marker position
//       map.eachLayer((layer: any) => {
//         if (layer instanceof L.Marker) {
//           layer.setLatLng([lat, lng]);
//         }
//       });
//       return;
//     }

//     // Initialize the map
//     const map = L.map("map-container").setView([lat, lng], 13);
//     mapRef.current = map;

//     L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
//       attribution:
//         '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
//     }).addTo(map);

//     L.marker([lat, lng]).addTo(map);
//   }, [lat, lng]);

//   return <div id="map-container" className="h-64 rounded-lg" />;
// }
