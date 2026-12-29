import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import dns from 'dns';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import { LeadModel } from './models/Lead.js';
import { ActivityModel } from './models/Activity.js';
import { SalespersonModel } from './models/Salesperson.js';
import { UserModel } from './models/User.js';

// DNS fallback is handled conditionally in connectDB() to prevent breaking cloud environments like Vercel and cPanel

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

// Helper to convert any Mongoose document or wrapped object into a clean, plain JS object
function toPlainObject(doc) {
  if (!doc) return doc;
  if (typeof doc.toObject === 'function') {
    return doc.toObject();
  }
  let plain = doc;
  if (doc._doc) {
    plain = { ...doc._doc, ...doc };
  } else {
    plain = { ...doc };
  }
  delete plain.$__;
  delete plain._doc;
  delete plain.paths;
  delete plain.$locals;
  delete plain.$op;
  delete plain.isNew;
  return plain;
}

const DIRECT_MONGODB_URI = 'mongodb://ahmedalihafeez25_db_user:%40Sublime12345@ac-b095rvn-shard-00-00.oe0inne.mongodb.net:27017,ac-b095rvn-shard-00-01.oe0inne.mongodb.net:27017,ac-b095rvn-shard-00-02.oe0inne.mongodb.net:27017/crm?ssl=true&replicaSet=atlas-arfzx2-shard-0&authSource=admin&retryWrites=true&w=majority';
const SRV_MONGODB_URI = 'mongodb+srv://ahmedalihafeez25_db_user:%40Sublime12345@cluster0.oe0inne.mongodb.net/crm?retryWrites=true&w=majority';
const MONGODB_URI = process.env.MONGODB_URI || DIRECT_MONGODB_URI;

// In-memory fallback cache initialized with real extracted data to ensure 0 HTTP 500 errors
let memoryLeads = [];
try {
  const leadsInitPath = path.join(__dirname, '..', 'data', 'leads.json');
  if (fs.existsSync(leadsInitPath)) {
    memoryLeads = JSON.parse(fs.readFileSync(leadsInitPath, 'utf8'));
  }
} catch (e) {}

let memoryActivities = [];
try {
  const actInitPath = path.join(__dirname, '..', 'data', 'activities.json');
  if (fs.existsSync(actInitPath)) {
    memoryActivities = JSON.parse(fs.readFileSync(actInitPath, 'utf8'));
  }
} catch (e) {}
let memoryUsers = [
  {
    id: 'user-admin',
      name: 'SuperAdmin',
    email: 'admin@nexleads.io',
    password: 'password123',
    role: 'SuperAdmin',
    companyName: 'NexLeads Agency',
    avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80'
  },
  {
    id: 'user-sales-op',
    name: 'Laiba Khan',
    email: 'salesspacesandplaces@gmail.com',
    password: 'Laiba1234',
    role: 'Sales Operations Manager',
    companyName: 'Spaces & Places',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80'
  }
];

let memorySalespersons = [
  {
    id: 'sp-sales-op',
    name: 'Laiba Khan',
    email: 'salesspacesandplaces@gmail.com',
    role: 'Sales Operations Manager',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80',
    activeLeadsCount: 0
  }
];

let cachedConnection = null;

