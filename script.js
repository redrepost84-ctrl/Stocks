const canvas = document.getElementById('chartCanvas');
const ctx = canvas.getContext('2d');

let width, height;
const ZOOM = 2.5;

function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    width = canvas.width / ZOOM;
    height = canvas.height / ZOOM;
    ctx.scale(ZOOM, ZOOM);
}

window.addEventListener('resize', resize);
resize();

// Game state
let points = [];
const startY = height / 2;
let currentX = 0;
let currentY = startY;
let currentSlope = 0;
let framesUntilChange = 0;

const speedX = 1;
const maxSlope = 2;

// Colors
const colorUp = '#00e676';
const colorDown = '#ff1744';
const bgColor = '#1a1a1a';
const ballRadius = 6;

// Initialize first point
points.push({ x: currentX, y: currentY });

// Create a grid for aesthetics
function drawGrid() {
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 1;
    const gridSize = 50;
    
    ctx.beginPath();
    for (let x = 0; x < width; x += gridSize) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
    }
    for (let y = 0; y < height; y += gridSize) {
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
    }
    ctx.stroke();
}

function update() {
    // Determine new Y
    framesUntilChange--;
    if (framesUntilChange <= 0) {
        // Pick a new slope
        // Bias to stay on screen
        if (currentY < height * 0.2) {
            currentSlope = Math.random() * maxSlope; // go down (positive Y)
        } else if (currentY > height * 0.8) {
            currentSlope = -Math.random() * maxSlope; // go up (negative Y)
        } else {
            currentSlope = (Math.random() - 0.5) * maxSlope * 2;
        }
        
        // Ensure a minimum slope so it's clearly going up or down
        if (Math.abs(currentSlope) < 0.5) {
            currentSlope = currentSlope >= 0 ? 0.5 : -0.5;
        }
        
        framesUntilChange = Math.floor(Math.random() * 40) + 20; // Hold this angle for 20-60 frames
    }
    
    currentX += speedX;
    currentY += currentSlope;
    
    points.push({ x: currentX, y: currentY });
    
    // Shift points if we hit the right edge
    if (currentX > width) {
        const shift = currentX - width;
        currentX = width;
        for (let i = 0; i < points.length; i++) {
            points[i].x -= shift;
        }
        // Remove points that are off screen
        while (points.length > 0 && points[0].x < -50) {
            points.shift();
        }
    }
}

function draw() {
    // Clear background
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, width, height);
    
    drawGrid();
    
    if (points.length < 2) return;
    
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    
    // Draw line segments with colors
    for (let i = 1; i < points.length; i++) {
        const p1 = points[i - 1];
        const p2 = points[i];
        
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        
        // If Y decreases, the chart goes UP (green). Otherwise DOWN (red).
        if (p2.y <= p1.y) {
            ctx.strokeStyle = colorUp;
        } else {
            ctx.strokeStyle = colorDown;
        }
        ctx.stroke();
    }
    
    // Draw the ball at the end
    const lastPoint = points[points.length - 1];
    const prevPoint = points[points.length - 2];
    
    ctx.beginPath();
    ctx.arc(lastPoint.x, lastPoint.y, ballRadius, 0, Math.PI * 2);
    ctx.fillStyle = (lastPoint.y <= prevPoint.y) ? colorUp : colorDown;
    ctx.fill();
    
    // Add a glow effect to the ball
    ctx.shadowBlur = 15;
    ctx.shadowColor = ctx.fillStyle;
    ctx.fill();
    ctx.shadowBlur = 0; // reset
}

function loop() {
    update();
    draw();
    requestAnimationFrame(loop);
}

// Start animation
loop();

// Modal Logic
const btnStocks = document.getElementById('btn-stocks');
const stocksModal = document.getElementById('stocks-modal');
const closeStocks = document.getElementById('close-stocks');
const stocksList = document.getElementById('stocks-list');
const previewList = document.getElementById('preview-list');
const searchInput = document.getElementById('search-input');
const btnSortToggle = document.getElementById('btn-sort-toggle');
const btnPagePrev = document.getElementById('btn-page-prev');
const btnPageNext = document.getElementById('btn-page-next');
const pageInfoText = document.getElementById('page-info-text');

// Tutorial Logic
const btnTutorial = document.getElementById('btn-tutorial');
const tutorialModal = document.getElementById('tutorial-modal');
const closeTutorial = document.getElementById('close-tutorial');

btnTutorial.addEventListener('click', () => {
    tutorialModal.classList.remove('hidden');
    // small timeout to allow display:block to apply before adding open class for animation
    setTimeout(() => tutorialModal.classList.add('open'), 10);
});

closeTutorial.addEventListener('click', () => {
    tutorialModal.classList.remove('open');
    setTimeout(() => tutorialModal.classList.add('hidden'), 300); // match animation duration
});

let currentSortMode = parseInt(localStorage.getItem('sortPref')) || 0; // 0: Highest Price, 1: Alphabetical, 2: Volume
const sortModes = ['Highest Price', 'Alphabetical', 'Volume'];
btnSortToggle.textContent = sortModes[currentSortMode];

let currentPage = 1;
const itemsPerPage = 15;

btnSortToggle.addEventListener('click', () => {
    currentSortMode = (currentSortMode + 1) % sortModes.length;
    btnSortToggle.textContent = sortModes[currentSortMode];
    localStorage.setItem('sortPref', currentSortMode);
    currentPage = 1; // reset page on sort
    renderList(searchInput.value);
});

