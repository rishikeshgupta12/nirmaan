const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Protect routes - verify JWT token
const protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      // Get token from header
      token = req.headers.authorization.split(' ')[1];

      // Verify token
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // Get user from token
      req.user = await User.findById(decoded.id).select('-password');

      if (!req.user) {
        return res.status(401).json({ message: 'User not found' });
      }

      if (!req.user.isActive) {
        return res.status(401).json({ message: 'Account is deactivated' });
      }

      next();
    } catch (error) {
      console.error('Token verification error:', error);
      return res.status(401).json({ message: 'Not authorized, token failed' });
    }
  }

  if (!token) {
    return res.status(401).json({ message: 'Not authorized, no token' });
  }
};

// Authorize specific user types
const authorize = (...userTypes) => {
  return (req, res, next) => {
    if (!userTypes.includes(req.user.userType)) {
      return res.status(403).json({
        message: `User type ${req.user.userType} is not authorized to access this route`
      });
    }
    next();
  };
};

// Check if user is verified
const requireVerification = (req, res, next) => {
  if (!req.user.isVerified) {
    return res.status(403).json({
      message: 'Account verification required to access this resource'
    });
  }
  next();
};

// Check if user owns the resource
const checkOwnership = (model, resourceIdParam = 'id') => {
  return async (req, res, next) => {
    try {
      const Model = require(`../models/${model}`);
      const resourceId = req.params[resourceIdParam];
      const resource = await Model.findById(resourceId);

      if (!resource) {
        return res.status(404).json({ message: `${model} not found` });
      }

      // Check ownership based on model type
      let isOwner = false;
      
      if (model === 'Project') {
        isOwner = resource.homeowner.toString() === req.user._id.toString();
      } else if (model === 'Bid') {
        isOwner = resource.bidder.toString() === req.user._id.toString();
      } else if (model === 'User') {
        isOwner = resource._id.toString() === req.user._id.toString();
      }

      if (!isOwner) {
        return res.status(403).json({ message: 'Not authorized to access this resource' });
      }

      req.resource = resource;
      next();
    } catch (error) {
      console.error('Ownership check error:', error);
      return res.status(500).json({ message: 'Server error during ownership check' });
    }
  };
};

// Check if user is part of project team
const checkProjectAccess = async (req, res, next) => {
  try {
    const Project = require('../models/Project');
    const projectId = req.params.projectId || req.body.projectId;
    
    if (!projectId) {
      return res.status(400).json({ message: 'Project ID is required' });
    }

    const project = await Project.findById(projectId);
    
    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    const userId = req.user._id.toString();
    const isHomeowner = project.homeowner.toString() === userId;
    const isSelectedContractor = project.selectedContractor && project.selectedContractor.toString() === userId;
    const isTeamMember = project.team.some(member => member.member.toString() === userId && member.isActive);

    if (!isHomeowner && !isSelectedContractor && !isTeamMember) {
      return res.status(403).json({ message: 'Not authorized to access this project' });
    }

    req.project = project;
    next();
  } catch (error) {
    console.error('Project access check error:', error);
    return res.status(500).json({ message: 'Server error during project access check' });
  }
};

// Rate limiting for sensitive operations
const sensitiveOperationLimit = (req, res, next) => {
  // This would integrate with express-rate-limit for specific operations
  // For now, we'll just pass through
  next();
};

// Generate JWT token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '7d'
  });
};

// Verify refresh token
const verifyRefreshToken = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    
    if (!refreshToken) {
      return res.status(401).json({ message: 'Refresh token is required' });
    }

    const decoded = jwt.verify(refreshToken, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');

    if (!user || user.refreshToken !== refreshToken) {
      return res.status(401).json({ message: 'Invalid refresh token' });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error('Refresh token verification error:', error);
    return res.status(401).json({ message: 'Invalid refresh token' });
  }
};

module.exports = {
  protect,
  authorize,
  requireVerification,
  checkOwnership,
  checkProjectAccess,
  sensitiveOperationLimit,
  generateToken,
  verifyRefreshToken
};