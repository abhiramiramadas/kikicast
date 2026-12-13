const { app, BrowserWindow, ipcMain } = require("electron");
const path = require("path");
const fs = require("fs");

// Settings come from a .env file next to this one (never committed) or the environment.
// The renderer asks for them over IPC, so the key never sits in the page's source code.
function loadConfig() {
  const env = { ...process.env };
  const file = path.join(__dirname, ".env");
  if (fs.existsSync(file)) {
    for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
      if (m && !line.trim().startsWith("#")) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  }
  return {
    apiKey: env.OPENWEATHER_API_KEY || "",
    latitude: Number(env.LATITUDE ?? 8.4762),
    longitude: Number(env.LONGITUDE ?? 76.96),
  };
}

function createWindow() {
  const win = new BrowserWindow({
    width: 435,
    height: 494,
    frame: false,
    resizable: false,
    transparent: true, // Enable transparency
    backgroundColor: '#00000000', // Fully transparent background
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      enableRemoteModule: false,
      nodeIntegration: false,
    },
  });

win.loadFile(path.join(__dirname, "src", "renderer", "homepage.html"));

win.on('restore', () => {
  win.webContents.send('window-restored');
});

  return win;
}

app.whenReady().then(() => {
  const config = loadConfig();
  ipcMain.handle("get-config", () => config);

  const win = createWindow();

  // Handle minimize event
  ipcMain.on("minimize-window", () => {
    BrowserWindow.getFocusedWindow()?.minimize();
  });

  // Handle close event
  ipcMain.on("close-window", () => {
    BrowserWindow.getFocusedWindow()?.close();
  });

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});