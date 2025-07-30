const express = require('express');
const { body, validationResult, query } = require('express-validator');
const Project = require('../models/Project');
const User = require('../models/User');
const Bid = require('../models/Bid');
const { protect, authorize, checkOwnership, checkProjectAccess } = require('../middleware/auth');

const router = express.Router();

// @desc    Create new project
// @route   POST /api/projects
// @access  Private (Homeowners only)
router.post('/', protect, authorize('homeowner'), [
  body('title').notEmpty().withMessage('Project title is required'),
  body('description').notEmpty().withMessage('Project description is required'),
  body('category').isIn([
    'new_construction', 'home_renovation', 'room_addition', 'kitchen_remodel',
    'bathroom_remodel', 'electrical_work', 'plumbing_work', 'painting',
    'flooring', 'roofing', 'landscaping', 'interior_design',
    'commercial_construction', 'repair_maintenance'
  ]).withMessage('Invalid project category'),
  body('budget.min').isNumeric().withMessage('Minimum budget must be a number'),
  body('budget.max').isNumeric().withMessage('Maximum budget must be a number'),
  body('timeline.startDate').isISO8601().withMessage('Valid start date is required'),
  body('timeline.expectedEndDate').isISO8601().withMessage('Valid end date is required'),
  body('location.address').notEmpty().withMessage('Project address is required'),
  body('location.city').notEmpty().withMessage('City is required'),
  body('location.state').notEmpty().withMessage('State is required'),
  body('location.pincode').notEmpty().withMessage('Pincode is required')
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

    // Validate budget range
    if (req.body.budget.min >= req.body.budget.max) {
      return res.status(400).json({
        success: false,
        message: 'Maximum budget must be greater than minimum budget'
      });
    }

    // Validate timeline
    const startDate = new Date(req.body.timeline.startDate);
    const endDate = new Date(req.body.timeline.expectedEndDate);
    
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

    // Set bidding deadline (default to 7 days from now)
    const biddingDeadline = new Date();
    biddingDeadline.setDate(biddingDeadline.getDate() + 7);

    const projectData = {
      ...req.body,
      homeowner: req.user._id,
      biddingDeadline: req.body.biddingDeadline || biddingDeadline,
      status: req.body.status || 'draft'
    };

    const project = await Project.create(projectData);

    // Populate homeowner details
    await project.populate('homeowner', 'firstName lastName phone email location');

    res.status(201).json({
      success: true,
      message: 'Project created successfully',
      data: {
        project
      }
    });

  } catch (error) {
    console.error('Project creation error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create project',
      error: error.message
    });
  }
});

// @desc    Get all projects with filtering and pagination
// @route   GET /api/projects
// @access  Public
router.get('/', [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  query('category').optional().isIn([
    'new_construction', 'home_renovation', 'room_addition', 'kitchen_remodel',
    'bathroom_remodel', 'electrical_work', 'plumbing_work', 'painting',
    'flooring', 'roofing', 'landscaping', 'interior_design',
    'commercial_construction', 'repair_maintenance'
  ]).withMessage('Invalid category'),
  query('minBudget').optional().isNumeric().withMessage('Minimum budget must be a number'),
  query('maxBudget').optional().isNumeric().withMessage('Maximum budget must be a number'),
  query('city').optional().isLength({ min: 2 }).withMessage('City must be at least 2 characters'),
  query('status').optional().isIn([
    'draft', 'published', 'bidding', 'contractor_selected', 'in_progress',
    'on_hold', 'completed', 'cancelled', 'disputed'
  ]).withMessage('Invalid status')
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

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Build query
    let query = {};

    // Only show published and bidding projects for public access
    if (!req.user) {
      query.status = { $in: ['published', 'bidding'] };
    } else {
      // If user is authenticated, they can see projects based on their role
      if (req.user.userType === 'homeowner') {
        // Homeowners can see their own projects and public projects
        query = {
          $or: [
            { homeowner: req.user._id },
            { status: { $in: ['published', 'bidding'] } }
          ]
        };
      } else {
        // Contractors and workers can see all public projects
        query.status = { $in: ['published', 'bidding'] };
      }
    }

    // Apply filters
    if (req.query.category) {
      query.category = req.query.category;
    }

    if (req.query.minBudget || req.query.maxBudget) {
      query.$and = query.$and || [];
      if (req.query.minBudget) {
        query.$and.push({ 'budget.max': { $gte: parseInt(req.query.minBudget) } });
      }
      if (req.query.maxBudget) {
        query.$and.push({ 'budget.min': { $lte: parseInt(req.query.maxBudget) } });
      }
    }

    if (req.query.city) {
      query['location.city'] = { $regex: req.query.city, $options: 'i' };
    }

    if (req.query.status && req.user && req.user.userType === 'homeowner') {
      query.status = req.query.status;
    }

    if (req.query.search) {
      query.$or = [
        { title: { $regex: req.query.search, $options: 'i' } },
        { description: { $regex: req.query.search, $options: 'i' } },
        { 'location.city': { $regex: req.query.search, $options: 'i' } }
      ];
    }

    // Location-based search
    if (req.query.latitude && req.query.longitude) {
      const radius = req.query.radius || 50; // Default 50km radius
      query['location.coordinates'] = {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [parseFloat(req.query.longitude), parseFloat(req.query.latitude)]
          },
          $maxDistance: radius * 1000 // Convert km to meters
        }
      };
    }

    // Sort options
    let sort = { createdAt: -1 }; // Default: newest first
    if (req.query.sortBy) {
      switch (req.query.sortBy) {
        case 'budget_low':
          sort = { 'budget.min': 1 };
          break;
        case 'budget_high':
          sort = { 'budget.min': -1 };
          break;
        case 'deadline':
          sort = { biddingDeadline: 1 };
          break;
        case 'urgent':
          sort = { isUrgent: -1, createdAt: -1 };
          break;
      }
    }

    const projects = await Project.find(query)
      .populate('homeowner', 'firstName lastName location rating')
      .populate('selectedContractor', 'firstName lastName contractorProfile.businessName rating')
      .sort(sort)
      .skip(skip)
      .limit(limit);

    const total = await Project.countDocuments(query);

    // Add bid count for each project
    const projectsWithBidCount = await Promise.all(
      projects.map(async (project) => {
        const bidCount = await Bid.countDocuments({ project: project._id });
        return {
          ...project.toObject(),
          bidCount
        };
      })
    );

    res.json({
      success: true,
      data: {
        projects: projectsWithBidCount,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });

  } catch (error) {
    console.error('Get projects error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch projects',
      error: error.message
    });
  }
});

