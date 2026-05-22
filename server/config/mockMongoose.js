const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

const dbPath = path.join(__dirname, '..', 'db.json');

// Ensure db.json exists and is structured
const initDb = () => {
  if (!fs.existsSync(dbPath)) {
    const salt = bcrypt.genSaltSync(10);
    const hashedPassword = bcrypt.hashSync('password123', salt);

    const adminId = 'mock_admin_001';
    const agent1Id = 'mock_agent_001';
    const agent2Id = 'mock_agent_002';
    const agent3Id = 'mock_agent_003';
    const agent4Id = 'mock_agent_004';

    const defaultData = {
      users: [
        {
          _id: adminId,
          name: 'Super Admin',
          email: 'admin@smartcrm.com',
          password: hashedPassword,
          role: 'admin',
          isActive: true,
          tier: 'Senior',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        },
        {
          _id: agent1Id,
          name: 'John Doe',
          email: 'john@smartcrm.com',
          password: hashedPassword,
          role: 'agent',
          isActive: true,
          tier: 'Senior',
          conversionStats: { convertedCount: 3, totalAssignedCount: 5 },
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        },
        {
          _id: agent2Id,
          name: 'Alice Smith',
          email: 'alice@smartcrm.com',
          password: hashedPassword,
          role: 'agent',
          isActive: true,
          tier: 'Senior',
          conversionStats: { convertedCount: 4, totalAssignedCount: 6 },
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        },
        {
          _id: agent3Id,
          name: 'Bob Johnson',
          email: 'bob@smartcrm.com',
          password: hashedPassword,
          role: 'agent',
          isActive: true,
          tier: 'Junior',
          conversionStats: { convertedCount: 1, totalAssignedCount: 4 },
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        },
        {
          _id: agent4Id,
          name: 'Emma Watson',
          email: 'emma@smartcrm.com',
          password: hashedPassword,
          role: 'agent',
          isActive: true,
          tier: 'Junior',
          conversionStats: { convertedCount: 2, totalAssignedCount: 3 },
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        }
      ],
      systemsettings: [
        {
          _id: 'mock_settings_001',
          key: 'assignment_config',
          currentAlgorithm: 'ROUND_ROBIN',
          isAutoDistributionEnabled: true,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        }
      ],
      activitylogs: [
        {
          _id: 'mock_log_001',
          user: adminId,
          userName: 'Super Admin',
          actionType: 'USER_LOGIN',
          details: 'Admin logged in from IP 192.168.1.1 (Offline fallback database initialized)',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        }
      ],
      leads: [
        {
          _id: 'mock_lead_001',
          name: 'Sarah Connor',
          email: 'sarah@skynet.com',
          phone: '+1-555-0199',
          source: 'Website',
          priority: 'High',
          status: 'Converted',
          assignedTo: agent1Id,
          notes: [
            { text: 'Extremely interested in server defense backups.', createdBy: adminId, createdAt: new Date().toISOString() },
            { text: 'Provided product demo. User signed contract immediately.', createdBy: agent1Id, createdAt: new Date().toISOString() }
          ],
          history: [
            { action: 'CREATED', description: 'Lead captured through website contact form.', performedBy: null, timestamp: new Date().toISOString() },
            { action: 'ASSIGNED', description: 'Lead automatically assigned to agent John Doe via Round Robin.', performedBy: null, timestamp: new Date().toISOString() },
            { action: 'STATUS_CHANGE', description: 'Status updated from New to Contacted', performedBy: agent1Id, timestamp: new Date().toISOString() },
            { action: 'STATUS_CHANGE', description: 'Status updated from Contacted to Converted', performedBy: agent1Id, timestamp: new Date().toISOString() }
          ],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        },
        {
          _id: 'mock_lead_002',
          name: 'Bruce Wayne',
          email: 'bruce@waynecorp.com',
          phone: '+1-202-0144',
          source: 'Referral',
          priority: 'High',
          status: 'Interested',
          assignedTo: agent2Id,
          notes: [
            { text: 'Looking for bulletproof composite materials in bulk.', createdBy: adminId, createdAt: new Date().toISOString() }
          ],
          history: [
            { action: 'CREATED', description: 'Lead added manually by Admin Super Admin.', performedBy: adminId, timestamp: new Date().toISOString() },
            { action: 'ASSIGNED', description: 'Lead assigned manually to Senior Agent Alice Smith.', performedBy: adminId, timestamp: new Date().toISOString() }
          ],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        },
        {
          _id: 'mock_lead_003',
          name: 'Clark Kent',
          email: 'clark@dailyplanet.com',
          phone: '+1-202-0155',
          source: 'Google Ads',
          priority: 'Low',
          status: 'Assigned',
          assignedTo: agent3Id,
          notes: [],
          history: [
            { action: 'CREATED', description: 'Lead captured through Search Engine Marketing.', performedBy: null, timestamp: new Date().toISOString() },
            { action: 'ASSIGNED', description: 'Lead automatically assigned to agent Bob Johnson via Workload Balancing.', performedBy: null, timestamp: new Date().toISOString() }
          ],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        },
        {
          _id: 'mock_lead_004',
          name: 'Tony Stark',
          email: 'tony@starkindustries.com',
          phone: '+1-310-0199',
          source: 'Partnership',
          priority: 'High',
          status: 'Converted',
          assignedTo: agent2Id,
          notes: [
            { text: 'Wants to integrate clean energy reactors.', createdBy: agent2Id, createdAt: new Date().toISOString() }
          ],
          history: [
            { action: 'CREATED', description: 'Lead imported via CSV Upload.', performedBy: adminId, timestamp: new Date().toISOString() },
            { action: 'ASSIGNED', description: 'Lead automatically assigned to agent Alice Smith.', performedBy: null, timestamp: new Date().toISOString() },
            { action: 'STATUS_CHANGE', description: 'Status updated from Contacted to Converted', performedBy: agent2Id, timestamp: new Date().toISOString() }
          ],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        }
      ]
    };
    fs.writeFileSync(dbPath, JSON.stringify(defaultData, null, 2));
  }
};

