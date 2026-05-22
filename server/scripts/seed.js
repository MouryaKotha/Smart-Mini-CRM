const mongoose = require('mongoose');
const User = require('../models/User');
const Lead = require('../models/Lead');
const ActivityLog = require('../models/ActivityLog');
const SystemSetting = require('../models/SystemSetting');
require('dotenv').config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/lead-distribution-system';

const seedDatabase = async () => {
  try {
    console.log('Seeding Database... Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB.');

    // 1. Clear Existing Collections
    console.log('Clearing existing data...');
    await User.deleteMany({});
    await Lead.deleteMany({});
    await ActivityLog.deleteMany({});
    await SystemSetting.deleteMany({});
    console.log('Database cleared.');

    // 2. Create System Assignment Configurations
    console.log('Seeding default settings...');
    await SystemSetting.create({
      key: 'assignment_config',
      currentAlgorithm: 'ROUND_ROBIN',
      isAutoDistributionEnabled: true,
    });

    // 3. Create Users (Admins and Agents)
    console.log('Seeding administrative and agent users...');
    
    // We will save them individually to trigger the pre-save bcrypt password hashing!
    const admin = new User({
      name: 'Super Admin',
      email: 'admin@smartcrm.com',
      password: 'password123',
      role: 'admin',
      isActive: true,
      tier: 'Senior'
    });
    await admin.save();

    const agent1 = new User({
      name: 'John Doe',
      email: 'john@smartcrm.com',
      password: 'password123',
      role: 'agent',
      isActive: true,
      tier: 'Senior',
      conversionStats: { convertedCount: 3, totalAssignedCount: 5 }
    });
    await agent1.save();

    const agent2 = new User({
      name: 'Alice Smith',
      email: 'alice@smartcrm.com',
      password: 'password123',
      role: 'agent',
      isActive: true,
      tier: 'Senior',
      conversionStats: { convertedCount: 4, totalAssignedCount: 6 }
    });
    await agent2.save();

    const agent3 = new User({
      name: 'Bob Johnson',
      email: 'bob@smartcrm.com',
      password: 'password123',
      role: 'agent',
      isActive: true,
      tier: 'Junior',
      conversionStats: { convertedCount: 1, totalAssignedCount: 4 }
    });
    await agent3.save();

    const agent4 = new User({
      name: 'Emma Watson',
      email: 'emma@smartcrm.com',
      password: 'password123',
      role: 'agent',
      isActive: true,
      tier: 'Junior',
      conversionStats: { convertedCount: 2, totalAssignedCount: 3 }
    });
    await agent4.save();

    console.log('Users seeded.');

    // 4. Create Activity Logs
    console.log('Seeding mock activity logs...');
    await ActivityLog.create([
      {
        user: admin._id,
        userName: admin.name,
        actionType: 'USER_LOGIN',
        details: 'Admin logged in from IP 192.168.1.1',
      },
      {
        user: admin._id,
        userName: admin.name,
        actionType: 'AGENT_CREATED',
        details: 'Sales Agent "John Doe" created successfully.',
      },
      {
        user: admin._id,
        userName: admin.name,
        actionType: 'AGENT_CREATED',
        details: 'Sales Agent "Alice Smith" created successfully.',
      },
      {
        user: admin._id,
        userName: admin.name,
        actionType: 'SETTINGS_UPDATE',
        details: 'Default lead distribution algorithm set to ROUND_ROBIN.',
      }
    ]);

    // 5. Create Sample Leads with Notes and History
    console.log('Seeding dummy leads...');

    const leadsData = [
      {
        name: 'Sarah Connor',
        email: 'sarah@skynet.com',
        phone: '+1-555-0199',
        source: 'Website',
        priority: 'High',
        status: 'Converted',
        assignedTo: agent1._id,
        notes: [
          { text: 'Extremely interested in server defense backups.', createdBy: admin._id },
          { text: 'Provided product demo. User signed contract immediately.', createdBy: agent1._id }
        ],
        history: [
          { action: 'CREATED', description: 'Lead captured through website contact form.', performedBy: null },
          { action: 'ASSIGNED', description: 'Lead automatically assigned to agent John Doe via Round Robin.', performedBy: null },
          { action: 'STATUS_CHANGE', description: 'Status updated from New to Contacted', performedBy: agent1._id },
          { action: 'STATUS_CHANGE', description: 'Status updated from Contacted to Converted', performedBy: agent1._id }
        ]
      },
      {
        name: 'Bruce Wayne',
        email: 'bruce@waynecorp.com',
        phone: '+1-202-0144',
        source: 'Referral',
        priority: 'High',
        status: 'Interested',
        assignedTo: agent2._id,
        notes: [
          { text: 'Looking for bulletproof composite materials in bulk.', createdBy: admin._id }
        ],
        history: [
          { action: 'CREATED', description: 'Lead added manually by Admin Super Admin.', performedBy: admin._id },
          { action: 'ASSIGNED', description: 'Lead assigned manually to Senior Agent Alice Smith.', performedBy: admin._id }
        ]
      },
      {
        name: 'Clark Kent',
        email: 'clark@dailyplanet.com',
        phone: '+1-202-0155',
        source: 'Google Ads',
        priority: 'Low',
        status: 'Assigned',
        assignedTo: agent3._id,
        notes: [],
        history: [
          { action: 'CREATED', description: 'Lead captured through Search Engine Marketing.', performedBy: null },
          { action: 'ASSIGNED', description: 'Lead automatically assigned to agent Bob Johnson via Workload Balancing.', performedBy: null }
        ]
      },
      {
        name: 'Tony Stark',
        email: 'tony@starkindustries.com',
        phone: '+1-310-0199',
        source: 'Partnership',
        priority: 'High',
        status: 'Converted',
        assignedTo: agent2._id,
        notes: [
          { text: 'Wants to integrate clean energy reactors.', createdBy: agent2._id }
        ],
        history: [
          { action: 'CREATED', description: 'Lead imported via CSV Upload.', performedBy: admin._id },
          { action: 'ASSIGNED', description: 'Lead automatically assigned to agent Alice Smith.', performedBy: null },
          { action: 'STATUS_CHANGE', description: 'Status updated from Contacted to Converted', performedBy: agent2._id }
        ]
      },
      {
        name: 'Peter Parker',
        email: 'peter@dailybugle.com',
        phone: '+1-718-0122',
        source: 'Website',
        priority: 'Low',
        status: 'Contacted',
        assignedTo: agent4._id,
        notes: [
          { text: 'Student discount inquiries.', createdBy: agent4._id }
        ],
        history: [
          { action: 'CREATED', description: 'Lead captured from Website landing page.', performedBy: null },
          { action: 'ASSIGNED', description: 'Lead automatically assigned to Emma Watson.', performedBy: null },
          { action: 'STATUS_CHANGE', description: 'Status updated to Contacted', performedBy: agent4._id }
        ]
      },
      {
        name: 'Diana Prince',
        email: 'diana@themiscira.org',
        phone: '+1-300-0100',
        source: 'Partnership',
        priority: 'Medium',
        status: 'Converted',
        assignedTo: agent4._id,
        notes: [],
        history: [
          { action: 'CREATED', description: 'Lead created by Partner integration.', performedBy: null },
          { action: 'ASSIGNED', description: 'Lead assigned to Emma Watson.', performedBy: null },
          { action: 'STATUS_CHANGE', description: 'Status updated to Converted', performedBy: agent4._id }
        ]
      },
      {
        name: 'Barry Allen',
        email: 'barry@star-labs.com',
        phone: '+1-505-0188',
        source: 'Google Ads',
        priority: 'Medium',
        status: 'Rejected',
        assignedTo: agent1._id,
        notes: [
          { text: 'Requested instant delivery, which was outside our SLA capabilities.', createdBy: agent1._id }
        ],
        history: [
          { action: 'CREATED', description: 'Lead captured.', performedBy: null },
          { action: 'ASSIGNED', description: 'Assigned to John Doe.', performedBy: null },
          { action: 'STATUS_CHANGE', description: 'Status set to Rejected', performedBy: agent1._id }
        ]
      },
      {
        name: 'Steve Rogers',
        email: 'steve@shield.gov',
        phone: '+1-718-0191',
        source: 'Referral',
        priority: 'High',
        status: 'Contacted',
        assignedTo: agent1._id,
        notes: [],
        history: [
          { action: 'CREATED', description: 'Referral lead created.', performedBy: null },
          { action: 'ASSIGNED', description: 'Assigned to John Doe.', performedBy: null },
          { action: 'STATUS_CHANGE', description: 'Status updated to Contacted', performedBy: agent1._id }
        ]
      },
      {
        name: 'Arthur Curry',
        email: 'arthur@atlantis.org',
        phone: '+1-900-0111',
        source: 'Website',
        priority: 'Medium',
        status: 'New',
        assignedTo: null,
        notes: [
          { text: 'Inquired about water filtration systems.', createdBy: admin._id }
        ],
        history: [
          { action: 'CREATED', description: 'Lead created. Distribution paused.', performedBy: admin._id }
        ]
      },
      {
        name: 'Selina Kyle',
        email: 'selina@gothamcats.org',
        phone: '+1-202-0189',
        source: 'Website',
        priority: 'Low',
        status: 'New',
        assignedTo: null,
        notes: [],
        history: [
          { action: 'CREATED', description: 'Lead captured.', performedBy: null }
        ]
      },
      {
        name: 'Hal Jordan',
        email: 'hal@ferrisair.com',
        phone: '+1-800-0588',
        source: 'Google Ads',
        priority: 'Medium',
        status: 'Assigned',
        assignedTo: agent3._id,
        notes: [],
        history: [
          { action: 'CREATED', description: 'Lead captured.', performedBy: null },
          { action: 'ASSIGNED', description: 'Assigned to Bob Johnson.', performedBy: null }
        ]
      },
      {
        name: 'Wanda Maximoff',
        email: 'wanda@westview.org',
        phone: '+1-201-0177',
        source: 'Referral',
        priority: 'High',
        status: 'Interested',
        assignedTo: agent1._id,
        notes: [
          { text: 'Expressed strong interest in smart-home automation scripts.', createdBy: agent1._id }
        ],
        history: [
          { action: 'CREATED', description: 'Lead referral captured.', performedBy: null },
          { action: 'ASSIGNED', description: 'Assigned to John Doe.', performedBy: null },
          { action: 'STATUS_CHANGE', description: 'Status updated to Interested', performedBy: agent1._id }
        ]
      }
    ];

    for (const leadItem of leadsData) {
      const lead = new Lead(leadItem);
      await lead.save();
    }

    console.log('Dummy Leads seeded.');
    console.log('Database seeded successfully and ready for production simulation!');
    process.exit(0);

  } catch (error) {
    console.error('Fatal Error during database seed:', error);
    process.exit(1);
  }
};

seedDatabase();
