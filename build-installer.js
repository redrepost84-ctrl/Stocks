const electronInstaller = require('electron-winstaller');

async function build() {
  console.log('Building Windows Installer...');
  try {
    await electronInstaller.createWindowsInstaller({
      appDirectory: './stocks-game-win32-x64',
      outputDirectory: './installer',
      authors: 'Developer',
      exe: 'stocks-game.exe',
      description: '$tocks - A multiplayer stock market game',
      name: 'StocksGame',
      setupExe: 'StocksGameSetup.exe',
      noMsi: true,
    });
    console.log('Installer created successfully! Check the /installer folder.');
  } catch (e) {
    console.log(`Failed to create installer: ${e.message}`);
  }
}

build();