function cleanAndNormalizeSalespersons(list) {
  const map = new Map();
  const blockedDemoNames = ['ali raza', 'sarah jenkins', 'michael chang', 'priya sharma', 'sara khan', 'hamza malik', 'zainab abbas', 'superadmin'];
  for (const item of list) {
    if (!item || !item.name) continue;
    let name = item.name.trim();
    let email = (item.email || '').toLowerCase().trim();
    let role = item.role || 'Sales Representative';
    let avatar = item.avatar || '';

    // Ignore old demo names and SuperAdmin (SuperAdmin is admin, not an assignable salesperson)
    if (blockedDemoNames.includes(name.toLowerCase()) || role === 'SuperAdmin') continue;

    // Normalize any variation of Laiba (Sales Ops / Shahid) to ONLY Laiba Khan
    if (name.toLowerCase().includes('laiba') || email === 'salesspacesandplaces@gmail.com' || email === 'salesspaceandplaces@gmail.com') {
      name = 'Laiba Khan';
      email = 'salesspacesandplaces@gmail.com';
      role = 'Sales Operations Manager';
      avatar = 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80';
    }

    const key = name.toLowerCase();
    if (!map.has(key)) {
      map.set(key, {
        id: item.id || ('sp-' + encodeURIComponent(key.replace(/\s+/g, '-'))),
        name,
        email: email || `${key.replace(/\s+/g, '.')}@nexleads.io`,
        role,
        avatar: avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(name)}`,
        activeLeadsCount: item.activeLeadsCount || 0
      });
    }
  }
  return Array.from(map.values());
}

async function seedDatabaseIfEmpty() {
  try {
    if (mongoose.connection.readyState === 1) {
      // Purge all old demo salespeople and users
      const demoNames = ['Ali Raza', 'Sarah Jenkins', 'Michael Chang', 'Priya Sharma', 'Sara Khan', 'Hamza Malik', 'Zainab Abbas', 'Laiba (Sales Ops)'];
      await SalespersonModel.deleteMany({ name: { $in: demoNames } });
      await UserModel.deleteMany({ name: { $in: demoNames } });
      await SalespersonModel.deleteMany({ name: /Sales Ops/i });
      await UserModel.deleteMany({ name: /Sales Ops/i });
      // SuperAdmin is admin, not a salesperson
      await SalespersonModel.deleteMany({ $or: [{ name: 'SuperAdmin' }, { role: 'SuperAdmin' }] });

      // Reassign any existing lead with an old demo assigned salesperson, SuperAdmin, or Laiba Shahid to 'Laiba Khan'
      await LeadModel.updateMany(
        { assignedSalesperson: { $in: ['Ali Raza', 'Sarah Jenkins', 'Michael Chang', 'Priya Sharma', 'Laiba (Sales Ops)', 'SuperAdmin', 'superadmin', 'Laiba Shahid'] } },
        { assignedSalesperson: 'Laiba Khan', currentOwner: 'Laiba Khan', nextFollowUpOwner: 'Laiba Khan' }
      );

      // Seed default users if missing and normalize Laiba Khan
      for (const u of memoryUsers) {
        const exists = await UserModel.findOne({ email: u.email });
        if (!exists) {
          await UserModel.create(u);
        } else if (u.name === 'Laiba Khan' && exists.name !== 'Laiba Khan') {
          await UserModel.updateOne({ email: u.email }, { name: 'Laiba Khan' });
        }
      }
      // Also update any user with old email variant
      await UserModel.updateMany(
        { email: 'salesspaceandplaces@gmail.com' },
        { name: 'Laiba Khan', email: 'salesspacesandplaces@gmail.com' }
      );

      // Seed salespersons if missing
      for (const sp of memorySalespersons) {
        const exists = await SalespersonModel.findOne({ email: sp.email });
        if (!exists) {
          await SalespersonModel.create(sp);
        } else if (sp.name === 'Laiba Khan' && exists.name !== 'Laiba Khan') {
          await SalespersonModel.updateOne({ email: sp.email }, { name: 'Laiba Khan' });
        }
      }

      // Automatically seed recent manual leads if database leads collection is empty
      const leadCount = await LeadModel.countDocuments();
      if (leadCount === 0) {
        try {
          const leadsFilePath = path.join(__dirname, '..', 'data', 'leads.json');
          if (fs.existsSync(leadsFilePath)) {
            const raw = fs.readFileSync(leadsFilePath, 'utf8');
            const initialLeads = JSON.parse(raw);
            if (Array.isArray(initialLeads) && initialLeads.length > 0) {
              await LeadModel.insertMany(initialLeads.map(toPlainObject));
              console.log(`✅ Auto-seeded ${initialLeads.length} leads into database from data/leads.json`);
            }
          }
        } catch (seedErr) {
          console.warn('Notice seeding leads from JSON:', seedErr.message);
        }
      }

      // Automatically seed activities if database activities collection is empty
      const actCount = await ActivityModel.countDocuments();
      if (actCount === 0) {
        try {
          const actFilePath = path.join(__dirname, '..', 'data', 'activities.json');
          if (fs.existsSync(actFilePath)) {
            const raw = fs.readFileSync(actFilePath, 'utf8');
            const initialActivities = JSON.parse(raw);
            if (Array.isArray(initialActivities) && initialActivities.length > 0) {
              await ActivityModel.insertMany(initialActivities.map(toPlainObject));
              console.log(`✅ Auto-seeded ${initialActivities.length} activities into database from data/activities.json`);
            }
          }
        } catch (actErr) {
          console.warn('Notice seeding activities from JSON:', actErr.message);
        }
      }
    }
  } catch (err) {
    console.warn('Seeding notice:', err.message);
  }
}

async function connectDB() {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (mongoose.connection.readyState === 2 && cachedConnection) {
    try {
      await cachedConnection;
      if (mongoose.connection.readyState === 1) return mongoose.connection;
    } catch (e) {}
  }

  const primaryUri = process.env.MONGODB_URI || DIRECT_MONGODB_URI;

  try {
    cachedConnection = mongoose.connect(primaryUri, {
      serverSelectionTimeoutMS: 7000,
      connectTimeoutMS: 10000,
      socketTimeoutMS: 45000,
      tlsAllowInvalidCertificates: true,
      family: 4
    });
    const m = await cachedConnection;
    console.log('✅ Connected to MongoDB Atlas successfully (crm database)');
    await seedDatabaseIfEmpty();
    return m.connection;
  } catch (err) {
    console.warn('⚠️ Primary MongoDB connection failed, attempting fallback...', err.message);
    cachedConnection = null;

    try {
      if (process.platform === 'win32') {
        try { dns.setServers(['8.8.8.8', '1.1.1.1']); } catch (e) {}
      }
      cachedConnection = mongoose.connect(SRV_MONGODB_URI, {
        serverSelectionTimeoutMS: 7000,
        connectTimeoutMS: 10000,
        tlsAllowInvalidCertificates: true
      });
      const m = await cachedConnection;
      console.log('✅ Fallback connected to MongoDB Atlas successfully');
      await seedDatabaseIfEmpty();
      return m.connection;
    } catch (fallbackErr) {
      cachedConnection = null;
      console.error('❌ MongoDB Atlas connection error:', fallbackErr.message);
      return null;
    }
  }
}

// Connect immediately on startup
connectDB().catch(() => {});

// Middleware to ensure DB connection is awaited
app.use(async (req, res, next) => {
  try {
    await connectDB();
  } catch (err) {
    console.warn('DB connect error in middleware:', err.message);
  }
  next();
});

// Health check
app.get('/api/health', (req, res) => {
  const isConnected = mongoose.connection.readyState === 1;
  res.json({
    status: 'ok',
    database: isConnected ? 'Connected to MongoDB Atlas' : 'Connecting / In-Memory Active',
    databaseName: mongoose.connection.name || 'crm',
    leadsCount: memoryLeads.length,
    salespersonsCount: memorySalespersons.length,
    timestamp: new Date().toISOString()
  });
});

// Helper to normalize phone numbers for duplicate detection (handles spaces, punctuation, leading apostrophes, and 03xx <-> 923xx)
const PLACEHOLDER_EMAILS = new Set(['xyz@gmail.com', 'test@gmail.com', 'na@gmail.com', 'none@gmail.com', 'noemail@gmail.com']);

function sanitizePhone(phone) {
  if (!phone) return '';
  return String(phone).trim().replace(/^'+/, '').trim();
}

function normalizePhoneForCompare(phone) {
  if (!phone) return '';
  let digits = String(phone).replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith('03')) {
    digits = '92' + digits.slice(1);
  } else if (digits.length === 10 && digits.startsWith('3')) {
    digits = '92' + digits;
  }
  return digits;
}

function parseLeadTimestamp(lead) {
  if (!lead) return 0;
  const raw = lead.createdAt || lead.dateLeadAdded || '';
  const ts = Date.parse(raw);
  return Number.isNaN(ts) ? 0 : ts;
}

// Helper to build flexible MongoDB filter for id or _id
function getLeadFilter(idParam) {
  if (!idParam) return null;
  const or = [{ id: idParam }];
  if (mongoose.Types.ObjectId.isValid(idParam)) {
    or.push({ _id: new mongoose.Types.ObjectId(idParam) });
  }
  return { $or: or };
}

// --- LEADS ENDPOINTS ---
// GET all leads
app.get('/api/leads', async (req, res) => {
  try {
    await connectDB();
    if (mongoose.connection.readyState === 1) {
      const leads = await LeadModel.find().lean();
      memoryLeads = leads
        .filter(l => l && (l.name || '').trim().length > 0) // Filter out corrupt nameless entries
        .map(l => {
          const plain = toPlainObject(l);
          if (!plain.id && plain._id) {
            plain.id = plain._id.toString();
          }
          if (plain.phoneNumber) plain.phoneNumber = sanitizePhone(plain.phoneNumber);
          if (plain.whatsAppNumber) plain.whatsAppNumber = sanitizePhone(plain.whatsAppNumber);
          if (plain.lastContactedBy && plain.lastContactedBy.toLowerCase().includes('laiba')) {
            plain.lastContactedBy = 'Laiba Khan';
          }
          if (!plain.city && plain.projectLocation) {
            plain.city = plain.projectLocation;
          }
          return plain;
        })
        .sort((a, b) => parseLeadTimestamp(b) - parseLeadTimestamp(a));
      return res.json(memoryLeads);
    }
    // Fallback if connecting
    return res.json(
      memoryLeads
        .filter(l => l && (l.name || '').trim().length > 0)
        .sort((a, b) => parseLeadTimestamp(b) - parseLeadTimestamp(a))
    );
  } catch (error) {
    console.error('Error fetching leads:', error.message);
    return res.json(memoryLeads.filter(l => l && (l.name || '').trim().length > 0));
  }
});

// POST create lead (strictly awaits DB, prevents duplicates — all roles can add leads)
app.post('/api/leads', async (req, res) => {
  try {
    const requesterRole = (req.headers['x-user-role'] || req.body.creatorRole || req.body.userRole || '').toString().trim();

    const leadData = toPlainObject(req.body);
    const allowDuplicate = Boolean(leadData.allowDuplicate);
    delete leadData.allowDuplicate;

    // Optional fields by default: fallback name if omitted
    leadData.name = (leadData.name || '').trim() || 'Unnamed Lead';
    if (leadData.phoneNumber) leadData.phoneNumber = sanitizePhone(leadData.phoneNumber);
    if (leadData.whatsAppNumber) leadData.whatsAppNumber = sanitizePhone(leadData.whatsAppNumber);
    if (leadData.projectLocation && !leadData.city) {
      leadData.city = leadData.projectLocation.trim();
    }

    if (!leadData.id) {
      leadData.id = 'lead-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7);
    }

    // Never assign lead to SuperAdmin! Leads belong to sales representatives like Laiba Khan
    let rep = (leadData.assignedSalesperson || '').trim();
    if (!rep || rep.toLowerCase() === 'superadmin' || rep.toLowerCase() === 'unassigned') {
      rep = 'Laiba Khan';
    } else if (rep.toLowerCase().includes('laiba')) {
      rep = 'Laiba Khan';
    }

    leadData.assignedSalesperson = rep;
    leadData.currentOwner = rep;
    leadData.nextFollowUpOwner = rep;
    leadData.assignedBy = leadData.assignedBy || requesterRole || 'User';
    if (!leadData.createdAt) leadData.createdAt = new Date().toISOString();
    leadData.updatedAt = new Date().toISOString();

    await connectDB();
    if (mongoose.connection.readyState === 1) {
      // Duplicate prevention check (normalized phone, WhatsApp, or non-placeholder email)
      if (!allowDuplicate) {
        const incomingPhoneNorm = normalizePhoneForCompare(leadData.phoneNumber);
        const incomingWaNorm = normalizePhoneForCompare(leadData.whatsAppNumber);
        const incomingEmail = (leadData.email || '').trim().toLowerCase();
        const checkEmail = incomingEmail && incomingEmail.includes('@') && !PLACEHOLDER_EMAILS.has(incomingEmail);

        if (incomingPhoneNorm || incomingWaNorm || checkEmail) {
          const existingLeads = await LeadModel.find({}, { id: 1, name: 1, companyName: 1, phoneNumber: 1, whatsAppNumber: 1, email: 1, stage: 1 }).lean();
          const duplicate = existingLeads.find(existing => {
            if (!existing || existing.id === leadData.id) return false;
            const exPhoneNorm = normalizePhoneForCompare(existing.phoneNumber);
            const exWaNorm = normalizePhoneForCompare(existing.whatsAppNumber);
            const exEmail = (existing.email || '').trim().toLowerCase();

            if (incomingPhoneNorm && (incomingPhoneNorm === exPhoneNorm || incomingPhoneNorm === exWaNorm)) {
              return true;
            }
            if (incomingWaNorm && (incomingWaNorm === exPhoneNorm || incomingWaNorm === exWaNorm)) {
              return true;
            }
            if (checkEmail && exEmail && incomingEmail === exEmail) {
              return true;
            }
            return false;
          });

          if (duplicate) {
            return res.status(409).json({
              error: `Duplicate lead detected: "${duplicate.name}" (${duplicate.phoneNumber || duplicate.email}) already exists in the CRM.`,
              code: 'DUPLICATE_LEAD',
              duplicateLead: {
                id: duplicate.id || (duplicate._id ? duplicate._id.toString() : ''),
                name: duplicate.name,
                companyName: duplicate.companyName || '',
                phoneNumber: duplicate.phoneNumber || '',
                email: duplicate.email || '',
                stage: duplicate.stage || ''
              }
            });
          }
        }
      }

      const newLead = await LeadModel.findOneAndUpdate(
        { id: leadData.id },
        { $set: leadData },
        { new: true, upsert: true, lean: true }
      );
      const cleanSaved = toPlainObject(newLead);
      const existingIndex = memoryLeads.findIndex(l => l.id === leadData.id);
      if (existingIndex >= 0) {
        memoryLeads[existingIndex] = cleanSaved;
      } else {
        memoryLeads.unshift(cleanSaved);
      }
      return res.status(201).json(cleanSaved);
    }

    return res.status(500).json({ error: 'Database connection unavailable. Unable to persist lead.' });
  } catch (error) {
    console.error('Error saving lead:', error.message);
    return res.status(500).json({ error: error.message });
  }
});

// PUT update lead (NEVER UPSERT to prevent ghost empty records)
app.put('/api/leads/:id', async (req, res) => {
  try {
    const idParam = req.params.id;
    const filter = getLeadFilter(idParam);
    if (!filter) {
      return res.status(400).json({ error: 'Lead ID is required' });
    }

    const updates = toPlainObject(req.body);
    delete updates.id; // Protect primary id from mutation
    delete updates._id; // Protect MongoDB _id
    if (updates.phoneNumber !== undefined) updates.phoneNumber = sanitizePhone(updates.phoneNumber);
    if (updates.whatsAppNumber !== undefined) updates.whatsAppNumber = sanitizePhone(updates.whatsAppNumber);
    if (updates.projectLocation !== undefined && updates.city === undefined) {
      updates.city = String(updates.projectLocation).trim();
    }
    updates.updatedAt = new Date().toISOString();

    if (updates.assignedSalesperson) {
      let rep = updates.assignedSalesperson.trim();
      if (rep.toLowerCase() === 'superadmin' || !rep) {
        rep = 'Laiba Khan';
      } else if (rep.toLowerCase().includes('laiba')) {
        rep = 'Laiba Khan';
      }
      updates.assignedSalesperson = rep;
      if (!updates.currentOwner || updates.currentOwner.toLowerCase() === 'superadmin') updates.currentOwner = rep;
      if (!updates.nextFollowUpOwner || updates.nextFollowUpOwner.toLowerCase() === 'superadmin') updates.nextFollowUpOwner = rep;
    }

    await connectDB();
    if (mongoose.connection.readyState === 1) {
      // Find and update EXISTING lead ONLY - NO UPSERT
      const updatedLead = await LeadModel.findOneAndUpdate(
        filter,
        { $set: updates },
        { new: true, upsert: false, lean: true }
      );

      if (!updatedLead) {
        return res.status(404).json({ error: 'Lead not found to update' });
      }

      const cleanUpdated = toPlainObject(updatedLead);
      const existingIndex = memoryLeads.findIndex(l => l.id === cleanUpdated.id || (l._id && l._id.toString() === cleanUpdated.id));
      if (existingIndex >= 0) {
        memoryLeads[existingIndex] = cleanUpdated;
      }
      return res.json(cleanUpdated);
    }

    return res.status(500).json({ error: 'Database connection unavailable. Unable to update lead.' });
  } catch (error) {
    console.error('Error updating lead:', error.message);
    return res.status(500).json({ error: error.message });
  }
});

// DELETE lead (SuperAdmin only — deletes by id or _id from MongoDB and activities)
app.delete('/api/leads/:id', async (req, res) => {
  try {
    const requesterRole = (req.headers['x-user-role'] || '').toString().trim();
    if (requesterRole !== 'SuperAdmin') {
      return res.status(403).json({ success: false, error: 'Permission denied: Only SuperAdmin can delete leads.' });
    }

    const idParam = req.params.id;
    const filter = getLeadFilter(idParam);
    if (!filter) {
      return res.status(400).json({ error: 'Lead ID is required' });
    }

    await connectDB();
    if (mongoose.connection.readyState === 1) {
      const deleted = await LeadModel.findOneAndDelete(filter).lean();
      const actualId = deleted?.id || idParam;

      memoryLeads = memoryLeads.filter(l => l.id !== idParam && l.id !== actualId && (!l._id || l._id.toString() !== idParam));
      memoryActivities = memoryActivities.filter(a => a.leadId !== idParam && a.leadId !== actualId);

      await ActivityModel.deleteMany({
        $or: [{ leadId: idParam }, { leadId: actualId }]
      });

      return res.json({ success: true, message: 'Lead deleted successfully' });
    }

    return res.status(500).json({ success: false, error: 'Database connection unavailable. Unable to delete lead.' });
  } catch (error) {
    console.error('Error deleting lead:', error.message);
    return res.status(500).json({ success: false, error: error.message });
  }
});

// --- ACTIVITIES & LOGS ENDPOINTS ---
// GET activities
app.get('/api/activities', async (req, res) => {
  try {
    const { leadId } = req.query;
    if (mongoose.connection.readyState === 1) {
      const filter = leadId ? { leadId } : {};
      const activities = await ActivityModel.find(filter).sort({ createdAt: -1 }).lean();
      const cleanActivities = activities.map(toPlainObject);
      if (!leadId) memoryActivities = cleanActivities;
      return res.json(cleanActivities);
    }

    const filtered = leadId ? memoryActivities.filter(a => a.leadId === leadId) : memoryActivities;
    return res.json(filtered.map(toPlainObject));
  } catch (error) {
    console.error('Error fetching activities:', error.message);
    const filtered = req.query.leadId ? memoryActivities.filter(a => a.leadId === req.query.leadId) : memoryActivities;
    return res.json(filtered.map(toPlainObject));
  }
});

// POST save activity
app.post('/api/activities', async (req, res) => {
  try {
    const actData = toPlainObject(req.body);
    if (!actData.id) {
      actData.id = 'act-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7);
    }
    if (!actData.createdAt) {
      actData.createdAt = new Date().toISOString();
    }

    if (mongoose.connection.readyState === 1) {
      const newActivity = await ActivityModel.findOneAndUpdate(
        { id: actData.id },
        { $set: actData },
        { new: true, upsert: true, lean: true }
      );
      const cleanActivity = toPlainObject(newActivity);
      memoryActivities.unshift(cleanActivity);
      return res.status(201).json(cleanActivity);
    }

    memoryActivities.unshift(actData);
    return res.status(201).json(actData);
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

// --- AUTH ENDPOINTS ---
app.post('/api/auth/register', async (req, res) => {
  try {
    const requesterRole = (req.headers['x-user-role'] || '').toString().trim();
    if (requesterRole !== 'SuperAdmin') {
      return res.status(403).json({ success: false, error: 'Permission denied: Only SuperAdmin can create new profiles.' });
    }

    const { name, email, password, role, companyName } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required.' });
    }

    await connectDB();

    const cleanEmail = email.toLowerCase().trim();
    const id = 'user-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7);
    const avatar = `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(name)}`;

    const newUser = {
      id,
      name: name.trim(),
      email: cleanEmail,
      password,
      role: role || 'Senior SDR / Closer',
      companyName: companyName || 'NexLeads Agency',
      avatar
    };

    const spData = {
      id,
      name: newUser.name,
      email: cleanEmail,
      role: newUser.role,
      avatar,
      activeLeadsCount: 0
    };

    // Update in-memory salespersons list
    const spIndex = memorySalespersons.findIndex(s => s.email === cleanEmail);
    if (spIndex >= 0) {
      memorySalespersons[spIndex] = { ...memorySalespersons[spIndex], ...spData };
    } else {
      memorySalespersons.unshift(spData);
    }

    if (mongoose.connection.readyState === 1) {
      const existing = await UserModel.findOne({ email: cleanEmail });
      if (existing) {
        return res.status(400).json({ error: 'An account with this email address already exists.' });
      }
      const saved = await UserModel.create(newUser);
      
      // Also register as salesperson
      await SalespersonModel.findOneAndUpdate(
        { email: cleanEmail },
        spData,
        { upsert: true, new: true }
      );

      return res.status(201).json({
        success: true,
        user: {
          id: saved.id,
          name: saved.name,
          email: saved.email,
          role: saved.role,
          companyName: saved.companyName,
          avatar: saved.avatar
        },
        token: 'token-' + id
      });
    }

    // Memory fallback
    const memExisting = memoryUsers.find(u => u.email === cleanEmail);
    if (memExisting) {
      return res.status(400).json({ error: 'An account with this email address already exists.' });
    }
    memoryUsers.push(newUser);

    return res.status(201).json({
      success: true,
      user: {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
        companyName: newUser.companyName,
        avatar: newUser.avatar
      },
      token: 'token-' + id
    });
  } catch (error) {
    console.error('Error registering user:', error.message);
    return res.status(500).json({ error: 'Registration failed. Please try again.' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const cleanEmail = email.toLowerCase().trim();
    await connectDB();

    // Helper to ensure non-SuperAdmin user is also recorded as a salesperson
    const ensureSalesperson = async (user) => {
      if (user.role === 'SuperAdmin' || (user.name || '').toLowerCase() === 'superadmin') return;
      const spData = {
        id: user.id || ('sp-' + Date.now()),
        name: user.name,
        email: cleanEmail,
        role: user.role || 'Sales Representative',
        avatar: user.avatar || '',
        activeLeadsCount: 0
      };
      const spIndex = memorySalespersons.findIndex(s => s.email === cleanEmail);
      if (spIndex >= 0) {
        memorySalespersons[spIndex] = { ...memorySalespersons[spIndex], ...spData };
      } else {
        memorySalespersons.unshift(spData);
      }
      if (mongoose.connection.readyState === 1) {
        try {
          await SalespersonModel.findOneAndUpdate({ email: cleanEmail }, spData, { upsert: true });
        } catch (e) {}
      }
    };

    if (mongoose.connection.readyState === 1) {
      const user = await UserModel.findOne({ email: cleanEmail });
      if (user && user.password === password) {
        await ensureSalesperson(user);
        return res.json({
          success: true,
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            companyName: user.companyName,
            avatar: user.avatar
          },
          token: 'token-' + user.id
        });
      }
    }

    // Check memory users
    const memUser = memoryUsers.find(u => u.email === cleanEmail && u.password === password);
    if (memUser) {
      await ensureSalesperson(memUser);
      return res.json({
        success: true,
        user: {
          id: memUser.id,
          name: memUser.name,
          email: memUser.email,
          role: memUser.role,
          companyName: memUser.companyName,
          avatar: memUser.avatar
        },
        token: 'token-' + memUser.id
      });
    }

    return res.status(401).json({ error: 'Invalid email or password.' });
  } catch (error) {
    console.error('Error logging in:', error.message);
    return res.status(500).json({ error: 'Login failed. Please try again.' });
  }
});

// --- SALESPERSONS ENDPOINTS ---
// GET all salespersons (merges DB, memory, registered users, and assigned reps on leads)
app.get('/api/salespersons', async (req, res) => {
  try {
    const map = new Map();

    // Load default memory salespersons
    for (const sp of memorySalespersons) {
      map.set(sp.email.toLowerCase(), sp);
    }

    if (mongoose.connection.readyState === 1) {
      const dbSalespersons = await SalespersonModel.find().lean();
      const dbUsers = await UserModel.find().lean();
      const dbLeads = await LeadModel.find().lean();

      // Load DB salespersons
      for (const sp of dbSalespersons) {
        map.set(sp.email.toLowerCase(), {
          id: sp.id,
          name: sp.name,
          email: sp.email,
          role: sp.role,
          avatar: sp.avatar,
          activeLeadsCount: sp.activeLeadsCount || 0
        });
      }

      // Ensure registered sales users appear as a salesperson option (exclude SuperAdmin)
      for (const u of dbUsers) {
        if (u.role === 'SuperAdmin' || u.name.toLowerCase() === 'superadmin') continue;
        if (!map.has(u.email.toLowerCase())) {
          const isLaiba = u.name.toLowerCase().includes('laiba') || u.email.toLowerCase().includes('salesspace');
          map.set(u.email.toLowerCase(), {
            id: u.id,
            name: isLaiba ? 'Laiba Khan' : u.name,
            email: isLaiba ? 'salesspacesandplaces@gmail.com' : u.email,
            role: isLaiba ? 'Sales Operations Manager' : (u.role || 'Sales Representative'),
            avatar: u.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(u.name)}`,
            activeLeadsCount: 0
          });
        }
      }

      // Ensure all reps assigned to any existing lead in DB appear in salespersons
      for (const lead of dbLeads) {
        let repName = (lead.assignedSalesperson || '').trim();
        if (repName && repName.toLowerCase() !== 'unassigned' && repName.toLowerCase() !== 'superadmin') {
          const isLaiba = repName.toLowerCase().includes('laiba');
          if (isLaiba) repName = 'Laiba Khan';
          const alreadyExists = Array.from(map.values()).some(s => s.name.toLowerCase() === repName.toLowerCase());
          if (!alreadyExists) {
            const email = isLaiba ? 'salesspacesandplaces@gmail.com' : `${repName.toLowerCase().replace(/\s+/g, '.')}@nexleads.io`;
            map.set(email, {
              id: 'sp-' + encodeURIComponent(repName.toLowerCase().replace(/\s+/g, '-')),
              name: repName,
              email: email,
              role: isLaiba ? 'Sales Operations Manager' : 'Sales Representative',
              avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(repName)}`,
              activeLeadsCount: 0
            });
          }
        }
      }
    } else {
      // Memory fallback: also check memoryLeads
      for (const lead of memoryLeads) {
        let repName = (lead.assignedSalesperson || '').trim();
        if (repName && repName.toLowerCase() !== 'unassigned' && repName.toLowerCase() !== 'superadmin') {
          const isLaiba = repName.toLowerCase().includes('laiba');
          if (isLaiba) repName = 'Laiba Khan';
          const alreadyExists = Array.from(map.values()).some(s => s.name.toLowerCase() === repName.toLowerCase());
          if (!alreadyExists) {
            const email = isLaiba ? 'salesspacesandplaces@gmail.com' : `${repName.toLowerCase().replace(/\s+/g, '.')}@nexleads.io`;
            map.set(email, {
              id: 'sp-' + encodeURIComponent(repName.toLowerCase().replace(/\s+/g, '-')),
              name: repName,
              email: email,
              role: isLaiba ? 'Sales Operations Manager' : 'Sales Representative',
              avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(repName)}`,
              activeLeadsCount: 0
            });
          }
        }
      }
    }

    const result = cleanAndNormalizeSalespersons(Array.from(map.values()));
    memorySalespersons = result;
    return res.json(result);
  } catch (error) {
    console.error('Error fetching salespersons:', error.message);
    return res.json(cleanAndNormalizeSalespersons(memorySalespersons));
  }
});