btnPagePrev.addEventListener('click', () => {
    if (currentPage > 1) {
        currentPage--;
        renderList(searchInput.value);
    }
});

btnPageNext.addEventListener('click', () => {
    // we'll check total pages in renderList but let's just increment and clamp inside renderList or here
    currentPage++;
    renderList(searchInput.value);
});

// Mathematical symbol generator
function generateSymbol(name) {
    let str = name.toUpperCase().replace(/[^A-Z]/g, '');
    if (str.length <= 4) return str;
    
    // Take first letter + up to 3 consonants from the rest
    let first = str[0];
    let rest = str.slice(1).replace(/[AEIOU]/g, '');
    let sym = first + rest;
    
    // Return max 4 characters
    return sym.length < 4 ? str.slice(0, 4) : sym.slice(0, 4);
}

// --- Socket & Auth Setup ---
const socket = io('http://localhost:3000');

let guestId = localStorage.getItem('guestId');
if (!guestId) {
    guestId = 'guest_' + Date.now().toString() + Math.random().toString(36).substring(2);
    localStorage.setItem('guestId', guestId);
}

let sessionToken = localStorage.getItem('sessionToken') || null;

function getActiveToken() {
    return sessionToken ? sessionToken : guestId;
}

// Data
let allStocks = [];

socket.on('tick', (marketData) => {
    const isInitialLoad = allStocks.length === 0;
    allStocks = marketData.allStocks;
    
    if (marketData.activePlayers !== undefined) {
        document.getElementById('active-players-count').textContent = marketData.activePlayers;
    }
    if (marketData.activeBots !== undefined) {
        document.getElementById('active-bots-count').textContent = marketData.activeBots.toLocaleString();
    }
    
    if (isInitialLoad) {
        renderList(searchInput.value);
    } else {
        updateListPrices();
    }
    
    if (stocksModal.classList.contains('open') && !detailModal.classList.contains('open')) {
        if (!document.getElementById('view-portfolio').classList.contains('hidden')) {
            renderPortfolioList();
        }
    }
    
    if (currentActiveStock) {
        const updatedStock = allStocks.find(s => s.symbol === currentActiveStock.symbol);
        if (updatedStock) {
            currentActiveStock = updatedStock;
            document.getElementById('chart-price-label').textContent = currentActiveStock.price.toFixed(2);
            document.getElementById('detail-current-price').textContent = `$${currentActiveStock.price.toFixed(2)}`;
            document.getElementById('chart-volume-label').textContent = currentActiveStock.volume || 0;
            updateTradingPanel();
            renderDetailChart();
        }
    }
});

function renderList(filterText = '') {
    stocksList.innerHTML = '';
    previewList.innerHTML = '';
    const lowerFilter = filterText.toLowerCase();
    
    let filtered = allStocks.filter(stock => 
        stock.name.toLowerCase().includes(lowerFilter) || 
        stock.symbol.toLowerCase().includes(lowerFilter)
    );
    
    // Sort
    filtered.sort((a, b) => {
        if (currentSortMode === 0) {
            return b.price - a.price; // Highest Price
        } else if (currentSortMode === 1) {
            return a.name.localeCompare(b.name); // Alphabetical
        } else if (currentSortMode === 2) {
            return (b.volume || 0) - (a.volume || 0); // Volume
        }
    });

    // Pagination
    const totalPages = Math.max(1, Math.ceil(filtered.length / itemsPerPage));
    if (currentPage > totalPages) currentPage = totalPages;
    pageInfoText.textContent = `${currentPage} / ${totalPages}`;
    
    const startIndex = (currentPage - 1) * itemsPerPage;
    const paginated = filtered.slice(startIndex, startIndex + itemsPerPage);
    
    paginated.forEach(stock => {
        // Create the data row
        const row = document.createElement('div');
        row.className = 'list-row';
        row.style.cursor = 'pointer';
        row.innerHTML = `
            <div class="col-symbol">${stock.symbol}</div>
            <div class="col-name">${stock.name}</div>
            <div id="list-price-${stock.symbol}" class="col-price">$${stock.price.toFixed(2)}</div>
        `;
        row.addEventListener('click', () => openDetailModal(stock));
        stocksList.appendChild(row);
        
        // Create the preview item for the sidebar
        const previewItem = document.createElement('div');
        previewItem.className = 'preview-item';
        previewItem.innerHTML = `
            <img class="preview-img" src="${stock.image}" alt="${stock.name}">
        `;
        previewList.appendChild(previewItem);
    });
}

function updateListPrices() {
    allStocks.forEach(stock => {
        const priceEl = document.getElementById(`list-price-${stock.symbol}`);
        if (priceEl) priceEl.textContent = `$${stock.price.toFixed(2)}`;
    });
}

// Sync scrolling
stocksList.addEventListener('scroll', () => {
    previewList.scrollTop = stocksList.scrollTop;
});

btnStocks.addEventListener('click', () => {
    stocksModal.classList.remove('hidden');
    // small delay to allow display:flex to apply before adding transition class
    setTimeout(() => {
        stocksModal.classList.add('open');
    }, 10);
    renderList(searchInput.value);
});

closeStocks.addEventListener('click', () => {
    stocksModal.classList.remove('open');
    stocksModal.classList.remove('no-anim');
    setTimeout(() => {
        stocksModal.classList.add('hidden');
    }, 600); // match animation duration
});

document.getElementById('refresh-stocks').addEventListener('click', () => {
    // If you click refresh, just update prices manually
    updateListPrices();
});

searchInput.addEventListener('input', (e) => {
    renderList(e.target.value);
});

// --- Detailed Modal & Trading Logic ---

