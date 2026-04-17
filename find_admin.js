const mongoose = require('mongoose');
const User = require('./models/user.model');
require('dotenv').config();

async function findAdmin() {
    try {
        await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/itcompany');
        const adminUser = await User.findOne({ role: 'admin' });
        if (adminUser) {
            console.log('Admin user found:');
            console.log('Email:', adminUser.email);
            // We can't get the password because it's hashed, but we can reset it if needed.
        } else {
            console.log('No admin user found.');
        }
    } catch (error) {
        console.error('Error:', error);
    } finally {
        await mongoose.disconnect();
    }
}

findAdmin();
