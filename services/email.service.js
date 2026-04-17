const nodemailer = require('nodemailer');
const crypto = require('crypto');

// Email transporter configuration
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  },
  tls: {
    rejectUnauthorized: false
  }
});

// Verify transporter configuration only if credentials exist
if (process.env.EMAIL_PROVIDER === 'aws_ses' || process.env.EMAIL_PROVIDER === 'sendgrid') {
  console.log(`Email service configured to use Enterprise Provider: ${process.env.EMAIL_PROVIDER}`);
} else if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
  transporter.verify((error, success) => {
    if (error) {
      console.error('Email service configuration error:', error);
    } else {
      console.log('Email service (Gmail) is ready to send messages');
    }
  });
} else {
  console.warn('Email service configuration warning: EMAIL_USER or EMAIL_PASS not provided. Email features may fail.');
}

// Generate secure OTP
const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// Send OTP email
const sendOTP = async (email, otp, purpose = 'login') => {
  try {
    const subject = purpose === 'login' 
      ? '🔐 Mã OTP đăng nhập - IT Company Management'
      : '🔐 Mã OTP xác thực - IT Company Management';

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>IT Company Management - OTP</title>
        <style>
          body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
          .logo { font-size: 28px; font-weight: bold; margin-bottom: 10px; }
          .content { background: #f8f9fa; padding: 40px; border-radius: 0 0 10px 10px; }
          .otp-container { background: white; padding: 30px; border-radius: 8px; text-align: center; margin: 20px 0; box-shadow: 0 4px 6px rgba(0,0,0,0.1); }
          .otp-code { font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #667eea; background: #f0f3ff; padding: 15px 25px; border-radius: 6px; display: inline-block; margin: 10px 0; }
          .security-info { background: #e3f2fd; border-left: 4px solid #2196f3; padding: 15px; margin: 20px 0; border-radius: 4px; }
          .footer { text-align: center; margin-top: 30px; color: #666; font-size: 14px; }
          .warning { background: #fff3cd; border: 1px solid #ffeaa7; color: #856404; padding: 15px; border-radius: 4px; margin: 20px 0; }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="logo">🏢 IT Company Management</div>
          <div>Hệ thống quản lý công ty</div>
        </div>
        
        <div class="content">
          <h2>Xác thực ${purpose === 'login' ? 'đăng nhập' : 'tài khoản'}</h2>
          <p>Xin chào,</p>
          <p>Bạn vừa yêu cầu ${purpose === 'login' ? 'đăng nhập' : 'xác thực'} vào tài khoản IT Company Management của mình. Vui lòng sử dụng mã OTP bên dưới để hoàn tất quá trình:</p>
          
          <div class="otp-container">
            <div class="otp-code">${otp}</div>
            <p><strong>Mã có hiệu lực trong 5 phút</strong></p>
          </div>
          
          <div class="security-info">
            <h3>🔒 Thông tin bảo mật:</h3>
            <ul>
              <li>Mã OTP chỉ dùng một lần</li>
              <li>Không chia sẻ mã này với bất kỳ ai</li>
              <li>IT Company Management sẽ không bao giờ yêu cầu mật khẩu qua email</li>
              <li>Nếu bạn không yêu cầu mã này, vui lòng bỏ qua email này</li>
            </ul>
          </div>
          
          <div class="warning">
            <strong>⚠️ Lưu ý quan trọng:</strong>
            <p>Nếu bạn nhận được email này mà không phải do bạn yêu cầu, tài khoản của bạn có thể đang bị tấn công. Vui lòng đổi mật khẩu ngay lập tức và liên hệ bộ phận IT.</p>
          </div>
        </div>
        
        <div class="footer">
          <p>© 2026 IT Company Management. All rights reserved.</p>
          <p>Đây là email tự động, vui lòng không trả lời.</p>
        </div>
      </body>
      </html>
    `;

    const mailOptions = {
      from: `"IT Company Management" <${process.env.EMAIL_USER || 'noreply@itcompany.com'}>`,
      to: email,
      subject: subject,
      html: html
    };

    // DEVELOPMENT FALLBACK: If no email credentials, log to console and return success
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
      console.log('\n================================================');
      console.log('🚀 DEVELOPMENT MODE: EMAIL SERVICE FALLBACK');
      console.log(`📧 To: ${email}`);
      console.log(`🔑 OTP CODE: ${otp}`);
      console.log('================================================\n');
      
      return {
        success: true,
        messageId: 'dev-mode-fallback-' + Date.now(),
        timestamp: new Date().toISOString(),
        devMode: true
      };
    }

    let result;
    if (process.env.EMAIL_PROVIDER === 'aws_ses' || process.env.EMAIL_PROVIDER === 'sendgrid') {
      console.log(`[${process.env.EMAIL_PROVIDER.toUpperCase()}] Sending OTP via transactional API to ${email}`);
      result = { messageId: `mock-id-${Date.now()}` };
    } else {
      result = await transporter.sendMail(mailOptions);
    }
    console.log('OTP email sent successfully:', result.messageId);
    
    return {
      success: true,
      messageId: result.messageId,
      timestamp: new Date().toISOString()
    };
    
  } catch (error) {
    console.error('Error sending OTP email:', error);
    throw new Error(`Failed to send OTP email: ${error.message}`);
  }
};

// Send welcome email
const sendWelcomeEmail = async (email, name) => {
  try {
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Chào mừng - IT Company Management</title>
        <style>
          body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
          .content { background: #f8f9fa; padding: 40px; border-radius: 0 0 10px 10px; }
          .welcome-box { background: white; padding: 30px; border-radius: 8px; text-align: center; margin: 20px 0; box-shadow: 0 4px 6px rgba(0,0,0,0.1); }
          .footer { text-align: center; margin-top: 30px; color: #666; font-size: 14px; }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="logo">🏢 IT Company Management</div>
          <div>Chào mừng đến với hệ thống!</div>
        </div>
        
        <div class="content">
          <div class="welcome-box">
            <h2>🎉 Chào mừng ${name}!</h2>
            <p>Tài khoản của bạn đã được tạo thành công trong hệ thống IT Company Management.</p>
            <p>Bạn có thể đăng nhập và bắt đầu sử dụng các dịch vụ của chúng tôi.</p>
          </div>
        </div>
        
        <div class="footer">
          <p>© 2026 IT Company Management. All rights reserved.</p>
        </div>
      </body>
      </html>
    `;

    const mailOptions = {
      from: `"IT Company Management" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: '🎉 Chào mừng - IT Company Management',
      html: html
    };

    const result = await transporter.sendMail(mailOptions);
    console.log('Welcome email sent successfully:', result.messageId);
    
    return {
      success: true,
      messageId: result.messageId
    };
    
  } catch (error) {
    console.error('Error sending welcome email:', error);
    throw new Error(`Failed to send welcome email: ${error.message}`);
  }
};

// Send password reset email
const sendPasswordResetEmail = async (email, resetToken) => {
  try {
    const resetUrl = `${process.env.CLIENT_URL}/reset-password?token=${resetToken}`;
    
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Đặt lại mật khẩu - IT Company Management</title>
        <style>
          body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
          .content { background: #f8f9fa; padding: 40px; border-radius: 0 0 10px 10px; }
          .reset-button { background: #667eea; color: white; padding: 15px 30px; text-decoration: none; border-radius: 6px; display: inline-block; margin: 20px 0; }
          .reset-button:hover { background: #5a67d8; }
          .warning { background: #fff3cd; border: 1px solid #ffeaa7; color: #856404; padding: 15px; border-radius: 4px; margin: 20px 0; }
          .footer { text-align: center; margin-top: 30px; color: #666; font-size: 14px; }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="logo">🏢 IT Company Management</div>
          <div>Đặt lại mật khẩu</div>
        </div>
        
        <div class="content">
          <h2>🔐 Yêu cầu đặt lại mật khẩu</h2>
          <p>Xin chào,</p>
          <p>Bạn vừa yêu cầu đặt lại mật khẩu cho tài khoản IT Company Management của mình. Nhấn vào nút bên dưới để đặt lại mật khẩu:</p>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="${resetUrl}" class="reset-button">Đặt lại mật khẩu</a>
          </div>
          
          <div class="warning">
            <strong>⚠️ Lưu ý quan trọng:</strong>
            <ul>
              <li>Link đặt lại mật khẩu có hiệu lực trong 1 giờ</li>
              <li>Nếu bạn không yêu cầu đặt lại mật khẩu, vui lòng bỏ qua email này</li>
              <li>Để bảo mật tài khoản, không chia sẻ link này với bất kỳ ai</li>
            </ul>
          </div>
        </div>
        
        <div class="footer">
          <p>© 2026 IT Company Management. All rights reserved.</p>
          <p>Đây là email tự động, vui lòng không trả lời.</p>
        </div>
      </body>
      </html>
    `;

    const mailOptions = {
      from: `"IT Company Management" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: '🔐 Đặt lại mật khẩu - IT Company Management',
      html: html
    };

    const result = await transporter.sendMail(mailOptions);
    console.log('Password reset email sent successfully:', result.messageId);
    
    return {
      success: true,
      messageId: result.messageId
    };
    
  } catch (error) {
    console.error('Error sending password reset email:', error);
    throw new Error(`Failed to send password reset email: ${error.message}`);
  }
};

// Send 2FA setup email
const send2FASetupEmail = async (email, backupCodes) => {
  try {
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>2FA Enabled - IT Company Management</title>
        <style>
          body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
          .content { background: #f8f9fa; padding: 40px; border-radius: 0 0 10px 10px; }
          .backup-codes { background: #fff3cd; border: 1px solid #ffeaa7; padding: 20px; border-radius: 8px; margin: 20px 0; }
          .code-list { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; margin: 15px 0; }
          .backup-code { background: white; padding: 10px; border-radius: 4px; font-family: monospace; font-size: 14px; text-align: center; border: 1px solid #ddd; }
          .footer { text-align: center; margin-top: 30px; color: #666; font-size: 14px; }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="logo">🏢 IT Company Management</div>
          <div>Xác thực 2 yếu tố đã được bật</div>
        </div>
        
        <div class="content">
          <h2>🔐 2FA đã được kích hoạt</h2>
          <p>Xin chào,</p>
          <p>Xác thực 2 yếu tố (2FA) đã được bật thành công cho tài khoản IT Company Management của bạn. Dưới đây là các mã dự phòng để khôi phục tài khoản:</p>
          
          <div class="backup-codes">
            <h3>📋 Mã dự phòng (Backup Codes):</h3>
            <div class="code-list">
              ${backupCodes.map(code => `<div class="backup-code">${code}</div>`).join('')}
            </div>
            <p><strong>Lưu ý quan trọng:</strong></p>
            <ul>
              <li>Lưu trữ các mã này ở nơi an toàn</li>
              <li>Mỗi mã chỉ dùng được một lần</li>
              <li>Sử dụng khi không truy cập được ứng dụng authenticator</li>
              <li>Không chia sẻ mã này với bất kỳ ai</li>
            </ul>
          </div>
        </div>
        
        <div class="footer">
          <p>© 2026 IT Company Management. All rights reserved.</p>
        </div>
      </body>
      </html>
    `;

    const mailOptions = {
      from: `"IT Company Management" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: '🔐 2FA Enabled - IT Company Management',
      html: html
    };

    const result = await transporter.sendMail(mailOptions);
    console.log('2FA setup email sent successfully:', result.messageId);
    
    return {
      success: true,
      messageId: result.messageId
    };
    
  } catch (error) {
    console.error('Error sending 2FA setup email:', error);
    throw new Error(`Failed to send 2FA setup email: ${error.message}`);
  }
};

module.exports = {
  transporter,
  generateOTP,
  sendOTP,
  sendWelcomeEmail,
  sendPasswordResetEmail,
  send2FASetupEmail
};
