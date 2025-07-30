# 🏗️ Nirmaan - Construction Marketplace

A comprehensive construction marketplace mobile application connecting homeowners, contractors, skilled workers, and helpers in the Indian construction industry.

## 📱 Overview

Nirmaan is a full-stack construction marketplace platform that enables:
- **Homeowners** to post construction projects and find qualified contractors
- **Contractors** to bid on projects and manage their construction business
- **Skilled Workers (Mistris)** to showcase their expertise and find work opportunities
- **Helpers** to connect with contractors and skilled workers for employment

## 🎯 Target Market

**Primary**: Indian construction market focusing on residential construction, home building, and renovation projects  
**Secondary**: Commercial and infrastructure projects

## ✨ Key Features

### 🏠 For Homeowners
- **Project Management**: Create detailed project listings with specifications, budget, and timeline
- **Contractor Discovery**: Browse and compare contractors based on ratings, portfolio, and location
- **Bidding System**: Receive and evaluate multiple bids from qualified contractors
- **Progress Tracking**: Monitor project milestones and communicate with contractors
- **Payment Management**: Secure milestone-based payments with integrated payment gateway
- **Quality Assurance**: Rate and review contractors upon project completion

### 🏗️ For Contractors
- **Business Profile**: Comprehensive profiles with certifications, portfolio, and service areas
- **Project Bidding**: Submit detailed bids with cost breakdowns and timelines
- **Team Management**: Manage workforce and subcontractors
- **Project Dashboard**: Track ongoing projects, payments, and performance metrics
- **Client Communication**: Direct messaging with homeowners and project stakeholders
- **Analytics**: Business insights including win rates, earnings, and performance trends

### 🔧 For Skilled Workers (Mistris)
- **Skill Showcase**: Profile highlighting specializations (electrician, plumber, carpenter, etc.)
- **Availability Management**: Set availability status and preferred work locations
- **Direct Booking**: Accept direct bookings for small projects
- **Network Integration**: Connect with contractors for larger projects
- **Earnings Tracking**: Monitor income and payment history
- **Certification Display**: Showcase professional certifications and experience

### 👷 For Helpers (Unskilled Workers)
- **Simple Profile**: Basic profile with work experience and capabilities
- **Job Matching**: Connect with contractors and skilled workers for employment
- **Availability Status**: Indicate availability for work
- **Payment Tracking**: Simple earnings and payment management
- **Skill Development**: Access to training opportunities and skill upgrades

## 🏗️ Architecture

### Backend (Node.js/Express)
```
backend/
├── models/           # MongoDB schemas (User, Project, Bid, Message)
├── routes/           # API endpoints
├── middleware/       # Authentication, validation, error handling
├── scripts/          # Database seeding and utilities
└── server.js         # Main server file
```

### Mobile App (React Native/Expo)
```
mobile/
├── src/
│   ├── components/   # Reusable UI components
│   ├── screens/      # App screens
│   ├── navigation/   # Navigation configuration
│   ├── context/      # State management (Auth, API)
│   ├── services/     # API services
│   └── utils/        # Helper functions
└── App.js           # Main app component
```

## 🛠️ Technology Stack

### Backend
- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: JWT (JSON Web Tokens)
- **Real-time**: Socket.io for messaging
- **File Upload**: Multer with cloud storage support
- **Payment**: Razorpay integration
- **Security**: Helmet, CORS, rate limiting

### Mobile App
- **Framework**: React Native with Expo
- **Navigation**: React Navigation v6
- **UI Library**: React Native Paper + React Native Elements
- **State Management**: Context API with useReducer
- **HTTP Client**: Axios
- **Storage**: AsyncStorage
- **Maps**: React Native Maps
- **Real-time**: Socket.io client

### Additional Services
- **SMS**: Twilio for OTP verification
- **Email**: Nodemailer for notifications
- **Cloud Storage**: Cloudinary for image management
- **Maps**: Google Maps API for location services

## 🚀 Getting Started

### Prerequisites
- Node.js (v16 or higher)
- MongoDB (local or cloud instance)
- Expo CLI
- Android Studio/Xcode (for device testing)

### Backend Setup

1. **Clone the repository**
```bash
git clone <repository-url>
cd nirmaan
```

2. **Install backend dependencies**
```bash
cd backend
npm install
```

3. **Environment Configuration**
```bash
cp .env.example .env
# Edit .env with your configuration
```

4. **Start MongoDB**
```bash
# Local MongoDB
mongod

# Or use MongoDB Atlas cloud service
```

5. **Seed the database**
```bash
npm run seed
```

6. **Start the backend server**
```bash
npm run dev
```

The backend will be available at `http://localhost:5000`

### Mobile App Setup

1. **Install mobile dependencies**
```bash
cd mobile
npm install
```

2. **Start the Expo development server**
```bash
npm start
```

3. **Run on device/emulator**
```bash
# Android
npm run android

# iOS
npm run ios
```

## 📊 Database Schema

### User Model
- **Basic Info**: Name, email, phone, avatar
- **Authentication**: Password, tokens, verification status
- **Location**: Address, coordinates, service areas
- **User Type Profiles**: Specific fields for each user type
- **Ratings & Reviews**: Performance metrics and feedback
- **Financial**: Earnings, payment information

### Project Model
- **Project Details**: Title, description, category, specifications
- **Budget & Timeline**: Cost range, start/end dates, milestones
- **Location**: Address, coordinates, accessibility
- **Requirements**: Skills needed, team size, materials
- **Status Tracking**: Draft, bidding, in-progress, completed
- **Quality Control**: Inspections, compliance, warranties

### Bid Model
- **Bid Information**: Amount, timeline, cost breakdown
- **Technical Proposal**: Approach, methodology, team
- **Terms**: Payment schedule, warranties, conditions
- **Status**: Submitted, reviewed, selected, rejected
- **Communication**: Negotiations, questions, revisions

