// src/app/property/[id]/page.tsx
"use client";

import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import dynamic from "next/dynamic";

// Dynamically import Map to avoid SSR issues
const Map = dynamic(() => import("@/app/components/Map"), { ssr: false });

interface ServerReview {
  _id?: string;
  rating: number;
  comment?: string;
  title?: string;
  user?: {
    name?: string;
    avatar?: string;
  };
  createdAt?: string;
}

export default function Page() {
  const { id } = useParams();
  const router = useRouter();

  // Safe API base (adjust with your env if needed)
  const API =
    (process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "") || "").trim() ||
    "http://localhost:5000/api";

  const [property, setProperty] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Reviews
  const [reviews, setReviews] = useState<ServerReview[]>([]);
  const [reviewLoading, setReviewLoading] = useState<boolean>(false);

  // review form state
  const [rating, setRating] = useState<number>(0);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [reviewText, setReviewText] = useState<string>("");
  const [reviewTitle, setReviewTitle] = useState<string>("");
  const [submitting, setSubmitting] = useState<boolean>(false);

  const [message, setMessage] = useState<{ text: string; type: "success" | "error" | "info" | null }>({ text: "", type: null });
  const [userToken, setUserToken] = useState<string | null>(null);

  const showMessage = (text: string, type: "success" | "error" | "info") => {
    setMessage({ text, type });
    setTimeout(() => setMessage({ text: "", type: null }), 3500);
  };

  useEffect(() => {
    setUserToken(typeof window !== "undefined" ? localStorage.getItem("token") : null);
  }, []);

  // Fetch property
  useEffect(() => {
    if (!id) {
      setLoading(false);
      setError("Missing property id in route.");
      return;
    }

    const fetchProperty = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`${API}/properties/${id}`);
        const data = await res.json();
        if (res.ok && data.success) {
          setProperty(data.data?.property ?? data.data?.property ?? data.property ?? null);
        } else {
          console.error("Fetch property failed:", data);
          setProperty(null);
          setError(data?.message || "Property not found");
        }
      } catch (err: any) {
        console.error("Error fetching property:", err);
        setProperty(null);
        setError(err?.message || "Failed to fetch property");
      } finally {
        setLoading(false);
      }
    };

    fetchProperty();
  }, [API, id]);

  // Fetch reviews (persisted) from backend
  const fetchReviews = async () => {
    if (!id) return;
    setReviewLoading(true);
    try {
      const res = await fetch(`${API}/reviews/property/${id}`);
      const data = await res.json();
      if (res.ok && data.success) {
        // adapt to your backend response shape
        setReviews(data.data?.reviews ?? data.reviews ?? []);
      } else {
        console.warn("No reviews or failed to load reviews", data);
        setReviews([]);
      }
    } catch (err) {
      console.error("Failed to fetch reviews:", err);
      setReviews([]);
    } finally {
      setReviewLoading(false);
    }
  };

  useEffect(() => {
    if (id) fetchReviews();
  }, [id]);

  // Submit review -> persist to backend
  const handleSubmit = async () => {
    if (!userToken) {
      showMessage("Please login to leave a review.", "error");
      return;
    }
    if (!reviewText.trim() || rating === 0) {
      showMessage("Please provide both a rating and a review.", "error");
      return;
    }
    if (reviewText.trim().length < 10) {
      showMessage("Review must be at least 10 characters long.", "error");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        rating,
        comment: reviewText.trim(),
        title: reviewTitle?.trim() || undefined,
      };

      const res = await fetch(`${API}/reviews/property/${id}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${userToken}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        showMessage("Review submitted successfully!", "success");

        // Backend should ideally return the created review — append it to the list
        const createdReview: ServerReview =
          data.data?.review ?? data.data ?? data.review ?? {
            rating: payload.rating,
            comment: payload.comment,
            title: payload.title,
            createdAt: new Date().toISOString(),
          };

        // Prepend so newest appear first
        setReviews((prev) => [createdReview, ...prev]);

        // clear form
        setRating(0);
        setHoverRating(0);
        setReviewText("");
        setReviewTitle("");

        // Optionally re-fetch to ensure stats/consistency
        // await fetchReviews();
      } else {
        console.error("Submit failed:", data);
        showMessage(data?.message || "Failed to submit review", "error");
      }
    } catch (err: any) {
      console.error("Submit review error:", err);
      showMessage(err?.message || "Failed to submit review. Try again.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const formatDate = (iso?: string) => {
    if (!iso) return "";
    try {
      return new Date(iso).toLocaleDateString();
    } catch {
      return iso;
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <p className="text-xl text-gray-700">Loading property...</p>
      </div>
    );
  }

  if (error || !property) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="text-center">
          <p className="text-xl text-gray-700">{error ?? "Property not found."}</p>
          <button
            onClick={() => router.push("/")}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded"
          >
            Back Home
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6 sm:p-10">
      <div className="max-w-6xl mx-auto bg-white rounded-xl shadow-2xl overflow-hidden">
        {/* Image */}
        <div className="relative h-64 sm:h-96 w-full">
          <img
            src={property.images?.[0]?.url || property.primaryImage?.url || "/placeholder.jpg"}
            alt={property.title}
            className="w-full h-full object-cover"
          />
        </div>

        <div className="p-6 sm:p-8">
          {/* Title + Price */}
          <div className="sm:flex sm:justify-between sm:items-baseline">
            <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900">{property.title}</h1>
            <p className="mt-2 sm:mt-0 text-3xl font-bold text-blue-600">
              {property.currency ?? "$"}{property.price?.toLocaleString?.() ?? property.price}
            </p>
          </div>

          <p className="mt-1 text-lg text-gray-600">{property.address?.city}, {property.address?.state}</p>

          {/* Features */}
          <div className="mt-6 flex flex-wrap gap-4 text-sm font-medium text-gray-700">
            <span>{property.features?.bedrooms ?? "-"} Beds</span>
            <span>{property.features?.bathrooms ?? "-"} Baths</span>
            <span>{property.features?.area ?? property.features?.sqft ?? "-"} sqft</span>
            <span>{property.type ?? "-"}</span>
          </div>

          {/* Description */}
          <div className="mt-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Description</h2>
            <p className="text-gray-700">{property.description}</p>
          </div>

          {/* Map */}
          {property.location?.coordinates && (
            <div className="mt-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">Location</h2>
              <div className="w-full rounded-lg shadow-lg overflow-hidden h-96">
                <Map
                  lat={property.location.coordinates[1]}
                  lng={property.location.coordinates[0]}
                />
              </div>
            </div>
          )}

          {/* Reviews */}
          <div className="mt-8 p-6 bg-gray-50 rounded-lg border border-gray-200">
            <h3 className="text-xl font-bold text-gray-900 mb-4">Leave a Review</h3>

            {/* Title input */}
            <input
              type="text"
              placeholder="Review title (optional)"
              value={reviewTitle}
              onChange={(e) => setReviewTitle(e.target.value)}
              className="w-full border p-2 rounded mb-3"
              maxLength={100}
            />

            {/* Stars */}
            <div className="flex gap-1 text-2xl mb-3 cursor-pointer items-center">
              {[...Array(5)].map((_, i) => {
                const starValue = i + 1;
                return (
                  <span
                    key={i}
                    onClick={() => setRating(starValue)}
                    onMouseEnter={() => setHoverRating(starValue)}
                    onMouseLeave={() => setHoverRating(0)}
                    className={starValue <= (hoverRating || rating) ? "text-yellow-400" : "text-gray-300"}
                    aria-hidden
                  >
                    ★
                  </span>
                );
              })}
              <div className="ml-3 text-sm text-gray-600">{rating > 0 ? `${rating}/5` : "Select rating"}</div>
            </div>

            {/* Textarea */}
            <textarea
              className="w-full p-3 text-sm border rounded-lg mb-4 min-h-[120px]"
              placeholder="Write your review (min 10 chars)..."
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
              maxLength={1000}
            />

            {/* Submit */}
            <div className="flex justify-between items-center">
              <div className="text-sm text-gray-500">{reviewText.length}/1000</div>
              <button
                onClick={handleSubmit}
                className="bg-blue-600 text-white px-4 py-2 rounded disabled:opacity-50"
                disabled={submitting}
              >
                {submitting ? "Submitting..." : "Submit Review"}
              </button>
            </div>
          </div>

          {/* Reviews list */}
          <div className="mt-6 space-y-4">
            <h4 className="text-xl font-semibold text-gray-800">Reviews ({reviews.length})</h4>

            {reviewLoading ? (
              <p>Loading reviews...</p>
            ) : reviews.length === 0 ? (
              <p className="text-gray-500">No reviews yet. Be the first to review this property!</p>
            ) : (
              reviews.map((r: ServerReview, idx) => (
                <div key={r._id ?? idx} className="border rounded p-4 bg-white">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center font-semibold">
                        {r.user?.name?.charAt(0)?.toUpperCase() ?? "U"}
                      </div>
                      <div>
                        <div className="font-semibold">{r.user?.name ?? "Anonymous"}</div>
                        <div className="text-xs text-gray-500">{formatDate(r.createdAt)}</div>
                      </div>
                    </div>
                    <div className="text-yellow-400">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <span key={i} className={i < (r.rating ?? 0) ? "text-yellow-400" : "text-gray-300"}>★</span>
                      ))}
                    </div>
                  </div>
                  {r.title && <div className="font-medium mb-1">{r.title}</div>}
                  <div className="text-gray-700">{r.comment}</div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Toast Message */}
      {message.text && (
        <div
          className={`fixed bottom-4 left-1/2 -translate-x-1/2 px-6 py-3 rounded shadow-lg z-50 text-white ${
            message.type === "success" ? "bg-green-500" : message.type === "error" ? "bg-red-500" : "bg-blue-500"
          }`}
        >
          {message.text}
        </div>
      )}
    </div>
  );
}