let playerMoney = 100;
let portfolio = {};
let watchlist = {};
let currentActiveStock = null;

const detailModal = document.getElementById('stock-detail-modal');
const detailBackBtn = document.getElementById('detail-back-btn');
const detailCloseBtn = document.getElementById('detail-close-btn');

function updateMoneyDisplay() {
    document.getElementById('player-money-display').textContent = `$${playerMoney.toFixed(2)}`;
    document.getElementById('detail-player-money').textContent = `$${playerMoney.toFixed(2)}`;
}
updateMoneyDisplay();

function openDetailModal(stock) {
    currentActiveStock = stock;
    if (!portfolio[stock.symbol]) portfolio[stock.symbol] = { shares: 0, averageBuyPrice: 0 };
    
    document.getElementById('detail-stock-name').textContent = stock.name;
    document.getElementById('detail-symbol').textContent = stock.symbol;
    document.getElementById('detail-current-price').textContent = `$${stock.price.toFixed(2)}`;
    document.getElementById('detail-preview-img').src = stock.image;
    
    // Update Watchlist icon state
    const btnWatchlistToggle = document.getElementById('btn-watchlist-toggle');
    if (watchlist[stock.symbol]) {
        btnWatchlistToggle.classList.add('watched');
    } else {
        btnWatchlistToggle.classList.remove('watched');
    }
    
    renderRecentMoves(stock.symbol);
    
    document.getElementById('chart-price-label').textContent = stock.price.toFixed(2);
    document.getElementById('chart-volume-label').textContent = stock.volume || 0;
    
    const today = new Date();
    document.getElementById('chart-date-label').textContent = `${String(today.getDate()).padStart(2, '0')}/${String(today.getMonth() + 1).padStart(2, '0')}/${today.getFullYear()}`;
    
    updateTradingPanel();
    
    initStockHistory(stock);
    setTimeout(() => {
        dWidth = detailCanvas.parentElement.clientWidth;
        dHeight = detailCanvas.parentElement.clientHeight;
        detailCanvas.width = dWidth;
        detailCanvas.height = dHeight;
        renderDetailChart();
    }, 50);
    
    // Hide stocks modal without removing 'open' so it can instantly reappear later
    stocksModal.classList.add('hidden');
    
    detailModal.classList.remove('hidden');
    setTimeout(() => detailModal.classList.add('open'), 10);
}

detailBackBtn.addEventListener('click', () => {
    detailModal.classList.remove('open');
    
    // Add no-anim before unhiding to prevent animation replay, and unhide instantly
    stocksModal.classList.add('no-anim');
    stocksModal.classList.remove('hidden');
    
    setTimeout(() => {
        detailModal.classList.add('hidden');
    }, 600);
});

detailCloseBtn.addEventListener('click', () => {
    detailModal.classList.remove('open');
    stocksModal.classList.remove('open'); // Fully reset stocks modal
    stocksModal.classList.remove('no-anim');
    setTimeout(() => detailModal.classList.add('hidden'), 600);
});

function updateTradingPanel() {
    if (!currentActiveStock) return;
    const p = portfolio[currentActiveStock.symbol];
    const value = p.shares * currentActiveStock.price;
    const profit = p.shares > 0 ? (currentActiveStock.price - p.averageBuyPrice) * p.shares : 0;
    
    document.getElementById('stat-shares').textContent = p.shares;
    document.getElementById('stat-value').textContent = value.toFixed(2);
    
    const profitEl = document.getElementById('stat-profit');
    if (profit > 0) {
        profitEl.textContent = `+$${profit.toFixed(2)}`;
        profitEl.className = 'profit-pos';
    } else if (profit < 0) {
        profitEl.textContent = `-$${Math.abs(profit).toFixed(2)}`;
        profitEl.className = 'profit-neg';
    } else {
        profitEl.textContent = `$0.00`;
        profitEl.className = 'profit-neutral';
    }
}

let transactionType = null;

const detailPreviewView = document.getElementById('detail-preview-view');
const detailTransactionView = document.getElementById('detail-transaction-view');
const transactionTitle = document.getElementById('transaction-title');
const transactionInput = document.getElementById('transaction-input');
const transactionError = document.getElementById('transaction-error');
const confirmBtn = document.getElementById('btn-confirm-transaction');

function openTransactionView(type) {
    transactionType = type;
    detailPreviewView.classList.add('hidden');
    detailTransactionView.classList.remove('hidden');
    transactionError.classList.add('hidden');
    
    // Toggle button colors
    if (type === 'buy') {
        confirmBtn.classList.add('btn-buy');
        confirmBtn.classList.remove('btn-sell');
    } else {
        confirmBtn.classList.add('btn-sell');
        confirmBtn.classList.remove('btn-buy');
    }
    
    transactionTitle.textContent = `How many shares would you like to ${type === 'buy' ? 'Buy' : 'Sell'}?`;
    
    let maxAmount = 1;
    if (type === 'buy') {
        maxAmount = Math.floor(playerMoney / currentActiveStock.price);
    } else {
        const p = portfolio[currentActiveStock.symbol];
        maxAmount = p.shares;
    }
    maxAmount = Math.max(1, maxAmount);
    
    const randomAmount = Math.floor(Math.random() * maxAmount) + 1;
    transactionInput.value = '';
    transactionInput.placeholder = randomAmount;
}

function closeTransactionView() {
    detailTransactionView.classList.add('hidden');
    detailPreviewView.classList.remove('hidden');
}

