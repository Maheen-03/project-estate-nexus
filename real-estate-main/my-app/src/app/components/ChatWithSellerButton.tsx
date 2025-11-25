'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';

interface Property {
  _id: string;
  title: string;
  agent: {
    _id: string;
    name: string;
  };
}

interface ChatWithSellerButtonProps {
  property: Property;
}

const ChatWithSellerButton: React.FC<ChatWithSellerButtonProps> = ({ property }) => {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleStartChat = async () => {
    try {
      setLoading(true);
      
      // Get token
      const token = localStorage.getItem('token');
      
      if (!token) {
        alert('Please login to chat with seller');
        router.push('/login');
        return;
      }

      // Create or get existing conversation
      const response = await fetch('http://localhost:5000/api/chat/conversations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          propertyId: property._id
        })
      });

      const data = await response.json();

      if (data.success) {
        // Redirect to chat page with conversation ID
        router.push(`/chat/${data.data.conversation._id}`);
      } else {
        alert(data.message);
      }
    } catch (error) {
      console.error('Error starting chat:', error);
      alert('Failed to start chat. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleStartChat}
      disabled={loading}
      className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center gap-2 transition"
    >
      <svg 
        className="w-5 h-5" 
        fill="currentColor" 
        viewBox="0 0 20 20"
      >
        <path d="M2 5a2 2 0 012-2h7a2 2 0 012 2v4a2 2 0 01-2 2H9l-3 3v-3H4a2 2 0 01-2-2V5z"></path>
        <path d="M15 7v2a4 4 0 01-4 4H9.828l-1.766 1.767c.28.149.599.233.938.233h2l3 3v-3h2a2 2 0 002-2V9a2 2 0 00-2-2h-1z"></path>
      </svg>
      {loading ? 'Loading...' : 'Chat with Seller'}
    </button>
  );
};

export default ChatWithSellerButton;