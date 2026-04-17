const User = require('../models/user.model');

class UserService {
  async getAll(query = {}) {
    try {
      const page = parseInt(query.page) || 1;
      const limit = parseInt(query.limit) || 10;
      const skip = (page - 1) * limit;
      
      const filter = { isActive: true };
      if (query.department) filter.department = query.department;
      if (query.role) filter.role = query.role;
      if (query.search) {
        filter.$or = [
          { name: { $regex: query.search, $options: 'i' } },
          { email: { $regex: query.search, $options: 'i' } }
        ];
      }

      const users = await User.find(filter)
        .select('-password -twoFactorSecret -backupCodes')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean();

      const total = await User.countDocuments(filter);

      return {
        users,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      throw new Error(`Failed to fetch users: ${error.message}`);
    }
  }

  async getById(id) {
    try {
      const user = await User.findById(id).select('-password -twoFactorSecret -backupCodes').lean();
      if (!user) throw new Error('User not found');
      return user;
    } catch (error) {
      throw new Error(`Failed to fetch user: ${error.message}`);
    }
  }

  async update(id, data) {
    try {
      // Don't allow updating sensitive fields through this method
      const forbiddenFields = ['password', 'role', 'twoFactorSecret', 'backupCodes', 'email'];
      forbiddenFields.forEach(field => delete data[field]);

      const user = await User.findByIdAndUpdate(
        id,
        { $set: data },
        { new: true, runValidators: true }
      ).select('-password -twoFactorSecret -backupCodes');

      if (!user) throw new Error('User not found');
      return user;
    } catch (error) {
      throw new Error(`Failed to update user: ${error.message}`);
    }
  }

  async delete(id) {
    try {
      const user = await User.findByIdAndUpdate(id, { isActive: false }, { new: true });
      if (!user) throw new Error('User not found');
      return user;
    } catch (error) {
      throw new Error(`Failed to delete user: ${error.message}`);
    }
  }

  async updateStatus(id, status) {
    try {
      const user = await User.findByIdAndUpdate(id, { status }, { new: true });
      if (!user) throw new Error('User not found');
      return user;
    } catch (error) {
      throw new Error(`Failed to update status: ${error.message}`);
    }
  }

  async search(searchTerm, params = {}) {
    try {
      const page = parseInt(params.page) || 1;
      const limit = parseInt(params.limit) || 10;
      const skip = (page - 1) * limit;

      const filter = {
        isActive: true,
        $or: [
          { name: { $regex: searchTerm, $options: 'i' } },
          { email: { $regex: searchTerm, $options: 'i' } },
          { position: { $regex: searchTerm, $options: 'i' } },
          { department: { $regex: searchTerm, $options: 'i' } }
        ]
      };

      const users = await User.find(filter)
        .select('-password -twoFactorSecret -backupCodes')
        .skip(skip)
        .limit(limit)
        .lean();

      const total = await User.countDocuments(filter);

      return {
        users,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      throw new Error(`Search failed: ${error.message}`);
    }
  }
}

module.exports = new UserService();