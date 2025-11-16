const nodemailer = require('nodemailer');
const fs = require('fs');
const path = require('path');
// Removed handlebars dependency

// Create email transporter
const createTransporter = () => {
  // Validate environment variables
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.error('Email configuration missing: EMAIL_USER or EMAIL_PASS not set');
    throw new Error('Email configuration missing');
  }

  console.log('Creating email transporter with user:', process.env.EMAIL_USER);

  // Use Gmail SMTP for both development and production
  return nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 587,
    secure: false, // true for 465, false for other ports
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS.replace(/"/g, ''), // Remove quotes if present
    },
    tls: {
      rejectUnauthorized: false
    }
  });
};

// General email sending function
exports.sendEmail = async ({ to, subject, template, context }) => {
  try {
    console.log(`Attempting to send ${template} email to:`, to);
    
    const transporter = createTransporter();

    // Verify transporter connection
    await transporter.verify();
    console.log('Email transporter verified successfully');
    
    // Generate HTML content based on template
    let htmlContent;
    
    // Use template-specific content or fallback to generic template
    switch(template) {
      case 'vendor-application-confirmation':
        htmlContent = `
          <div style="max-width: 600px; margin: 0 auto; font-family: Arial, sans-serif;">
            <div style="background: linear-gradient(135deg, #1a237e 0%, #3f51b5 100%); padding: 40px 20px; text-align: center;">
              <h1 style="color: white; margin: 0; font-size: 28px;">🛒 TrustMart</h1>
              <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0 0;">Vendor Application Received</p>
            </div>
            
            <div style="padding: 40px 20px; background: #f8f9fa;">
              <h2 style="color: #333; margin-top: 0;">Thank You for Your Application</h2>
              <p style="color: #555; line-height: 1.5;">Dear ${context.name},</p>
              <p style="color: #555; line-height: 1.5;">We have received your vendor application for <strong>${context.businessName}</strong>. Our team will review your application and get back to you shortly.</p>
              <p style="color: #555; line-height: 1.5;">Application ID: <strong>${context.applicationId}</strong></p>
              <p style="color: #555; line-height: 1.5;">If you have any questions, please contact our support team.</p>
            </div>
            
            <div style="padding: 20px; text-align: center; color: #777; font-size: 12px; background: #f1f1f1;">
              <p>&copy; ${new Date().getFullYear()} TrustMart. All rights reserved.</p>
            </div>
          </div>
        `;
        break;
        
      case 'admin-vendor-application-notification':
        htmlContent = `
          <div style="max-width: 600px; margin: 0 auto; font-family: Arial, sans-serif;">
            <div style="background: linear-gradient(135deg, #1a237e 0%, #3f51b5 100%); padding: 40px 20px; text-align: center;">
              <h1 style="color: white; margin: 0; font-size: 28px;">🛒 TrustMart Admin</h1>
              <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0 0;">New Vendor Application</p>
            </div>
            
            <div style="padding: 40px 20px; background: #f8f9fa;">
              <h2 style="color: #333; margin-top: 0;">New Vendor Application Submitted</h2>
              <p style="color: #555; line-height: 1.5;">A new vendor application has been submitted and requires review:</p>
              <ul style="color: #555; line-height: 1.5;">
                <li><strong>Applicant:</strong> ${context.applicantName} (${context.applicantEmail})</li>
                <li><strong>Business Name:</strong> ${context.businessName}</li>
                <li><strong>Application ID:</strong> ${context.applicationId}</li>
              </ul>
              <p style="color: #555; line-height: 1.5;">Please log in to the admin dashboard to review this application.</p>
              <div style="text-align: center; margin-top: 30px;">
                <a href="${process.env.ADMIN_URL || 'http://localhost:3000'}/admin/vendor-applications/${context.applicationId}" style="background-color: #3f51b5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; font-weight: bold;">Review Application</a>
              </div>
            </div>
            
            <div style="padding: 20px; text-align: center; color: #777; font-size: 12px; background: #f1f1f1;">
              <p>&copy; ${new Date().getFullYear()} TrustMart. All rights reserved.</p>
            </div>
          </div>
        `;
        break;
        
      case 'vendor-application-approved':
        htmlContent = `
          <div style="max-width: 600px; margin: 0 auto; font-family: Arial, sans-serif;">
            <div style="background: linear-gradient(135deg, #1a237e 0%, #3f51b5 100%); padding: 40px 20px; text-align: center;">
              <h1 style="color: white; margin: 0; font-size: 28px;">🛒 TrustMart</h1>
              <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0 0;">Vendor Application Approved</p>
            </div>
            
            <div style="padding: 40px 20px; background: #f8f9fa;">
              <h2 style="color: #333; margin-top: 0;">Congratulations!</h2>
              <p style="color: #555; line-height: 1.5;">Dear ${context.name},</p>
              <p style="color: #555; line-height: 1.5;">We are pleased to inform you that your vendor application for <strong>${context.businessName}</strong> has been approved!</p>
              ${context.notes ? `<p style="color: #555; line-height: 1.5;"><strong>Notes:</strong> ${context.notes}</p>` : ''}
              <p style="color: #555; line-height: 1.5;">You can now log in to your account and start setting up your store and adding products.</p>
              <div style="text-align: center; margin-top: 30px;">
                <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/vendor-dashboard" style="background-color: #3f51b5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; font-weight: bold;">Go to Vendor Dashboard</a>
              </div>
            </div>
            
            <div style="padding: 20px; text-align: center; color: #777; font-size: 12px; background: #f1f1f1;">
              <p>&copy; ${new Date().getFullYear()} TrustMart. All rights reserved.</p>
            </div>
          </div>
        `;
        break;
        
      case 'vendor-application-rejected':
        htmlContent = `
          <div style="max-width: 600px; margin: 0 auto; font-family: Arial, sans-serif;">
            <div style="background: linear-gradient(135deg, #1a237e 0%, #3f51b5 100%); padding: 40px 20px; text-align: center;">
              <h1 style="color: white; margin: 0; font-size: 28px;">🛒 TrustMart</h1>
              <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0 0;">Vendor Application Status Update</p>
            </div>
            
            <div style="padding: 40px 20px; background: #f8f9fa;">
              <h2 style="color: #333; margin-top: 0;">Application Status Update</h2>
              <p style="color: #555; line-height: 1.5;">Dear ${context.name},</p>
              <p style="color: #555; line-height: 1.5;">Thank you for your interest in becoming a vendor on TrustMart. After careful review, we regret to inform you that your application for <strong>${context.businessName}</strong> has not been approved at this time.</p>
              <p style="color: #555; line-height: 1.5;"><strong>Reason:</strong> ${context.rejectionReason}</p>
              ${context.notes ? `<p style="color: #555; line-height: 1.5;"><strong>Additional Notes:</strong> ${context.notes}</p>` : ''}
              <p style="color: #555; line-height: 1.5;">You are welcome to submit a new application addressing the issues mentioned above.</p>
              <p style="color: #555; line-height: 1.5;">If you have any questions, please contact our support team.</p>
            </div>
            
            <div style="padding: 20px; text-align: center; color: #777; font-size: 12px; background: #f1f1f1;">
              <p>&copy; ${new Date().getFullYear()} TrustMart. All rights reserved.</p>
            </div>
          </div>
        `;
        break;
        
      default:
        htmlContent = `
          <div style="max-width: 600px; margin: 0 auto; font-family: Arial, sans-serif;">
            <div style="background: linear-gradient(135deg, #1a237e 0%, #3f51b5 100%); padding: 40px 20px; text-align: center;">
              <h1 style="color: white; margin: 0; font-size: 28px;">🛒 TrustMart</h1>
            </div>
            
            <div style="padding: 40px 20px; background: #f8f9fa;">
              <h2 style="color: #333; margin-top: 0;">${subject}</h2>
              <p style="color: #555; line-height: 1.5;">Hello,</p>
              <p style="color: #555; line-height: 1.5;">${JSON.stringify(context)}</p>
            </div>
            
            <div style="padding: 20px; text-align: center; color: #777; font-size: 12px; background: #f1f1f1;">
              <p>&copy; ${new Date().getFullYear()} TrustMart. All rights reserved.</p>
            </div>
          </div>
        `;
    }
    
    const mailOptions = {
      from: `TrustMart <${process.env.EMAIL_USER}>`,
      to: to,
      subject: subject,
      html: htmlContent
    };
    
    const info = await transporter.sendMail(mailOptions);
    console.log('Email sent successfully:', info.messageId);
    return info;
  } catch (error) {
    console.error('Error sending email:', error);
    throw error;
  }
};

