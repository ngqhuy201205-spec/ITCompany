const Document = require('../models/document.model');

class DocumentService {
  async create(data) {
    const document = new Document(data);
    await document.save();
    await document.populate('owner group', 'name');
    return document;
  }

  async getAll(query = {}) {
    const page = parseInt(query.page) || 1;
    const limit = parseInt(query.limit) || 10;
    const skip = (page - 1) * limit;
    const filter = {};
    
    if (query.group) filter.group = query.group;
    if (query.owner) filter.owner = query.owner;
    if (query.search) filter.title = { $regex: query.search, $options: 'i' };

    const documents = await Document.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('owner', 'name avatar')
      .populate('group', 'name')
      .lean();

    const total = await Document.countDocuments(filter);

    return {
      documents,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    };
  }

  async getById(id) {
    const document = await Document.findById(id)
      .populate('owner group sharedWith', 'name avatar');
    if (!document) throw new Error('Document not found');
    return document;
  }

  async update(id, data) {
    const document = await Document.findByIdAndUpdate(id, data, { new: true })
      .populate('owner', 'name');
    if (!document) throw new Error('Document not found');
    return document;
  }

  async delete(id, ownerId) {
    const document = await Document.findOneAndDelete({ _id: id, owner: ownerId });
    if (!document) throw new Error('Not authorized');
    return document;
  }
}

module.exports = new DocumentService();

