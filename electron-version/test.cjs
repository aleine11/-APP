const fs = require('fs')
const path = require('path')
const outFile = path.join(__dirname, 'result.txt')

try {
  const electron = require('electron')
  if (electron && electron.app) {
    fs.writeFileSync(outFile, 'SUCCESS: electron.app found')
    electron.app.whenReady().then(() => electron.app.quit())
  } else {
    fs.writeFileSync(outFile, 'FAIL: type=' + typeof electron)
  }
} catch (e) {
  fs.writeFileSync(outFile, 'ERROR: ' + e.message)
}