// @desc    Get single project
// @route   GET /api/projects/:id
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const project = await Project.findById(req.params.id)
      .populate('homeowner', 'firstName lastName phone email location rating reviews')
      .populate('selectedContractor', 'firstName lastName contractorProfile rating')
      .populate('team.member', 'firstName lastName userType skilledWorkerProfile helperProfile');

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }

    // Check if user has access to view this project
    if (project.status === 'draft' && (!req.user || req.user._id.toString() !== project.homeowner._id.toString())) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Increment view count
    project.views += 1;
    
    // Track unique views
    if (req.user && !project.uniqueViews.some(view => view.user.toString() === req.user._id.toString())) {
      project.uniqueViews.push({
        user: req.user._id,
        viewedAt: new Date()
      });
    }

    await project.save();

    // Get bids for this project (only if user is homeowner or has access)
    let bids = [];
    if (req.user && (
      req.user._id.toString() === project.homeowner._id.toString() ||
      (project.selectedContractor && req.user._id.toString() === project.selectedContractor._id.toString()) ||
      project.team.some(member => member.member._id.toString() === req.user._id.toString())
    )) {
      bids = await Bid.find({ project: project._id })
        .populate('bidder', 'firstName lastName rating contractorProfile skilledWorkerProfile')
        .sort({ totalAmount: 1 });
    }

    res.json({
      success: true,
      data: {
        project,
        bids: bids.length > 0 ? bids : undefined
      }
    });

  } catch (error) {
    console.error('Get project error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch project',
      error: error.message
    });
  }
});

// @desc    Update project
// @route   PUT /api/projects/:id
// @access  Private (Project owner only)
router.put('/:id', protect, checkOwnership('Project'), async (req, res) => {
  try {
    const project = req.resource;

    // Don't allow updates if project is completed or cancelled
    if (['completed', 'cancelled'].includes(project.status)) {
      return res.status(400).json({
        success: false,
        message: 'Cannot update completed or cancelled projects'
      });
    }

    // Fields that can be updated
    const allowedUpdates = [
      'title', 'description', 'category', 'subCategory', 'specifications',
      'budget', 'timeline', 'images', 'documents', 'skillsRequired',
      'workingHours', 'materialSupply', 'biddingDeadline', 'isUrgent',
      'urgencyLevel', 'tags', 'weatherConsiderations', 'safetyRequirements'
    ];

    const updates = {};
    allowedUpdates.forEach(field => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    // Validate budget if being updated
    if (updates.budget && updates.budget.min >= updates.budget.max) {
      return res.status(400).json({
        success: false,
        message: 'Maximum budget must be greater than minimum budget'
      });
    }

    // Validate timeline if being updated
    if (updates.timeline) {
      const startDate = new Date(updates.timeline.startDate);
      const endDate = new Date(updates.timeline.expectedEndDate);
      
      if (startDate >= endDate) {
        return res.status(400).json({
          success: false,
          message: 'End date must be after start date'
        });
      }
    }

    const updatedProject = await Project.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true, runValidators: true }
    ).populate('homeowner', 'firstName lastName phone email');

    res.json({
      success: true,
      message: 'Project updated successfully',
      data: {
        project: updatedProject
      }
    });

  } catch (error) {
    console.error('Project update error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update project',
      error: error.message
    });
  }
});

