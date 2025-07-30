const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  // Chat Information
  chatId: {
    type: String,
    required: true,
    index: true
  },
  chatType: {
    type: String,
    enum: ['direct', 'project_group', 'team_group'],
    required: true
  },

  // Message Details
  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  recipients: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    readAt: Date,
    deliveredAt: Date
  }],

  // Message Content
  messageType: {
    type: String,
    enum: ['text', 'image', 'document', 'audio', 'video', 'location', 'contact', 'bid_update', 'project_update', 'payment_update'],
    default: 'text'
  },
  content: {
    text: String,
    media: [{
      type: String, // 'image', 'document', 'audio', 'video'
      url: String,
      filename: String,
      size: Number,
      mimeType: String,
      thumbnail: String // for videos and documents
    }],
    location: {
      latitude: Number,
      longitude: Number,
      address: String
    },
    contact: {
      name: String,
      phone: String,
      email: String
    }
  },

  // Related Context
  relatedProject: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project'
  },
  relatedBid: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Bid'
  },

  // Message Status
  status: {
    type: String,
    enum: ['sent', 'delivered', 'read', 'failed'],
    default: 'sent'
  },
  isEdited: {
    type: Boolean,
    default: false
  },
  editedAt: Date,
  originalContent: String,

  // Reply and Threading
  replyTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Message'
  },
  threadId: String,
  isThreadStarter: {
    type: Boolean,
    default: false
  },

  // Message Metadata
  language: {
    type: String,
    default: 'hindi'
  },
  translatedContent: [{
    language: String,
    text: String,
    translatedAt: Date
  }],
  
  // System Messages
  isSystemMessage: {
    type: Boolean,
    default: false
  },
  systemMessageType: {
    type: String,
    enum: ['project_created', 'bid_submitted', 'bid_accepted', 'payment_made', 'milestone_completed', 'user_joined', 'user_left']
  },

  // Message Priority and Flags
  priority: {
    type: String,
    enum: ['low', 'normal', 'high', 'urgent'],
    default: 'normal'
  },
  isImportant: {
    type: Boolean,
    default: false
  },
  isPinned: {
    type: Boolean,
    default: false
  },
  pinnedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  pinnedAt: Date,

  // Reactions and Interactions
  reactions: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    emoji: String,
    addedAt: {
      type: Date,
      default: Date.now
    }
  }],
  mentions: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    position: Number // Position in text where mention starts
  }],

  // Delivery and Read Receipts
  deliveryReceipts: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    deliveredAt: {
      type: Date,
      default: Date.now
    }
  }],
  readReceipts: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    readAt: {
      type: Date,
      default: Date.now
    }
  }],

  // Message Scheduling
  scheduledFor: Date,
  isScheduled: {
    type: Boolean,
    default: false
  },

  // Encryption (for future implementation)
  isEncrypted: {
    type: Boolean,
    default: false
  },
  encryptionKeyId: String,

  // Message Expiry
  expiresAt: Date,
  isExpired: {
    type: Boolean,
    default: false
  }

}, {
  timestamps: true
});

// Indexes for better performance
messageSchema.index({ chatId: 1, createdAt: -1 });
messageSchema.index({ sender: 1 });
messageSchema.index({ 'recipients.user': 1 });
messageSchema.index({ relatedProject: 1 });
messageSchema.index({ relatedBid: 1 });
messageSchema.index({ replyTo: 1 });
messageSchema.index({ threadId: 1 });
messageSchema.index({ scheduledFor: 1 });
messageSchema.index({ expiresAt: 1 });

// Virtual for message age
messageSchema.virtual('messageAge').get(function() {
  return Date.now() - this.createdAt.getTime();
});

// Virtual for unread count by user
messageSchema.virtual('isUnreadBy').get(function() {
  return function(userId) {
    const receipt = this.readReceipts.find(r => r.user.toString() === userId.toString());
    return !receipt;
  };
});

// Method to mark message as read by user
messageSchema.methods.markAsRead = function(userId) {
  const existingReceipt = this.readReceipts.find(r => r.user.toString() === userId.toString());
  if (!existingReceipt) {
    this.readReceipts.push({
      user: userId,
      readAt: new Date()
    });
    
    // Update recipient read status
    const recipient = this.recipients.find(r => r.user.toString() === userId.toString());
    if (recipient) {
      recipient.readAt = new Date();
    }
  }
  return this.save();
};

// Method to mark message as delivered to user
messageSchema.methods.markAsDelivered = function(userId) {
  const existingReceipt = this.deliveryReceipts.find(r => r.user.toString() === userId.toString());
  if (!existingReceipt) {
    this.deliveryReceipts.push({
      user: userId,
      deliveredAt: new Date()
    });
    
    // Update recipient delivery status
    const recipient = this.recipients.find(r => r.user.toString() === userId.toString());
    if (recipient) {
      recipient.deliveredAt = new Date();
    }
  }
  return this.save();
};

// Method to add reaction
messageSchema.methods.addReaction = function(userId, emoji) {
  const existingReaction = this.reactions.find(r => 
    r.user.toString() === userId.toString() && r.emoji === emoji
  );
  
  if (!existingReaction) {
    this.reactions.push({
      user: userId,
      emoji: emoji
    });
  }
  return this.save();
};

// Method to remove reaction
messageSchema.methods.removeReaction = function(userId, emoji) {
  this.reactions = this.reactions.filter(r => 
    !(r.user.toString() === userId.toString() && r.emoji === emoji)
  );
  return this.save();
};

// Method to edit message content
messageSchema.methods.editContent = function(newContent) {
  this.originalContent = this.content.text;
  this.content.text = newContent;
  this.isEdited = true;
  this.editedAt = new Date();
  return this.save();
};

// Static method to get chat messages with pagination
messageSchema.statics.getChatMessages = function(chatId, page = 1, limit = 50) {
  const skip = (page - 1) * limit;
  
  return this.find({ chatId })
    .populate('sender', 'firstName lastName avatar userType')
    .populate('replyTo', 'content.text sender')
    .populate('mentions.user', 'firstName lastName')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);
};

// Static method to get unread messages count for user
messageSchema.statics.getUnreadCount = function(userId, chatId = null) {
  const query = {
    'recipients.user': userId,
    'recipients.readAt': { $exists: false },
    sender: { $ne: userId }
  };
  
  if (chatId) {
    query.chatId = chatId;
  }
  
  return this.countDocuments(query);
};

// Static method to mark all messages in chat as read
messageSchema.statics.markChatAsRead = function(chatId, userId) {
  return this.updateMany(
    {
      chatId: chatId,
      'recipients.user': userId,
      'recipients.readAt': { $exists: false }
    },
    {
      $set: {
        'recipients.$.readAt': new Date()
      },
      $addToSet: {
        readReceipts: {
          user: userId,
          readAt: new Date()
        }
      }
    }
  );
};

// Pre-save middleware to handle message expiry
messageSchema.pre('save', function(next) {
  if (this.expiresAt && new Date() > this.expiresAt) {
    this.isExpired = true;
  }
  next();
});

// Pre-save middleware to generate chatId if not provided
messageSchema.pre('save', function(next) {
  if (!this.chatId && this.relatedProject) {
    this.chatId = `project_${this.relatedProject}`;
  } else if (!this.chatId && this.sender && this.recipients.length === 1) {
    // Generate direct chat ID
    const users = [this.sender.toString(), this.recipients[0].user.toString()].sort();
    this.chatId = `direct_${users.join('_')}`;
  }
  next();
});

module.exports = mongoose.model('Message', messageSchema);