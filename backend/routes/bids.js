const express = require('express');
const { body, validationResult, query } = require('express-validator');
const Bid = require('../models/Bid');
const Project = require('../models/Project');
const User = require('../models/User');
const { protect, authorize, checkOwnership } = require('../middleware/auth');

const router = express.Router();

// @desc    Submit a bid for a project
// @route   POST /api/bids
// @access  Private (Contractors and Skilled Workers only)
router.post('/', protect, authorize('contractor', 'skilled_worker'), [
  body('project').isMongoId().withMessage('Valid project ID is required'),
  body('totalAmount').isNumeric().withMessage('Total amount must be a number'),
  body('proposedTimeline.startDate').isISO8601().withMessage('Valid start date is required'),
  body('proposedTimeline.endDate').isISO8601().withMessage('Valid end date is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { project: projectId, totalAmount } = req.body;

    // Check if project exists and is open for bidding
    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }

    if (!project.isActiveBidding()) {
      return res.status(400).json({
        success: false,
        message: 'Project is not open for bidding'
      });
    }

    // Check if user has already bid on this project
    const existingBid = await Bid.findOne({
      project: projectId,
      bidder: req.user._id
    });

    if (existingBid) {
      return res.status(400).json({
        success: false,
        message: 'You have already submitted a bid for this project'
      });
    }

    // Validate bid amount against project budget
    if (totalAmount < project.budget.min * 0.5 || totalAmount > project.budget.max * 1.5) {
      return res.status(400).json({
        success: false,
        message: 'Bid amount is outside acceptable range'
      });
    }

    // Validate timeline
    const startDate = new Date(req.body.proposedTimeline.startDate);
    const endDate = new Date(req.body.proposedTimeline.endDate);
    
    if (startDate >= endDate) {
      return res.status(400).json({
        success: false,
        message: 'End date must be after start date'
      });
    }

    if (startDate < new Date()) {
      return res.status(400).json({
        success: false,
        message: 'Start date cannot be in the past'
      });
    }

    // Set bid validity (default to project bidding deadline)
    const validUntil = req.body.validUntil || project.biddingDeadline;

    // Calculate response time
    const responseTime = Date.now() - project.createdAt.getTime();

    const bidData = {
      ...req.body,
      project: projectId,
      bidder: req.user._id,
      bidderType: req.user.userType,
      validUntil,
      responseTime
    };

    const bid = await Bid.create(bidData);

    // Update project bid count
    await Project.findByIdAndUpdate(projectId, {
      $inc: { totalBids: 1 }
    });

    // Populate bidder details
    await bid.populate('bidder', 'firstName lastName rating contractorProfile skilledWorkerProfile');

    res.status(201).json({
      success: true,
      message: 'Bid submitted successfully',
      data: {
        bid
      }
    });

  } catch (error) {
    console.error('Bid submission error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to submit bid',
      error: error.message
    });
  }
});

