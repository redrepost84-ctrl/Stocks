require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcrypt');
const fs = require('fs');
const path = require('path');
const nodemailer = require('nodemailer');

const app = express();
const PORT = 3000;
const http = require('http').createServer(app);
const io = require('socket.io')(http, {
    cors: { origin: '*' }
});

app.use(cors());
app.use(express.json());

// Serve the static frontend files
app.use(express.static(path.join(__dirname)));

const os = require('os');
const appDataPath = process.env.APPDATA || (process.platform == 'darwin' ? process.env.HOME + '/Library/Application Support' : process.env.HOME + "/.local/share");
const gameDataDir = path.join(appDataPath, '$tocksGame');

if (!fs.existsSync(gameDataDir)) {
    fs.mkdirSync(gameDataDir, { recursive: true });
}

const DB_FILE = path.join(gameDataDir, 'users.json');

// Initialize DB if it doesn't exist
if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify([]));
}

// Helper to read users
function getUsers() {
    const data = fs.readFileSync(DB_FILE);
    return JSON.parse(data);
}

// Helper to save users
function saveUsers(users) {
    fs.writeFileSync(DB_FILE, JSON.stringify(users, null, 2));
}

// --- Global Market State ---
const STOCKS_FILE = path.join(gameDataDir, 'stocks.json');
let allStocks = [];

function loadStocks() {
    if (!fs.existsSync(STOCKS_FILE)) {
        allStocks = [];
        saveStocks();
    } else {
        allStocks = JSON.parse(fs.readFileSync(STOCKS_FILE));
    }
}

function saveStocks() {
    fs.writeFileSync(STOCKS_FILE, JSON.stringify(allStocks, null, 2));
}

function generateSymbol(str) {
    const sym = str.toUpperCase().replace(/[^A-Z]/g, '');
    let finalSym = sym.length < 4 ? str.slice(0, 4).toUpperCase() : sym.slice(0, 4);
    // Pad with X if still too short (e.g. 1 letter name)
    while (finalSym.length < 4) finalSym += 'X';
    return finalSym;
}

const DRAWINGS_DIR = path.join(__dirname, 'Assets', 'Sprites', 'Drawings');

function scanForNewStocks() {
    if (!fs.existsSync(DRAWINGS_DIR)) return;
    
    const files = fs.readdirSync(DRAWINGS_DIR);
    let updated = false;
    
    files.forEach(file => {
        if (file.toLowerCase().endsWith('.png')) {
            const name = file.substring(0, file.length - 4);
            const imagePath = `Assets/Sprites/Drawings/${file}`;
            
            // Check if stock already exists by image path
            const exists = allStocks.some(s => s.image === imagePath);
            if (!exists) {
                let stockName = name;
                let stockPrice = 10.00;

                // Match _250 or _250-00 or _250_00 or _250.00 at the end of the file name
                const priceMatch = name.match(/_(\d+)(?:[-_,.](\d{2}))?$/);
                if (priceMatch) {
                    const dollars = parseInt(priceMatch[1], 10);
                    const cents = priceMatch[2] ? parseInt(priceMatch[2], 10) : 0;
                    stockPrice = dollars + (cents / 100);
                    // Remove the price tag from the display name
                    stockName = name.substring(0, priceMatch.index).trim();
                }

                // Ensure unique symbol
                let symbol = generateSymbol(stockName);
                let counter = 1;
                while (allStocks.some(s => s.symbol === symbol)) {
                    symbol = generateSymbol(stockName).substring(0, 3) + counter;
                    counter++;
                }
                
                allStocks.push({
                    symbol: symbol,
                    name: stockName,
                    price: stockPrice,
                    volume: 0,
                    image: imagePath,
                    priceHistory: []
                });
                updated = true;
                console.log(`Auto-added new stock from image: ${name} (${symbol})`);
            }
        }
    });
    
    if (updated) {
        saveStocks();
    }
}

loadStocks();
scanForNewStocks();

// Periodically check for new drawings
setInterval(scanForNewStocks, 5000);

// --- Bot Economy Simulation ---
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
}

