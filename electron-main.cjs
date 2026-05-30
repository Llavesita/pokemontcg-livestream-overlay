const { app, BrowserWindow, dialog } = require('electron');
const { autoUpdater } = require('electron-updater');
const path = require('path');

// Set environment variables for the Express server
process.env.APP_DATA_PATH = app.getPath('userData');
process.env.APP_ROOT = __dirname;
process.env.NODE_ENV = 'production';

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 720,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      backgroundThrottling: false
    },
    autoHideMenuBar: true,
  });

  // Load the local express server
  mainWindow.loadURL('http://localhost:3000');

  mainWindow.on('close', function (e) {
    const choice = dialog.showMessageBoxSync(mainWindow, {
      type: 'question',
      buttons: ['Sí, cerrar todo', 'Cancelar'],
      title: 'Confirmar Salida',
      message: '¿Estás seguro de que deseas cerrar la aplicación y apagar el servidor por completo?'
    });

    if (choice === 1) {
      e.preventDefault(); // Cancel the close
    }
  });

  mainWindow.on('closed', function () {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  // Start the Express server
  try {
    require('./dist/server.cjs');
    console.log('Server started successfully.');
  } catch (error) {
    console.error('Failed to start local server:', error);
    dialog.showErrorBox('Error', 'No se pudo iniciar el servidor local:\n' + error.message);
  }

  // Give the server a moment to start listening
  setTimeout(createWindow, 500);

  // Check for updates if we are packaged
  if (app.isPackaged) {
    autoUpdater.autoDownload = false;
    autoUpdater.checkForUpdates();
  }
});

app.on('window-all-closed', function () {
  app.quit();
});

app.on('quit', () => {
  // Ensure the Node process and Express server are fully terminated
  process.exit(0);
});

// Auto-updater events
autoUpdater.on('update-available', (info) => {
  const choice = dialog.showMessageBoxSync({
    type: 'question',
    buttons: ['Sí, actualizar', 'Más tarde'],
    title: 'Actualización Disponible',
    message: `Hay una nueva versión (${info.version}) de la aplicación disponible.\n\n¿Deseas descargarla y actualizar ahora?`
  });
  
  if (choice === 0) {
    autoUpdater.downloadUpdate();
  }
});

autoUpdater.on('update-downloaded', () => {
  dialog.showMessageBox({
    type: 'info',
    title: 'Actualización Lista',
    message: 'La actualización ha sido descargada. La aplicación se reiniciará para instalarla.',
    buttons: ['Reiniciar y Actualizar']
  }).then(() => {
    autoUpdater.quitAndInstall();
  });
});
