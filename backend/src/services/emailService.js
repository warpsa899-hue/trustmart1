const nodemailer = require('nodemailer');

// Create email transporter
const createTransporter = () => {
  // Validate environment variables
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.error('Email configuration missing: EMAIL_USER or EMAIL_PASS not set');
    throw new Error('Email configuration missing');
  }

  console.log('Creating email transporter with user:', process.env.EMAIL_USER);

  // Use Gmail SMTP for both development and production
  return nodemailer.createTransporter({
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
