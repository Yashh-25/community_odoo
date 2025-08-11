/*const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = 5001;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../client')));

const mongoURI = 'mongodb+srv://Yash_123:Sharma%402505@odoo.dkvkpfl.mongodb.net/community_hub_db?retryWrites=true&w=majority';; // ⚠️ PASTE YOUR STRING HERE

mongoose.connect(mongoURI)
  .then(() => console.log('Successfully connected to MongoDB Atlas!'))
  .catch(err => console.error('Error connecting to MongoDB:', err));

const apiRoutes = require('./routes/api');
app.use('/api', apiRoutes);

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});*/
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const http = require('http'); // <-- NEW: Import Node's built-in HTTP module
const { Server } = require("socket.io"); // <-- NEW: Import Server from socket.io

const app = express();
const httpServer = http.createServer(app); // <-- NEW: Create an HTTP server from our Express app
const io = new Server(httpServer, { // <-- NEW: Initialize Socket.IO on the HTTP server
    cors: {
        origin: "http://localhost:5001", // Allow requests from our client's origin
        methods: ["GET", "POST"]
    }
});

const PORT = 5001;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../client')));

const mongoURI = 'mongodb+srv://Yash_123:Sharma%402505@odoo.dkvkpfl.mongodb.net/community_hub_db?retryWrites=true&w=majority';;
mongoose.connect(mongoURI)
  .then(() => console.log('Successfully connected to MongoDB Atlas!'))
  .catch(err => console.error('Error connecting to MongoDB:', err));

const apiRoutes = require('./routes/api');
app.use('/api', apiRoutes);

// --- NEW: Socket.IO Connection Logic ---
io.on('connection', (socket) => {
    console.log('A user connected with socket ID:', socket.id);

    // User joins a "room" based on the game ID
    socket.on('joinRoom', (gameId) => {
        socket.join(gameId);
        console.log(`Socket ${socket.id} joined room ${gameId}`);
    });

    // Listen for a message, then send it to everyone in that room
    socket.on('sendMessage', ({ gameId, message }) => {
        io.to(gameId).emit('receiveMessage', message);
    });

    socket.on('disconnect', () => {
        console.log('User disconnected:', socket.id);
    });
});
// --- End of Socket.IO Logic ---

// IMPORTANT: We now listen on the httpServer, not the Express app
httpServer.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});