setInterval(() => {
    let marketChanged = false;
    allStocks.forEach(stock => {
        initStockHistory(stock);
        
        // 40% of the game run by bots
        if (Math.random() < 0.40) {
            marketChanged = true;
            const isBuy = Math.random() > 0.5;
            
            // Whale Mechanics
            let botShares = 1;
            const roll = Math.random();
            if (roll < 0.80) {
                botShares = Math.floor(Math.random() * 10) + 1; // Retail
            } else if (roll < 0.95) {
                botShares = Math.floor(Math.random() * 90) + 10; // Institutional
            } else {
                botShares = Math.floor(Math.random() * 900) + 100; // WHALE!
            }
            
            const IMPACT_PER_SHARE = 0.001;
            
            if (isBuy) {
                stock.price = stock.price * (1 + (botShares * IMPACT_PER_SHARE));
            } else {
                const impact = Math.min(0.9, botShares * IMPACT_PER_SHARE); // Cap drops
                stock.price = stock.price * (1 - impact);
            }
            
            stock.price = Math.max(0.01, Math.round(stock.price * 100) / 100);
            stock.volume = (stock.volume || 0) + 1;
            addPricePoint(stock);
        }
    });
    
    if (marketChanged) {
        saveStocks();
    }
}, 1000); // Server ticks every 1 second

// --- Bot Count Simulation ---
let currentBots = 10245;
setInterval(() => {
    // Fluctuate bots between -15 and +15 every few seconds
    const change = Math.floor(Math.random() * 31) - 15;
    currentBots += change;
    if (currentBots < 5) currentBots = 5;
}, 3500);

// Broadcast market state to clients every 1 second
setInterval(() => {
    // Determine active players (rough estimate based on connected sockets)
    const activePlayers = Math.max(1, io.engine.clientsCount);
    // Bots online
    const activeBots = currentBots;

    io.emit('tick', { 
        allStocks,
        activePlayers,
        activeBots
    });
}, 1000);

// --- Multiplayer Sockets ---
io.on('connection', (socket) => {
    // Send initial state immediately
    socket.emit('tick', { allStocks });
    
    socket.on('trade', (data) => {
        const { type, symbol, amount, token } = data;
        
        // Find user by token
        const users = getUsers();
        let user = users.find(u => u.sessionToken === token || u.guestId === token);
        
        // If guest doesn't exist yet, create transient guest record
        if (!user && token.startsWith('guest_')) {
            user = {
                id: Date.now().toString(),
                guestId: token,
                username: "Guest",
                money: 100,
                portfolio: {}
            };
            users.push(user);
        }
        
        if (!user) {
            socket.emit('trade_error', { error: 'Authentication failed.' });
            return;
        }
        
        const stock = allStocks.find(s => s.symbol === symbol);
        if (!stock) return;
        
        let tradeAmount = parseInt(amount);
        if (isNaN(tradeAmount) || tradeAmount <= 0) return;
        
        if (!user.portfolio) user.portfolio = {};
        if (!user.portfolio[symbol]) user.portfolio[symbol] = { shares: 0, avgPrice: 0 };
        
        const IMPACT_PER_SHARE = 0.001;
        
        if (type === 'buy') {
            const cost = stock.price * tradeAmount;
            if (user.money < cost) {
                socket.emit('trade_error', { error: 'Insufficient funds.' });
                return;
            }
            
            // Deduct money
            user.money -= cost;
            
            // Update portfolio avg price
            const oldShares = user.portfolio[symbol].shares;
            const oldAvg = user.portfolio[symbol].avgPrice;
            const newShares = oldShares + tradeAmount;
            user.portfolio[symbol].avgPrice = ((oldShares * oldAvg) + (tradeAmount * stock.price)) / newShares;
            user.portfolio[symbol].shares = newShares;
            
            // Impact global price
            stock.price = stock.price * (1 + (tradeAmount * IMPACT_PER_SHARE));
            
        } else if (type === 'sell') {
            if (user.portfolio[symbol].shares < tradeAmount) {
                socket.emit('trade_error', { error: 'Not enough shares.' });
                return;
            }
            
            // Add money
            const revenue = stock.price * tradeAmount;
            user.money += revenue;
            user.portfolio[symbol].shares -= tradeAmount;
            
            if (user.portfolio[symbol].shares === 0) {
                user.portfolio[symbol].avgPrice = 0;
            }
            
            // Impact global price
            const impact = Math.min(0.9, tradeAmount * IMPACT_PER_SHARE);
            stock.price = stock.price * (1 - impact);
        }
        
        stock.price = Math.max(0.01, Math.round(stock.price * 100) / 100);
        stock.volume = (stock.volume || 0) + 1;
        addPricePoint(stock);
        
        saveUsers(users);
        saveStocks();
        
        // Notify the specific user of their new balance
        socket.emit('trade_success', { money: user.money, portfolio: user.portfolio });
        
        // Broadcast the new market state to everyone instantly
        io.emit('tick', { allStocks });
    });
});


// Nodemailer Transporter
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: 'plapofrapo@gmail.com',
        pass: process.env.GMAIL_APP_PASSWORD
    }
});