const readData = () => {
  initDb();
  try {
    return JSON.parse(fs.readFileSync(dbPath, 'utf8'));
  } catch (err) {
    return { users: [], leads: [], activitylogs: [], systemsettings: [] };
  }
};

const writeData = (data) => {
  fs.writeFileSync(dbPath, JSON.stringify(data, null, 2));
};

const matchesQuery = (item, query) => {
  if (!query || Object.keys(query).length === 0) return true;
  for (const key in query) {
    const val = query[key];
    if (val && typeof val === 'object' && !Array.isArray(val)) {
      // Handle operators like $in or $nin
      if (val.$in) {
        const queryList = val.$in.map(id => id ? id.toString() : '');
        const itemVal = item[key] ? item[key].toString() : '';
        if (!queryList.includes(itemVal)) return false;
      }
    } else {
      const itemVal = item[key];
      const qValStr = val ? val.toString() : '';
      const iValStr = itemVal ? itemVal.toString() : '';
      if (qValStr !== iValStr) return false;
    }
  }
  return true;
};

class MockQuery {
  constructor(data, modelName) {
    this.data = data;
    this.modelName = modelName;
  }
  sort(sortObj) {
    if (sortObj && Array.isArray(this.data)) {
      const keys = Object.keys(sortObj);
      if (keys.length > 0) {
        const key = keys[0];
        const dir = sortObj[key]; // -1 or 1
        this.data.sort((a, b) => {
          let valA = a[key];
          let valB = b[key];
          // Handle Date sorting
          if (key.toLowerCase().includes('date') || key === 'createdAt') {
            valA = new Date(valA || 0);
            valB = new Date(valB || 0);
          }
          if (valA < valB) return dir === -1 ? 1 : -1;
          if (valA > valB) return dir === -1 ? -1 : 1;
          return 0;
        });
      }
    }
    return this;
  }
  skip(num) {
    if (typeof num === 'number' && Array.isArray(this.data)) {
      this.data = this.data.slice(num);
    }
    return this;
  }
  limit(num) {
    if (typeof num === 'number' && Array.isArray(this.data)) {
      this.data = this.data.slice(0, num);
    }
    return this;
  }
  populate(field) {
    if (!Array.isArray(this.data) && this.data) {
      this.data = [this.data];
      this._doPopulate(field);
      this.data = this.data[0];
    } else {
      this._doPopulate(field);
    }
    return this;
  }
  _doPopulate(field) {
    if (field === 'assignedTo' && Array.isArray(this.data)) {
      const db = readData();
      this.data.forEach(item => {
        if (item.assignedTo && typeof item.assignedTo === 'string') {
          const user = db.users.find(u => u._id === item.assignedTo);
          if (user) {
            item.assignedTo = { ...user };
            delete item.assignedTo.password;
          }
        }
      });
    }
  }
  select(fields) {
    return this;
  }
  async exec() {
    return this.data;
  }
  then(onResolve, onReject) {
    return Promise.resolve(this.data).then(onResolve, onReject);
  }
}