exports.sendPasswordResetEmail = async (email, name, resetURL) => {
  try {
    console.log('Attempting to send password reset email to:', email);
    console.log('Reset URL:', resetURL);
    
    const transporter = createTransporter();

    // Verify transporter connection
    await transporter.verify();
    console.log('Email transporter verified successfully');

    const mailOptions = {
      from: `TrustMart <${process.env.EMAIL_USER}>`,
      to: email,
      subject: 'Reset Your TrustMart Password',
      html: `
        <div style="max-width: 600px; margin: 0 auto; font-family: Arial, sans-serif;">
          <div style="background: linear-gradient(135deg, #1a237e 0%, #3f51b5 100%); padding: 40px 20px; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 28px;">🛒 TrustMart</h1>
            <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0 0;">Password Reset Request</p>
          </div>
          
          <div style="padding: 40px 20px; background: #f8f9fa;">
            <h2 style="color: #1a237e; margin: 0 0 20px 0;">Hi ${name},</h2>
            
            <p style="color: #333; line-height: 1.6; margin: 0 0 20px 0;">
              We received a request to reset your password for your TrustMart account. 
              If you made this request, click the button below to reset your password.
            </p>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="${resetURL}" 
                 style="background: #ff6f00; color: white; padding: 15px 30px; 
                        text-decoration: none; border-radius: 5px; font-weight: bold;
                        display: inline-block;">
                Reset My Password
              </a>
            </div>
            
            <p style="color: #666; font-size: 14px; line-height: 1.6; margin: 20px 0;">
              If the button above doesn't work, copy and paste this link into your browser:<br>
              <span style="color: #1a237e; word-break: break-all;">${resetURL}</span>
            </p>
            
            <p style="color: #666; font-size: 14px; line-height: 1.6; margin: 20px 0 0 0;">
              If you didn't request a password reset, you can safely ignore this email. 
              Your password will remain unchanged.
            </p>
            
            <div style="border-top: 1px solid #ddd; margin-top: 30px; padding-top: 20px;">
              <p style="color: #999; font-size: 12px; margin: 0;">
                This link will expire in 10 minutes for security reasons.
              </p>
            </div>
          </div>
          
          <div style="background: #1a237e; padding: 20px; text-align: center;">
            <p style="color: rgba(255,255,255,0.7); margin: 0; font-size: 14px;">
              © 2025 TrustMart. All rights reserved.
            </p>
          </div>
        </div>
      `,
    };

    const info = await transporter.sendMail(mailOptions);

    console.log('✅ Password reset email sent successfully to:', email);
    console.log('Message ID:', info.messageId);
    
    if (process.env.NODE_ENV !== 'production') {
      console.log('Preview URL:', nodemailer.getTestMessageUrl(info));
    }

    return true;
  } catch (error) {
    console.error('❌ Email sending failed:', error.message);
    console.error('Full error:', error);
    
    // Provide more specific error messages
    if (error.code === 'EAUTH') {
      throw new Error('Email authentication failed. Please check EMAIL_USER and EMAIL_PASS in .env');
    } else if (error.code === 'ECONNECTION') {
      throw new Error('Could not connect to email server. Please check your internet connection.');
    }
    
    throw new Error(`Failed to send email: ${error.message}`);
  }
};
