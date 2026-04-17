const Group = require('../models/group.model');
const User = require('../models/user.model');

class GroupService {
  async create(data) {
    const group = new Group(data);
    await group.save();
    await group.populate('admin members', 'name avatar role department');
    return group;
  }

  async getAll(query = {}) {
    const page = parseInt(query.page) || 1;
    const limit = parseInt(query.limit) || 10;
    const skip = (page - 1) * limit;
    const filter = {};
    
    // User can see public or their groups
    filter.$or = [
      { private: false },
      { 'members': query.userId },
      { admin: query.userId }
    ];

    const groups = await Group.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('admin', 'name avatar role')
      .populate('members', 'name avatar role')
      .lean();

    const total = await Group.countDocuments(filter);

    return {
      groups,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    };
  }

  async getById(id, userId) {
    const group = await Group.findById(id)
      .populate('admin', 'name avatar role department')
      .populate('members', 'name avatar role department');
    
    if (!group) throw new Error('Group not found');
    
    // Private groups: check membership
    if (group.private && !group.members.some(m => m._id.toString() === userId) && group.admin._id.toString() !== userId) {
      throw new Error('Access denied');
    }
    
    return group;
  }

  async update(id, data, userId) {
    const group = await Group.findOne({ _id: id, admin: userId });
    if (!group) throw new Error('Not authorized or group not found');
    
    Object.assign(group, data);
    await group.save();
    await group.populate('admin members', 'name avatar role');
    return group;
  }

  async delete(id, userId) {
    const group = await Group.findOneAndDelete({ _id: id, admin: userId });
    if (!group) throw new Error('Not authorized or group not found');
    return group;
  }

  async addMember(groupId, userId, adminId) {
    const group = await Group.findOne({ _id: groupId, admin: adminId });
    if (!group) throw new Error('Not authorized');
    if (group.members.includes(userId)) throw new Error('User already member');
    group.members.push(userId);
    await group.save();
    await group.populate('members', 'name avatar');
    return group;
  }

  async removeMember(groupId, userId, adminId) {
    const group = await Group.findOne({ _id: groupId, admin: adminId });
    if (!group) throw new Error('Not authorized');
    
    group.members = group.members.filter(m => m.toString() !== userId);
    await group.save();
    await group.populate('members', 'name avatar');
    return group;
  }

  async joinGroup(groupId, userId) {
    const group = await Group.findById(groupId);
    if (!group) throw new Error('Group not found');
    if (group.private) throw new Error('Cannot join private group directly');
    if (group.members.includes(userId)) throw new Error('Already a member');
    
    group.members.push(userId);
    await group.save();
    await group.populate('members', 'name avatar');
    return group;
  }

  async leaveGroup(groupId, userId) {
    const group = await Group.findById(groupId);
    if (!group) throw new Error('Group not found');
    if (group.admin.toString() === userId) throw new Error('Admin cannot leave group. Transfer ownership or delete group instead.');
    
    group.members = group.members.filter(m => m.toString() !== userId);
    await group.save();
    return group;
  }
}

module.exports = new GroupService();

