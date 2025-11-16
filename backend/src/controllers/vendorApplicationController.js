const VendorApplication = require('../models/VendorApplication');
const User = require('../models/User');
const Vendor = require('../models/Vendor');
const { sendEmail } = require('../services/emailService');

// @desc    Submit vendor application
// @route   POST /api/vendor-applications
// @access  Private
const submitApplication = async (req, res) => {
  try {
    // Check if user already has a pending application
    const existingApplication = await VendorApplication.findOne({ 
      user: req.user.id,
      status: 'pending'
    });

    if (existingApplication) {
      return res.status(400).json({ 
        message: 'You already have a pending application. Please wait for review.' 
      });
    }

    // Create new application
    const application = new VendorApplication({
      user: req.user.id,
      businessName: req.body.businessName,
      businessDescription: req.body.businessDescription,
      contactEmail: req.body.contactEmail || req.user.email,
      contactPhone: req.body.contactPhone,
      address: {
        street: req.body.street,
        city: req.body.city,
        state: req.body.state,
        postalCode: req.body.postalCode,
        country: req.body.country || 'South Africa',
      },
      businessType: req.body.businessType,
      taxNumber: req.body.taxNumber,
      documents: req.body.documents || []
    });

    await application.save();

    // Send confirmation email to applicant
    await sendEmail({
      to: req.user.email,
      subject: 'Vendor Application Received',
      template: 'vendor-application-confirmation',
      context: {
        name: req.user.name,
        businessName: req.body.businessName,
        applicationId: application._id
      }
    });

    // Send notification to admin(s)
    const adminEmails = process.env.ADMIN_EMAILS ? 
      process.env.ADMIN_EMAILS.split(',') : 
      ['admin@example.com'];

    await sendEmail({
      to: adminEmails,
      subject: 'New Vendor Application Submitted',
      template: 'admin-vendor-application-notification',
      context: {
        applicantName: req.user.name,
        applicantEmail: req.user.email,
        businessName: req.body.businessName,
        applicationId: application._id
      }
    });

    res.status(201).json({ 
      message: 'Application submitted successfully',
      application
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Get user's applications
// @route   GET /api/vendor-applications/my-applications
// @access  Private
const getMyApplications = async (req, res) => {
  try {
    const applications = await VendorApplication.find({ user: req.user.id })
      .sort({ createdAt: -1 });
    
    res.json(applications);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Get all applications (admin only)
// @route   GET /api/vendor-applications
// @access  Private (Admin)
const getAllApplications = async (req, res) => {
  try {
    const { status, reviewer } = req.query;
    const query = {};
    
    if (status) {
      query.status = status;
    }
    
    if (reviewer === 'assigned') {
      query.reviewerId = { $ne: null };
    } else if (reviewer === 'unassigned') {
      query.reviewerId = null;
    } else if (reviewer === 'me') {
      query.reviewerId = req.user.id;
    }

    const applications = await VendorApplication.find(query)
      .populate('user', 'name email')
      .populate('reviewerId', 'name email')
      .sort({ createdAt: -1 });
    
    res.json(applications);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Get application by ID
// @route   GET /api/vendor-applications/:id
// @access  Private (Admin or Owner)
const getApplicationById = async (req, res) => {
  try {
    const application = await VendorApplication.findById(req.params.id)
      .populate('user', 'name email')
      .populate('reviewerId', 'name email');
    
    if (!application) {
      return res.status(404).json({ message: 'Application not found' });
    }

    // Check if user is admin or application owner
    if (req.user.role !== 'admin' && application.user._id.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    
    res.json(application);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Assign reviewer to application
// @route   PUT /api/vendor-applications/:id/assign
// @access  Private (Admin)
const assignReviewer = async (req, res) => {
  try {
    const { reviewerId } = req.body;
    
    // Validate reviewer exists and is admin
    const reviewer = await User.findById(reviewerId);
    if (!reviewer || reviewer.role !== 'admin') {
      return res.status(400).json({ message: 'Invalid reviewer' });
    }
    
    const application = await VendorApplication.findByIdAndUpdate(
      req.params.id,
      { reviewerId },
      { new: true }
    ).populate('user', 'name email').populate('reviewerId', 'name email');
    
    if (!application) {
      return res.status(404).json({ message: 'Application not found' });
    }
    
    res.json(application);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Approve application
// @route   PUT /api/vendor-applications/:id/approve
// @access  Private (Admin)
const approveApplication = async (req, res) => {
  try {
    const application = await VendorApplication.findById(req.params.id)
      .populate('user', 'name email');
    
    if (!application) {
      return res.status(404).json({ message: 'Application not found' });
    }
    
    if (application.status !== 'pending') {
      return res.status(400).json({ 
        message: `Application is already ${application.status}` 
      });
    }
    
    // Update application status
    application.status = 'approved';
    application.reviewerId = req.user.id;
    application.reviewedAt = Date.now();
    application.notes = req.body.notes || null;
    
    await application.save();
    
    // Update user role to vendor
    await User.findByIdAndUpdate(
      application.user._id,
      { role: 'vendor' }
    );
    
    // Create vendor profile
    const vendor = new Vendor({
      name: application.businessName,
      description: application.businessDescription,
      contactEmail: application.contactEmail,
      contactPhone: application.contactPhone,
      address: application.address,
      businessType: application.businessType,
      taxNumber: application.taxNumber,
      status: 'active',
      ownerId: application.user._id.toString()
    });
    
    await vendor.save();
    
    // Send approval email
    await sendEmail({
      to: application.user.email,
      subject: 'Vendor Application Approved',
      template: 'vendor-application-approved',
      context: {
        name: application.user.name,
        businessName: application.businessName,
        notes: application.notes
      }
    });
    
    res.json({ 
      message: 'Application approved successfully',
      application,
      vendor
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Reject application
// @route   PUT /api/vendor-applications/:id/reject
// @access  Private (Admin)
const rejectApplication = async (req, res) => {
  try {
    if (!req.body.rejectionReason) {
      return res.status(400).json({ message: 'Rejection reason is required' });
    }
    
    const application = await VendorApplication.findById(req.params.id)
      .populate('user', 'name email');
    
    if (!application) {
      return res.status(404).json({ message: 'Application not found' });
    }
    
    if (application.status !== 'pending') {
      return res.status(400).json({ 
        message: `Application is already ${application.status}` 
      });
    }
    
    // Update application status
    application.status = 'rejected';
    application.reviewerId = req.user.id;
    application.reviewedAt = Date.now();
    application.rejectionReason = req.body.rejectionReason;
    application.notes = req.body.notes || null;
    
    await application.save();
    
    // Send rejection email
    await sendEmail({
      to: application.user.email,
      subject: 'Vendor Application Status Update',
      template: 'vendor-application-rejected',
      context: {
        name: application.user.name,
        businessName: application.businessName,
        rejectionReason: application.rejectionReason,
        notes: application.notes
      }
    });
    
    res.json({ 
      message: 'Application rejected',
      application
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ message: 'Server Error' });
  }
};

module.exports = {
  submitApplication,
  getMyApplications,
  getAllApplications,
  getApplicationById,
  assignReviewer,
  approveApplication,
  rejectApplication
};