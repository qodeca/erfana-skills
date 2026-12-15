'use strict'

const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('api', {
  listReports: () => ipcRenderer.invoke('report:list'),
  saveReport: (name, html) => ipcRenderer.invoke('report:save', name, html),
  thumbnail: source => ipcRenderer.invoke('image:thumbnail', source),
  openLink: href => ipcRenderer.invoke('link:open', href),
})
