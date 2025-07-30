const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema({
  // Basic Project Information
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true
  },
  category: {
    type: String,
    enum: [
      'new_construction',
      'home_renovation',
      'room_addition',
      'kitchen_remodel',
      'bathroom_remodel',
      'electrical_work',
      'plumbing_work',
      'painting',
      'flooring',
      'roofing',
      'landscaping',
      'interior_design',
      'commercial_construction',
      'repair_maintenance'
    ],
    required: true
  },
  subCategory: {
    type: String,
    trim: true
  },

  // Project Owner
  homeowner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  // Location
  location: {
    address: {
      type: String,
      required: true
    },
    city: {
      type: String,
      required: true
    },
    state: {
      type: String,
      required: true
    },
    pincode: {
      type: String,
      required: true
    },
    coordinates: {
      latitude: Number,
      longitude: Number
    },
    landmark: String
  },

  // Project Specifications
  specifications: {
    area: {
      totalArea: Number, // in sq ft
      builtUpArea: Number,
      plotArea: Number
    },
    rooms: {
      bedrooms: Number,
      bathrooms: Number,
      kitchens: Number,
      livingRooms: Number,
      others: String
    },
    floors: Number,
    constructionType: {
      type: String,
      enum: ['rcc', 'load_bearing', 'steel_frame', 'prefab', 'other']
    },
    materialPreferences: [String],
    specialRequirements: String
  },

  // Budget and Timeline
  budget: {
    min: {
      type: Number,
      required: true
    },
    max: {
      type: Number,
      required: true
    },
    currency: {
      type: String,
      default: 'INR'
    },
    isNegotiable: {
      type: Boolean,
      default: true
    }
  },
  timeline: {
    startDate: {
      type: Date,
      required: true
    },
    expectedEndDate: {
      type: Date,
      required: true
    },
    isFlexible: {
      type: Boolean,
      default: true
    }
  },

  // Project Media
  images: [{
    url: String,
    caption: String,
    type: {
      type: String,
      enum: ['reference', 'site_photo', 'plan', 'inspiration']
    }
  }],
  documents: [{
    name: String,
    url: String,
    type: {
      type: String,
      enum: ['plan', 'permit', 'survey', 'estimate', 'contract', 'other']
    }
  }],

  // Project Status and Progress
  status: {
    type: String,
    enum: [
      'draft',
      'published',
      'bidding',
      'contractor_selected',
      'in_progress',
      'on_hold',
      'completed',
      'cancelled',
      'disputed'
    ],
    default: 'draft'
  },
  
  // Selected Contractor and Team
  selectedContractor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  selectedBid: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Bid'
  },
  team: [{
    member: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    role: String,
    joinDate: Date,
    isActive: {
      type: Boolean,
      default: true
    }
  }],

  // Milestones and Progress Tracking
  milestones: [{
    title: String,
    description: String,
    targetDate: Date,
    completedDate: Date,
    status: {
      type: String,
      enum: ['pending', 'in_progress', 'completed', 'delayed'],
      default: 'pending'
    },
    paymentPercentage: Number,
    images: [String],
    notes: String
  }],

  // Payment Information
  paymentSchedule: [{
    milestone: String,
    amount: Number,
    dueDate: Date,
    status: {
      type: String,
      enum: ['pending', 'paid', 'overdue'],
      default: 'pending'
    },
    paidDate: Date,
    transactionId: String
  }],
  totalPaidAmount: {
    type: Number,
    default: 0
  },
  finalAmount: Number,

  // Requirements and Preferences
  skillsRequired: [{
    skill: String,
    level: {
      type: String,
      enum: ['beginner', 'intermediate', 'expert']
    },
    numberOfWorkers: Number
  }],
  workingHours: {
    startTime: String,
    endTime: String,
    workingDays: [String]
  },
  materialSupply: {
    type: String,
    enum: ['contractor_supplies', 'homeowner_supplies', 'mixed'],
    default: 'contractor_supplies'
  },

  // Quality and Compliance
  qualityChecks: [{
    checkDate: Date,
    inspector: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    checklist: [{
      item: String,
      status: {
        type: String,
        enum: ['pass', 'fail', 'needs_attention']
      },
      notes: String
    }],
    overallRating: Number,
    images: [String],
    reportDocument: String
  }],
  permits: [{
    type: String,
    number: String,
    issuedBy: String,
    issuedDate: Date,
    validUntil: Date,
    document: String,
    status: {
      type: String,
      enum: ['applied', 'approved', 'rejected', 'expired']
    }
  }],

  // Communication and Updates
  updates: [{
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    message: String,
    images: [String],
    type: {
      type: String,
      enum: ['progress', 'issue', 'milestone', 'payment', 'general']
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],

  // Bidding Information
  biddingDeadline: Date,
  minBidAmount: Number,
  maxBidAmount: Number,
  totalBids: {
    type: Number,
    default: 0
  },
  isUrgent: {
    type: Boolean,
    default: false
  },
  urgencyLevel: {
    type: String,
    enum: ['low', 'medium', 'high', 'emergency']
  },

  // Project Completion
  completionDate: Date,
  finalInspectionDate: Date,
  warrantyPeriod: Number, // in months
  warrantyEndDate: Date,
  clientSatisfactionRating: Number,
  clientReview: String,
  contractorRating: Number,
  contractorReview: String,

  // Analytics and Metrics
  views: {
    type: Number,
    default: 0
  },
  uniqueViews: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    viewedAt: Date
  }],
  responseTime: Number, // Average response time for this project
  completionEfficiency: Number, // Percentage of on-time completion

  // Additional Features
  isPromoted: {
    type: Boolean,
    default: false
  },
  promotionExpiry: Date,
  tags: [String],
  weatherConsiderations: {
    seasonalWork: Boolean,
    weatherRestrictions: [String]
  },
  
  // Safety and Insurance
  safetyRequirements: [String],
  insuranceRequired: {
    type: Boolean,
    default: true
  },
  insuranceDetails: {
    provider: String,
    policyNumber: String,
    coverage: Number,
    validUntil: Date
  }

}, {
  timestamps: true
});

