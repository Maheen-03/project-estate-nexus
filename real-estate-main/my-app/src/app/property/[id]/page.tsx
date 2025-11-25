"use client";

import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import axios from "axios";
import ChatWithSellerButton from "../../components/ChatWithSellerButton";
import RecommendedProperties from "../../components/RecommendedProperties";

// Dynamically import Map to avoid SSR issues
const Map = dynamic(() => import("../../components/Map"), { ssr: false });

interface Review {
  _id: string;
  rating: number;
  comment: string;
  title?: string;
  user: {
    name: string;
    avatar?: string;
  };
  createdAt: string;
  isHelpful: number;
}

// ImageCarousel Component (for full-space image display)
const ImageCarousel = ({ images }: { images: { url: string }[] }) => {
  const [currentIndex, setCurrentIndex] = useState(0);

  const prevSlide = () => {
    setCurrentIndex((prevIndex) =>
      prevIndex === 0 ? images.length - 1 : prevIndex - 1
    );
  };

  const nextSlide = () => {
    setCurrentIndex((prevIndex) =>
      prevIndex === images.length - 1 ? 0 : prevIndex + 1
    );
  };

  if (!images || images.length === 0) {
    return (
      <img
        src="/placeholder.jpg"
        alt="Property"
        className="w-full h-full object-cover"
      />
    );
  }

  return (
    <div className="relative w-full h-[500px] sm:h-[600px] flex items-center justify-center bg-gray-200 overflow-hidden">
      {/* Main Image */}
      <img
        src={images[currentIndex]?.url || "/placeholder.jpg"}
        alt={`Property Image ${currentIndex + 1}`}
        className="w-full h-full object-cover"
      />
      {/* Left Arrow */}
      {images.length > 1 && (
        <button
          onClick={prevSlide}
          className="absolute left-4 p-2 bg-black bg-opacity-50 text-white rounded-full focus:outline-none"
        >
          &lt;
        </button>
      )}
      {/* Right Arrow */}
      {images.length > 1 && (
        <button
          onClick={nextSlide}
          className="absolute right-4 p-2 bg-black bg-opacity-50 text-white rounded-full focus:outline-none"
        >
          &gt;
        </button>
      )}
    </div>
  );
};

