const mongoose = require('mongoose');

const bidSchema = new mongoose.Schema({
  // Basic Bid Information
  project: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: true
  },
  bidder: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  bidderType: {
    type: String,
    enum: ['contractor', 'skilled_worker'],
    required: true
  },

  // Bid Amount and Breakdown
  totalAmount: {
    type: Number,
    required: true,
    min: 0
  },
  costBreakdown: {
    materials: {
      amount: Number,
      details: [{
        item: String,
        quantity: Number,
        unit: String,
        ratePerUnit: Number,
        totalCost: Number,
        supplier: String,
        specifications: String
      }]
    },
    labor: {
      amount: Number,
      details: [{
        skill: String,
        numberOfWorkers: Number,
        dailyRate: Number,
        numberOfDays: Number,
        totalCost: Number
      }]
    },
    equipment: {
      amount: Number,
      details: [{
        item: String,
        rentalDays: Number,
        dailyRate: Number,
        totalCost: Number
      }]
    },
    overhead: {
      amount: Number,
      percentage: Number,
      description: String
    },
    profit: {
      amount: Number,
      percentage: Number
    },
    taxes: {
      gst: {
        amount: Number,
        percentage: Number
      },
      otherTaxes: [{
        name: String,
        amount: Number,
        percentage: Number
      }]
    }
  },

  // Timeline and Schedule
  proposedTimeline: {
    startDate: {
      type: Date,
      required: true
    },
    endDate: {
      type: Date,
      required: true
    },
    milestones: [{
      title: String,
      description: String,
      targetDate: Date,
      paymentPercentage: Number
    }],
    bufferDays: Number,
    workingHoursPerDay: Number,
    workingDaysPerWeek: Number
  },

  // Team and Resources
  proposedTeam: [{
    member: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    role: String,
    skill: String,
    experienceYears: Number,
    dailyRate: Number,
    availability: String
  }],
  subcontractors: [{
    name: String,
    specialization: String,
    contact: String,
    estimatedCost: Number,
    workDuration: Number
  }],

  // Technical Proposal
  technicalProposal: {
    approach: String,
    methodology: String,
    qualityAssurance: String,
    safetyMeasures: [String],
    riskMitigation: [String],
    innovations: String
  },

  // Material and Equipment Specifications
  materialSpecifications: [{
    category: String,
    brand: String,
    model: String,
    specifications: String,
    quantity: Number,
    unit: String,
    costPerUnit: Number,
    supplier: String,
    deliveryTime: String,
    warranty: String
  }],
  equipmentRequired: [{
    name: String,
    type: String,
    specifications: String,
    rentalCost: Number,
    ownedByContractor: Boolean,
    supplier: String
  }],

  // Compliance and Documentation
  licenses: [{
    type: String,
    number: String,
    validUntil: Date,
    document: String
  }],
  insurance: {
    provider: String,
    policyNumber: String,
    coverage: Number,
    validUntil: Date,
    document: String
  },
  permits: [{
    type: String,
    status: String,
    estimatedCost: Number,
    processingTime: String
  }],

  // Payment Terms
  paymentTerms: {
    advance: {
      percentage: Number,
      amount: Number,
      description: String
    },
    milestonePayments: [{
      milestone: String,
      percentage: Number,
      amount: Number,
      description: String
    }],
    retention: {
      percentage: Number,
      amount: Number,
      releaseConditions: String
    },
    paymentMethods: [String],
    creditPeriod: Number // in days
  },

  // Bid Status and Communication
  status: {
    type: String,
    enum: [
      'submitted',
      'under_review',
      'shortlisted',
      'selected',
      'rejected',
      'withdrawn',
      'expired'
    ],
    default: 'submitted'
  },
  submittedAt: {
    type: Date,
    default: Date.now
  },
  lastModified: {
    type: Date,
    default: Date.now
  },
  
  // Negotiation and Communication
  negotiations: [{
    from: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    message: String,
    proposedChanges: {
      amount: Number,
      timeline: Date,
      specifications: String
    },
    timestamp: {
      type: Date,
      default: Date.now
    }
  }],
  questions: [{
    from: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    question: String,
    answer: String,
    answeredAt: Date,
    timestamp: {
      type: Date,
      default: Date.now
    }
  }],

  // Evaluation Criteria
  scores: {
    technical: Number,
    commercial: Number,
    timeline: Number,
    experience: Number,
    overall: Number
  },
  evaluatorNotes: String,
  evaluatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  evaluatedAt: Date,

  // Additional Information
  specialOffers: [{
    title: String,
    description: String,
    value: Number,
    conditions: String
  }],
  alternatives: [{
    title: String,
    description: String,
    amountDifference: Number,
    timelineDifference: Number,
    benefits: [String]
  }],
  assumptions: [String],
  exclusions: [String],
  inclusions: [String],

  // Portfolio and References
  relevantProjects: [{
    title: String,
    description: String,
    value: Number,
    duration: Number,
    completionDate: Date,
    clientReference: {
      name: String,
      contact: String,
      feedback: String
    },
    images: [String]
  }],

  // Warranty and Support
  warranty: {
    period: Number, // in months
    coverage: String,
    terms: String,
    exclusions: [String]
  },
  maintenanceSupport: {
    included: Boolean,
    period: Number, // in months
    cost: Number,
    description: String
  },

  // Bid Validity
  validUntil: {
    type: Date,
    required: true
  },
  isRevised: {
    type: Boolean,
    default: false
  },
  originalBid: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Bid'
  },
  revisionHistory: [{
    version: Number,
    changes: String,
    revisedAt: Date,
    reason: String
  }],

  // Analytics and Metrics
  views: {
    type: Number,
    default: 0
  },
  responseTime: Number, // Time taken to submit bid after project posting
  competitiveness: Number, // Ranking among all bids for this project

}, {
  timestamps: true
});