document.getElementById('btn-buy').addEventListener('click', () => {
    if (!currentActiveStock) return;
    openTransactionView('buy');
});

document.getElementById('btn-sell').addEventListener('click', () => {
    if (!currentActiveStock) return;
    openTransactionView('sell');
});

document.getElementById('btn-max-transaction').addEventListener('click', () => {
    if (!currentActiveStock) return;
    let maxAmount = 0;
    if (transactionType === 'buy') {
        const IMPACT_PER_SHARE = 0.001;
        while (true) {
            let testAmount = maxAmount + 1;
            let percentIncrease = testAmount * IMPACT_PER_SHARE;
            let newPrice = currentActiveStock.price * (1 + percentIncrease);
            newPrice = Math.round(newPrice * 100) / 100;
            if (testAmount * newPrice <= playerMoney) {
                maxAmount = testAmount;
            } else {
                break;
            }
        }
    } else if (transactionType === 'sell') {
        const p = portfolio[currentActiveStock.symbol];
        maxAmount = p.shares;
    }
    transactionInput.value = Math.max(0, maxAmount);
});

transactionInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        document.getElementById('btn-confirm-transaction').click();
    }
});

document.getElementById('btn-cancel-transaction').addEventListener('click', closeTransactionView);

document.getElementById('btn-confirm-transaction').addEventListener('click', () => {
    if (!currentActiveStock) return;
    
    let amount = parseInt(transactionInput.value);
    if (isNaN(amount) || amount <= 0) {
        amount = parseInt(transactionInput.placeholder);
    }
    
    // Emit trade to server
    socket.emit('trade', {
        type: transactionType,
        symbol: currentActiveStock.symbol,
        amount: amount,
        token: getActiveToken()
    });
});

socket.on('trade_success', (data) => {
    playerMoney = data.money;
    portfolio = data.portfolio;
    
    // Handle recent moves locally since it's just visual history for the current session
    if (currentActiveStock && transactionType) {
        const p = portfolio[currentActiveStock.symbol];
        if (!p) return;
        
        if (!p.history) p.history = [];
        let tradeAmount = parseInt(transactionInput.value);
        if (isNaN(tradeAmount) || tradeAmount <= 0) tradeAmount = parseInt(transactionInput.placeholder);
        
        p.history.unshift({ type: transactionType, price: currentActiveStock.price, qty: tradeAmount });
        if (p.history.length > 4) p.history.pop();
        renderRecentMoves(currentActiveStock.symbol);
    }
    
    updateMoneyDisplay();
    updateTradingPanel();
    
    // Only re-render list if search view is active
    if (!document.getElementById('view-discover').classList.contains('hidden')) {
        renderList(document.getElementById('search-input').value);
    }
    
    closeTransactionView();
});

socket.on('trade_error', (data) => {
    if (data.error === 'Authentication failed.') {
        localStorage.removeItem('sessionToken');
        location.reload();
        return;
    }
    showTransactionError(data.error);
});
    


function showTransactionError(msg) {
    transactionError.textContent = msg;
    transactionError.classList.remove('hidden');
    setTimeout(() => transactionError.classList.add('hidden'), 3000);
}

function renderRecentMoves(sym) {
    const p = portfolio[sym];
    const listEl = document.getElementById('recent-moves-list');
    const container = document.getElementById('recent-moves-container');
    
    if (!p || !p.history || p.history.length === 0) {
        container.classList.add('hidden');
        return;
    }
    
    container.classList.remove('hidden');
    listEl.innerHTML = '';
    
    p.history.forEach(move => {
        const item = document.createElement('div');
        item.className = 'move-item';
        
        const typeClass = move.type === 'buy' ? 'buy' : 'sell';
        const typeText = move.type.toUpperCase();
        
        item.style.display = 'flex';
        item.style.padding = '8px 5px';
        item.style.borderBottom = '1px solid #333';
        item.style.alignItems = 'center';
        
        item.innerHTML = `
            <div style="flex: 1;" class="move-type ${typeClass}">${typeText}</div>
            <div style="flex: 1; text-align: center; color: #aaa;">${move.qty}</div>
            <div style="flex: 1; text-align: right; color: white; font-weight: bold;">$${move.price.toFixed(2)}</div>
        `;
        listEl.appendChild(item);
    });
}

// Active Players Counter Logic
const TOTAL_BOTS = 10244; // Simulated bots in the market
let totalRealPlayers = 1; // Just you for now, will scale with multiplayer
const playersEl = document.getElementById('active-players-count');

function updatePlayerCount() {
    if (playersEl) {
        playersEl.textContent = (TOTAL_BOTS + totalRealPlayers).toLocaleString();
    }
}
updatePlayerCount();

// Clock Logic
setInterval(() => {
    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
    document.getElementById('chart-time-label').textContent = timeStr;
}, 1000);

// Auth UI Logic
let loggedInUser = null;

const authModal = document.getElementById('auth-modal');
const closeAuthBtn = document.getElementById('close-auth');
const authSigninView = document.getElementById('auth-signin-view');
const authSignupView = document.getElementById('auth-signup-view');
const authForgotView = document.getElementById('auth-forgot-view');
const authVerifyView = document.getElementById('auth-verify-view');
const authResetView = document.getElementById('auth-reset-view');

const linkGotoSignup = document.getElementById('link-goto-signup');
const linkGotoSignin = document.getElementById('link-goto-signin');
const playerProfileUi = document.getElementById('player-profile-ui');
const profileUsername = document.getElementById('profile-username');
const btnOpenAuth = document.getElementById('btn-open-auth');
const btnOpenSignout = document.getElementById('btn-open-signout');

