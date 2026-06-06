const { app, BrowserWindow } = require('electron');
const path = require('path');
const { officeList } = require('./src/neis-api');
const { ipcMain } = require('electron');
const neisApi = require('./src/neis-api');

function createWindow() {
  const win = new BrowserWindow({
    width: 1024,
    height: 780,
    resizable: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  win.loadFile('index.html');
  win.removeMenu();
  win.webContents.on('console-message', (e, level, message, line, sourceId) => {
    console.log('RENDERER_CONSOLE:', level, message);
  });
  win.webContents.once('did-finish-load', async () => {
    try { console.log('MODULE: officeList length=', Array.isArray(officeList) ? officeList.length : officeList); } catch(e){}
    try {
      const list = await win.webContents.executeJavaScript('window.neisAPI && typeof window.neisAPI.getOfficeList === "function" ? window.neisAPI.getOfficeList() : null');
      console.log('DEBUG: officeList from renderer:', list);
    } catch (err) {
      console.error('DEBUG: failed to get officeList from renderer', err);
    }
    try {
      const list2 = await win.webContents.executeJavaScript('window.neisAPI && window.neisAPI.officeList ? window.neisAPI.officeList : null');
      console.log('DEBUG: officeList property from renderer:', list2);
    } catch(e) {
      console.error('DEBUG: failed to read officeList property', e);
    }
    try { win.webContents.openDevTools({ mode: 'detach' }); } catch(e){}
  });
  // After a short delay, check the officeSelect DOM options count for debugging
  setTimeout(() => {
    win.webContents.executeJavaScript('document.getElementById("officeSelect") ? document.getElementById("officeSelect").options.length : null').then((len) => {
      console.log('DEBUG: officeSelect options.length =', len);
    }).catch((e) => console.error('DEBUG: failed to read officeSelect length', e));
  }, 600);

  // Quick functional test: attempt a school search via renderer-exposed API
  setTimeout(() => {
    win.webContents.executeJavaScript('window.neisAPI && window.neisAPI.searchSchools ? window.neisAPI.searchSchools("B10","오금중학교") : null').then((res) => {
      console.log('DEBUG: searchSchools result sample =', Array.isArray(res) ? res.slice(0,2) : res);
    }).catch((e) => console.error('DEBUG: searchSchools test failed', e));
  }, 1200);

  // IPC handlers for renderer
  ipcMain.handle('get-office-list', async () => {
    return neisApi.officeList;
  });

  ipcMain.handle('search-schools', async (event, officeCode, schoolName) => {
    return neisApi.searchSchools(officeCode, schoolName);
  });

  ipcMain.handle('get-weekly-meal', async (event, officeCode, schoolCode, ymd) => {
    return neisApi.getWeeklyMealInfo(officeCode, schoolCode, ymd);
  });
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
