const { app, BrowserWindow, ipcMain } = require('electron');
app.disableHardwareAcceleration();
const { fork, spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const os = require('os');
const https = require('https');

let mainWindow;
let serverProcess;
let downloadedInstallerPath = null;

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1280,
        height: 720,
        title: '($Stocks)',
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            preload: path.join(__dirname, 'preload.js')
        },
        autoHideMenuBar: true
    });

    // Start the local server in a child process
    serverProcess = fork(path.join(__dirname, 'server.js'));

    // Wait a brief moment for the local server to bind to port 3000, then load it
    setTimeout(() => {
        mainWindow.loadURL('http://localhost:3000');
    }, 1000);

    mainWindow.on('closed', () => {
        mainWindow = null;
    });
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
    if (serverProcess) {
        serverProcess.kill();
    }
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

// IPC handler to download the update
ipcMain.on('download-update', (event, url) => {
    downloadedInstallerPath = path.join(os.tmpdir(), 'StocksGameSetup_Update.exe');
    const file = fs.createWriteStream(downloadedInstallerPath);

    https.get(url, (response) => {
        // Handle redirects (very common on GitHub/Google Drive)
        if (response.statusCode >= 300 && response.statusCode < 400 && response.headers.location) {
            https.get(response.headers.location, handleResponse);
        } else {
            handleResponse(response);
        }
    }).on('error', (err) => {
        fs.unlink(downloadedInstallerPath, () => {});
        event.reply('download-progress', { error: err.message });
    });

    function handleResponse(response) {
        if (response.statusCode !== 200) {
            event.reply('download-progress', { error: 'Failed to download (Status ' + response.statusCode + ')' });
            return;
        }

        const totalBytes = parseInt(response.headers['content-length'] || '0', 10);
        let downloadedBytes = 0;

        response.on('data', (chunk) => {
            downloadedBytes += chunk.length;
            if (totalBytes > 0) {
                const percent = Math.round((downloadedBytes / totalBytes) * 100);
                event.reply('download-progress', { percent });
            } else {
                event.reply('download-progress', { percent: -1 }); // Unknown size
            }
        });

        response.pipe(file);

        file.on('finish', () => {
            file.close();
            event.reply('download-progress', { complete: true });
        });
    }
});

// IPC handler to run the installer silently and quit
ipcMain.on('install-update', () => {
    if (downloadedInstallerPath && fs.existsSync(downloadedInstallerPath)) {
        // Run the installer fully silently. It will wait for us to close, then install, then relaunch $tocks.exe
        const installerProcess = spawn(downloadedInstallerPath, ['/VERYSILENT', '/SUPPRESSMSGBOXES'], {
            detached: true,
            stdio: 'ignore'
        });
        installerProcess.unref();

        // Kill our server and close the game immediately so the installer can overwrite files
        if (serverProcess) serverProcess.kill();
        app.quit();
    }
});
