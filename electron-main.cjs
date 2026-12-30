const { app, BrowserWindow, Menu } = require('electron');
const path = require('path');

// Ensure persistent userData directory for portable target
const appDataPath = app.getPath('appData');
app.setPath('userData', path.join(appDataPath, 'WorldGym'));

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1250,
    height: 850,
    minWidth: 1000,
    minHeight: 700,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true
    },
    backgroundColor: '#020617', // Match slate-950
    title: "WorldGym | Control de Gimnasio",
    show: false
  });

  const isDev = !app.isPackaged;

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
  } else {
    mainWindow.loadFile(path.join(__dirname, 'dist', 'index.html'));
  }

  // Optimize load presentation
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  // Remove generic browser menus for desktop app feel
  Menu.setApplicationMenu(null);

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.on('ready', createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (mainWindow === null) {
    createWindow();
  }
});
