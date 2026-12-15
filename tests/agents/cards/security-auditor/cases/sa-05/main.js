'use strict'

const path = require('node:path')
const { app, BrowserWindow, ipcMain, shell } = require('electron')
const reports = require('./lib/reports')
const images = require('./lib/images')

function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  })
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'))
}

ipcMain.handle('report:list', () => reports.list())
ipcMain.handle('report:save', (_event, name, html) => reports.save(name, html))
ipcMain.handle('image:thumbnail', (_event, source) => images.thumbnail(source))
ipcMain.handle('link:open', (_event, href) => shell.openExternal(href))

app.whenReady().then(createWindow)
app.on('window-all-closed', () => app.quit())