export default function Page() {
  const { id } = useParams();
  const router = useRouter();
  const [property, setProperty] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Review states
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [reviewText, setReviewText] = useState("");
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewLoading, setReviewLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [averageRating, setAverageRating] = useState(0);
  const [totalReviews, setTotalReviews] = useState(0);
  const [userToken, setUserToken] = useState<string | null>(null);

  const [message, setMessage] = useState<{
    text: string;
    type: "success" | "error" | "info" | null;
  }>({ text: "", type: null });

  const showMessage = (text: string, type: "success" | "error" | "info") => {
    setMessage({ text, type });
    setTimeout(() => setMessage({ text: "", type: null }), 3000);
  };

  // Check if user is logged in
  useEffect(() => {
    const token = localStorage.getItem("token");
    setUserToken(token);
  }, []);

  // Fetch property
  useEffect(() => {
    const fetchProperty = async () => {
      if (!id) {
        setError("No property ID provided");
        setLoading(false);
        return;
      }

      try {
        const res = await fetch(`http://localhost:5000/api/properties/${id}`);
        const data = await res.json();

        if (res.ok && data.success) {
          setProperty(data.data.property);
        } else {
          setError(data.message || "Property not found");
          setProperty(null);
        }
      } catch (error) {
        console.error("Error fetching property:", error);
        setError("Failed to load property");
        setProperty(null);
      } finally {
        setLoading(false);
      }
    };

    fetchProperty();
  }, [id]);

  // Fetch reviews
  useEffect(() => {
    const fetchReviews = async () => {
      if (!id) return;

      try {
        setReviewLoading(true);
        const response = await axios.get(
          `http://localhost:5000/api/reviews/property/${id}`
        );

        if (response.data.success) {
          setReviews(response.data.data.reviews || []);
          setAverageRating(response.data.data.stats?.averageRating || 0);
          setTotalReviews(
            response.data.data.stats?.totalReviews ||
              response.data.data.reviews?.length ||
              0
          );
        }
      } catch (error: any) {
        console.error("Error fetching reviews:", error);
        if (error.response?.status !== 404) {
          console.warn("Could not load reviews for this property");
        }
      } finally {
        setReviewLoading(false);
      }
    };

    fetchReviews();
  }, [id]);

  const handleSubmit = async () => {
    if (!userToken) {
      showMessage("Please login to leave a review.", "error");
      return;
    }

    if (!reviewText.trim() || rating === 0) {
      showMessage("Please provide both a rating and a review.", "error");
      return;
    }

    if (reviewText.length < 10) {
      showMessage("Review must be at least 10 characters long.", "error");
      return;
    }

    try {
      setSubmitting(true);

      const reviewData = {
        rating,
        comment: reviewText,
        title: reviewTitle || undefined,
      };

      const response = await axios.post(
        `http://localhost:5000/api/reviews/property/${id}`,
        reviewData,
        {
          headers: {
            Authorization: `Bearer ${userToken}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (response.data.success) {
        showMessage("Review submitted successfully!", "success");

        setRating(0);
        setHoverRating(0);
        setReviewText("");
        setReviewTitle("");

        const updatedReviews = await axios.get(
          `http://localhost:5000/api/reviews/property/${id}`
        );
        if (updatedReviews.data.success) {
          setReviews(updatedReviews.data.data.reviews || []);
          setAverageRating(updatedReviews.data.data.stats?.averageRating || 0);
          setTotalReviews(
            updatedReviews.data.data.stats?.totalReviews ||
              updatedReviews.data.data.reviews?.length ||
              0
          );
        }
      }
    } catch (error: any) {
      console.error("Error submitting review:", error);

      if (error.response?.status === 400) {
        showMessage(
          error.response.data.message ||
            "You have already reviewed this property or cannot review your own property.",
          "error"
        );
      } else if (error.response?.status === 401) {
        showMessage("Please login to leave a review.", "error");
      } else {
        showMessage("Failed to submit review. Please try again.", "error");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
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
          <p className="text-xl text-gray-700">
            {error || "Property not found."}
          </p>
          <button
            onClick={() => router.push("/")}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Back Home
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 p-6 sm:p-10">
      <div className="max-w-6xl mx-auto bg-white rounded-xl shadow-2xl overflow-hidden">
        {/* === SECTION 1: IMAGE CAROUSEL (Hero Block) === */}
        <ImageCarousel images={property.images} />

        <div className="p-6 sm:p-8">
          {/* === SECTION 2: TITLE, PRICE & CORE DETAILS === */}
          <div className="pb-4 border-b border-gray-200 mb-8">
            <div className="sm:flex sm:justify-between sm:items-baseline">
              <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900">
                {property.title}
              </h1>
              <p className="mt-2 sm:mt-0 text-3xl font-bold text-blue-600">
                {property.currency || "$"} {property.price?.toLocaleString()}
              </p>
            </div>
            <p className="mt-1 text-lg text-gray-600">
              {property.address?.city}, {property.address?.state}
            </p>
            <div className="mt-4 flex flex-wrap gap-4 text-sm font-medium text-gray-700">
              <span>{property.features?.bedrooms || 0} Beds</span>
              <span>{property.features?.bathrooms || 0} Baths</span>
              <span>
                {property.features?.sqft || property.features?.area || 0} sqft
              </span>
              <span>{property.type}</span>
            </div>

            {/* CHAT WITH SELLER BUTTON - MOVED TO NEW PROMINENT LOCATION */}
            <div className="mt-6">
              <ChatWithSellerButton property={property} />
            </div>
          </div>

          {/* === SECTION 3: DESCRIPTION === */}
          <div className="mt-8">
            <h2 className="text-3xl font-extrabold text-gray-800 border-b-2 border-indigo-500 pb-2">
              Description
            </h2>
            <p className="text-gray-700 mt-4">{property.description}</p>
          </div>

          <hr className="my-10 border-gray-100" />

          {/* === SECTION 4: LOCATION MAP === */}
          {property.location?.coordinates && (
            <div className="mt-8">
              <h2 className="text-3xl font-extrabold text-gray-800 border-b-2 border-indigo-500 pb-2">
                Location
              </h2>
              <div className="w-full rounded-lg shadow-lg overflow-hidden h-96 mt-4">
                <Map
                  lat={property.location.coordinates[1]}
                  lng={property.location.coordinates[0]}
                />
              </div>
            </div>
          )}

          <hr className="my-10 border-gray-100" />

          {/* === SECTION 5: REVIEWS CARD === */}
          <div className="mt-8 p-6 bg-gray-50 rounded-xl border border-gray-200 shadow-lg">
            <div className="mb-8">
              <h2 className="text-3xl font-extrabold text-gray-800 border-b-2 border-indigo-500 pb-2">
                Reviews ({totalReviews})
              </h2>

              {/* Reviews Summary */}
              {totalReviews > 0 && (
                <div className="flex items-center gap-4 mt-6 mb-6">
                  <div className="flex items-center">
                    <span className="text-3xl font-bold text-gray-900">
                      {averageRating.toFixed(1)}
                    </span>
                    <div className="ml-2 flex text-yellow-400 text-xl">
                      {[...Array(5)].map((_, i) => (
                        <span
                          key={i}
                          className={
                            i < Math.round(averageRating)
                              ? "text-yellow-400"
                              : "text-gray-300"
                          }
                        >
                          ★
                        </span>
                      ))}
                    </div>
                  </div>
                  <span className="text-gray-600">
                    ({totalReviews} ratings)
                  </span>
                </div>
              )}
            </div>

            {/* Add Review Form */}
            {userToken ? (
              <div className="p-6 bg-white rounded-lg border border-gray-200 mb-8 shadow-sm">
                <h3 className="text-xl font-bold text-gray-900 mb-4">
                  Leave a Review
                </h3>
                <input
                  type="text"
                  className="w-full p-3 text-sm border border-gray-300 rounded-lg mb-4 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Review title (optional)"
                  value={reviewTitle}
                  onChange={(e) => setReviewTitle(e.target.value)}
                  maxLength={100}
                />
                <div className="flex items-center gap-2 mb-4">
                  <span className="text-sm font-medium text-gray-700">
                    Rating:
                  </span>
                  <div className="flex gap-1 text-2xl cursor-pointer">
                    {[...Array(5)].map((_, i) => {
                      const starValue = i + 1;
                      return (
                        <span
                          key={i}
                          onClick={() => setRating(starValue)}
                          onMouseEnter={() => setHoverRating(starValue)}
                          onMouseLeave={() => setHoverRating(0)}
                          className={
                            starValue <= (hoverRating || rating)
                              ? "text-yellow-400"
                              : "text-gray-300"
                          }
                        >
                          ★
                        </span>
                      );
                    })}
                  </div>
                  <span className="text-sm text-gray-500 ml-2">
                    {rating > 0 && `${rating}/5 stars`}
                  </span>
                </div>
                <textarea
                  className="w-full p-3 text-sm border border-gray-300 rounded-lg mb-4 focus:outline-none focus:ring-2 focus:ring-blue-500 min-h-[100px]"
                  placeholder="Write your detailed review (minimum 10 characters)..."
                  value={reviewText}
                  onChange={(e) => setReviewText(e.target.value)}
                  maxLength={1000}
                />
                <div className="flex justify-between items-center">
                  <span className="text-xs text-gray-500">
                    {reviewText.length}/1000 characters
                  </span>
                  <button
                    className="bg-blue-600 text-white font-semibold py-3 px-6 rounded-lg hover:bg-blue-700 transition disabled:opacity-50"
                    onClick={handleSubmit}
                    disabled={submitting || !reviewText.trim() || rating === 0}
                  >
                    {submitting ? "Submitting..." : "Submit Review"}
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-8">
                <p className="text-blue-800 text-center">
                  Please{" "}
                  <a href="/login" className="underline font-semibold">
                    login
                  </a>{" "}
                  to leave a review.
                </p>
              </div>
            )}

            {/* Reviews List */}
            <div className="space-y-6">
              {reviews.length > 0 ? (
                reviews.map((review) => (
                  <div
                    key={review._id}
                    className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center text-white font-semibold">
                          {review.user.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <h4 className="font-semibold text-gray-900">
                            {review.user.name}
                          </h4>
                          <div className="flex items-center gap-2">
                            <div className="flex text-yellow-400 text-sm">
                              {[...Array(5)].map((_, i) => (
                                <span
                                  key={i}
                                  className={
                                    i < review.rating
                                      ? "text-yellow-400"
                                      : "text-gray-300"
                                  }
                                >
                                  ★
                                </span>
                              ))}
                            </div>
                            <span className="text-xs text-gray-500">
                              {formatDate(review.createdAt)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                    {review.title && (
                      <h5 className="font-medium text-gray-900 mb-2">
                        {review.title}
                      </h5>
                    )}
                    <p className="text-gray-700">{review.comment}</p>
                  </div>
                ))
              ) : (
                <div className="text-center py-8">
                  <p className="text-gray-500">
                    No reviews yet. Be the first to review this property!
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* === SECTION 6: RECOMMENDATIONS === */}
          {property && (
            <div className="mt-10 pt-4 border-t border-gray-200">
              <h2 className="text-3xl font-extrabold text-gray-800 border-b-2 border-indigo-500 pb-2">
                Recommended Properties
              </h2>
              <RecommendedProperties propertyId={property._id} limit={6} />
            </div>
          )}
        </div>
      </div>

      {/* Toast Message */}
      {message.text && (
        <div
          className={`fixed bottom-4 left-1/2 -translate-x-1/2 px-6 py-3 rounded-full text-white shadow-lg z-50 transition
          ${
            message.type === "success"
              ? "bg-green-500"
              : message.type === "error"
              ? "bg-red-500"
              : "bg-blue-500"
          }`}
        >
          {message.text}
        </div>
      )}
    </div>
  );
}
