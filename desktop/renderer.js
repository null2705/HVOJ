const $ = id => document.getElementById(id);
function log(value) { $('log').textContent += '\n' + value; $('log').scrollTop = $('log').scrollHeight; }
async function action(fn) {
  try { const result = await fn(); if (result) log(typeof result === 'string' ? result : JSON.stringify(result)); }
  catch (error) { log('LỖI: ' + error.message); }
}
async function refreshPath() {
  const p = await window.hvoj.bundlePath();
  $('bundlePath').textContent = p || 'Chưa chọn thư mục bộ HVOJ';
}
$('choose').onclick = () => action(async () => { const p = await window.hvoj.selectBundle(); await refreshPath(); return p ? 'Đã chọn: ' + p : ''; });
$('env').onclick = () => action(() => window.hvoj.prepareEnv());
$('start').onclick = () => action(() => window.hvoj.start());
$('stop').onclick = () => action(() => window.hvoj.stop());
$('status').onclick = () => action(() => window.hvoj.status());
$('open').onclick = () => action(() => window.hvoj.openWeb());
$('clear').onclick = () => { $('log').textContent = ''; };
window.hvoj.onLog(line => { $('log').textContent += line; $('log').scrollTop = $('log').scrollHeight; });
refreshPath();