const signoutModal = document.getElementById('signout-modal');
const btnConfirmSignout = document.getElementById('btn-confirm-signout');
const btnCancelSignout = document.getElementById('btn-cancel-signout');

btnOpenSignout.addEventListener('click', () => {
    signoutModal.classList.remove('hidden');
    setTimeout(() => {
        signoutModal.classList.add('open');
    }, 10);
});

btnCancelSignout.addEventListener('click', () => {
    signoutModal.classList.remove('open');
    setTimeout(() => {
        signoutModal.classList.add('hidden');
    }, 600);
});

btnConfirmSignout.addEventListener('click', () => {
    localStorage.removeItem('sessionToken');
    sessionToken = null;
    loggedInUser = null;
    window.location.reload();
});

// Forgot Password Flow State
let resetFlowEmail = '';
let resetFlowToken = '';

function hideAllAuthViews() {
    authSigninView.classList.add('hidden');
    authSignupView.classList.add('hidden');
    authForgotView.classList.add('hidden');
    authVerifyView.classList.add('hidden');
    authResetView.classList.add('hidden');
}

btnOpenAuth.addEventListener('click', () => {
    authModal.classList.remove('hidden');
    setTimeout(() => {
        authModal.classList.add('open');
    }, 10);
    hideAllAuthViews();
    authSigninView.classList.remove('hidden');
});



closeAuthBtn.addEventListener('click', () => {
    authModal.classList.remove('open');
    setTimeout(() => {
        authModal.classList.add('hidden');
    }, 600);
});

linkGotoSignup.addEventListener('click', (e) => {
    e.preventDefault();
    hideAllAuthViews();
    authSignupView.classList.remove('hidden');
});

linkGotoSignin.addEventListener('click', (e) => {
    e.preventDefault();
    hideAllAuthViews();
    authSigninView.classList.remove('hidden');
});

// Forgot Password link from Sign In view
document.querySelector('.forgot-link').addEventListener('click', (e) => {
    e.preventDefault();
    hideAllAuthViews();
    authForgotView.classList.remove('hidden');
});

// Back to Sign In links
document.getElementById('link-backto-signin-1').addEventListener('click', (e) => {
    e.preventDefault();
    hideAllAuthViews();
    authSigninView.classList.remove('hidden');
});
document.getElementById('link-backto-signin-2').addEventListener('click', (e) => {
    e.preventDefault();
    hideAllAuthViews();
    authSigninView.classList.remove('hidden');
});

function loginUser(username, token, money, port) {
    loggedInUser = username;
    
    if (token) {
        sessionToken = token;
        localStorage.setItem('sessionToken', token);
    }
    
    if (money !== undefined) {
        playerMoney = money;
        portfolio = port || {};
        updateMoneyDisplay();
        updateTradingPanel();
        if (!document.getElementById('view-discover').classList.contains('hidden')) {
            renderList(document.getElementById('search-input').value);
        }
    }
    
    authModal.classList.remove('open');
    setTimeout(() => {
        authModal.classList.add('hidden');
    }, 600);
    btnOpenAuth.classList.add('hidden');
    btnOpenSignout.classList.remove('hidden');
    playerProfileUi.classList.remove('hidden');
    profileUsername.textContent = username;
}

// Check for existing session token on load
if (sessionToken) {
    // If we had a way to verify token, we'd do it here. For now, assume it's valid and hide the Sign In button.
    // Wait, we don't know the username... we could store it in localStorage too.
    const savedUser = localStorage.getItem('username');
    if (savedUser) {
        loginUser(savedUser, sessionToken); // Money will sync on next trade or we could fetch it
    } else {
        localStorage.removeItem('sessionToken');
        sessionToken = null;
    }
} else {
    // We are a guest! Let's display it.
    playerProfileUi.classList.remove('hidden');
    btnOpenAuth.classList.remove('hidden');
    btnOpenSignout.classList.add('hidden');
    profileUsername.textContent = "Guest " + guestId.substring(6, 10);
}

// Sign Up Logic
document.getElementById('btn-submit-signup').addEventListener('click', async () => {
    const username = document.getElementById('signup-username').value;
    const email = document.getElementById('signup-email').value;
    const pass = document.getElementById('signup-password').value;
    const confirm = document.getElementById('signup-confirm-password').value;
    const errorEl = document.getElementById('signup-error');
    
    if (!username || !email || !pass) {
        errorEl.textContent = "Please fill in all fields.";
        errorEl.classList.remove('hidden');
        return;
    }
    
    if (pass !== confirm) {
        errorEl.textContent = "Passwords do not match.";
        errorEl.classList.remove('hidden');
        return;
    }
    
    errorEl.classList.add('hidden');
    
    try {
        const response = await fetch('http://localhost:3000/api/signup', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, email, password: pass })
        });
        
        let data;
        try { data = await response.json(); } catch(e) { data = { error: 'Invalid server response' }; }
        
        if (!response.ok) {
            errorEl.textContent = data.error || 'Failed to sign up.';
            errorEl.classList.remove('hidden');
            return;
        }
        
        localStorage.setItem('username', username);
        loginUser(username, data.sessionToken, data.money, data.portfolio);
    } catch (err) {
        errorEl.textContent = "Server error. Try again later.";
        errorEl.classList.remove('hidden');
    }
});

