'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

interface Property {
  _id: string;
  title: string;
  price: number;
  currency: string;
  type: string;
  address: {
    city: string;
    state: string;
  };
  features: {
    bedrooms: number;
    bathrooms: number;
    sqft: number;
  };
  images: Array<{ url: string }>;
  similarityScore?: number;
  matchReasons?: string[];
}

interface RecommendedPropertiesProps {
  propertyId: string;
  limit?: number;
}

const RecommendedProperties: React.FC<RecommendedPropertiesProps> = ({ 
  propertyId, 
  limit = 6 
}) => {
  const router = useRouter();
  const [recommendations, setRecommendations] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRecommendations = async () => {
      try {
        const response = await fetch(
          `http://localhost:5000/api/recommendations/properties/${propertyId}?limit=${limit}`
        );
        const data = await response.json();

        if (data.success) {
          setRecommendations(data.data.recommendations);
        }
      } catch (error) {
        console.error('Error fetching recommendations:', error);
      } finally {
        setLoading(false);
      }
    };

    if (propertyId) {
      fetchRecommendations();
    }
  }, [propertyId, limit]);

  if (loading) {
    return (
      <div className="py-8">
        <p className="text-center text-gray-500">Loading recommendations...</p>
      </div>
    );
  }

  if (recommendations.length === 0) {
    return null;
  }

  return (
    <div className="mt-12">
      <h2 className="text-2xl font-bold text-gray-900 mb-6">
        Similar Properties You Might Like
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {recommendations.map((property) => (
          <div
            key={property._id}
            onClick={() => router.push(`/property/${property._id}`)}
            className="bg-white rounded-lg shadow-md overflow-hidden cursor-pointer hover:shadow-xl transition-shadow"
          >
            {/* Property Image */}
            <div className="relative h-48 w-full">
              <img
                src={property.images?.[0]?.url || '/placeholder.jpg'}
                alt={property.title}
                className="w-full h-full object-cover"
              />
              
              {/* Similarity Badge */}
              {property.similarityScore && property.similarityScore > 70 && (
                <div className="absolute top-2 right-2 bg-green-500 text-white text-xs font-bold px-2 py-1 rounded">
                  {property.similarityScore}% Match
                </div>
              )}
            </div>

            {/* Property Details */}
            <div className="p-4">
              <h3 className="font-semibold text-lg text-gray-900 mb-2 truncate">
                {property.title}
              </h3>

              <p className="text-xl font-bold text-blue-600 mb-2">
                {property.currency} {property.price?.toLocaleString()}
              </p>

              <p className="text-sm text-gray-600 mb-3">
                {property.address?.city}, {property.address?.state}
              </p>

              <div className="flex gap-4 text-sm text-gray-700 mb-3">
                <span>{property.features?.bedrooms || 0} Beds</span>
                <span>{property.features?.bathrooms || 0} Baths</span>
                <span>{property.features?.sqft || 0} sqft</span>
              </div>

              {/* Match Reasons */}
              {property.matchReasons && property.matchReasons.length > 0 && (
                <div className="border-t pt-3">
                  <p className="text-xs text-gray-500 font-semibold mb-1">
                    Why we recommend this:
                  </p>
                  <ul className="text-xs text-gray-600 space-y-1">
                    {property.matchReasons.slice(0, 2).map((reason, index) => (
                      <li key={index} className="flex items-start">
                        <span className="text-green-500 mr-1">✓</span>
                        {reason}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default RecommendedProperties;






