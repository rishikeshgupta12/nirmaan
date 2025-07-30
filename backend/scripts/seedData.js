const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const User = require('../models/User');
const Project = require('../models/Project');
const Bid = require('../models/Bid');

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

const seedUsers = [
  // Homeowners
  {
    firstName: 'Rajesh',
    lastName: 'Kumar',
    email: 'rajesh.kumar@example.com',
    phone: '+919876543210',
    password: 'password123',
    userType: 'homeowner',
    location: {
      address: '123 MG Road',
      city: 'Mumbai',
      state: 'Maharashtra',
      pincode: '400001',
      coordinates: { latitude: 19.0760, longitude: 72.8777 }
    },
    isVerified: true,
    verificationStatus: 'verified'
  },
  {
    firstName: 'Priya',
    lastName: 'Sharma',
    email: 'priya.sharma@example.com',
    phone: '+919876543211',
    password: 'password123',
    userType: 'homeowner',
    location: {
      address: '456 Brigade Road',
      city: 'Bangalore',
      state: 'Karnataka',
      pincode: '560025',
      coordinates: { latitude: 12.9716, longitude: 77.5946 }
    },
    isVerified: true,
    verificationStatus: 'verified'
  },

  // Contractors
  {
    firstName: 'Amit',
    lastName: 'Singh',
    email: 'amit.singh@example.com',
    phone: '+919876543212',
    password: 'password123',
    userType: 'contractor',
    location: {
      address: '789 Sector 17',
      city: 'Gurgaon',
      state: 'Haryana',
      pincode: '122001',
      coordinates: { latitude: 28.4595, longitude: 77.0266 }
    },
    isVerified: true,
    verificationStatus: 'verified',
    contractorProfile: {
      businessName: 'Singh Construction Co.',
      experienceYears: 12,
      teamSize: 25,
      completedProjects: 45,
      specializations: ['residential', 'commercial', 'renovation'],
      serviceAreas: ['122001', '122002', '122003'],
      minimumProjectValue: 50000,
      maximumProjectValue: 5000000,
      portfolio: [
        {
          title: 'Modern Villa Construction',
          description: 'Luxury 3BHK villa with contemporary design',
          projectValue: 2500000,
          completionDate: new Date('2023-08-15'),
          images: ['https://example.com/villa1.jpg', 'https://example.com/villa2.jpg']
        }
      ]
    },
    rating: { average: 4.5, count: 23 }
  },
  {
    firstName: 'Deepak',
    lastName: 'Patel',
    email: 'deepak.patel@example.com',
    phone: '+919876543213',
    password: 'password123',
    userType: 'contractor',
    location: {
      address: '321 Ring Road',
      city: 'Ahmedabad',
      state: 'Gujarat',
      pincode: '380001',
      coordinates: { latitude: 23.0225, longitude: 72.5714 }
    },
    isVerified: true,
    verificationStatus: 'verified',
    contractorProfile: {
      businessName: 'Patel Builders',
      experienceYears: 8,
      teamSize: 15,
      completedProjects: 28,
      specializations: ['residential', 'interior', 'renovation'],
      serviceAreas: ['380001', '380002', '380003'],
      minimumProjectValue: 25000,
      maximumProjectValue: 2000000
    },
    rating: { average: 4.2, count: 18 }
  },

  // Skilled Workers
  {
    firstName: 'Ravi',
    lastName: 'Mistri',
    email: 'ravi.mistri@example.com',
    phone: '+919876543214',
    password: 'password123',
    userType: 'skilled_worker',
    location: {
      address: '654 Lajpat Nagar',
      city: 'Delhi',
      state: 'Delhi',
      pincode: '110024',
      coordinates: { latitude: 28.5706, longitude: 77.2434 }
    },
    isVerified: true,
    verificationStatus: 'verified',
    skilledWorkerProfile: {
      skills: ['electrician', 'plumber'],
      experienceYears: 7,
      dailyRate: { min: 800, max: 1200 },
      currentStatus: 'available',
      travelRadius: 30,
      tools: ['Electrical toolkit', 'Plumbing tools', 'Multimeter']
    },
    rating: { average: 4.3, count: 15 }
  },
  {
    firstName: 'Suresh',
    lastName: 'Carpenter',
    email: 'suresh.carpenter@example.com',
    phone: '+919876543215',
    password: 'password123',
    userType: 'skilled_worker',
    location: {
      address: '987 Koramangala',
      city: 'Bangalore',
      state: 'Karnataka',
      pincode: '560034',
      coordinates: { latitude: 12.9352, longitude: 77.6245 }
    },
    isVerified: true,
    verificationStatus: 'verified',
    skilledWorkerProfile: {
      skills: ['carpenter', 'mason'],
      experienceYears: 10,
      dailyRate: { min: 1000, max: 1500 },
      currentStatus: 'available',
      travelRadius: 25,
      tools: ['Carpentry tools', 'Measuring tools', 'Power tools']
    },
    rating: { average: 4.6, count: 22 }
  },

  // Helpers
  {
    firstName: 'Ramesh',
    lastName: 'Helper',
    email: 'ramesh.helper@example.com',
    phone: '+919876543216',
    password: 'password123',
    userType: 'helper',
    location: {
      address: '147 Andheri East',
      city: 'Mumbai',
      state: 'Maharashtra',
      pincode: '400069',
      coordinates: { latitude: 19.1136, longitude: 72.8697 }
    },
    isVerified: true,
    verificationStatus: 'verified',
    helperProfile: {
      experienceYears: 3,
      preferredWorkTypes: ['general_labor', 'material_handling', 'site_cleaning'],
      dailyRate: { min: 500, max: 700 },
      currentStatus: 'available',
      travelRadius: 20,
      physicalCapabilities: {
        canLiftHeavyItems: true,
        canWorkAtHeight: false,
        canWorkLongHours: true
      }
    },
    rating: { average: 4.1, count: 8 }
  }
];