// Sign In Logic
document.getElementById('btn-submit-signin').addEventListener('click', async () => {
    const username = document.getElementById('signin-username').value;
    const pass = document.getElementById('signin-password').value;
    const errorEl = document.getElementById('signin-error');
    
    if (!username || !pass) {
        errorEl.textContent = "Please enter both username and password.";
        errorEl.classList.remove('hidden');
        return;
    }
    
    errorEl.classList.add('hidden');
    
    try {
        const response = await fetch('http://localhost:3000/api/signin', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password: pass })
        });
        
        let data;
        try { data = await response.json(); } catch(e) { data = { error: 'Invalid server response' }; }
        
        if (!response.ok) {
            errorEl.textContent = data.error || 'Failed to sign in.';
            errorEl.classList.remove('hidden');
            return;
        }
        
        localStorage.setItem('username', username);
        loginUser(username, data.sessionToken, data.money, data.portfolio);
    } catch (err) {
        errorEl.textContent = "Server error: " + err.message;
        errorEl.classList.remove('hidden');
    }
});

// Forgot Password API logic
document.getElementById('btn-submit-forgot').addEventListener('click', async () => {
    const email = document.getElementById('forgot-email').value;
    const errorEl = document.getElementById('forgot-error');
    if (!email) {
        errorEl.textContent = "Please enter your email.";
        errorEl.classList.remove('hidden');
        return;
    }
    
    errorEl.classList.add('hidden');
    
    try {
        const response = await fetch('http://localhost:3000/api/forgot-password', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email })
        });
        
        let data;
        try { data = await response.json(); } catch(e) { data = { error: 'Invalid server response' }; }
        
        if (!response.ok) {
            errorEl.textContent = data.error || 'Failed to send code.';
            errorEl.classList.remove('hidden');
            return;
        }
        
        resetFlowEmail = email;
        hideAllAuthViews();
        authVerifyView.classList.remove('hidden');
    } catch (err) {
        errorEl.textContent = "Server error: " + err.message;
        errorEl.classList.remove('hidden');
    }
});

document.getElementById('btn-submit-verify').addEventListener('click', async () => {
    const code = document.getElementById('verify-code').value;
    const errorEl = document.getElementById('verify-error');
    if (!code) {
        errorEl.textContent = "Please enter the code.";
        errorEl.classList.remove('hidden');
        return;
    }
    
    errorEl.classList.add('hidden');
    
    try {
        const response = await fetch('http://localhost:3000/api/verify-code', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: resetFlowEmail, code })
        });
        
        let data;
        try { data = await response.json(); } catch(e) { data = { error: 'Invalid server response' }; }
        
        if (!response.ok) {
            errorEl.textContent = data.error || 'Invalid code.';
            errorEl.classList.remove('hidden');
            return;
        }
        
        resetFlowToken = data.token;
        hideAllAuthViews();
        authResetView.classList.remove('hidden');
    } catch (err) {
        errorEl.textContent = "Server error.";
        errorEl.classList.remove('hidden');
    }
});

document.getElementById('btn-submit-reset').addEventListener('click', async () => {
    const pass = document.getElementById('reset-password').value;
    const confirm = document.getElementById('reset-confirm-password').value;
    const errorEl = document.getElementById('reset-error');
    
    if (!pass || !confirm) {
        errorEl.textContent = "Please fill in all fields.";
        errorEl.classList.remove('hidden');
        return;
    }
    if (pass !== confirm) {
        errorEl.textContent = "Passwords do not match.";
        errorEl.classList.remove('hidden');
        return;
    }
    
    errorEl.classList.add('hidden');
    
    try {
        const response = await fetch('http://localhost:3000/api/reset-password', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: resetFlowEmail, token: resetFlowToken, newPassword: pass })
        });
        
        let data;
        try { data = await response.json(); } catch(e) { data = { error: 'Invalid server response' }; }
        
        if (!response.ok) {
            errorEl.textContent = data.error || 'Failed to reset password.';
            errorEl.classList.remove('hidden');
            return;
        }
        
        // Success
        hideAllAuthViews();
        authSigninView.classList.remove('hidden');
        document.getElementById('signin-error').textContent = "Password reset successfully. Please log in.";
        document.getElementById('signin-error').classList.remove('hidden');
    } catch (err) {
        errorEl.textContent = "Server error.";
        errorEl.classList.remove('hidden');
    }
});

// Range Toggle Logic
const ranges = ['1m', '1D', '1W'];
let currentRangeIndex = 0;
document.getElementById('chart-range-btn').addEventListener('click', (e) => {
    currentRangeIndex = (currentRangeIndex + 1) % ranges.length;
    const rangeType = ranges[currentRangeIndex];
    e.target.textContent = rangeType;
    
    if (currentActiveStock) {
        renderDetailChart();
    }
});

// --- Detailed Chart Engine ---
const detailCanvas = document.getElementById('detail-chart-canvas');
const dCtx = detailCanvas.getContext('2d');
let dWidth = 100, dHeight = 100;

window.addEventListener('resize', () => {
    if (detailModal.classList.contains('open')) {
        dWidth = detailCanvas.parentElement.clientWidth;
        dHeight = detailCanvas.parentElement.clientHeight;
        detailCanvas.width = dWidth;
        detailCanvas.height = dHeight;
        renderDetailChart();
    }
});

function initStockHistory(stock) {
    if (!stock.priceHistory) {
        stock.priceHistory = [];
        stock.priceHistory.push({ time: new Date(), price: stock.price });
    }
}

function addPricePoint(stock) {
    initStockHistory(stock);
    stock.priceHistory.push({ time: new Date(), price: stock.price });
    
    if (stock.priceHistory.length > 200) stock.priceHistory.shift();
    
    if (currentActiveStock && currentActiveStock.symbol === stock.symbol) {
        renderDetailChart();
    }
}

