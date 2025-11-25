"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSocket } from "../contexts/SocketContext";
import Navbar from "../components/Navbar"; // Correct path to Navbar
import Link from "next/link"; // Ensure Link is imported if used in Navbar or other components

interface Conversation {
  _id: string;
  // Note: property is defined as potentially having null values from the server
  property: {
    title: string;
    images: Array<{ url: string }>;
    price: number;
  } | null; // Allowing null is key for the filter logic
  otherParticipant: {
    _id: string;
    name: string;
    avatar?: { url: string };
  };
  lastMessage?: {
    text: string;
    timestamp: string;
  };
  unreadCount: number;
}

export default function ChatListPage() {
  const router = useRouter();
  const { socket, onlineUsers } = useSocket();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);

  // Load conversations
  useEffect(() => {
    loadConversations();
    loadUnreadCount();
  }, []);

  // Listen for new messages (logic remains the same)
  useEffect(() => {
    if (!socket) return;

    socket.on("message:new", ({ conversation, message }: any) => {
      // Update conversation list with new message
      setConversations((prev) => {
        const updated = prev.map((conv) => {
          // Note: conv.property check is needed inside this map too
          if (conv._id === conversation.id && conv.property) {
            return {
              ...conv,
              lastMessage: conversation.lastMessage,
              unreadCount: conv.unreadCount + 1,
            };
          }
          return conv;
        });
        // Sort by latest message
        return updated.sort(
          (a, b) =>
            new Date(b.lastMessage?.timestamp || 0).getTime() -
            new Date(a.lastMessage?.timestamp || 0).getTime()
        );
      });

      setUnreadCount((prev) => prev + 1);
    });

    socket.on("notification:new", ({ type, conversation }: any) => {
      if (type === "new_conversation") {
        loadConversations();
      }
    });

    return () => {
      socket.off("message:new");
      socket.off("notification:new");
    };
  }, [socket]);

  const loadConversations = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        "http://localhost:5000/api/chat/conversations",
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      // CRITICAL FIX: Check for authentication failure/expiration
      if (
        !response.ok &&
        (response.status === 401 || response.status === 403)
      ) {
        console.error("Authentication Failed (401/403). Redirecting to login.");
        setLoading(false);
        router.push("/login");
        return;
      }

      const data = await response.json();
      if (data.success) {
        // FIX 1: Filter out conversations where the linked property is explicitly null
        // This stops the crash when property is deleted but the conversation record remains.
        setConversations(
          data.data.conversations.filter((conv: Conversation) => conv.property)
        );
      }
      setLoading(false);
    } catch (error) {
      console.error("Error loading conversations:", error);
      setLoading(false);
    }
  };

  const loadUnreadCount = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        "http://localhost:5000/api/chat/unread-count",
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();
      if (data.success) {
        setUnreadCount(data.data.unreadCount);
      }
    } catch (error) {
      console.error("Error loading unread count:", error);
    }
  };

  const formatLastMessageTime = (timestamp?: string) => {
    if (!timestamp) return "";

    const date = new Date(timestamp);
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (diffInSeconds < 60) return "Just now";
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400)
      return `${Math.floor(diffInSeconds / 3600)}h ago`;
    return date.toLocaleDateString();
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <div className="text-xl">Loading chats...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-4xl mx-auto p-6">
        <div className="bg-white rounded-lg shadow">
          {/* Header */}
          <div className="border-b px-6 py-4">
            <h1 className="text-2xl font-bold">Messages</h1>
            {unreadCount > 0 && (
              <p className="text-sm text-gray-600 mt-1">
                {unreadCount} unread{" "}
                {unreadCount === 1 ? "message" : "messages"}
              </p>
            )}
          </div>

          {/* Conversation List */}
          <div className="divide-y">
            {conversations.length === 0 ? (
              <div className="px-6 py-12 text-center text-gray-500">
                <p>No conversations yet</p>
                <p className="text-sm mt-2">
                  Start chatting by clicking &quot;Chat with Seller&quot; on any
                  property
                </p>
              </div>
            ) : (
              conversations.map((conv) => {
                const isOnline = onlineUsers.includes(
                  conv.otherParticipant?._id
                );

                return (
                  <div
                    key={conv._id}
                    onClick={() => router.push(`/chat/${conv._id}`)}
                    className={`px-6 py-4 hover:bg-gray-50 cursor-pointer transition ${
                      conv.unreadCount > 0 ? "bg-blue-50" : ""
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      {/* Property Image */}
                      <img
                        // FIX 2: Safe Navigation for image access
                        src={
                          conv.property?.images?.[0]?.url || "/placeholder.jpg"
                        }
                        alt={conv.property?.title || "Deleted Property"}
                        className="w-16 h-16 rounded object-cover"
                      />

                      {/* Conversation Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          {/* FIX 3: Safe Navigation for title access */}
                          <h3 className="font-semibold truncate">
                            {conv.property?.title || "Deleted Property"}
                          </h3>
                          {isOnline && (
                            <span
                              className="w-2 h-2 bg-green-500 rounded-full"
                              title="Online"
                            />
                          )}
                        </div>

                        <p className="text-sm text-gray-600 truncate mt-1">
                          {conv.otherParticipant?.name}
                        </p>

                        <p
                          className={`text-sm truncate mt-1 ${
                            conv.unreadCount > 0
                              ? "font-semibold text-gray-900"
                              : "text-gray-500"
                          }`}
                        >
                          {conv.lastMessage?.text || "No messages yet"}
                        </p>
                      </div>

                      {/* Metadata */}
                      <div className="text-right">
                        <p className="text-xs text-gray-500">
                          {formatLastMessageTime(conv.lastMessage?.timestamp)}
                        </p>
                        {conv.unreadCount > 0 && (
                          <span className="inline-block bg-blue-600 text-white text-xs font-semibold px-2 py-1 rounded-full mt-2">
                            {conv.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