// POST save / add salesperson
app.post('/api/salespersons', async (req, res) => {
  try {
    const spData = toPlainObject(req.body);
    if (!spData.name || !spData.email) {
      return res.status(400).json({ error: 'Name and email are required' });
    }
    if (!spData.id) {
      spData.id = 'sp-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7);
    }

    const cleanEmail = spData.email.toLowerCase().trim();
    spData.email = cleanEmail;

    const existingIndex = memorySalespersons.findIndex(s => s.email === cleanEmail);
    if (existingIndex >= 0) {
      memorySalespersons[existingIndex] = { ...memorySalespersons[existingIndex], ...spData };
    } else {
      memorySalespersons.unshift(spData);
    }

    if (mongoose.connection.readyState === 1) {
      const saved = await SalespersonModel.findOneAndUpdate(
        { email: cleanEmail },
        { $set: spData },
        { new: true, upsert: true, lean: true }
      );
      return res.status(201).json(toPlainObject(saved));
    }

    return res.status(201).json(spData);
  } catch (error) {
    console.error('Error saving salesperson:', error.message);
    return res.status(500).json({ error: error.message });
  }
});

// PUT update salesperson & user account (SuperAdmin only)
app.put('/api/salespersons/:id', async (req, res) => {
  try {
    const requesterRole = (req.headers['x-user-role'] || '').toString().trim();
    if (requesterRole !== 'SuperAdmin') {
      return res.status(403).json({ success: false, error: 'Permission denied: Only SuperAdmin can edit salespersons.' });
    }

    const idParam = req.params.id;
    const { name, email, role, password, companyName, previousEmail, previousName } = req.body;
    const cleanEmail = email ? email.toLowerCase().trim() : '';
    const cleanName = name ? name.trim() : '';
    const prevEmailClean = (previousEmail || '').toLowerCase().trim();

    if (!cleanName || !cleanEmail) {
      return res.status(400).json({ success: false, error: 'Name and email are required.' });
    }
    if (role === 'SuperAdmin' || cleanName.toLowerCase() === 'superadmin') {
      return res.status(400).json({ success: false, error: 'Cannot assign SuperAdmin role here.' });
    }

    await connectDB();

    const spUpdate = {
      name: cleanName,
      email: cleanEmail,
      role: role || 'Sales Representative'
    };
    const userUpdate = {
      name: cleanName,
      email: cleanEmail,
      role: role || 'Sales Representative',
      ...(companyName ? { companyName: companyName.trim() } : {}),
      ...(password && password.trim().length >= 6 ? { password: password.trim() } : {})
    };

    // Update in-memory caches
    const spIdx = memorySalespersons.findIndex(s => s.id === idParam || (prevEmailClean && s.email === prevEmailClean));
    if (spIdx >= 0) {
      memorySalespersons[spIdx] = { ...memorySalespersons[spIdx], ...spUpdate };
    }
    const uIdx = memoryUsers.findIndex(u => u.id === idParam || (prevEmailClean && u.email === prevEmailClean));
    if (uIdx >= 0) {
      memoryUsers[uIdx] = { ...memoryUsers[uIdx], ...userUpdate };
    }

    if (mongoose.connection.readyState === 1) {
      const spFilter = prevEmailClean
        ? { $or: [{ id: idParam }, { email: prevEmailClean }] }
        : { $or: [{ id: idParam }, { email: cleanEmail }] };
      const updatedSp = await SalespersonModel.findOneAndUpdate(
        spFilter,
        { $set: spUpdate },
        { new: true, upsert: true, lean: true }
      );

      const userFilter = prevEmailClean
        ? { $or: [{ id: idParam }, { email: prevEmailClean }] }
        : { $or: [{ id: idParam }, { email: cleanEmail }] };
      await UserModel.findOneAndUpdate(userFilter, { $set: userUpdate }, { new: true });

      // If name changed, cascade update leads assigned to this salesperson
      if (previousName && previousName.trim() && previousName.trim() !== cleanName) {
        await LeadModel.updateMany(
          { assignedSalesperson: previousName.trim() },
          { $set: { assignedSalesperson: cleanName, currentOwner: cleanName, nextFollowUpOwner: cleanName } }
        );
      }

      return res.json({ success: true, salesperson: toPlainObject(updatedSp) });
    }

    return res.json({ success: true, salesperson: { id: idParam, ...spUpdate } });
  } catch (error) {
    console.error('Error updating salesperson:', error.message);
    return res.status(500).json({ success: false, error: error.message });
  }
});