// Removed local Bot Simulation Loop

function renderDetailChart() {
    if (!currentActiveStock || !currentActiveStock.priceHistory) return;
    
    dCtx.clearRect(0, 0, dWidth, dHeight);
    const history = currentActiveStock.priceHistory;
    if (history.length === 0) return;
    
    const padding = { top: 20, right: 50, bottom: 30, left: 10 };
    const chartW = dWidth - padding.left - padding.right;
    const chartH = dHeight - padding.top - padding.bottom;
    
    let minPrice = Math.min(...history.map(p => p.price));
    let maxPrice = Math.max(...history.map(p => p.price));
    if (minPrice === maxPrice) { minPrice -= 5; maxPrice += 5; } 
    else { const r = maxPrice - minPrice; minPrice = Math.max(0, minPrice - r * 0.2); maxPrice += r * 0.2; }
    
    if (maxPrice - minPrice <= 10 && maxPrice - minPrice >= 2) {
        minPrice = Math.floor(minPrice);
        maxPrice = Math.ceil(maxPrice);
    }
    
    dCtx.strokeStyle = '#444'; dCtx.lineWidth = 1;
    dCtx.fillStyle = '#888'; dCtx.font = '12px monospace';
    dCtx.textAlign = 'left'; dCtx.textBaseline = 'middle';
    
    const range = maxPrice - minPrice;
    let step = range / 5;
    if (range <= 10 && range >= 2) step = 1;
    
    for (let val = minPrice; val <= maxPrice + 0.001; val += step) {
        const y = padding.top + chartH - ((val - minPrice) / range) * chartH;
        dCtx.beginPath(); dCtx.moveTo(padding.left, y); dCtx.lineTo(dWidth - padding.right, y); dCtx.stroke();
        const displayVal = step === 1 ? Math.round(val).toString() : val.toFixed(2);
        dCtx.fillText(displayVal, dWidth - padding.right + 10, y);
    }
    
    const maxVis = 50;
    const startIdx = Math.max(0, history.length - maxVis);
    const vis = history.slice(startIdx);
    const xStep = vis.length > 1 ? chartW / (vis.length - 1) : chartW;
    
    dCtx.beginPath(); dCtx.lineWidth = 2; dCtx.strokeStyle = 'white';
    let lastLabelX = -100;
    vis.forEach((p, i) => {
        const x = padding.left + i * xStep;
        const y = padding.top + chartH - ((p.price - minPrice) / (maxPrice - minPrice)) * chartH;
        if (i === 0) dCtx.moveTo(x, y); else dCtx.lineTo(x, y);
        
        if (i % Math.ceil(vis.length / 5) === 0 || i === vis.length - 1) {
            if (x - lastLabelX > 60) {
                dCtx.fillStyle = '#aaa'; dCtx.textAlign = 'center'; dCtx.textBaseline = 'top';
                
                let timeText = '';
                const rangeType = ranges[currentRangeIndex];
                const ptDate = new Date(p.time);
                if (rangeType === '1m') {
                    timeText = `${String(ptDate.getHours()).padStart(2,'0')}:${String(ptDate.getMinutes()).padStart(2,'0')}:${String(ptDate.getSeconds()).padStart(2,'0')}`;
                } else if (rangeType === '1D') {
                    timeText = `${String(ptDate.getHours()).padStart(2,'0')}:${String(ptDate.getMinutes()).padStart(2,'0')}`;
                } else if (rangeType === '1W') {
                    timeText = `${String(ptDate.getMonth()+1).padStart(2,'0')}/${String(ptDate.getDate()).padStart(2,'0')}`;
                }
                
                dCtx.fillText(timeText, x, dHeight - padding.bottom + 10);
                lastLabelX = x;
            }
        }
    });
    dCtx.stroke();
    
    if (vis.length > 0) {
        const x = padding.left + (vis.length - 1) * xStep;
        const y = padding.top + chartH - ((vis[vis.length - 1].price - minPrice) / (maxPrice - minPrice)) * chartH;
        dCtx.beginPath(); dCtx.arc(x, y, 4, 0, Math.PI * 2); dCtx.fillStyle = 'white'; dCtx.fill();
    }
}

// --- Watchlist & Portfolio Logic ---
document.getElementById('btn-watchlist-toggle').addEventListener('click', (e) => {
    if (!currentActiveStock) return;
    const sym = currentActiveStock.symbol;
    watchlist[sym] = !watchlist[sym];
    if (watchlist[sym]) {
        e.target.classList.add('watched');
    } else {
        e.target.classList.remove('watched');
    }
});

const viewDiscover = document.getElementById('view-discover');
const viewPortfolio = document.getElementById('view-portfolio');
const tabDiscover = document.getElementById('tab-discover');
const tabWatchlist = document.getElementById('tab-watchlist');
const modalTabs = document.getElementById('modal-tabs');
const portfolioBackBtn = document.getElementById('portfolio-back-btn');
const discoverPagination = document.getElementById('discover-pagination');

function switchToPortfolioView() {
    viewDiscover.classList.add('hidden');
    discoverPagination.classList.add('hidden');
    viewPortfolio.classList.remove('hidden');
    tabDiscover.classList.remove('active');
    tabWatchlist.classList.add('active');
    renderPortfolioList();
}

function switchToDiscoverView() {
    viewPortfolio.classList.add('hidden');
    viewDiscover.classList.remove('hidden');
    discoverPagination.classList.remove('hidden');
    tabWatchlist.classList.remove('active');
    tabDiscover.classList.add('active');
}