// @desc    Get bids for a project
// @route   GET /api/bids/project/:projectId
// @access  Private (Project owner or bidders only)
router.get('/project/:projectId', protect, async (req, res) => {
  try {
    const { projectId } = req.params;

    // Check if project exists
    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }

    // Check access permissions
    const isProjectOwner = project.homeowner.toString() === req.user._id.toString();
    const isContractorOrWorker = ['contractor', 'skilled_worker'].includes(req.user.userType);

    if (!isProjectOwner && !isContractorOrWorker) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    let query = { project: projectId };

    // If not project owner, only show their own bid
    if (!isProjectOwner) {
      query.bidder = req.user._id;
    }

    // Apply filters
    if (req.query.status) {
      query.status = req.query.status;
    }

    if (req.query.minAmount) {
      query.totalAmount = { $gte: parseFloat(req.query.minAmount) };
    }

    if (req.query.maxAmount) {
      query.totalAmount = { ...query.totalAmount, $lte: parseFloat(req.query.maxAmount) };
    }

    // Sort options
    let sort = { totalAmount: 1 }; // Default: lowest amount first
    if (req.query.sortBy) {
      switch (req.query.sortBy) {
        case 'amount_high':
          sort = { totalAmount: -1 };
          break;
        case 'timeline':
          sort = { 'proposedTimeline.endDate': 1 };
          break;
        case 'rating':
          sort = { 'bidder.rating.average': -1 };
          break;
        case 'recent':
          sort = { submittedAt: -1 };
          break;
      }
    }

    const bids = await Bid.find(query)
      .populate('bidder', 'firstName lastName rating contractorProfile skilledWorkerProfile avatar')
      .sort(sort)
      .skip(skip)
      .limit(limit);

    const total = await Bid.countDocuments(query);

    // Calculate competitiveness scores if project owner
    if (isProjectOwner) {
      const allBids = await Bid.find({ project: projectId });
      bids.forEach(bid => {
        bid.competitiveness = bid.calculateCompetitiveness(allBids);
      });
    }

    res.json({
      success: true,
      data: {
        bids,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });

  } catch (error) {
    console.error('Get project bids error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch bids',
      error: error.message
    });
  }
});

// @desc    Get single bid
// @route   GET /api/bids/:id
// @access  Private (Bid owner or project owner only)
router.get('/:id', protect, async (req, res) => {
  try {
    const bid = await Bid.findById(req.params.id)
      .populate('bidder', 'firstName lastName rating contractorProfile skilledWorkerProfile avatar location')
      .populate('project', 'title category budget timeline location homeowner')
      .populate('proposedTeam.member', 'firstName lastName userType skilledWorkerProfile rating');

    if (!bid) {
      return res.status(404).json({
        success: false,
        message: 'Bid not found'
      });
    }

    // Check access permissions
    const isBidOwner = bid.bidder._id.toString() === req.user._id.toString();
    const isProjectOwner = bid.project.homeowner.toString() === req.user._id.toString();

    if (!isBidOwner && !isProjectOwner) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Increment view count
    bid.views += 1;
    await bid.save();

    res.json({
      success: true,
      data: {
        bid
      }
    });

  } catch (error) {
    console.error('Get bid error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch bid',
      error: error.message
    });
  }
});

// @desc    Update bid
// @route   PUT /api/bids/:id
// @access  Private (Bid owner only)
router.put('/:id', protect, checkOwnership('Bid'), async (req, res) => {
  try {
    const bid = req.resource;

    // Check if bid can be updated
    if (!['submitted', 'under_review'].includes(bid.status)) {
      return res.status(400).json({
        success: false,
        message: 'Bid cannot be updated in current status'
      });
    }

    // Check if bid is still valid
    if (!bid.isValid()) {
      return res.status(400).json({
        success: false,
        message: 'Bid has expired and cannot be updated'
      });
    }

    // Fields that can be updated
    const allowedUpdates = [
      'totalAmount', 'costBreakdown', 'proposedTimeline', 'proposedTeam',
      'technicalProposal', 'materialSpecifications', 'paymentTerms',
      'specialOffers', 'alternatives', 'warranty', 'maintenanceSupport'
    ];

    const updates = {};
    allowedUpdates.forEach(field => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    // Validate budget if being updated
    if (updates.totalAmount) {
      const project = await Project.findById(bid.project);
      if (updates.totalAmount < project.budget.min * 0.5 || updates.totalAmount > project.budget.max * 1.5) {
        return res.status(400).json({
          success: false,
          message: 'Updated bid amount is outside acceptable range'
        });
      }
    }

    // Mark as revised
    updates.isRevised = true;
    if (!bid.originalBid) {
      updates.originalBid = bid._id;
    }

    // Add to revision history
    const revisionHistory = {
      version: (bid.revisionHistory?.length || 0) + 1,
      changes: req.body.revisionReason || 'Bid updated',
      revisedAt: new Date(),
      reason: req.body.revisionReason
    };

    updates.$push = { revisionHistory };

    const updatedBid = await Bid.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true, runValidators: true }
    ).populate('bidder', 'firstName lastName rating contractorProfile skilledWorkerProfile');

    res.json({
      success: true,
      message: 'Bid updated successfully',
      data: {
        bid: updatedBid
      }
    });

  } catch (error) {
    console.error('Bid update error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update bid',
      error: error.message
    });
  }
});

