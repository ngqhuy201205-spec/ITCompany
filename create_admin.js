const mongoose = require('mongoose');
const User = require('./models/user.model');
const bcrypt = require('bcryptjs');
require('dotenv').config();

async function createAdmin() {
    try {
        await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/itcompany');
        
        // 1. Create a new default admin
        const adminEmail = 'admin@itcompany.com';
        const hashedPassword = await bcrypt.hash('Admin@123', 12);
        
        let adminUser = await User.findOne({ email: adminEmail });
        if (!adminUser) {
            adminUser = await User.create({
                name: 'System Admin',
                email: adminEmail,
                password: hashedPassword,
                role: 'admin',
                department: 'Administration',
                emailVerified: true,
                isActive: true
            });
            console.log('Created new admin user:', adminEmail);
        } else {
            adminUser.role = 'admin';
            adminUser.password = hashedPassword;
            await adminUser.save();
            console.log('Updated existing admin user password.');
        }

        // 2. Upgrade the user's email from .env to admin
        const userEmail = process.env.EMAIL_USER;
        if (userEmail) {
            const user = await User.findOne({ email: userEmail.toLowerCase() });
            if (user) {
                user.role = 'admin';
                await user.save();
                console.log(`Upgraded ${userEmail} to admin.`);
            }
        }

    } catch (error) {
        console.error('Error:', error);
    } finally {
        await mongoose.disconnect();
    }
}

createAdmin();