// Sign Up Route
app.post('/api/signup', async (req, res) => {
    const { username, email, password } = req.body;
    
    if (!username || !email || !password) {
        return res.status(400).json({ error: 'All fields are required.' });
    }
    
    const users = getUsers();
    
    // Check if user exists
    if (users.find(u => u.username.toLowerCase() === username.toLowerCase())) {
        return res.status(400).json({ error: 'Username already taken.' });
    }
    
    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        const sessionToken = "auth_" + Date.now().toString() + Math.random().toString(36).substring(2);
        const newUser = {
            id: Date.now().toString(),
            username,
            email,
            password: hashedPassword,
            sessionToken,
            money: 100,
            portfolio: {}
        };
        
        users.push(newUser);
        saveUsers(users);
        
        res.status(201).json({ message: 'User created successfully', username, sessionToken, money: newUser.money, portfolio: newUser.portfolio });
    } catch (err) {
        res.status(500).json({ error: 'Internal server error.' });
    }
});

// Sign In Route
app.post('/api/signin', async (req, res) => {
    const { username, password } = req.body;
    
    if (!username || !password) {
        return res.status(400).json({ error: 'Username and password are required.' });
    }
    
    const users = getUsers();
    const user = users.find(u => u.username.toLowerCase() === username.toLowerCase());
    
    if (!user) {
        return res.status(400).json({ error: 'Account does not exist.' });
    }
    
    try {
        const match = await bcrypt.compare(password, user.password);
        if (!match) {
            return res.status(400).json({ error: 'Incorrect password.' });
        }
        const sessionToken = "auth_" + Date.now().toString() + Math.random().toString(36).substring(2);
        user.sessionToken = sessionToken;
        
        // Ensure legacy accounts have money/portfolio
        if (user.money === undefined) user.money = 10000;
        if (!user.portfolio) user.portfolio = {};
        
        saveUsers(users);
        
        res.status(200).json({ message: 'Login successful', username: user.username, sessionToken, money: user.money, portfolio: user.portfolio });
    } catch (err) {
        res.status(500).json({ error: 'Internal server error.' });
    }
});

// --- Forgot Password Flow ---
app.post('/api/forgot-password', (req, res) => {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'Email is required.' });
    
    const users = getUsers();
    const userIndex = users.findIndex(u => u.email.toLowerCase() === email.toLowerCase());
    
    if (userIndex === -1) {
        return res.status(400).json({ error: 'No account with that email exists.' });
    }
    
    // Generate 6 digit code
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const expires = Date.now() + 15 * 60 * 1000; // 15 mins
    
    users[userIndex].resetCode = { code, expires };
    saveUsers(users);
    
    // Send email
    const mailOptions = {
        from: 'plapofrapo@gmail.com',
        to: email,
        subject: '$tocks - Password Reset',
        text: `Your password reset code is: ${code}\nThis code expires in 15 minutes.`
    };
    
    transporter.sendMail(mailOptions, (error, info) => {
        if (error) {
            console.error(error);
            return res.status(500).json({ error: 'Failed to send email. Check backend configuration.' });
        }
        res.status(200).json({ message: 'Code sent to email.' });
    });
});

app.post('/api/verify-code', (req, res) => {
    const { email, code } = req.body;
    if (!email || !code) return res.status(400).json({ error: 'Email and code are required.' });
    
    const users = getUsers();
    const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());
    
    if (!user || !user.resetCode) {
        return res.status(400).json({ error: 'Invalid request.' });
    }
    
    if (Date.now() > user.resetCode.expires) {
        return res.status(400).json({ error: 'Code has expired.' });
    }
    
    if (user.resetCode.code !== code) {
        return res.status(400).json({ error: 'Incorrect code.' });
    }
    
    // Valid! Grant a temporary reset token
    const token = Date.now().toString() + Math.random().toString(36).substring(2);
    user.resetToken = token;
    delete user.resetCode;
    
    saveUsers(users);
    res.status(200).json({ message: 'Code verified.', token });
});

app.post('/api/reset-password', async (req, res) => {
    const { email, token, newPassword } = req.body;
    if (!email || !token || !newPassword) return res.status(400).json({ error: 'All fields required.' });
    
    const users = getUsers();
    const userIndex = users.findIndex(u => u.email.toLowerCase() === email.toLowerCase());
    
    if (userIndex === -1 || users[userIndex].resetToken !== token) {
        return res.status(400).json({ error: 'Invalid or expired session.' });
    }
    
    try {
        const hashedPassword = await bcrypt.hash(newPassword, 10);
        users[userIndex].password = hashedPassword;
        delete users[userIndex].resetToken;
        saveUsers(users);
        
        res.status(200).json({ message: 'Password reset successful.' });
    } catch (err) {
        res.status(500).json({ error: 'Internal server error.' });
    }
});

http.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});
