const { app, BrowserWindow, shell } = require('electron')
const path = require('path')
const fs = require('fs')

const isDev = !app.isPackaged

// 写入启动日志
const logFile = path.join(__dirname, 'startup.log')
fs.writeFileSync(logFile, 'Electron starting...\n')

function createWindow() {
  fs.appendFileSync(logFile, 'Creating window...\n')

  const mainWindow = new BrowserWindow({
    width: 1100,
    height: 750,
    minWidth: 900,
    minHeight: 600,
    title: '黑马记账',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true
    }
  })

  fs.appendFileSync(logFile, 'Window created with id: ' + mainWindow.id + '\n')

  mainWindow.webContents.on('did-finish-load', () => {
    fs.appendFileSync(logFile, 'Page loaded OK\n')
  })

  mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription) => {
    fs.appendFileSync(logFile, 'Page load FAILED: ' + errorCode + ' - ' + errorDescription + '\n')
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  if (isDev) {
    fs.appendFileSync(logFile, 'Loading dev URL: http://localhost:5173\n')
    mainWindow.loadURL('http://localhost:5173')
  } else {
    const filePath = path.join(__dirname, '../dist/index.html')
    fs.appendFileSync(logFile, 'Loading file: ' + filePath + '\n')
    mainWindow.loadFile(filePath)
  }
}

app.whenReady().then(() => {
  fs.appendFileSync(logFile, 'App ready\n')
  createWindow()
  fs.appendFileSync(logFile, 'electron.app OK, version: ' + process.versions.electron + '\n')

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  fs.appendFileSync(logFile, 'All windows closed, quitting\n')
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
