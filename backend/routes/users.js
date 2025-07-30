const express = require('express');
const { query, validationResult } = require('express-validator');
const User = require('../models/User');
const Project = require('../models/Project');
const Bid = require('../models/Bid');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// @desc    Search contractors/workers
// @route   GET /api/users/search
// @access  Public
router.get('/search', [
  query('userType').isIn(['contractor', 'skilled_worker', 'helper']).withMessage('Invalid user type'),
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Limit must be between 1 and 50')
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

    let query = {
      userType: req.query.userType,
      isActive: true,
      isVerified: true
    };

    // Apply filters
    if (req.query.city) {
      query['location.city'] = { $regex: req.query.city, $options: 'i' };
    }

    if (req.query.skills && req.query.userType === 'skilled_worker') {
      const skills = req.query.skills.split(',');
      query['skilledWorkerProfile.skills'] = { $in: skills };
    }

    if (req.query.specializations && req.query.userType === 'contractor') {
      const specializations = req.query.specializations.split(',');
      query['contractorProfile.specializations'] = { $in: specializations };
    }

    if (req.query.minRating) {
      query['rating.average'] = { $gte: parseFloat(req.query.minRating) };
    }

    if (req.query.search) {
      query.$or = [
        { firstName: { $regex: req.query.search, $options: 'i' } },
        { lastName: { $regex: req.query.search, $options: 'i' } },
        { 'contractorProfile.businessName': { $regex: req.query.search, $options: 'i' } }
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
          $maxDistance: radius * 1000
        }
      };
    }

    // Sort options
    let sort = { 'rating.average': -1, createdAt: -1 };
    if (req.query.sortBy) {
      switch (req.query.sortBy) {
        case 'rating':
          sort = { 'rating.average': -1 };
          break;
        case 'experience':
          if (req.query.userType === 'contractor') {
            sort = { 'contractorProfile.experienceYears': -1 };
          } else if (req.query.userType === 'skilled_worker') {
            sort = { 'skilledWorkerProfile.experienceYears': -1 };
          }
          break;
        case 'recent':
          sort = { createdAt: -1 };
          break;
        case 'projects':
          sort = { 'contractorProfile.completedProjects': -1 };
          break;
      }
    }

    const users = await User.find(query)
      .select('-password -refreshToken -resetPasswordToken -phoneVerificationOTP')
      .sort(sort)
      .skip(skip)
      .limit(limit);

    const total = await User.countDocuments(query);

    // Get profile data for each user
    const usersWithProfiles = users.map(user => user.getProfile());

    res.json({
      success: true,
      data: {
        users: usersWithProfiles,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });

  } catch (error) {
    console.error('User search error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to search users',
      error: error.message
    });
  }
});

// @desc    Get user profile by ID
// @route   GET /api/users/:id
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select('-password -refreshToken -resetPasswordToken -phoneVerificationOTP -paymentInfo');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    if (!user.isActive) {
      return res.status(404).json({
        success: false,
        message: 'User profile not available'
      });
    }

    // Get additional stats
    let stats = {};
    
    if (user.userType === 'contractor') {
      const completedProjects = await Project.countDocuments({
        selectedContractor: user._id,
        status: 'completed'
      });
      
      const ongoingProjects = await Project.countDocuments({
        selectedContractor: user._id,
        status: 'in_progress'
      });

      stats = { completedProjects, ongoingProjects };
    } else if (user.userType === 'skilled_worker') {
      const completedJobs = await Project.countDocuments({
        'team.member': user._id,
        status: 'completed'
      });

      stats = { completedJobs };
    }

    res.json({
      success: true,
      data: {
        user: user.getProfile(),
        stats
      }
    });

  } catch (error) {
    console.error('Get user profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch user profile',
      error: error.message
    });
  }
});

// @desc    Get user reviews
// @route   GET /api/users/:id/reviews
// @access  Public
router.get('/:id/reviews', async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Get reviews with pagination
    const reviews = user.reviews
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(skip, skip + limit);

    // Populate reviewer details
    await User.populate(reviews, {
      path: 'reviewerId',
      select: 'firstName lastName avatar'
    });

    // Populate project details
    await Project.populate(reviews, {
      path: 'projectId',
      select: 'title category'
    });

    res.json({
      success: true,
      data: {
        reviews,
        pagination: {
          page,
          limit,
          total: user.reviews.length,
          pages: Math.ceil(user.reviews.length / limit)
        },
        summary: {
          averageRating: user.rating.average,
          totalReviews: user.rating.count
        }
      }
    });

  } catch (error) {
    console.error('Get user reviews error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch user reviews',
      error: error.message
    });
  }
});

// @desc    Get contractor portfolio
// @route   GET /api/users/:id/portfolio
// @access  Public
router.get('/:id/portfolio', async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    
    if (!user || user.userType !== 'contractor') {
      return res.status(404).json({
        success: false,
        message: 'Contractor not found'
      });
    }

    const portfolio = user.contractorProfile?.portfolio || [];

    res.json({
      success: true,
      data: {
        portfolio
      }
    });

  } catch (error) {
    console.error('Get portfolio error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch portfolio',
      error: error.message
    });
  }
});

