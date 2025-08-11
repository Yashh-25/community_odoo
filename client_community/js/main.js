// client/js/main.js

document.addEventListener('DOMContentLoaded', () => {
    // --- Page-specific setup ---
    if (document.getElementById('games-list')) {
        fetchGames();
    }
    if (document.getElementById('tournaments-list')) {
        fetchTournaments();
    }
    if (document.getElementById('blogs-container')) {
        fetchBlogs();
    }
    if (document.getElementById('fundraising-container')) {
        fetchFundraisers();
    }
    if (document.getElementById('pending-fundraisers-list')) {
        fetchPendingFundraisers();
    }
    // Handle the create blog form
    const createBlogForm = document.getElementById('create-blog-form');
    if (createBlogForm) {
        createBlogForm.addEventListener('submit', handleBlogFormSubmit);
    }
    // Handle the fundraiser application form
    if (document.getElementById('apply-fundraiser-form')) {
        document.getElementById('apply-fundraiser-form').addEventListener('submit', handleFundraiserApplication);
    }

     if (document.getElementById('blogs-container')) {
        fetchBlogs();
        displayStaticNews(); // <-- ADD THIS LINE
    }
    // Handle the game admin page
    if (document.getElementById('admin-container')) {
        const urlParams = new URLSearchParams(window.location.search);
        const gameId = urlParams.get('id');
        if (gameId) {
            fetchGameDetails(gameId);
        }
    }
});

// --- Global Click Handler for All Buttons ---
document.body.addEventListener('click', async (event) => {
    // Handle "Request to Join" a game
    if (event.target.classList.contains('apply-button')) {
        event.preventDefault();
        const button = event.target;
        const gameId = button.dataset.id;
        applyToGame(gameId, "Player123", button);
    }
    // Handle "Apply Now" for a tournament
    else if (event.target.classList.contains('apply-tournament-btn')) {
        event.preventDefault();
        const button = event.target;
        const tournamentId = button.dataset.id;
        applyToTournament(tournamentId, button);
    }
    // Handle "Approve" applicant on game admin page
    else if (event.target.classList.contains('approve-btn')) {
        event.preventDefault();
        const button = event.target;
        const gameId = button.dataset.gameid;
        const applicantId = button.dataset.applicantid;
        approveApplicant(gameId, applicantId);
    }
    // Handle "Approve" fundraiser on fundraiser admin page
    else if (event.target.classList.contains('approve-fundraiser-btn')) {
        const button = event.target;
        const fundraiserId = button.dataset.id;
        approveFundraiser(fundraiserId, button);
    }
    // Handle "Lets Chat" button
    else if (event.target.classList.contains('chat-btn')) {
        const gameId = event.target.dataset.id;
        initializeChat(gameId);
    }
    // Handle closing the chat modal
    else if (event.target.classList.contains('close-btn')) {
        document.getElementById('chat-modal').style.display = 'none';
    }
});


/**
 * Fetches and displays available games.
 */
async function fetchGames() {
    const gamesListContainer = document.getElementById('games-list');
    try {
        const response = await fetch('http://localhost:5001/api/games');
        const games = await response.json();
        gamesListContainer.innerHTML = '';
        games.forEach(game => {
            const card = document.createElement('div');
            card.className = 'card';
            const gameDate = new Date(game.date).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
            const gameTime = new Date(game.date).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
            card.innerHTML = `
                <h2>${game.sport}</h2>
                <p><strong>Location:</strong> ${game.location}</p>
                <p><strong>Date:</strong> ${gameDate} at ${gameTime}</p>
                <p><strong>Spots Open:</strong> <span class="spots-count">${game.spotsAvailable}</span></p>
                <div class="card-actions">
                    <a href="#" class="button apply-button" data-id="${game._id}">Request to Join</a>
                    <a href="game-admin.html?id=${game._id}" class="button admin-btn">Admin</a>
                    <button class="button chat-btn" data-id="${game._id}">Lets Chat</button>
                </div>
            `;
            gamesListContainer.appendChild(card);
        });
    } catch (error) {
        gamesListContainer.innerHTML = '<p>Sorry, we could not load the games.</p>';
    }
}

/**
 * Handles a user's request to join a game.
 */
async function applyToGame(gameId, userId, button) {
    try {
        const response = await fetch(`/api/games/${gameId}/apply`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId })
        });
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.msg || 'Failed to apply');
        }
        const updatedGame = await response.json();
        button.textContent = 'Applied!';
        button.classList.remove('apply-button');
        button.style.cssText = 'background-color: #777; pointer-events: none;';
        const card = button.closest('.card');
        const spotsSpan = card.querySelector('.spots-count');
        spotsSpan.textContent = updatedGame.spotsAvailable;
    } catch (error) {
        alert(`Error: ${error.message}`);
    }
}

/**
 * Handles a user's request to apply to a tournament.
 */
async function applyToTournament(tournamentId, button) {
    try {
        const response = await fetch(`/api/tournaments/${tournamentId}/apply`, {
            method: 'POST'
        });
        if (!response.ok) throw new Error('Failed to apply for tournament');
        button.textContent = 'Applied';
        button.style.cssText = 'background-color: #777; pointer-events: none;';
    } catch (error) {
        alert(error.message);
    }
}

