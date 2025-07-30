const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  // Basic Information
  firstName: {
    type: String,
    required: true,
    trim: true
  },
  lastName: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  phone: {
    type: String,
    required: true,
    unique: true
  },
  password: {
    type: String,
    required: true,
    minlength: 6
  },
  avatar: {
    type: String,
    default: ''
  },

  // User Type and Role
  userType: {
    type: String,
    enum: ['homeowner', 'contractor', 'skilled_worker', 'helper'],
    required: true
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  verificationStatus: {
    type: String,
    enum: ['pending', 'verified', 'rejected'],
    default: 'pending'
  },

  // Location Information
  location: {
    address: String,
    city: String,
    state: String,
    pincode: String,
    coordinates: {
      latitude: Number,
      longitude: Number
    }
  },

  // Contact Information
  alternatePhone: String,
  whatsappNumber: String,
  preferredLanguage: {
    type: String,
    enum: ['hindi', 'english', 'tamil', 'telugu', 'marathi', 'gujarati', 'bengali'],
    default: 'hindi'
  },

  // Homeowner Specific Fields
  homeownerProfile: {
    projectHistory: [{
      projectId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Project'
      },
      status: String,
      completedDate: Date
    }],
    preferences: {
      budgetRange: {
        min: Number,
        max: Number
      },
      preferredContractorTypes: [String],
      communicationPreference: {
        type: String,
        enum: ['phone', 'whatsapp', 'email', 'in_app'],
        default: 'in_app'
      }
    }
  },

  // Contractor Specific Fields
  contractorProfile: {
    businessName: String,
    businessRegistrationNumber: String,
    gstNumber: String,
    licenses: [{
      type: String,
      number: String,
      issuedBy: String,
      validUntil: Date,
      document: String
    }],
    certifications: [{
      name: String,
      issuedBy: String,
      validUntil: Date,
      document: String
    }],
    specializations: [{
      type: String,
      enum: ['residential', 'commercial', 'industrial', 'renovation', 'interior', 'exterior', 'electrical', 'plumbing', 'civil']
    }],
    experienceYears: Number,
    teamSize: Number,
    completedProjects: Number,
    portfolio: [{
      title: String,
      description: String,
      images: [String],
      projectValue: Number,
      completionDate: Date,
      clientTestimonial: String
    }],
    businessHours: {
      monday: { start: String, end: String, isOpen: Boolean },
      tuesday: { start: String, end: String, isOpen: Boolean },
      wednesday: { start: String, end: String, isOpen: Boolean },
      thursday: { start: String, end: String, isOpen: Boolean },
      friday: { start: String, end: String, isOpen: Boolean },
      saturday: { start: String, end: String, isOpen: Boolean },
      sunday: { start: String, end: String, isOpen: Boolean }
    },
    serviceAreas: [String], // Array of pincodes or cities
    minimumProjectValue: Number,
    maximumProjectValue: Number,
    subscriptionPlan: {
      type: String,
      enum: ['basic', 'premium'],
      default: 'basic'
    },
    subscriptionExpiry: Date
  },

  // Skilled Worker Specific Fields
  skilledWorkerProfile: {
    skills: [{
      type: String,
      enum: ['electrician', 'plumber', 'carpenter', 'mason', 'painter', 'tiler', 'welder', 'roofer', 'flooring_specialist', 'hvac_technician'],
      required: true
    }],
    experienceYears: Number,
    certifications: [{
      skill: String,
      issuedBy: String,
      validUntil: Date,
      document: String
    }],
    dailyRate: {
      min: Number,
      max: Number
    },
    tools: [String], // Tools they own
    availability: {
      monday: { available: Boolean, startTime: String, endTime: String },
      tuesday: { available: Boolean, startTime: String, endTime: String },
      wednesday: { available: Boolean, startTime: String, endTime: String },
      thursday: { available: Boolean, startTime: String, endTime: String },
      friday: { available: Boolean, startTime: String, endTime: String },
      saturday: { available: Boolean, startTime: String, endTime: String },
      sunday: { available: Boolean, startTime: String, endTime: String }
    },
    currentStatus: {
      type: String,
      enum: ['available', 'busy', 'unavailable'],
      default: 'available'
    },
    preferredWorkTypes: [String],
    travelRadius: Number, // in kilometers
    subscriptionPlan: {
      type: String,
      enum: ['basic', 'premium'],
      default: 'basic'
    }
  },

  // Helper/Unskilled Worker Specific Fields
  helperProfile: {
    experienceYears: Number,
    preferredWorkTypes: [{
      type: String,
      enum: ['general_labor', 'material_handling', 'site_cleaning', 'demolition', 'excavation', 'painting_assistance', 'carrying_tools']
    }],
    physicalCapabilities: {
      canLiftHeavyItems: Boolean,
      canWorkAtHeight: Boolean,
      canWorkLongHours: Boolean
    },
    dailyRate: {
      min: Number,
      max: Number
    },
    availability: {
      monday: Boolean,
      tuesday: Boolean,
      wednesday: Boolean,
      thursday: Boolean,
      friday: Boolean,
      saturday: Boolean,
      sunday: Boolean
    },
    currentStatus: {
      type: String,
      enum: ['available', 'busy', 'unavailable'],
      default: 'available'
    },
    travelRadius: Number
  },

  // Rating and Reviews
  rating: {
    average: {
      type: Number,
      default: 0,
      min: 0,
      max: 5
    },
    count: {
      type: Number,
      default: 0
    }
  },
  reviews: [{
    reviewerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project'
    },
    rating: {
      type: Number,
      min: 1,
      max: 5
    },
    comment: String,
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],

  // Financial Information
  earnings: {
    total: {
      type: Number,
      default: 0
    },
    thisMonth: {
      type: Number,
      default: 0
    },
    lastMonth: {
      type: Number,
      default: 0
    }
  },
  paymentInfo: {
    bankAccount: {
      accountNumber: String,
      ifscCode: String,
      accountHolderName: String,
      bankName: String
    },
    upiId: String,
    panNumber: String
  },

  // App Settings
  notificationSettings: {
    pushNotifications: {
      type: Boolean,
      default: true
    },
    emailNotifications: {
      type: Boolean,
      default: true
    },
    smsNotifications: {
      type: Boolean,
      default: false
    },
    projectUpdates: {
      type: Boolean,
      default: true
    },
    bidNotifications: {
      type: Boolean,
      default: true
    },
    messageNotifications: {
      type: Boolean,
      default: true
    }
  },

  // Status and Timestamps
  isActive: {
    type: Boolean,
    default: true
  },
  lastLogin: Date,
  fcmToken: String, // For push notifications
  refreshToken: String,
  resetPasswordToken: String,
  resetPasswordExpire: Date,
  emailVerificationToken: String,
  phoneVerificationOTP: String,
  phoneVerificationExpire: Date

}, {
  timestamps: true
});

