const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

let win;
let appWindow = null;
let bundleDir = null;
const savedPath = () => path.join(app.getPath('userData'), 'bundle-path.json');

function sendLog(line) {
  if (win && !win.isDestroyed()) win.webContents.send('hvoj:log', line);
}

function run(command, args, cwd) {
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
  return ['compose', '--env-file', path.join(bundleDir, 'deployment', '.env'), '-f',
    path.join(bundleDir, 'deployment', 'compose', 'docker-compose.yml'), ...extra];
}

function validateBundle(dir) {
  return ['images.tar', 'deployment/.env.example', 'deployment/compose/docker-compose.yml']
    .every(item => fs.existsSync(path.join(dir, item)));
}

async function selectBundle() {
  const result = await dialog.showOpenDialog(win, { properties: ['openDirectory'] });
  if (result.canceled || !result.filePaths[0]) return null;
  const selected = result.filePaths[0];
  if (!validateBundle(selected)) throw new Error('Thư mục không đúng cấu trúc HVOJ Full Stack. Hãy giải nén ZIP trước.');
  bundleDir = selected;
  fs.mkdirSync(path.dirname(savedPath()), { recursive: true });
  fs.writeFileSync(savedPath(), JSON.stringify({ bundleDir }), 'utf8');
  return bundleDir;
}

async function ensureDocker() {
  await run('docker', ['version'], bundleDir || app.getPath('home'));
  await run('docker', ['compose', 'version'], bundleDir || app.getPath('home'));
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
  try {
    if (fs.existsSync(savedPath())) {
      const saved = JSON.parse(fs.readFileSync(savedPath(), 'utf8'));
      if (saved.bundleDir && validateBundle(saved.bundleDir)) bundleDir = saved.bundleDir;
    }
  } catch {}
  ipcMain.handle('hvoj:select-bundle', selectBundle);
  ipcMain.handle('hvoj:docker-check', ensureDocker);
  ipcMain.handle('hvoj:bundle-path', () => bundleDir);
  ipcMain.handle('hvoj:prepare-env', async () => {
    if (!bundleDir) throw new Error('Hãy chọn thư mục HVOJ đã giải nén.');
    const env = path.join(bundleDir, 'deployment', '.env');
    if (!fs.existsSync(env)) {
      fs.copyFileSync(path.join(bundleDir, 'deployment', '.env.example'), env);
      throw new Error('Đã tạo deployment/.env. Hãy thay toàn bộ mật khẩu/khóa mẫu rồi bấm Khởi động.');
    }
    return true;
  });
  ipcMain.handle('hvoj:start', async () => {
    if (!bundleDir) throw new Error('Hãy chọn thư mục HVOJ đã giải nén.');
    await ensureDocker();
    const env = path.join(bundleDir, 'deployment', '.env');
    if (!fs.existsSync(env)) throw new Error('Chưa có deployment/.env. Bấm Chuẩn bị cấu hình trước.');
    sendLog('Đang nạp Docker images…\n');
    await run('docker', ['load', '-i', path.join(bundleDir, 'images.tar')], bundleDir);
    sendLog('Đang khởi động HVOJ Full Stack…\n');
    await run('docker', composeArgs(['up', '-d']), bundleDir);
    return 'HVOJ đã được yêu cầu khởi động.';
  });
  ipcMain.handle('hvoj:stop', async () => {
    if (!bundleDir) throw new Error('Chưa chọn thư mục HVOJ.');
    return run('docker', composeArgs(['down']), bundleDir);
  });
  ipcMain.handle('hvoj:status', async () => {
    if (!bundleDir) throw new Error('Chưa chọn thư mục HVOJ.');
    return run('docker', composeArgs(['ps']), bundleDir);
  });
  ipcMain.handle('hvoj:open-web', async () => {
    if (appWindow && !appWindow.isDestroyed()) {
      appWindow.focus();
      return 'Đã chuyển tới cửa sổ HVOJ.';
    }
    appWindow = new BrowserWindow({
      width: 1440, height: 900, minWidth: 960, minHeight: 640,
      title: 'HVOJ · Online Judge',
      backgroundColor: '#ffffff',
      webPreferences: {
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true
      }
    });
    appWindow.webContents.setWindowOpenHandler(({ url }) => {
      if (url.startsWith('http://localhost:8080/') || url === 'http://localhost:8080') {
        return { action: 'allow' };
      }
      shell.openExternal(url);
      return { action: 'deny' };
    });
    appWindow.on('closed', () => { appWindow = null; });
    await appWindow.loadURL('http://localhost:8080');
    return 'Đã mở HVOJ bên trong ứng dụng Desktop.';
  });
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