/**
 * Fetches details for the admin panel of a single game.
 */
async function fetchGameDetails(gameId) {
    const container = document.getElementById('admin-container');
    try {
        const response = await fetch(`/api/games/${gameId}`);
        if (!response.ok) throw new Error('Game not found');
        const game = await response.json();
        container.innerHTML = `
            <div class="card" style="width: 80%; margin: auto;">
                <h2>${game.sport} at ${game.location}</h2>
                <hr>
                <div id="applicants-list">
                    <h3>Applicants (${game.applicants.length})</h3>
                    ${game.applicants.map(applicant => `
                        <div class="applicant-item" style="display:flex; justify-content:space-between; align-items:center; padding: 5px 0; border-bottom: 1px solid #eee;">
                            <span>${applicant}</span>
                            <button class="button approve-btn" data-gameid="${game._id}" data-applicantid="${applicant}">Approve</button>
                        </div>
                    `).join('') || '<p>No pending applicants.</p>'}
                </div>
                <hr>
                <div id="approved-list">
                    <h3>Approved Players (${game.approvedPlayers.length})</h3>
                    ${game.approvedPlayers.map(player => `<p style="text-align: left; padding-left: 10px;">✔️ ${player}</p>`).join('') || '<p>No approved players yet.</p>'}
                </div>
            </div>
        `;
    } catch (error) {
        container.innerHTML = `<p>${error.message}</p>`;
    }
}

/**
 * Approves an applicant for a game.
 */
async function approveApplicant(gameId, applicantId) {
    try {
        const response = await fetch(`/api/games/${gameId}/approve`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ applicantId })
        });
        if (!response.ok) throw new Error('Approval failed');
        fetchGameDetails(gameId); // Redraw the admin panel
    } catch (error) {
        alert('Error approving player.');
    }
}

/**
 * Initializes and displays the chat modal for a specific game.
 */
function initializeChat(gameId) {
    const modal = document.getElementById('chat-modal');
    if (!modal) return;
    modal.style.display = 'block';
    const socket = io("http://localhost:5001");
    const form = document.getElementById('chat-form');
    const input = document.getElementById('message-input');
    const messages = document.getElementById('messages');
    messages.innerHTML = '';
    socket.off('receiveMessage');
    socket.emit('joinRoom', gameId);
    socket.on('receiveMessage', (message) => {
        const item = document.createElement('div');
        item.textContent = message;
        messages.appendChild(item);
        messages.scrollTop = messages.scrollHeight;
    });
    form.onsubmit = (e) => {
        e.preventDefault();
        if (input.value) {
            const message = input.value;
            socket.emit('sendMessage', { gameId, message });
            input.value = '';
        }
    };
}

/**
 * Fetches and displays upcoming tournaments.
 */
async function fetchTournaments() {
    const container = document.getElementById('tournaments-list');
    try {
        const response = await fetch('http://localhost:5001/api/tournaments');
        const tournaments = await response.json();
        container.innerHTML = '';
        tournaments.forEach(tournament => {
            const card = document.createElement('div');
            card.className = 'card';
            card.innerHTML = `
                <h2>${tournament.name}</h2>
                <p><strong>Sport:</strong> ${tournament.sport}</p>
                <p><strong>Dates:</strong> ${tournament.startDate} to ${tournament.endDate}</p>
                <p>${tournament.description}</p>
                <a href="#" class="button apply-tournament-btn" data-id="${tournament._id}">Apply Now</a>
            `;
            container.appendChild(card);
        });
    } catch (error) {
        console.error('Failed to fetch tournaments:', error);
        container.innerHTML = '<p>Sorry, we could not load the tournaments.</p>';
    }
}

/**
 * Fetches and displays blog posts.
 */
async function fetchBlogs() {
    const container = document.getElementById('blogs-container');
    try {
        const response = await fetch('http://localhost:5001/api/blogs');
        const blogs = await response.json();
        container.innerHTML = '';
        blogs.forEach(blog => {
            const article = document.createElement('article');
            article.className = 'card';
            const postDate = new Date(blog.publishDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
            article.innerHTML = `
                <button class="delete-blog-btn" data-id="${blog._id}">&times;</button>
                <h2>${blog.title}</h2>
                <p><em>by ${blog.author} on ${postDate}</em></p>
                <p><strong>Sport:</strong> ${blog.sport}</p>
                <div>${blog.content}</div>
            `;
            container.appendChild(article);
        });
    } catch (error) {
        console.error('Failed to fetch blogs:', error);
        container.innerHTML = '<p>Sorry, we could not load the blog posts.</p>';
    }
}

/**
 * Handles the submission of the create blog form.
 */
async function handleBlogFormSubmit(event) {
    event.preventDefault();
    const form = event.target;
    const editorContent = tinymce.get('content').getContent();
    const blogData = {
        title: form.title.value,
        author: form.author.value,
        sport: form.sport.value,
        content: editorContent
    };
    try {
        const response = await fetch('http://localhost:5001/api/blogs', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(blogData),
        });
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.message || 'Failed to create blog post.');
        }
        window.location.href = 'blogs.html';
    } catch (error) {
        alert(error.message);
    }
}