const seedProjects = [
  {
    title: '3BHK Apartment Renovation',
    description: 'Complete renovation of 3BHK apartment including kitchen, bathrooms, and living areas. Need modern design with quality materials.',
    category: 'home_renovation',
    budget: { min: 300000, max: 500000, currency: 'INR' },
    timeline: {
      startDate: new Date('2024-02-01'),
      expectedEndDate: new Date('2024-04-30'),
      isFlexible: true
    },
    location: {
      address: '123 MG Road, Apartment 5B',
      city: 'Mumbai',
      state: 'Maharashtra',
      pincode: '400001',
      coordinates: { latitude: 19.0760, longitude: 72.8777 }
    },
    specifications: {
      area: { totalArea: 1200, builtUpArea: 1000 },
      rooms: { bedrooms: 3, bathrooms: 2, kitchens: 1, livingRooms: 1 }
    },
    status: 'bidding',
    biddingDeadline: new Date('2024-01-25'),
    skillsRequired: [
      { skill: 'electrician', level: 'intermediate', numberOfWorkers: 1 },
      { skill: 'plumber', level: 'intermediate', numberOfWorkers: 1 },
      { skill: 'painter', level: 'intermediate', numberOfWorkers: 2 }
    ]
  },
  {
    title: 'New Villa Construction',
    description: 'Construction of luxury 4BHK villa with modern amenities, garden, and parking. Premium quality construction required.',
    category: 'new_construction',
    budget: { min: 2500000, max: 3500000, currency: 'INR' },
    timeline: {
      startDate: new Date('2024-03-01'),
      expectedEndDate: new Date('2024-12-31'),
      isFlexible: false
    },
    location: {
      address: '456 Brigade Road',
      city: 'Bangalore',
      state: 'Karnataka',
      pincode: '560025',
      coordinates: { latitude: 12.9716, longitude: 77.5946 }
    },
    specifications: {
      area: { totalArea: 2500, builtUpArea: 2000, plotArea: 3000 },
      rooms: { bedrooms: 4, bathrooms: 4, kitchens: 1, livingRooms: 2 },
      floors: 2
    },
    status: 'bidding',
    biddingDeadline: new Date('2024-01-30'),
    isUrgent: false
  },
  {
    title: 'Kitchen Remodeling',
    description: 'Complete kitchen renovation with modern appliances, cabinets, and flooring. Looking for contemporary design.',
    category: 'kitchen_remodel',
    budget: { min: 150000, max: 250000, currency: 'INR' },
    timeline: {
      startDate: new Date('2024-02-15'),
      expectedEndDate: new Date('2024-03-15'),
      isFlexible: true
    },
    location: {
      address: '789 Sector 17',
      city: 'Gurgaon',
      state: 'Haryana',
      pincode: '122001',
      coordinates: { latitude: 28.4595, longitude: 77.0266 }
    },
    specifications: {
      area: { totalArea: 120 }
    },
    status: 'published',
    biddingDeadline: new Date('2024-01-28')
  }
];