// @desc    Withdraw bid
// @route   DELETE /api/bids/:id
// @access  Private (Bid owner only)
router.delete('/:id', protect, checkOwnership('Bid'), async (req, res) => {
  try {
    const bid = req.resource;

    // Check if bid can be withdrawn
    if (['selected', 'rejected'].includes(bid.status)) {
      return res.status(400).json({
        success: false,
        message: 'Cannot withdraw bid that has been selected or rejected'
      });
    }

    bid.status = 'withdrawn';
    await bid.save();

    // Update project bid count
    await Project.findByIdAndUpdate(bid.project, {
      $inc: { totalBids: -1 }
    });

    res.json({
      success: true,
      message: 'Bid withdrawn successfully'
    });

  } catch (error) {
    console.error('Bid withdrawal error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to withdraw bid',
      error: error.message
    });
  }
});

// @desc    Accept/Select a bid
// @route   POST /api/bids/:id/select
// @access  Private (Project owner only)
router.post('/:id/select', protect, async (req, res) => {
  try {
    const bid = await Bid.findById(req.params.id).populate('project');
    
    if (!bid) {
      return res.status(404).json({
        success: false,
        message: 'Bid not found'
      });
    }

    // Check if user is project owner
    if (bid.project.homeowner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Only project owner can select bids'
      });
    }

    // Check if project is in correct status
    if (!['bidding', 'published'].includes(bid.project.status)) {
      return res.status(400).json({
        success: false,
        message: 'Project is not accepting bid selections'
      });
    }

    // Check if bid is valid
    if (!bid.isValid()) {
      return res.status(400).json({
        success: false,
        message: 'Bid has expired'
      });
    }

    // Update bid status
    bid.status = 'selected';
    await bid.save();

    // Update project
    const project = bid.project;
    project.selectedContractor = bid.bidder;
    project.selectedBid = bid._id;
    project.status = 'contractor_selected';
    project.finalAmount = bid.totalAmount;

    // Set up milestones from bid
    if (bid.proposedTimeline.milestones && bid.proposedTimeline.milestones.length > 0) {
      project.milestones = bid.proposedTimeline.milestones.map(milestone => ({
        ...milestone,
        status: 'pending'
      }));
    }

    // Set up payment schedule from bid
    if (bid.paymentTerms.milestonePayments && bid.paymentTerms.milestonePayments.length > 0) {
      project.paymentSchedule = bid.paymentTerms.milestonePayments.map(payment => ({
        milestone: payment.milestone,
        amount: payment.amount,
        dueDate: payment.dueDate || new Date(),
        status: 'pending'
      }));
    }

    await project.save();

    // Reject all other bids for this project
    await Bid.updateMany(
      { 
        project: project._id,
        _id: { $ne: bid._id },
        status: { $in: ['submitted', 'under_review', 'shortlisted'] }
      },
      { status: 'rejected' }
    );

    // Populate contractor details
    await bid.populate('bidder', 'firstName lastName rating contractorProfile');

    res.json({
      success: true,
      message: 'Bid selected successfully',
      data: {
        bid,
        project
      }
    });

  } catch (error) {
    console.error('Bid selection error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to select bid',
      error: error.message
    });
  }
});

