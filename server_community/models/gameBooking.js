const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const GameBookingSchema = new Schema({
    sport: { type: String, required: true },
    location: { type: String, required: true },
    date: { type: Date, required: true },
    spotsAvailable: { type: Number, required: true },
    bookedBy: { type: String, required: true },
    applicants: { type: [String] },
     approvedPlayers: { type: [String] } 
});

module.exports = mongoose.model('GameBooking', GameBookingSchema, 'gamebookings');