// Indexes for better query performance
projectSchema.index({ homeowner: 1 });
projectSchema.index({ status: 1 });
projectSchema.index({ category: 1 });
projectSchema.index({ 'location.coordinates': '2dsphere' });
projectSchema.index({ 'budget.min': 1, 'budget.max': 1 });
projectSchema.index({ 'timeline.startDate': 1 });
projectSchema.index({ biddingDeadline: 1 });
projectSchema.index({ createdAt: -1 });
projectSchema.index({ isPromoted: -1, createdAt: -1 });

// Virtual for project duration in days
projectSchema.virtual('durationInDays').get(function() {
  if (this.timeline.startDate && this.timeline.expectedEndDate) {
    const diffTime = Math.abs(this.timeline.expectedEndDate - this.timeline.startDate);
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }
  return 0;
});

// Virtual for budget range display
projectSchema.virtual('budgetRange').get(function() {
  return `₹${this.budget.min.toLocaleString()} - ₹${this.budget.max.toLocaleString()}`;
});

// Method to check if project is active for bidding
projectSchema.methods.isActiveBidding = function() {
  return this.status === 'bidding' && 
         this.biddingDeadline && 
         new Date() < this.biddingDeadline;
};

// Method to calculate project progress percentage
projectSchema.methods.getProgressPercentage = function() {
  if (this.milestones.length === 0) return 0;
  
  const completedMilestones = this.milestones.filter(m => m.status === 'completed').length;
  return Math.round((completedMilestones / this.milestones.length) * 100);
};

// Method to get next milestone
projectSchema.methods.getNextMilestone = function() {
  return this.milestones.find(m => m.status === 'pending' || m.status === 'in_progress');
};

// Method to calculate total project value
projectSchema.methods.getTotalValue = function() {
  return this.finalAmount || ((this.budget.min + this.budget.max) / 2);
};

// Static method to find projects by location
projectSchema.statics.findByLocation = function(latitude, longitude, radiusInKm = 50) {
  return this.find({
    'location.coordinates': {
      $near: {
        $geometry: {
          type: 'Point',
          coordinates: [longitude, latitude]
        },
        $maxDistance: radiusInKm * 1000 // Convert km to meters
      }
    }
  });
};

// Static method to find projects by budget range
projectSchema.statics.findByBudgetRange = function(minBudget, maxBudget) {
  return this.find({
    $or: [
      { 'budget.min': { $lte: maxBudget }, 'budget.max': { $gte: minBudget } }
    ]
  });
};

module.exports = mongoose.model('Project', projectSchema);