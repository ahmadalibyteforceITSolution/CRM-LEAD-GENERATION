import mongoose from 'mongoose';

const LeadSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  companyName: { type: String, default: '' },
  phoneNumber: { type: String, default: '' },
  whatsAppNumber: { type: String, default: '' },
  email: { type: String, default: '' },
  industry: { type: String, default: 'General' },
  city: { type: String, default: '' },
  fullAddress: { type: String, default: '' },
  serviceRequired: { type: String, default: 'Lead Generation' },
  leadSource: { type: String, default: 'Google Maps' },
  dateLeadAdded: { type: String, default: () => new Date().toISOString().split('T')[0] },
  notes: { type: String, default: '' },
  dealValue: { type: Number, default: 0 },
  projectType: { type: String, default: 'Other' },
  areaSize: { type: String, default: '' },
  budgetRange: { type: String, default: '' },
  timeline: { type: String, default: '' },
  projectLocation: { type: String, default: '' },
  notQualifiedReason: { type: String, default: '' },

  stage: { type: String, default: 'New Lead' },
  priority: { type: String, default: 'Cold' },

  assignedSalesperson: { type: String, default: '' },
  assignedDate: { type: String, default: '' },
  assignedTime: { type: String, default: '' },
  assignedBy: { type: String, default: '' },
  territory: { type: String, default: 'General' },
  currentOwner: { type: String, default: '' },
  lastContactedBy: { type: String, default: '' },
  lastContactDate: { type: String, default: '' },
  lastContactTime: { type: String, default: '' },
  nextFollowUpOwner: { type: String, default: '' },

  nextAction: { type: String, default: 'Initial Cold Outreach' },
  nextFollowUpDate: { type: String, default: '' },
  nextFollowUpTime: { type: String, default: '14:00' },
  preferredChannel: { type: String, default: 'Cold Call' },
  firstFollowUpComment: { type: String, default: '' },
  secondFollowUpComment: { type: String, default: '' },

  totalCalls: { type: Number, default: 0 },
  totalWhatsApp: { type: Number, default: 0 },
  tags: [{ type: String }],
  createdAt: { type: String, default: () => new Date().toISOString() },
  updatedAt: { type: String, default: () => new Date().toISOString() }
}, {
  timestamps: false
});

export const LeadModel = mongoose.models.Lead || mongoose.model('Lead', LeadSchema);