// DELETE salesperson & their user login (SuperAdmin only)
app.delete('/api/salespersons/:id', async (req, res) => {
  try {
    const requesterRole = (req.headers['x-user-role'] || '').toString().trim();
    if (requesterRole !== 'SuperAdmin') {
      return res.status(403).json({ success: false, error: 'Permission denied: Only SuperAdmin can delete salespersons.' });
    }

    const idParam = req.params.id;
    const emailQuery = (req.query.email || '').toString().toLowerCase().trim();
    if (emailQuery === 'admin@nexleads.io' || idParam === 'user-admin') {
      return res.status(400).json({ success: false, error: 'Cannot delete SuperAdmin account.' });
    }

    await connectDB();

    memorySalespersons = memorySalespersons.filter(s => s.id !== idParam && (!emailQuery || s.email !== emailQuery));
    memoryUsers = memoryUsers.filter(u => u.id !== idParam && (!emailQuery || u.email !== emailQuery));

    if (mongoose.connection.readyState === 1) {
      const filter = emailQuery
        ? { $or: [{ id: idParam }, { email: emailQuery }] }
        : { id: idParam };
      await SalespersonModel.deleteMany(filter);
      await UserModel.deleteMany({ ...filter, role: { $ne: 'SuperAdmin' } });
    }

    return res.json({ success: true, message: 'Salesperson deleted successfully' });
  } catch (error) {
    console.error('Error deleting salesperson:', error.message);
    return res.status(500).json({ success: false, error: error.message });
  }
});