### Message Model
- **Chat Management**: Chat IDs, participants, message types
- **Content**: Text, media, location, system messages
- **Status**: Sent, delivered, read receipts
- **Features**: Replies, reactions, translations

## 🔐 Authentication & Security

### Multi-Factor Authentication
- Email/phone-based registration
- OTP verification for phone numbers
- JWT tokens with refresh mechanism
- Secure password hashing with bcrypt

### Authorization Levels
- **Public**: View projects and contractor profiles
- **Authenticated**: Create projects, submit bids, messaging
- **Verified**: Full platform access after verification
- **Role-based**: Different permissions for each user type

### Data Protection
- Input validation and sanitization
- Rate limiting to prevent abuse
- CORS configuration for cross-origin requests
- Helmet for security headers
- Encrypted sensitive data storage

## 💰 Revenue Model

### Commission-Based (Primary - 60%)
- **Projects < ₹50,000**: 5% from contractor, 2% from client
- **Projects ₹50,000-₹2,00,000**: 4% from contractor, 2.5% from client  
- **Projects > ₹2,00,000**: 3% from contractor, 3% from client

### Subscription Model (Secondary - 25%)
- **Premium Contractor** (₹999/month):
  - Unlimited bidding
  - Priority search listing
  - Advanced analytics
  - Direct customer contact
  - Enhanced profile features
- **Basic Worker** (₹99/month):
  - Enhanced visibility
  - Priority job matching
  - Advanced profile features

### Listing & Featured Services (15%)
- Featured project listings: ₹200-₹500
- Sponsored search results
- Premium profile badges
- Emergency service listings

## 📱 API Endpoints

### Authentication
```
POST /api/auth/register     # User registration
POST /api/auth/login        # User login
POST /api/auth/logout       # User logout
GET  /api/auth/me          # Get current user
PUT  /api/auth/profile     # Update profile
POST /api/auth/send-otp    # Send OTP
POST /api/auth/verify-phone # Verify phone
```

### Projects
```
GET  /api/projects         # List projects (with filters)
POST /api/projects         # Create project
GET  /api/projects/:id     # Get project details
PUT  /api/projects/:id     # Update project
POST /api/projects/:id/publish # Publish project
```

### Bidding
```
POST /api/bids             # Submit bid
GET  /api/bids/project/:id # Get project bids
PUT  /api/bids/:id         # Update bid
POST /api/bids/:id/select  # Accept bid
GET  /api/bids/my/bids     # Get my bids
```

### Users
```
GET  /api/users/search     # Search contractors/workers
GET  /api/users/:id        # Get user profile
GET  /api/users/dashboard/stats # Get dashboard stats
```

## 🧪 Testing

### Test User Accounts
```
Homeowner: rajesh.kumar@example.com / password123
Contractor: amit.singh@example.com / password123
Skilled Worker: ravi.mistri@example.com / password123
Helper: ramesh.helper@example.com / password123
```

### Sample Data
The application includes comprehensive seed data with:
- 7 users across all user types
- 3 sample projects in different categories
- Multiple bids for active projects
- Complete user profiles with ratings and portfolios

## 🔄 User Journeys

### Homeowner Journey
1. **Registration**: Sign up with phone verification
2. **Project Creation**: Post detailed project requirements
3. **Bid Evaluation**: Review and compare contractor bids
4. **Contractor Selection**: Choose best contractor and finalize terms
5. **Project Management**: Track progress and communicate
6. **Payment**: Release milestone payments
7. **Completion**: Review and rate contractor

### Contractor Journey
1. **Profile Setup**: Create comprehensive business profile
2. **Project Discovery**: Browse available projects
3. **Bid Submission**: Submit detailed proposals
4. **Client Communication**: Negotiate terms and clarify requirements
5. **Project Execution**: Manage team and deliver work
6. **Progress Updates**: Keep client informed
7. **Payment Collection**: Receive milestone payments

### Worker Journey
1. **Skill Registration**: Set up profile with specializations
2. **Availability Management**: Update work status
3. **Job Search**: Find suitable opportunities
4. **Application**: Apply for jobs or respond to contractor invitations
5. **Work Execution**: Complete assigned tasks
6. **Payment**: Receive compensation for work

## 🚀 Deployment

### Backend Deployment
```bash
# Production build
npm run build

# Environment setup
export NODE_ENV=production
export MONGODB_URI=<production-db-url>
export JWT_SECRET=<secure-jwt-secret>

# Start production server
npm start
```

### Mobile App Deployment
```bash
# Build for Android
expo build:android

# Build for iOS
expo build:ios

# Publish to Expo
expo publish
```

## 🔮 Future Enhancements

### Phase 2 Features
- **AI-Powered Matching**: Smart contractor-project matching
- **Advanced Analytics**: Market insights and trend analysis
- **Material Marketplace**: Integrated material supplier network
- **Equipment Rental**: Construction equipment marketplace
- **Training Platform**: Skill development for workers

### Phase 3 Features
- **Architect Integration**: Connect with architects and designers
- **Government Services**: Permit assistance and compliance
- **Insurance Integration**: Project protection and worker insurance
- **IoT Integration**: Smart construction site monitoring
- **AR/VR Tools**: Virtual project visualization

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 📞 Support

For support and queries:
- **Email**: support@nirmaan.com
- **Phone**: +91-XXXX-XXXX-XX
- **Website**: https://nirmaan.com

## 🙏 Acknowledgments

- React Native and Expo community
- Node.js and MongoDB ecosystem
- All the amazing open-source libraries used in this project
- The construction industry professionals who provided insights

---

**Built with ❤️ for the Indian Construction Industry**