/**
 * Fetches and displays approved fundraising campaigns.
 */
async function fetchFundraisers() {
    const container = document.getElementById('fundraising-container');
    try {
        const response = await fetch('http://localhost:5001/api/fundraisers');
        const fundraisers = await response.json();
        container.innerHTML = '';
        fundraisers.forEach(campaign => {
            const card = document.createElement('div');
            card.className = 'card';
            const progressPercentage = Math.min((campaign.currentAmount / campaign.goalAmount) * 100, 100).toFixed(0);
            card.innerHTML = `
                <h2>${campaign.title}</h2>
                <p>${campaign.story}</p>
                <div class="progress-bar">
                    <div class="progress" style="width: ${progressPercentage}%;">${progressPercentage}%</div>
                </div>
                <p><strong>Goal:</strong> $${campaign.goalAmount} (Raised: $${campaign.currentAmount})</p>
                <h3>Items Needed:</h3>
                <ul class="items-needed">
                    ${campaign.itemsNeeded.map(item => `<li>${item}</li>`).join('')}
                </ul>
                <button class="button donate-btn" data-id="${campaign._id}" data-title="${campaign.title}">Donate Now</button>
            `;
            container.appendChild(card);
        });
    } catch (error) {
        console.error('Failed to fetch fundraisers:', error);
        container.innerHTML = '<p>Sorry, we could not load fundraising campaigns.</p>';
    }
}

/**
 * Handles the submission of a fundraiser application.
 */
async function handleFundraiserApplication(event) {
    event.preventDefault();
    const form = event.target;
    const formData = new FormData(form);
    const fundraiserData = Object.fromEntries(formData.entries());
    try {
        const response = await fetch('http://localhost:5001/api/fundraisers', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(fundraiserData),
        });
        if (!response.ok) throw new Error('Failed to submit application.');
        window.location.href = 'fundraising.html';
    } catch (error) {
        alert('There was an error submitting your application. Please try again.');
    }
}

/**
 * Fetches and displays pending fundraisers for the admin.
 */
async function fetchPendingFundraisers() {
    const container = document.getElementById('pending-fundraisers-list');
    try {
        const response = await fetch('/api/fundraisers/pending');
        const fundraisers = await response.json();
        container.innerHTML = '';
        if (fundraisers.length === 0) {
            container.innerHTML = '<p>No pending applications.</p>';
        }
        fundraisers.forEach(campaign => {
            const card = document.createElement('div');
            card.className = 'card';
            card.innerHTML = `
                <h2>${campaign.title}</h2>
                <p><strong>Goal:</strong> $${campaign.goalAmount}</p>
                <p>${campaign.story}</p>
                <button class="button approve-fundraiser-btn" data-id="${campaign._id}">Approve</button>
            `;
            container.appendChild(card);
        });
    } catch (error) {
        container.innerHTML = '<p>Could not load pending applications.</p>';
    }
}

/**
 * Approves a pending fundraiser.
 */
async function approveFundraiser(fundraiserId, button) {
    try {
        const response = await fetch(`/api/fundraisers/${fundraiserId}/approve`, {
            method: 'POST'
        });
        if (!response.ok) throw new Error('Approval failed');
        button.closest('.card').remove();
    } catch (error) {
        alert('Error approving fundraiser.');
    }
}
/**
 * Displays a static list of external sports articles.
 */
function displayStaticNews() {
    const container = document.getElementById('external-blogs-container');
    if (!container) return; // Exit if the container isn't on the page

    // A hardcoded list of interesting sports articles
    const staticArticles = [
        {
            title: "Virat Kohli's Masterclass: A Deep Dive into the Cover Drive",
            source: { name: "ESPN Cricinfo" },
            description: "Analyzing the technique and timing that makes Kohli's cover drive one of the most aesthetically pleasing shots in modern cricket.",
            url: "https://www.espncricinfo.com/"
        },
        {
            title: "The Rise of Neeraj Chopra: How India Became a Javelin Powerhouse",
            source: { name: "The Times of India" },
            description: "From a single Olympic gold to a consistent stream of talent, we explore the grassroots efforts fueling India's success in athletics.",
            url: "https://timesofindia.indiatimes.com/sports"
        },
        {
            title: "ISL 2025: Can Mumbai City FC Defend Their Title?",
            source: { name: "Sportskeeda" },
            description: "A preseason analysis of the top contenders, key transfers, and what to expect from the upcoming Indian Super League season.",
            url: "https://www.sportskeeda.com/go/indian-super-league"
        }
    ];

    container.innerHTML = ''; // Clear any loading message

    staticArticles.forEach(article => {
        const card = document.createElement('div');
        card.className = 'card';

        card.innerHTML = `
            <a href="${article.url}" target="_blank" rel="noopener noreferrer" style="text-decoration:none; color: inherit;">
                <h3>${article.title}</h3>
                <p><em>Source: ${article.source.name}</em></p>
                <p>${article.description}</p>
            </a>
        `;
        container.appendChild(card);
    });
}