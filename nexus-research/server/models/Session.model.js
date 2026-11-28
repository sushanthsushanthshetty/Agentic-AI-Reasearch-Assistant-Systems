const mongoose = require('mongoose');

const planStepSchema = new mongoose.Schema({
  stepId: { type: mongoose.Schema.Types.Mixed },
  description: { type: String, default: '' },
  tool: { type: String, default: '' },
  status: { type: String, default: 'pending' },
  completedAt: { type: Date, default: null },
}, { _id: false });

const sourceSchema = new mongoose.Schema({
  paperId: { type: String, default: '' },
  title: { type: String, default: '' },
  authors: [{ type: String }],
  abstract: { type: String, default: '' },
  year: { type: Number, default: null },
  venue: { type: String, default: '' },
  doi: { type: String, default: '' },
  url: { type: String, default: '' },
  source: { type: String, default: '' },
  citationCount: { type: Number, default: 0 },
  relevanceScore: { type: Number, default: 0 },
  objective: { type: String, default: '' },
  method: { type: String, default: '' },
  dataset: { type: String, default: '' },
  result: { type: String, default: '' },
  limitation: { type: String, default: '' },
  verified: { type: Boolean, default: false },
  isRetracted: { type: Boolean, default: false },
}, { _id: false });

const citationSchema = new mongoose.Schema({
  index: { type: Number },
  paperId: { type: String, default: '' },
  title: { type: String, default: '' },
  doi: { type: String, default: '' },
  verified: { type: Boolean, default: false },
  verifiedAt: { type: Date, default: null },
}, { _id: false });

const surveySchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  query: { type: String, required: true },
  profile: { type: String, enum: ['student', 'academic', 'industry'], default: 'student' },
  status: { 
    type: String, 
    enum: ['queued', 'running', 'pending', 'processing', 'completed', 'failed', 'cancelled'], 
    default: 'pending' 
  },
  isMock: { type: Boolean, default: false },
  progress: { type: Number, min: 0, max: 100, default: 0 },
  queryParams: {
    type: Object,
    default: {},
  },
  jobId: { type: String, default: null },
  jobMode: { type: String, enum: ['in-process', 'queue'], default: 'in-process' },
  plan: [planStepSchema],
  sources: [sourceSchema],
  synthesis: {
    summary: { type: String, default: '' },
    gapAnalysis: { type: String, default: '' },
    methodologyComparison: { type: String, default: '' },
    profileInsight: { type: String, default: '' },
  },
  citations: [citationSchema],
  error: { type: String, default: null },
}, { timestamps: true });

surveySchema.index({ userId: 1 });

surveySchema.statics.belongsToUser = function(userId, surveyId) {
  return this.findOne({ _id: surveyId, userId });
};

const Session = mongoose.model('Session', surveySchema);

module.exports = Session;
