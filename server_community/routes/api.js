// server/routes/api.js
const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
require('dotenv').config(); // <-- NEW: Load environment variables
// --- NEW: Google Gemini AI Setup ---
const { GoogleGenerativeAI } = require('@google/generative-ai');
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash-latest"});
// --- End of AI Setup ---

// Import the models
const GameBooking = require('../models/gameBooking');
const Tournament = require('../models/tournament');
const BlogPost = require('../models/blogPost');
const Fundraiser = require('../models/fundraiser');

// @route   GET /api/games
// @desc    Get all available games
router.get('/games', async (req, res) => {
    try {
        const games = await GameBooking.find().sort({ date: 1 });
        res.json(games);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// @route   GET /api/tournaments
// @desc    Get all upcoming tournaments
router.get('/tournaments', async (req, res) => {
    try {
        console.log('Checking database:', mongoose.connection.name);
        const tournaments = await Tournament.find();
        res.json(tournaments);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// @route   GET /api/blogs
// @desc    Get all blog posts
router.get('/blogs', async (req, res) => {
    try {
        const blogs = await BlogPost.find().sort({ publishDate: -1 });
        res.json(blogs);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});
router.post('/blogs', async (req, res) => {
    try {
        const { title, author, sport, content } = req.body;

        // --- NEW: Vulgarity Check Logic ---
        const prompt = `Is the following text vulgar, hateful, or toxic? Respond with only a single word: YES or NO. Text: "${content}"`;
        
        const result = await model.generateContent(prompt);
        const response = await result.response;
        const aiDecision = response.text().trim().toUpperCase();

        console.log(`AI decision: ${aiDecision}`); // For debugging

        if (aiDecision.includes('YES')) {
            // If the AI says yes, reject the post
            return res.status(400).json({ message: 'Content was flagged as inappropriate and cannot be published.' });
        }
        // --- End of Vulgarity Check ---

        // If the content is clean (AI did not say YES), proceed to save it
        const newBlogPost = new BlogPost({ title, author, sport, content });
        const blog = await newBlogPost.save();
        res.status(201).json(blog);

    } catch (err) {
        console.error("Error in blog creation:", err);
        res.status(500).json({ message: 'Error creating blog post', error: err });
    }
});

// server/routes/api.js

// --- MODIFY THIS ROUTE ---
// @route   GET /api/fundraisers
// @desc    Get all APPROVED fundraising campaigns
router.get('/fundraisers', async (req, res) => {
    try {
        // Only find fundraisers that have been approved
        const fundraisers = await Fundraiser.find({ status: 'approved' });
        res.json(fundraisers);
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

// --- The POST /api/fundraisers route remains the same ---
// It will automatically save new fundraisers with the default 'pending' status.


// --- ADD THESE TWO NEW ADMIN ROUTES ---

// @route   GET /api/fundraisers/pending
// @desc    Get all PENDING fundraisers for admin
router.get('/fundraisers/pending', async (req, res) => {
    try {
        const fundraisers = await Fundraiser.find({ status: 'pending' });
        res.json(fundraisers);
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

// server/routes/api.js

// Replace your existing POST /api/fundraisers route with this one
router.post('/fundraisers', async (req, res) => {
    try {
        const { title, story, goalAmount, itemsNeeded } = req.body;

        // Add server-side validation
        if (!title || !story || !goalAmount || !itemsNeeded) {
            return res.status(400).json({ message: 'Please fill out all fields.' });
        }

        const newFundraiser = new Fundraiser({
            title,
            story,
            goalAmount: Number(goalAmount), // Explicitly convert string to number
            itemsNeeded: itemsNeeded.split(',').map(item => item.trim()),
        });

        const fundraiser = await newFundraiser.save();
        res.status(201).json(fundraiser);

    } catch (err) {
        // Log the detailed validation error to the server console
        console.error("ERROR CREATING FUNDRAISER:", err.message); 
        res.status(400).json({ message: 'Error creating fundraiser. Please check your input.', error: err.message });
    }
});
// @route   POST /api/fundraisers/:id/approve
// @desc    Approve a pending fundraiser
router.post('/fundraisers/:id/approve', async (req, res) => {
    try {
        const fundraiser = await Fundraiser.findById(req.params.id);
        if (!fundraiser) {
            return res.status(404).json({ msg: 'Fundraiser not found' });
        }

        fundraiser.status = 'approved';
        await fundraiser.save();
        res.json(fundraiser);
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

// @route   GET /api/games/:id
// @desc    Get a single game by its ID
router.get('/games/:id', async (req, res) => {
    try {
        const game = await GameBooking.findById(req.params.id);
        if (!game) return res.status(404).json({ msg: 'Game not found' });
        res.json(game);
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

// @route   POST /api/games/:id/apply
// @desc    Apply to join a specific game
router.post('/games/:id/apply', async (req, res) => {
    try {
        const game = await GameBooking.findById(req.params.id);
        if (!game) {
            return res.status(404).json({ msg: 'Game not found' });
        }
        if (game.spotsAvailable <= 0) {
            return res.status(400).json({ msg: 'No spots available' });
        }
        const applicantId = "Player123";
        game.applicants.push(applicantId);
        game.spotsAvailable -= 1;
        await game.save();
        res.json(game);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// @route   POST /api/games/:gameId/approve
// @desc    Approve an applicant for a game
router.post('/games/:gameId/approve', async (req, res) => {
    try {
        const { applicantId } = req.body;
        const game = await GameBooking.findById(req.params.gameId);

        if (!game) return res.status(404).json({ msg: 'Game not found' });

        // Move player from applicants to approvedPlayers
        game.applicants = game.applicants.filter(id => id !== applicantId);
        game.approvedPlayers.push(applicantId);

        await game.save();
        res.json(game);
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

router.post('/tournaments/:id/apply', async (req, res) => {
    try {
        const tournament = await Tournament.findById(req.params.id);
        if (!tournament) {
            return res.status(404).json({ msg: 'Tournament not found' });
        }

        // Using a placeholder applicant ID for now
        const applicantId = "User789";
        tournament.applicants.push(applicantId);
        await tournament.save();

        res.json(tournament);
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

module.exports = router;