class MockDocument {
  constructor(data, collectionName, modelName) {
    Object.assign(this, data);
    this._collectionName = collectionName;
    this._modelName = modelName;
    
    if (!this._id) {
      this._id = 'mock_' + Math.random().toString(36).substr(2, 9);
    }
    this.id = this._id;
    if (!this.createdAt) {
      this.createdAt = new Date().toISOString();
      this.updatedAt = new Date().toISOString();
    }

    // Model-specific default field initialization
    if (modelName === 'Lead') {
      // Ensure arrays are always initialized so .push() never crashes
      if (!Array.isArray(this.notes)) this.notes = [];
      if (!Array.isArray(this.history)) this.history = [];
      // Add initial CREATED history entry if this is a brand-new lead
      if (this.history.length === 0) {
        this.history.push({
          action: 'CREATED',
          description: 'Lead uploaded and created in the system',
          performedBy: null,
          timestamp: new Date().toISOString()
        });
      }
    }
    if (modelName === 'User') {
      // Ensure conversionStats nested object always exists
      if (!this.conversionStats) {
        this.conversionStats = { convertedCount: 0, totalAssignedCount: 0 };
      }
      if (this.isActive === undefined) this.isActive = true;
    }
  }

  async save() {
    const db = readData();
    const collection = db[this._collectionName];
    
    // Hash password if User model and password was updated
    if (this._modelName === 'User' && this.password && !this.password.startsWith('$2a$')) {
      const salt = await bcrypt.genSalt(10);
      this.password = await bcrypt.hash(this.password, salt);
    }

    const index = collection.findIndex(item => item._id === this._id);
    const docData = { ...this };
    
    delete docData._collectionName;
    delete docData._modelName;
    
    if (index !== -1) {
      docData.updatedAt = new Date().toISOString();
      collection[index] = docData;
    } else {
      collection.push(docData);
    }
    
    writeData(db);
    return this;
  }

  async matchPassword(enteredPassword) {
    if (!this.password) return false;
    return await bcrypt.compare(enteredPassword, this.password);
  }

  async deleteOne() {
    const db = readData();
    const collection = db[this._collectionName] || [];
    const index = collection.findIndex(item => item._id === this._id);
    if (index !== -1) {
      collection.splice(index, 1);
      writeData(db);
    }
    return this;
  }

  toObject() {
    const docData = { ...this };
    delete docData._collectionName;
    delete docData._modelName;
    return docData;
  }

  toJSON() {
    return this.toObject();
  }
}

const getCollectionName = (modelName) => {
  if (modelName === 'ActivityLog') return 'activitylogs';
  if (modelName === 'SystemSetting') return 'systemsettings';
  return modelName.toLowerCase() + 's'; // users, leads
};