// POST bulk sync
app.post('/api/sync', async (req, res) => {
  try {
    const { leads = [], activities = [], salespersons = [] } = req.body;

    if (Array.isArray(leads) && leads.length > 0) {
      const cleanLeads = leads.map(toPlainObject);
      memoryLeads = cleanLeads;
      if (mongoose.connection.readyState === 1) {
        for (const lead of cleanLeads) {
          await LeadModel.findOneAndUpdate({ id: lead.id }, { $set: lead }, { upsert: true, lean: true });
        }
      }
    }

    if (Array.isArray(activities) && activities.length > 0) {
      const cleanActivities = activities.map(toPlainObject);
      memoryActivities = cleanActivities;
      if (mongoose.connection.readyState === 1) {
        for (const act of cleanActivities) {
          await ActivityModel.findOneAndUpdate({ id: act.id }, { $set: act }, { upsert: true, lean: true });
        }
      }
    }

    if (Array.isArray(salespersons) && salespersons.length > 0) {
      for (const sp of salespersons) {
        const cleanSp = toPlainObject(sp);
        const cleanEmail = (cleanSp.email || '').toLowerCase().trim();
        if (!cleanEmail) continue;
        cleanSp.email = cleanEmail;
        const idx = memorySalespersons.findIndex(s => s.email === cleanEmail);
        if (idx >= 0) {
          memorySalespersons[idx] = { ...memorySalespersons[idx], ...cleanSp };
        } else {
          memorySalespersons.push(cleanSp);
        }
        if (mongoose.connection.readyState === 1) {
          await SalespersonModel.findOneAndUpdate({ email: cleanEmail }, { $set: cleanSp }, { upsert: true, lean: true });
        }
      }
    }

    return res.json({ success: true, message: 'Synced successfully' });
  } catch (error) {
    console.error('Error syncing:', error.message);
    return res.status(500).json({ success: false, error: error.message });
  }
});

