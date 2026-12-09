const { app, BrowserWindow, ipcMain, shell, dialog } = require('electron');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const zlib = require('node:zlib');

let win;
let appWindow = null;
const bundledDir = () => app.isPackaged
  ? path.join(process.resourcesPath, 'hvoj-fullstack')
  : path.resolve(__dirname, 'embedded-bundle');
const dataDir = () => path.join(app.getPath('userData'), 'hvoj-data');
const deploymentDir = () => path.join(bundledDir(), 'deployment');
const envPath = () => path.join(dataDir(), '.env');

function sendLog(line) {
  if (win && !win.isDestroyed()) win.webContents.send('hvoj:log', line);
}
function run(command, args, cwd = app.getPath('home')) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd, windowsHide: true });
    let output = '';
    child.stdout.on('data', data => { const s = data.toString(); output += s; sendLog(s); });
    child.stderr.on('data', data => { const s = data.toString(); output += s; sendLog(s); });
    child.on('error', reject);
    child.on('close', code => code === 0 ? resolve(output) : reject(new Error(output || command + ' exited with code ' + code)));
  });
}
function composeArgs(extra) {
  return ['compose', '--env-file', envPath(), '-f',
    path.join(deploymentDir(), 'compose', 'docker-compose.yml'), ...extra];
}
function validateBundle() {
  return fs.existsSync(path.join(bundledDir(), 'images.tar.gz')) && fs.existsSync(path.join(deploymentDir(), '.env.example')) &&
    ['compose/docker-compose.yml', 'nginx/default.conf', 'judge/judge.yml'].every(item => fs.existsSync(path.join(deploymentDir(), item)));
}
async function ensureDocker() {
  await run('docker', ['version']);
  await run('docker', ['compose', 'version']);
}
function randomSecret(bytes = 32) { return crypto.randomBytes(bytes).toString('hex'); }
function prepareEnvironment() {
  fs.mkdirSync(dataDir(), { recursive: true });
  if (!fs.existsSync(envPath())) {
    let env = fs.readFileSync(path.join(deploymentDir(), '.env.example'), 'utf8');
    env = env.replace('replace-with-a-long-random-secret', randomSecret(48))
      .replace('replace-this-database-password', randomSecret())
      .replace('replace-this-root-password', randomSecret())
      .replace('replace-with-a-long-random-judge-key', randomSecret(48));
    fs.writeFileSync(envPath(), env, { encoding: 'utf8', mode: 0o600 });
    sendLog('Đã tự tạo khóa bảo mật và mật khẩu riêng cho máy này.\n');
  }
}
async function ensureImages() {
  const inspect = await run('docker', ['image', 'inspect', 'hvoj/backend:local', 'hvoj/judge:local', 'mysql:8.0', 'redis:7-alpine', 'nginx:1.27-alpine']).catch(() => '');
  if (!inspect) {
    sendLog('Đang nạp toàn bộ Docker images đi kèm bộ cài. Lần đầu có thể mất nhiều phút…\n');
    await new Promise((resolve, reject) => {\n      const child = spawn('docker', ['load'], { windowsHide: true });\n      const input = fs.createReadStream(path.join(bundledDir(), 'images.tar.gz')).pipe(zlib.createGunzip());\n      let output = '';\n      child.stdout.on('data', d => { output += d.toString(); sendLog(d.toString()); });\n      child.stderr.on('data', d => { output += d.toString(); sendLog(d.toString()); });\n      child.on('error', reject);\n      child.on('close', code => code === 0 ? resolve(output) : reject(new Error(output || 'docker load failed')));\n      input.on('error', reject); input.pipe(child.stdin);\n    });
  } else {
    sendLog('Docker images HVOJ đã có sẵn; bỏ qua bước nạp lại.\n');
  }
}
function createWindow() {
  win = new BrowserWindow({
    width: 1040, height: 720, minWidth: 820, minHeight: 600,
    backgroundColor: '#0b1020',
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false }
  });
  win.loadFile(path.join(__dirname, 'index.html'));
}
app.whenReady().then(() => {
  if (!validateBundle()) {
    dialog.showErrorBox('Thiếu dữ liệu HVOJ', 'Bộ cài này chưa chứa đầy đủ HVOJ Full Stack. Vui lòng tải lại bộ cài hoàn chỉnh.');
  }
  ipcMain.handle('hvoj:docker-check', ensureDocker);
  ipcMain.handle('hvoj:bundle-path', () => bundledDir());
  ipcMain.handle('hvoj:prepare-env', async () => {
    if (!validateBundle()) throw new Error('Bộ cài thiếu dữ liệu HVOJ Full Stack.');
    prepareEnvironment();
    return 'Đã chuẩn bị cấu hình an toàn tự động.';
  });
  ipcMain.handle('hvoj:start', async () => {
    if (!validateBundle()) throw new Error('Bộ cài thiếu dữ liệu HVOJ Full Stack.');
    await ensureDocker();
    prepareEnvironment();
    await ensureImages();
    sendLog('Đang khởi động database, Redis, backend, Celery, Bridge, judge01 và web…\n');
    await run('docker', composeArgs(['up', '-d']));
    return 'Đã gửi lệnh khởi động toàn bộ HVOJ. Kiểm tra Trạng thái để xác nhận các dịch vụ healthy.';
  });
  ipcMain.handle('hvoj:stop', async () => {
    if (!fs.existsSync(envPath())) throw new Error('Hãy khởi động HVOJ lần đầu để tạo cấu hình.');
    return run('docker', composeArgs(['down']));
  });
  ipcMain.handle('hvoj:status', async () => {
    if (!fs.existsSync(envPath())) throw new Error('Hãy bấm Khởi động HVOJ trước.');
    return run('docker', composeArgs(['ps']));
  });
  ipcMain.handle('hvoj:open-web', async () => {
    if (appWindow && !appWindow.isDestroyed()) { appWindow.focus(); return 'Đã chuyển tới cửa sổ HVOJ.'; }
    appWindow = new BrowserWindow({
      width: 1440, height: 900, minWidth: 960, minHeight: 640,
      title: 'HVOJ · Online Judge', backgroundColor: '#ffffff',
      webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true }
    });
    appWindow.webContents.setWindowOpenHandler(({ url }) => {
      if (url.startsWith('http://localhost:8080/') || url === 'http://localhost:8080') return { action: 'allow' };
      shell.openExternal(url); return { action: 'deny' };
    });
    appWindow.on('closed', () => { appWindow = null; });
    await appWindow.loadURL('http://localhost:8080');
    return 'Đã mở HVOJ bên trong ứng dụng Desktop.';
  });
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
