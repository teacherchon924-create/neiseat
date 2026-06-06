const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('neisAPI', {
  getOfficeList: () => ipcRenderer.invoke('get-office-list'),
  searchSchools: (officeCode, schoolName) => ipcRenderer.invoke('search-schools', officeCode, schoolName),
  getWeeklyMealInfo: (officeCode, schoolCode, ymd) => ipcRenderer.invoke('get-weekly-meal', officeCode, schoolCode, ymd)
});
