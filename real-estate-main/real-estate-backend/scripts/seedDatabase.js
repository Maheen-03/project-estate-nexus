// scripts/seedDatabase.js - Seed database with sample data
const dotenv = require('dotenv');
dotenv.config();

const User = require('../src/models/User');
const Property = require('../src/models/Property');
const Review = require('../src/models/Review');
const connectDatabase = require('../src/config/database');

// Sample users
const users = [
  {
    name: 'John Agent',
    email: 'agent@example.com',
    password: 'password123',
    role: 'agent',
    phone: '+1-555-0101'
  },
  {
    name: 'Jane Admin',
    email: 'admin@example.com',
    password: 'password123',
    role: 'admin',
    phone: '+1-555-0102'
  },
  {
    name: 'Bob User',
    email: 'user@example.com',
    password: 'password123',
    role: 'user',
    phone: '+1-555-0103'
  }
];

// Sample properties
const properties = [
  {
    title: 'Luxury Villa with Ocean View',
    description: 'A stunning modern villa with panoramic ocean views. This property features an open-concept living space, state-of-the-art kitchen, and a private infinity pool overlooking the Pacific Ocean.',
    price: 1200000,
    type: 'Villa',
    status: 'available',
    address: {
      street: '123 Coastal Drive',
      city: 'Malibu',
      state: 'CA',
      zipCode: '90265',
      country: 'United States'
    },
    location: {
      type: 'Point',
      coordinates: [-118.7798, 34.0259]
    },
    features: {
      bedrooms: 5,
      bathrooms: 4,
      sqft: 3500,
      yearBuilt: 2020,
      parkingSpaces: 3
    },
    amenities: ['Ocean View', 'Infinity Pool', 'Gated Community', 'Smart Home', 'Private Beach'],
    images: [{
      url: 'https://images.unsplash.com/photo-1560518883-ce0926715f36',
      publicId: 'sample-villa-1',
      isPrimary: true
    }],
    isFeatured: true
  },
  {
    title: 'Downtown Loft with City Views',
    description: 'Chic loft-style apartment in the heart of the city. Industrial design with exposed brick, high ceilings, and large windows offering incredible cityscapes.',
    price: 750000,
    type: 'Apartment',
    status: 'available',
    address: {
      street: '456 Urban Ave',
      city: 'New York',
      state: 'NY',
      zipCode: '10001',
      country: 'United States'
    },
    location: {
      type: 'Point',
      coordinates: [-74.006, 40.7128]
    },
    features: {
      bedrooms: 3,
      bathrooms: 2,
      sqft: 1800,
      yearBuilt: 2018,
      parkingSpaces: 1
    },
    amenities: ['City View', 'Rooftop Access', 'Gym', 'Concierge', 'Pet-friendly'],
    images: [{
      url: 'https://images.unsplash.com/photo-1570129477492-45e88414995b',
      publicId: 'sample-loft-1',
      isPrimary: true
    }]
  }
];

const seedDatabase = async () => {
  try {
    console.log('🌱 Seeding database...');

    // Connect to database
    await connectDatabase();

    // Clear existing data
    await User.deleteMany({});
    await Property.deleteMany({});
    await Review.deleteMany({});
    console.log('🗑️  Cleared existing data');

    // Create users
    const createdUsers = await User.create(users);
    console.log(`👥 Created ${createdUsers.length} users`);

    // Add agent to properties
    const agent = createdUsers.find(user => user.role === 'agent');
    const propertiesWithAgent = properties.map(prop => ({
      ...prop,
      agent: agent._id
    }));

    // Create properties
    const createdProperties = await Property.create(propertiesWithAgent);
    console.log(`🏠 Created ${createdProperties.length} properties`);

    // Create sample reviews
    const user = createdUsers.find(user => user.role === 'user');
    const reviews = [
      {
        rating: 5,
        title: 'Amazing property!',
        comment: 'This villa exceeded all my expectations. The ocean view is breathtaking and the amenities are top-notch.',
        property: createdProperties[0]._id,
        user: user._id
      },
      {
        rating: 4,
        title: 'Great location',
        comment: 'Perfect location in downtown. The loft has character and the city views are fantastic.',
        property: createdProperties[1]._id,
        user: user._id
      }
    ];

    await Review.create(reviews);
    console.log(`⭐ Created ${reviews.length} reviews`);

    console.log('✅ Database seeded successfully!');
    console.log('\n📧 Sample login credentials:');
    console.log('Agent: agent@example.com / password123');
    console.log('Admin: admin@example.com / password123');
    console.log('User: user@example.com / password123');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding database:', error);
    process.exit(1);
  }
};

seedDatabase();