const wrapModel = (model) => {
  const modelName = model.modelName;
  const collectionName = getCollectionName(modelName);
  
  const MockModel = function(data) {
    return new MockDocument(data, collectionName, modelName);
  };
  
  MockModel.find = (query) => {
    const db = readData();
    const collection = db[collectionName] || [];
    const filtered = collection.filter(item => matchesQuery(item, query));
    const docs = filtered.map(item => new MockDocument(item, collectionName, modelName));
    return new MockQuery(docs, modelName);
  };

  MockModel.findOne = (query) => {
    const db = readData();
    const collection = db[collectionName] || [];
    const item = collection.find(item => matchesQuery(item, query));
    const doc = item ? new MockDocument(item, collectionName, modelName) : null;
    return new MockQuery(doc, modelName);
  };

  MockModel.findById = (id) => {
    if (!id) return new MockQuery(null, modelName);
    const db = readData();
    const collection = db[collectionName] || [];
    const item = collection.find(item => item._id.toString() === id.toString());
    const doc = item ? new MockDocument(item, collectionName, modelName) : null;
    return new MockQuery(doc, modelName);
  };

  MockModel.create = async (data) => {
    const db = readData();
    const collection = db[collectionName] || [];
    
    if (Array.isArray(data)) {
      const docs = [];
      for (const item of data) {
        const doc = new MockDocument(item, collectionName, modelName);
        if (modelName === 'User' && doc.password && !doc.password.startsWith('$2a$')) {
          const salt = await bcrypt.genSalt(10);
          doc.password = await bcrypt.hash(doc.password, salt);
        }
        const docData = doc.toObject();
        collection.push(docData);
        docs.push(doc);
      }
      writeData(db);
      return docs;
    } else {
      const doc = new MockDocument(data, collectionName, modelName);
      if (modelName === 'User' && doc.password && !doc.password.startsWith('$2a$')) {
        const salt = await bcrypt.genSalt(10);
        doc.password = await bcrypt.hash(doc.password, salt);
      }
      const docData = doc.toObject();
      collection.push(docData);
      writeData(db);
      return doc;
    }
  };

  MockModel.findByIdAndUpdate = async (id, updateData, options) => {
    const db = readData();
    const collection = db[collectionName] || [];
    const index = collection.findIndex(item => item._id.toString() === id.toString());
    if (index === -1) return null;
    
    const current = collection[index];
    
    // Support update operators like $push, $set
    let updated = { ...current };
    if (updateData.$push) {
      for (const field in updateData.$push) {
        if (!updated[field]) updated[field] = [];
        updated[field].push(updateData.$push[field]);
      }
      delete updateData.$push;
    }
    
    const fieldsToSet = updateData.$set || updateData;
    updated = { ...updated, ...fieldsToSet };
    updated.updatedAt = new Date().toISOString();
    
    collection[index] = updated;
    writeData(db);
    return new MockDocument(updated, collectionName, modelName);
  };

  MockModel.findByIdAndDelete = async (id) => {
    const db = readData();
    const collection = db[collectionName] || [];
    const index = collection.findIndex(item => item._id.toString() === id.toString());
    if (index === -1) return null;
    const deleted = collection.splice(index, 1)[0];
    writeData(db);
    return new MockDocument(deleted, collectionName, modelName);
  };

  MockModel.deleteMany = async (query) => {
    const db = readData();
    const collection = db[collectionName] || [];
    const remaining = collection.filter(item => !matchesQuery(item, query));
    const deletedCount = collection.length - remaining.length;
    db[collectionName] = remaining;
    writeData(db);
    return { deletedCount };
  };

  MockModel.updateMany = async (query, updateData) => {
    const db = readData();
    const collection = db[collectionName] || [];
    let updatedCount = 0;
    
    const fieldsToSet = updateData.$set || updateData;
    
    collection.forEach((item, idx) => {
      if (matchesQuery(item, query)) {
        collection[idx] = { ...item, ...fieldsToSet, updatedAt: new Date().toISOString() };
        updatedCount++;
      }
    });
    writeData(db);
    return { matchedCount: updatedCount, modifiedCount: updatedCount };
  };

  MockModel.countDocuments = async (query) => {
    const db = readData();
    const collection = db[collectionName] || [];
    const count = collection.filter(item => matchesQuery(item, query)).length;
    return count;
  };

  return MockModel;
};

module.exports = { wrapModel, initDb };