// @desc    Delete project
// @route   DELETE /api/projects/:id
// @access  Private (Project owner only)
router.delete('/:id', protect, checkOwnership('Project'), async (req, res) => {
  try {
    const project = req.resource;

    // Don't allow deletion if project has active bids or is in progress
    if (['contractor_selected', 'in_progress'].includes(project.status)) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete project with active contractor or in progress'
      });
    }

    // Delete associated bids
    await Bid.deleteMany({ project: project._id });

    // Delete the project
    await Project.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: 'Project deleted successfully'
    });

  } catch (error) {
    console.error('Project deletion error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete project',
      error: error.message
    });
  }
});

// @desc    Publish project (make it available for bidding)
// @route   POST /api/projects/:id/publish
// @access  Private (Project owner only)
router.post('/:id/publish', protect, checkOwnership('Project'), async (req, res) => {
  try {
    const project = req.resource;

    if (project.status !== 'draft') {
      return res.status(400).json({
        success: false,
        message: 'Only draft projects can be published'
      });
    }

    // Validate required fields for publishing
    const requiredFields = ['title', 'description', 'category', 'budget', 'timeline', 'location'];
    const missingFields = requiredFields.filter(field => !project[field] || 
      (typeof project[field] === 'object' && Object.keys(project[field]).length === 0));

    if (missingFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Missing required fields: ${missingFields.join(', ')}`
      });
    }

    project.status = 'bidding';
    if (!project.biddingDeadline) {
      project.biddingDeadline = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days from now
    }

    await project.save();

    res.json({
      success: true,
      message: 'Project published successfully',
      data: {
        project
      }
    });

  } catch (error) {
    console.error('Project publish error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to publish project',
      error: error.message
    });
  }
});

// @desc    Add project update/progress
// @route   POST /api/projects/:id/updates
// @access  Private (Project team members only)
router.post('/:id/updates', protect, checkProjectAccess, [
  body('message').notEmpty().withMessage('Update message is required'),
  body('type').isIn(['progress', 'issue', 'milestone', 'payment', 'general']).withMessage('Invalid update type')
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

    const project = req.project;
    const { message, type, images } = req.body;

    const update = {
      author: req.user._id,
      message,
      type,
      images: images || [],
      createdAt: new Date()
    };

    project.updates.push(update);
    await project.save();

    // Populate the author details
    await project.populate('updates.author', 'firstName lastName userType');

    const addedUpdate = project.updates[project.updates.length - 1];

    res.json({
      success: true,
      message: 'Project update added successfully',
      data: {
        update: addedUpdate
      }
    });

  } catch (error) {
    console.error('Add project update error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to add project update',
      error: error.message
    });
  }
});

// @desc    Get project updates
// @route   GET /api/projects/:id/updates
// @access  Private (Project team members only)
router.get('/:id/updates', protect, checkProjectAccess, async (req, res) => {
  try {
    const project = await Project.findById(req.params.id)
      .populate('updates.author', 'firstName lastName userType avatar')
      .select('updates');

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const updates = project.updates
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(skip, skip + limit);

    res.json({
      success: true,
      data: {
        updates,
        pagination: {
          page,
          limit,
          total: project.updates.length,
          pages: Math.ceil(project.updates.length / limit)
        }
      }
    });

  } catch (error) {
    console.error('Get project updates error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch project updates',
      error: error.message
    });
  }
});

// @desc    Get my projects (for homeowners)
// @route   GET /api/projects/my/projects
// @access  Private (Homeowners only)
router.get('/my/projects', protect, authorize('homeowner'), async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const query = { homeowner: req.user._id };
    
    if (req.query.status) {
      query.status = req.query.status;
    }

    const projects = await Project.find(query)
      .populate('selectedContractor', 'firstName lastName contractorProfile.businessName rating')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Project.countDocuments(query);

    // Add additional info for each project
    const projectsWithInfo = await Promise.all(
      projects.map(async (project) => {
        const bidCount = await Bid.countDocuments({ project: project._id });
        return {
          ...project.toObject(),
          bidCount,
          progressPercentage: project.getProgressPercentage(),
          nextMilestone: project.getNextMilestone()
        };
      })
    );

    res.json({
      success: true,
      data: {
        projects: projectsWithInfo,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });

  } catch (error) {
    console.error('Get my projects error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch your projects',
      error: error.message
    });
  }
});

module.exports = router;