// GET export complete database backup as JSON file
app.get('/api/admin/export-database', async (req, res) => {
  try {
    await connectDB();
    let exportLeads = memoryLeads;
    let exportActivities = memoryActivities;
    let exportUsers = memoryUsers;
    let exportSalespeople = memorySalespersons;

    if (mongoose.connection.readyState === 1) {
      exportLeads = (await LeadModel.find().lean()).map(toPlainObject);
      exportActivities = (await ActivityModel.find().lean()).map(toPlainObject);
      exportUsers = (await UserModel.find().lean()).map(toPlainObject);
      exportSalespeople = (await SalespersonModel.find().lean()).map(toPlainObject);
    }

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename="database-backup.json"');
    return res.json({
      version: '1.0',
      exportedAt: new Date().toISOString(),
      counts: {
        leads: exportLeads.length,
        activities: exportActivities.length,
        users: exportUsers.length,
        salespeople: exportSalespeople.length
      },
      leads: exportLeads,
      activities: exportActivities,
      users: exportUsers,
      salespeople: exportSalespeople
    });
  } catch (error) {
    console.error('Error exporting database:', error.message);
    return res.status(500).json({ error: error.message });
  }
});

// Static serving for production deployments (cPanel / fullstack Node)
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distPath = path.join(__dirname, '..', 'dist');

if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.use((req, res, next) => {
    if (req.method === 'GET' && !req.path.startsWith('/api')) {
      return res.sendFile(path.join(distPath, 'index.html'));
    }
    next();
  });
}

const PORT = process.env.PORT || 5000;
// In Vercel, the app is exported for serverless functions.
// In cPanel, Docker, VPS, and local dev, app.listen must be called.
if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`Backend CRM API Server connected and listening on port ${PORT}`);
  });
}

export default app;