// @desc    Reject a bid
// @route   POST /api/bids/:id/reject
// @access  Private (Project owner only)
router.post('/:id/reject', protect, [
  body('reason').optional().isLength({ min: 10 }).withMessage('Rejection reason must be at least 10 characters')
], async (req, res) => {
  try {
    const bid = await Bid.findById(req.params.id).populate('project');
    
    if (!bid) {
      return res.status(404).json({
        success: false,
        message: 'Bid not found'
      });
    }

    // Check if user is project owner
    if (bid.project.homeowner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Only project owner can reject bids'
      });
    }

    // Check if bid can be rejected
    if (['selected', 'rejected', 'withdrawn'].includes(bid.status)) {
      return res.status(400).json({
        success: false,
        message: 'Bid cannot be rejected in current status'
      });
    }

    bid.status = 'rejected';
    if (req.body.reason) {
      bid.evaluatorNotes = req.body.reason;
    }
    bid.evaluatedBy = req.user._id;
    bid.evaluatedAt = new Date();

    await bid.save();

    res.json({
      success: true,
      message: 'Bid rejected successfully'
    });

  } catch (error) {
    console.error('Bid rejection error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to reject bid',
      error: error.message
    });
  }
});

// @desc    Shortlist a bid
// @route   POST /api/bids/:id/shortlist
// @access  Private (Project owner only)
router.post('/:id/shortlist', protect, async (req, res) => {
  try {
    const bid = await Bid.findById(req.params.id).populate('project');
    
    if (!bid) {
      return res.status(404).json({
        success: false,
        message: 'Bid not found'
      });
    }

    // Check if user is project owner
    if (bid.project.homeowner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Only project owner can shortlist bids'
      });
    }

    if (bid.status !== 'submitted') {
      return res.status(400).json({
        success: false,
        message: 'Only submitted bids can be shortlisted'
      });
    }

    bid.status = 'shortlisted';
    await bid.save();

    res.json({
      success: true,
      message: 'Bid shortlisted successfully'
    });

  } catch (error) {
    console.error('Bid shortlisting error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to shortlist bid',
      error: error.message
    });
  }
});

// @desc    Get my bids (for contractors/workers)
// @route   GET /api/bids/my/bids
// @access  Private (Contractors and Skilled Workers only)
router.get('/my/bids', protect, authorize('contractor', 'skilled_worker'), async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const query = { bidder: req.user._id };
    
    if (req.query.status) {
      query.status = req.query.status;
    }

    const bids = await Bid.find(query)
      .populate('project', 'title category budget timeline location status homeowner')
      .populate('project.homeowner', 'firstName lastName')
      .sort({ submittedAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Bid.countDocuments(query);

    // Add additional info for each bid
    const bidsWithInfo = bids.map(bid => ({
      ...bid.toObject(),
      isValid: bid.isValid(),
      proposedDuration: bid.proposedDuration,
      formattedAmount: bid.formattedAmount
    }));

    res.json({
      success: true,
      data: {
        bids: bidsWithInfo,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });

  } catch (error) {
    console.error('Get my bids error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch your bids',
      error: error.message
    });
  }
});

// @desc    Add negotiation message to bid
// @route   POST /api/bids/:id/negotiate
// @access  Private (Bid owner or project owner only)
router.post('/:id/negotiate', protect, [
  body('message').notEmpty().withMessage('Negotiation message is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const bid = await Bid.findById(req.params.id).populate('project');
    
    if (!bid) {
      return res.status(404).json({
        success: false,
        message: 'Bid not found'
      });
    }

    // Check access permissions
    const isBidOwner = bid.bidder.toString() === req.user._id.toString();
    const isProjectOwner = bid.project.homeowner.toString() === req.user._id.toString();

    if (!isBidOwner && !isProjectOwner) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    const { message, proposedChanges } = req.body;

    const negotiation = {
      from: req.user._id,
      message,
      proposedChanges,
      timestamp: new Date()
    };

    bid.negotiations.push(negotiation);
    await bid.save();

    // Populate the user details
    await bid.populate('negotiations.from', 'firstName lastName userType');

    const addedNegotiation = bid.negotiations[bid.negotiations.length - 1];

    res.json({
      success: true,
      message: 'Negotiation message added successfully',
      data: {
        negotiation: addedNegotiation
      }
    });

  } catch (error) {
    console.error('Add negotiation error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to add negotiation message',
      error: error.message
    });
  }
});

module.exports = router;