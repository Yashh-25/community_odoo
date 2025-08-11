// server/models/tournament.js
const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const TournamentSchema = new Schema({
    name: { type: String, required: true },
    sport: { type: String, required: true },
    startDate: { type: String },
    endDate: { type: String },
    description: { type: String },
     applicants: { type: [String] }
});

module.exports = mongoose.model('Tournament', TournamentSchema, 'tournaments');