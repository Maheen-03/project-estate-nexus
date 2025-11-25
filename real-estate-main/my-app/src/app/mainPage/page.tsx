"use client";

import React from "react";
import Link from "next/link";

const dashboardFeatures = [
  {
    title: "Buy: Search Listings",
    description: "Explore properties available for purchase.",
    icon: "🔍",
    href: "/propertyListing",
    color: "bg-blue-600",
  },
  {
    title: "Sell: Manage Listings & Chats",
    description:
      "Manage all your listings and view seller-buyer communication chats.",
    icon: "💬",
    href: "/dashboard",
    color: "bg-orange-600",
  },
  {
    title: "Sentiment & Recommendations",
    description:
      "Sentiment analysis dashboard to see which properties are 'Recommended'.",
    icon: "💡",
    href: "http://localhost:8501",
    color: "bg-teal-600",
  },
  {
    title: "Price Prediction Tool",
    description: "Estimate property values using our ML data model.",
    icon: "📈",
    href: "http://localhost:8502/",
    color: "bg-purple-600",
  },
];

function page() {
  // Placeholder function for button clicks (no actual navigation yet)
  const handleAction = (title) => {
    console.log(`Placeholder: Clicked on ${title}`);
  };

  return (
    <div
      className="flex min-h-screen justify-center p-4 sm:p-6 lg:p-8 
      bg-gradient-to-br from-gray-950 via-gray-900 to-black"
    >
      <div className="w-full max-w-4xl pt-8 pb-12">
        <header className="flex justify-between items-center mb-10 p-4 rounded-xl bg-gray-900/50 shadow-lg">
          <h1 className="text-3xl font-extrabold text-white">
            Welcome to Estate Nexus
          </h1>
        </header>

        {/* Welcome Message */}
        <div className="mb-8 p-6 rounded-2xl bg-gray-800/70 text-white shadow-xl">
          <p className="text-gray-400">
            Select a feature below to browse properties, manage your listings,
            analyze property sentiments or predict prices.
          </p>
        </div>

        {/* Main Navigation Grid - Adjusted for 4 features */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {dashboardFeatures.map((feature) => (
            <div
              key={feature.title}
              className="group flex flex-col p-6 min-h-56 rounded-2xl bg-gray-200 shadow-2xl transition duration-300 transform hover:scale-[1.03] hover:shadow-blue-500/50"
            >
              <div
                className={`p-4 rounded-full w-fit mb-4 text-3xl transition duration-300 group-hover:bg-opacity-90 ${feature.color}`}
              >
                {feature.icon}
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2 text-left">
                {feature.title}
              </h3>
              <p className="text-sm text-gray-600 text-left">
                {feature.description}
              </p>
              <Link
                href={feature.href}
                className="mt-auto text-blue-600 font-semibold text-left text-sm pt-2 group-hover:text-blue-800"
              >
                Go to tool &rarr;
              </Link>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default page;