// Indexes for better performance
bidSchema.index({ project: 1 });
bidSchema.index({ bidder: 1 });
bidSchema.index({ status: 1 });
bidSchema.index({ totalAmount: 1 });
bidSchema.index({ submittedAt: -1 });
bidSchema.index({ 'proposedTimeline.startDate': 1 });
bidSchema.index({ validUntil: 1 });

// Virtual for bid duration in days
bidSchema.virtual('proposedDuration').get(function() {
  if (this.proposedTimeline.startDate && this.proposedTimeline.endDate) {
    const diffTime = Math.abs(this.proposedTimeline.endDate - this.proposedTimeline.startDate);
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }
  return 0;
});

// Virtual for formatted amount
bidSchema.virtual('formattedAmount').get(function() {
  return `₹${this.totalAmount.toLocaleString('en-IN')}`;
});

// Method to check if bid is still valid
bidSchema.methods.isValid = function() {
  return this.validUntil && new Date() < this.validUntil && this.status !== 'expired';
};

// Method to calculate cost per square foot (if area is available)
bidSchema.methods.getCostPerSqFt = function(totalArea) {
  if (!totalArea || totalArea === 0) return 0;
  return Math.round(this.totalAmount / totalArea);
};

// Method to get total team cost
bidSchema.methods.getTotalTeamCost = function() {
  return this.proposedTeam.reduce((total, member) => {
    const memberCost = (member.dailyRate || 0) * (this.proposedDuration || 0);
    return total + memberCost;
  }, 0);
};

// Method to calculate bid competitiveness score
bidSchema.methods.calculateCompetitiveness = function(allBids) {
  if (!allBids || allBids.length === 0) return 0;
  
  const sortedBids = allBids.sort((a, b) => a.totalAmount - b.totalAmount);
  const rank = sortedBids.findIndex(bid => bid._id.toString() === this._id.toString()) + 1;
  
  // Higher score for better (lower) rank
  return Math.max(0, 100 - ((rank - 1) / sortedBids.length) * 100);
};

// Static method to find bids by project
bidSchema.statics.findByProject = function(projectId) {
  return this.find({ project: projectId })
    .populate('bidder', 'firstName lastName avatar rating contractorProfile skilledWorkerProfile')
    .sort({ totalAmount: 1 });
};

// Static method to find bids by bidder
bidSchema.statics.findByBidder = function(bidderId, status = null) {
  const query = { bidder: bidderId };
  if (status) query.status = status;
  
  return this.find(query)
    .populate('project', 'title category budget timeline location status')
    .sort({ submittedAt: -1 });
};

// Pre-save middleware to update lastModified
bidSchema.pre('save', function(next) {
  this.lastModified = new Date();
  next();
});

// Pre-save middleware to validate bid amount
bidSchema.pre('save', function(next) {
  // Ensure total amount matches cost breakdown
  const breakdown = this.costBreakdown;
  if (breakdown) {
    const calculatedTotal = (breakdown.materials?.amount || 0) +
                           (breakdown.labor?.amount || 0) +
                           (breakdown.equipment?.amount || 0) +
                           (breakdown.overhead?.amount || 0) +
                           (breakdown.profit?.amount || 0) +
                           (breakdown.taxes?.gst?.amount || 0);
    
    // Allow small differences due to rounding
    if (Math.abs(calculatedTotal - this.totalAmount) > 100) {
      return next(new Error('Total amount does not match cost breakdown'));
    }
  }
  next();
});

module.exports = mongoose.model('Bid', bidSchema);