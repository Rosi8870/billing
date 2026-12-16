const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const initSqlJs = require("sql.js");

let SQLInstance = null;
let db = null;
let dbFilePath = null;
let configFilePath = null;
let autoBackupConfig = { backupFolder: "", lastSyncedAt: null };

function newId() {
  return crypto.randomBytes(12).toString("hex");
}

function loadBackupConfig() {
  if (!configFilePath || !fs.existsSync(configFilePath)) return;
  try {
    autoBackupConfig = { ...autoBackupConfig, ...JSON.parse(fs.readFileSync(configFilePath, "utf8")) };
  } catch {
    // ignore malformed config
  }
}

function saveBackupConfig() {
  if (!configFilePath) return;
  fs.writeFileSync(configFilePath, JSON.stringify(autoBackupConfig, null, 2));
}

function syncToBackupFolder(buffer) {
  if (!autoBackupConfig.backupFolder) return;
  try {
    if (!fs.existsSync(autoBackupConfig.backupFolder)) {
      fs.mkdirSync(autoBackupConfig.backupFolder, { recursive: true });
    }
    const target = path.join(autoBackupConfig.backupFolder, "softgenz-live-backup.db");
    fs.writeFileSync(target, buffer);
    autoBackupConfig.lastSyncedAt = new Date().toISOString();
    saveBackupConfig();
  } catch {
    // Do not crash billing if backup folder/USB is temporarily unavailable
  }
}

function saveDb() {
  if (!db || !dbFilePath) return;
  const buffer = Buffer.from(db.export());
  const dir = path.dirname(dbFilePath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(dbFilePath, buffer);
  syncToBackupFolder(buffer);
}

async function initDb(storageDir) {
  dbFilePath = path.join(storageDir, "softgenz.db");
  configFilePath = path.join(storageDir, "desktop-backup-config.json");
  loadBackupConfig();
  const wasmInDir = path.join(__dirname, "sql-wasm.wasm");
  SQLInstance = await initSqlJs(
    fs.existsSync(wasmInDir) ? { locateFile: () => wasmInDir } : undefined
  );

  if (fs.existsSync(dbFilePath)) {
    const fileBuffer = fs.readFileSync(dbFilePath);
    db = new SQLInstance.Database(fileBuffer);
  } else {
    db = new SQLInstance.Database();
  }

  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      _id TEXT PRIMARY KEY,
      name TEXT,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT DEFAULT 'admin'
    );

    CREATE TABLE IF NOT EXISTS customers (
      _id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT DEFAULT '',
      address TEXT DEFAULT '',
      gstNumber TEXT DEFAULT '',
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS products (
      _id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      barcode TEXT UNIQUE,
      hsnCode TEXT DEFAULT '',
      category TEXT DEFAULT 'General',
      unit TEXT DEFAULT 'pcs',
      batchNumber TEXT DEFAULT '',
      expiryDate TEXT,
      costPrice REAL DEFAULT 0,
      price REAL NOT NULL,
      gstPercent REAL DEFAULT 0,
      stock REAL DEFAULT 0,
      lowStockThreshold REAL DEFAULT 10,
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS invoices (
      _id TEXT PRIMARY KEY,
      invoiceNumber TEXT NOT NULL,
      customerJson TEXT NOT NULL,
      itemsJson TEXT NOT NULL,
      subTotal REAL DEFAULT 0,
      discountPercent REAL DEFAULT 0,
      discountAmount REAL DEFAULT 0,
      gstTotal REAL DEFAULT 0,
      grandTotal REAL DEFAULT 0,
      notes TEXT DEFAULT '',
      paymentMethod TEXT DEFAULT 'Cash',
      amountPaid REAL DEFAULT 0,
      balanceDue REAL DEFAULT 0,
      status TEXT DEFAULT 'Pending',
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS counters (
      id TEXT PRIMARY KEY,
      seq INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS settings (
      id INTEGER PRIMARY KEY,
      dataJson TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS license (
      id INTEGER PRIMARY KEY,
      licenseKey TEXT NOT NULL,
      shopName TEXT DEFAULT '',
      plan TEXT NOT NULL,
      expiresAt TEXT,
      activatedAt TEXT NOT NULL
    );
  `);

  saveDb();
  return db;
}

function queryAll(sql, params = []) {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const rows = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject());
  }
  stmt.free();
  return rows;
}

function queryOne(sql, params = []) {
  const rows = queryAll(sql, params);
  return rows.length > 0 ? rows[0] : null;
}

function runSql(sql, params = [], persist = true) {
  const stmt = db.prepare(sql);
  stmt.run(params);
  stmt.free();
  if (persist) saveDb();
}

function setAutoBackupFolder(folderPath) {
  autoBackupConfig.backupFolder = String(folderPath || "").trim();
  if (!autoBackupConfig.backupFolder) {
    autoBackupConfig.lastSyncedAt = null;
  }
  saveBackupConfig();
  if (autoBackupConfig.backupFolder) {
    saveDb();
  }
  return { ...autoBackupConfig };
}

function restoreDbFromFile(sourcePath) {
  if (!sourcePath || !fs.existsSync(sourcePath)) {
    throw new Error("Selected .db file does not exist");
  }
  const fileBuffer = fs.readFileSync(sourcePath);
  const candidate = new SQLInstance.Database(fileBuffer);
  // Validate expected SoftGenz tables exist
  const check = candidate.exec("SELECT name FROM sqlite_master WHERE type='table' AND name IN ('products','invoices','customers')");
  if (!check.length || !check[0].values.length) {
    candidate.close();
    throw new Error("Invalid SoftGenz database file");
  }
  if (db) db.close();
  db = candidate;
  saveDb();
  return true;
}

module.exports = {
  initDb,
  saveDb,
  newId,
  queryAll,
  queryOne,
  runSql,
  getDbPath: () => dbFilePath,
  getAutoBackupConfig: () => ({ ...autoBackupConfig }),
  setAutoBackupFolder,
  restoreDbFromFile,
};

