const mongoose = require('mongoose');

const paperSchema = new mongoose.Schema(
  {
    paperId: { type: String, unique: true },
    title: String, authors: [String], abstract: String,
    year: Number, venue: String, doi: String, url: String,
    source: String, citationCount: Number, embedding: [Number],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Paper', paperSchema);
