const { app, BrowserWindow, dialog, ipcMain } = require("electron");
const fs = require("fs");
const path = require("path");
const { startDesktopServer } = require("./server");

let mainWindow = null;
let httpServer = null;

function resolveAsset(relPath) {
  const sameDir = path.join(__dirname, relPath);
  if (fs.existsSync(sameDir)) return sameDir;
  return path.join(__dirname, "..", relPath);
}

async function createWindow() {
  const storageDir = app.getPath("userData");
  const frontendDir = resolveAsset("frontend-dist");
  const iconPath = resolveAsset("icon.png");

  const { server, port } = await startDesktopServer({
    storageDir,
    frontendDir,
    port: 0,
  });
  httpServer = server;

  mainWindow = new BrowserWindow({
    width: 1366,
    height: 840,
    minWidth: 1024,
    minHeight: 700,
    title: "SoftGenz - POS & Billing",
    icon: iconPath,
    backgroundColor: "#09090b",
    autoHideMenuBar: true,
    webPreferences: {
      preload: resolveAsset("preload.js"),
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  mainWindow.loadURL(`http://127.0.0.1:${port}/`);

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

app.whenReady().then(async () => {
  ipcMain.handle("choose-backup-folder", async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
      title: "Select Live Auto-Backup Folder",
      properties: ["openDirectory", "createDirectory"],
    });
    if (result.canceled || !result.filePaths.length) return null;
    return result.filePaths[0];
  });

  ipcMain.handle("choose-db-file", async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
      title: "Select SoftGenz SQLite Backup (.db)",
      properties: ["openFile"],
      filters: [{ name: "SQLite Database", extensions: ["db"] }],
    });
    if (result.canceled || !result.filePaths.length) return null;
    return result.filePaths[0];
  });

  ipcMain.handle("silent-print-html", async (_, payload) => {
    const html = String(payload?.html || "");
    const silent = payload?.silent !== false;
    if (!html) return false;
    return new Promise((resolve) => {
      const printWin = new BrowserWindow({
        show: false,
        webPreferences: { sandbox: true },
      });
      printWin.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
      printWin.webContents.once("did-finish-load", () => {
        printWin.webContents.print({ silent, printBackground: true }, (success) => {
          if (!printWin.isDestroyed()) printWin.close();
          resolve(Boolean(success));
        });
      });
      printWin.webContents.once("did-fail-load", () => {
        if (!printWin.isDestroyed()) printWin.close();
        resolve(false);
      });
    });
  });

  try {
    await createWindow();
  } catch (err) {
    dialog.showErrorBox("SoftGenz Startup Error", err?.message || String(err));
    app.quit();
  }
});

app.on("window-all-closed", () => {
  if (httpServer) {
    httpServer.close();
  }
  if (process.platform !== "darwin") {
    app.quit();
  }
});