// Indexes for better performance
userSchema.index({ email: 1 });
userSchema.index({ phone: 1 });
userSchema.index({ userType: 1 });
userSchema.index({ 'location.coordinates': '2dsphere' });
userSchema.index({ 'contractorProfile.specializations': 1 });
userSchema.index({ 'skilledWorkerProfile.skills': 1 });
userSchema.index({ 'rating.average': -1 });

// Hash password before saving
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) {
    return next();
  }
  
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Compare password method
userSchema.methods.comparePassword = async function(enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

// Get full name
userSchema.virtual('fullName').get(function() {
  return `${this.firstName} ${this.lastName}`;
});

// Get profile based on user type
userSchema.methods.getProfile = function() {
  const baseProfile = {
    _id: this._id,
    firstName: this.firstName,
    lastName: this.lastName,
    email: this.email,
    phone: this.phone,
    avatar: this.avatar,
    userType: this.userType,
    location: this.location,
    rating: this.rating,
    isVerified: this.isVerified,
    verificationStatus: this.verificationStatus,
    createdAt: this.createdAt
  };

  switch (this.userType) {
    case 'contractor':
      return { ...baseProfile, contractorProfile: this.contractorProfile };
    case 'skilled_worker':
      return { ...baseProfile, skilledWorkerProfile: this.skilledWorkerProfile };
    case 'helper':
      return { ...baseProfile, helperProfile: this.helperProfile };
    case 'homeowner':
      return { ...baseProfile, homeownerProfile: this.homeownerProfile };
    default:
      return baseProfile;
  }
};

module.exports = mongoose.model('User', userSchema);