async function seedDatabase() {
  try {
    console.log('🌱 Starting database seeding...');

    // Clear existing data
    await User.deleteMany({});
    await Project.deleteMany({});
    await Bid.deleteMany({});
    console.log('🗑️  Cleared existing data');

    // Create users
    console.log('👥 Creating users...');
    const createdUsers = [];
    
    for (const userData of seedUsers) {
      const hashedPassword = await bcrypt.hash(userData.password, 10);
      const user = await User.create({
        ...userData,
        password: hashedPassword
      });
      createdUsers.push(user);
      console.log(`✅ Created ${user.userType}: ${user.firstName} ${user.lastName}`);
    }

    // Create projects (assign to homeowners)
    console.log('🏗️  Creating projects...');
    const homeowners = createdUsers.filter(user => user.userType === 'homeowner');
    const createdProjects = [];

    for (let i = 0; i < seedProjects.length; i++) {
      const projectData = {
        ...seedProjects[i],
        homeowner: homeowners[i % homeowners.length]._id
      };
      
      const project = await Project.create(projectData);
      createdProjects.push(project);
      console.log(`✅ Created project: ${project.title}`);
    }

    // Create sample bids
    console.log('💰 Creating sample bids...');
    const contractors = createdUsers.filter(user => user.userType === 'contractor');
    
    for (const project of createdProjects) {
      if (project.status === 'bidding') {
        // Create 1-2 bids per project
        const numBids = Math.floor(Math.random() * 2) + 1;
        
        for (let i = 0; i < numBids && i < contractors.length; i++) {
          const contractor = contractors[i];
          const bidAmount = project.budget.min + Math.random() * (project.budget.max - project.budget.min);
          
          const bid = await Bid.create({
            project: project._id,
            bidder: contractor._id,
            bidderType: 'contractor',
            totalAmount: Math.round(bidAmount),
            proposedTimeline: {
              startDate: project.timeline.startDate,
              endDate: new Date(project.timeline.expectedEndDate.getTime() - 7 * 24 * 60 * 60 * 1000), // 1 week earlier
              milestones: [
                {
                  title: 'Foundation & Structure',
                  description: 'Complete foundation and basic structure work',
                  paymentPercentage: 30
                },
                {
                  title: 'Electrical & Plumbing',
                  description: 'Complete electrical and plumbing work',
                  paymentPercentage: 25
                },
                {
                  title: 'Finishing Work',
                  description: 'Painting, flooring, and final touches',
                  paymentPercentage: 45
                }
              ]
            },
            technicalProposal: {
              approach: 'We will use modern construction techniques with quality materials',
              methodology: 'Phase-wise execution with regular quality checks',
              qualityAssurance: 'Regular inspections and quality control measures'
            },
            validUntil: project.biddingDeadline,
            status: 'submitted'
          });

          // Update project bid count
          await Project.findByIdAndUpdate(project._id, { $inc: { totalBids: 1 } });
          
          console.log(`✅ Created bid by ${contractor.firstName} for ${project.title}`);
        }
      }
    }

    console.log('🎉 Database seeding completed successfully!');
    console.log('\n📊 Summary:');
    console.log(`👥 Users created: ${createdUsers.length}`);
    console.log(`🏗️  Projects created: ${createdProjects.length}`);
    console.log(`💰 Bids created: ${await Bid.countDocuments()}`);
    
    console.log('\n🔐 Test Login Credentials:');
    console.log('Homeowner: rajesh.kumar@example.com / password123');
    console.log('Contractor: amit.singh@example.com / password123');
    console.log('Skilled Worker: ravi.mistri@example.com / password123');
    console.log('Helper: ramesh.helper@example.com / password123');

  } catch (error) {
    console.error('❌ Seeding failed:', error);
  } finally {
    mongoose.connection.close();
  }
}

// Run the seeding
seedDatabase();