tabDiscover.addEventListener('click', switchToDiscoverView);
tabWatchlist.addEventListener('click', switchToPortfolioView);

document.getElementById('btn-portfolio').addEventListener('click', () => {
    stocksModal.classList.remove('hidden');
    setTimeout(() => stocksModal.classList.add('open'), 10);
    modalTabs.classList.add('hidden');
    portfolioBackBtn.classList.remove('hidden');
    switchToPortfolioView();
});

portfolioBackBtn.addEventListener('click', () => {
    stocksModal.classList.remove('open');
    stocksModal.classList.remove('no-anim');
    setTimeout(() => stocksModal.classList.add('hidden'), 600);
});

document.getElementById('close-stocks').addEventListener('click', () => {
    modalTabs.classList.remove('hidden');
    portfolioBackBtn.classList.add('hidden');
    switchToDiscoverView();
});
document.getElementById('btn-stocks').addEventListener('click', () => {
    modalTabs.classList.remove('hidden');
    portfolioBackBtn.classList.add('hidden');
    switchToDiscoverView();
});

function renderPortfolioList() {
    const listEl = document.getElementById('portfolio-list');
    listEl.innerHTML = '';
    
    let totalValue = 0;
    let totalShares = 0;
    let totalProfit = 0;
    
    allStocks.forEach(stock => {
        const p = portfolio[stock.symbol] || { shares: 0, averageBuyPrice: 0 };
        const isWatched = watchlist[stock.symbol];
        
        const value = p.shares * stock.price;
        const profit = p.shares > 0 ? (stock.price - p.averageBuyPrice) * p.shares : 0;
        
        totalValue += value;
        totalShares += p.shares;
        totalProfit += profit;
        
        if (isWatched || p.shares > 0) {
            const row = document.createElement('div');
            row.className = 'portfolio-row';
            
            let nameHTML = stock.name;
            if (!isWatched && p.shares > 0) {
                nameHTML += `<span class="unwatched-badge">Not Watched</span>`;
            }
            
            row.innerHTML = `
                <div class="port-col-name">${nameHTML}</div>
                <div class="port-col-shares">${p.shares}</div>
                <div class="port-col-value">$${value.toFixed(2)}</div>
            `;
            row.addEventListener('click', () => openDetailModal(stock));
            listEl.appendChild(row);
        }
    });
    
    document.getElementById('port-balance').textContent = playerMoney.toFixed(2);
    document.getElementById('port-networth').textContent = (playerMoney + totalValue).toFixed(2);
    document.getElementById('port-shares').textContent = totalShares;
    
    const profitEl = document.getElementById('port-profit');
    if (totalProfit > 0) {
        profitEl.textContent = `+$${totalProfit.toFixed(2)}`;
        profitEl.style.color = '#00e676';
    } else if (totalProfit < 0) {
        profitEl.textContent = `-$${Math.abs(totalProfit).toFixed(2)}`;
        profitEl.style.color = '#ff1744';
    } else {
        profitEl.textContent = `$0.00`;
        profitEl.style.color = '#aaa';
    }
}

// --- Auto-Updater Logic ---
const CURRENT_VERSION = "1.0.0";
// REPLACE THIS URL with your direct link to the version.json file on Google Drive or your server.
const VERSION_CHECK_URL = "https://raw.githubusercontent.com/redrepost84-ctrl/Stocks/master/version.json";

let downloadLink = "";

async function checkForUpdates() {
    try {
        const response = await fetch(VERSION_CHECK_URL, { cache: "no-store" });
        if (!response.ok) return;
        
        const data = await response.json();
        const latestVersion = data.version;
        downloadLink = data.downloadUrl;
        
        // Simple version string comparison (e.g., "1.0.1" > "1.0.0")
        if (latestVersion > CURRENT_VERSION) {
            document.getElementById('update-version-text').textContent = `Current: ${CURRENT_VERSION} | Latest: ${latestVersion}`;
            document.getElementById('update-modal').classList.remove('hidden');
        }
    } catch (err) {
        console.log("Could not check for updates:", err);
    }
}

// Hook up update buttons
document.getElementById('btn-ignore-update')?.addEventListener('click', () => {
    document.getElementById('update-modal').classList.add('hidden');
});
document.getElementById('btn-download-update')?.addEventListener('click', () => {
    if (downloadLink && window.electronAPI) {
        document.getElementById('update-buttons').classList.add('hidden');
        document.getElementById('update-progress-container').classList.remove('hidden');
        window.electronAPI.downloadUpdate(downloadLink);
    } else if (downloadLink) {
        // Fallback for browser testing
        window.open(downloadLink, '_blank');
        document.getElementById('update-modal').classList.add('hidden');
    }
});

if (window.electronAPI) {
    window.electronAPI.onDownloadProgress((event, data) => {
        const statusText = document.getElementById('update-status-text');
        const progressBar = document.getElementById('update-progress-bar');
        
        if (data.error) {
            statusText.textContent = "Download Failed!";
            statusText.style.color = "#ff3232";
        } else if (data.complete) {
            statusText.textContent = "Installing... Game will restart shortly.";
            progressBar.style.width = "100%";
            setTimeout(() => {
                window.electronAPI.installUpdate();
            }, 1000);
        } else if (data.percent >= 0) {
            statusText.textContent = `Downloading... ${data.percent}%`;
            progressBar.style.width = `${data.percent}%`;
        }
    });
}

// Check for updates 2 seconds after the game loads
setTimeout(checkForUpdates, 2000);
