const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("electronAPI", {
  chooseBackupFolder: () => ipcRenderer.invoke("choose-backup-folder"),
  chooseDbFile: () => ipcRenderer.invoke("choose-db-file"),
  silentPrintHtml: (payload) => ipcRenderer.invoke("silent-print-html", payload),
});
