// server/models/fundraiser.js
const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const FundraiserSchema = new Schema({
    title: { type: String, required: true },
    story: { type: String, required: true },
    goalAmount: { type: Number, required: true },
    currentAmount: { type: Number, default: 0 },
    itemsNeeded: { type: [String] },
    status: { type: String, default: 'pending' }
});

module.exports = mongoose.model('Fundraiser', FundraiserSchema, 'fundraisers');