// @desc    Get available workers by location and skills
// @route   GET /api/users/workers/available
// @access  Private (Contractors only)
router.get('/workers/available', protect, authorize('contractor'), async (req, res) => {
  try {
    const { skills, latitude, longitude, radius = 25 } = req.query;

    let query = {
      userType: { $in: ['skilled_worker', 'helper'] },
      isActive: true,
      isVerified: true
    };

    // Filter by skills for skilled workers
    if (skills) {
      const skillsArray = skills.split(',');
      query.$or = [
        { 
          userType: 'skilled_worker',
          'skilledWorkerProfile.skills': { $in: skillsArray },
          'skilledWorkerProfile.currentStatus': 'available'
        },
        {
          userType: 'helper',
          'helperProfile.currentStatus': 'available'
        }
      ];
    } else {
      query.$or = [
        { 
          userType: 'skilled_worker',
          'skilledWorkerProfile.currentStatus': 'available'
        },
        {
          userType: 'helper',
          'helperProfile.currentStatus': 'available'
        }
      ];
    }

    // Location-based search
    if (latitude && longitude) {
      query['location.coordinates'] = {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [parseFloat(longitude), parseFloat(latitude)]
          },
          $maxDistance: radius * 1000
        }
      };
    }

    const workers = await User.find(query)
      .select('-password -refreshToken -resetPasswordToken -phoneVerificationOTP')
      .sort({ 'rating.average': -1 })
      .limit(50);

    const workersWithProfiles = workers.map(worker => worker.getProfile());

    res.json({
      success: true,
      data: {
        workers: workersWithProfiles
      }
    });

  } catch (error) {
    console.error('Get available workers error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch available workers',
      error: error.message
    });
  }
});

// @desc    Update user availability status
// @route   PUT /api/users/availability
// @access  Private (Workers only)
router.put('/availability', protect, authorize('skilled_worker', 'helper'), async (req, res) => {
  try {
    const { status } = req.body;

    if (!['available', 'busy', 'unavailable'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid availability status'
      });
    }

    const user = await User.findById(req.user._id);

    if (user.userType === 'skilled_worker') {
      user.skilledWorkerProfile.currentStatus = status;
    } else if (user.userType === 'helper') {
      user.helperProfile.currentStatus = status;
    }

    await user.save();

    res.json({
      success: true,
      message: 'Availability status updated successfully',
      data: {
        status
      }
    });

  } catch (error) {
    console.error('Update availability error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update availability status',
      error: error.message
    });
  }
});

// @desc    Get user dashboard stats
// @route   GET /api/users/dashboard/stats
// @access  Private
router.get('/dashboard/stats', protect, async (req, res) => {
  try {
    let stats = {};

    switch (req.user.userType) {
      case 'homeowner':
        const totalProjects = await Project.countDocuments({ homeowner: req.user._id });
        const activeProjects = await Project.countDocuments({ 
          homeowner: req.user._id, 
          status: { $in: ['bidding', 'contractor_selected', 'in_progress'] }
        });
        const completedProjects = await Project.countDocuments({ 
          homeowner: req.user._id, 
          status: 'completed' 
        });

        stats = {
          totalProjects,
          activeProjects,
          completedProjects,
          totalSpent: req.user.earnings?.total || 0
        };
        break;

      case 'contractor':
        const totalBids = await Bid.countDocuments({ bidder: req.user._id });
        const wonBids = await Bid.countDocuments({ 
          bidder: req.user._id, 
          status: 'selected' 
        });
        const activeProjects = await Project.countDocuments({ 
          selectedContractor: req.user._id, 
          status: 'in_progress' 
        });
        const completedProjects = await Project.countDocuments({ 
          selectedContractor: req.user._id, 
          status: 'completed' 
        });

        stats = {
          totalBids,
          wonBids,
          activeProjects,
          completedProjects,
          totalEarnings: req.user.earnings?.total || 0,
          thisMonthEarnings: req.user.earnings?.thisMonth || 0,
          winRate: totalBids > 0 ? ((wonBids / totalBids) * 100).toFixed(1) : 0
        };
        break;

      case 'skilled_worker':
      case 'helper':
        const totalJobs = await Project.countDocuments({ 
          'team.member': req.user._id 
        });
        const activeJobs = await Project.countDocuments({ 
          'team.member': req.user._id, 
          status: 'in_progress' 
        });
        const completedJobs = await Project.countDocuments({ 
          'team.member': req.user._id, 
          status: 'completed' 
        });

        stats = {
          totalJobs,
          activeJobs,
          completedJobs,
          totalEarnings: req.user.earnings?.total || 0,
          thisMonthEarnings: req.user.earnings?.thisMonth || 0,
          currentStatus: req.user.userType === 'skilled_worker' 
            ? req.user.skilledWorkerProfile?.currentStatus 
            : req.user.helperProfile?.currentStatus
        };
        break;
    }

    res.json({
      success: true,
      data: {
        stats
      }
    });

  } catch (error) {
    console.error('Get dashboard stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch dashboard stats',
      error: error.message
    });
  }
});

module.exports = router;