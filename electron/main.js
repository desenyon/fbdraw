// fbdraw - Electron Main Process
import { app, BrowserWindow, Menu, dialog, ipcMain } from 'electron';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const isDev = !app.isPackaged;

let mainWindow;

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1600,
        height: 1000,
        minWidth: 1200,
        minHeight: 700,
        title: 'fbdraw',
        titleBarStyle: 'hiddenInset',
        backgroundColor: '#0a0a0f',
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false
        }
    });

    if (isDev) {
        mainWindow.loadURL('http://localhost:5173');
    } else {
        mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
    }
}

function buildMenu() {
    const template = [
        {
            label: 'fbdraw',
            submenu: [
                { role: 'about' },
                { type: 'separator' },
                { role: 'quit' }
            ]
        },
        {
            label: 'File',
            submenu: [
                {
                    label: 'Open...',
                    accelerator: 'CmdOrCtrl+O',
                    click: async () => {
                        const result = await dialog.showOpenDialog(mainWindow, {
                            filters: [{ name: 'Physics Description', extensions: ['phys', 'yaml', 'txt'] }],
                            properties: ['openFile']
                        });
                        if (!result.canceled && result.filePaths.length > 0) {
                            const content = fs.readFileSync(result.filePaths[0], 'utf-8');
                            mainWindow.webContents.send('file-opened', content, result.filePaths[0]);
                        }
                    }
                },
                {
                    label: 'Save As...',
                    accelerator: 'CmdOrCtrl+S',
                    click: async () => {
                        mainWindow.webContents.send('request-save');
                    }
                },
                { type: 'separator' },
                {
                    label: 'Export PNG...',
                    accelerator: 'CmdOrCtrl+Shift+P',
                    click: () => mainWindow.webContents.send('request-export', 'png')
                },
                {
                    label: 'Export SVG...',
                    accelerator: 'CmdOrCtrl+Shift+S',
                    click: () => mainWindow.webContents.send('request-export', 'svg')
                },
                {
                    label: 'Export PDF...',
                    accelerator: 'CmdOrCtrl+Shift+D',
                    click: () => mainWindow.webContents.send('request-export', 'pdf')
                }
            ]
        },
        {
            label: 'Edit',
            submenu: [
                { role: 'undo' },
                { role: 'redo' },
                { type: 'separator' },
                { role: 'cut' },
                { role: 'copy' },
                { role: 'paste' },
                { role: 'selectAll' }
            ]
        },
        {
            label: 'View',
            submenu: [
                { role: 'reload' },
                { role: 'toggleDevTools' },
                { type: 'separator' },
                { role: 'resetZoom' },
                { role: 'zoomIn' },
                { role: 'zoomOut' },
                { type: 'separator' },
                { role: 'togglefullscreen' }
            ]
        }
    ];

    Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

ipcMain.handle('save-file', async (event, content) => {
    const result = await dialog.showSaveDialog(mainWindow, {
        filters: [{ name: 'Physics Description', extensions: ['phys'] }]
    });
    if (!result.canceled) {
        fs.writeFileSync(result.filePath, content, 'utf-8');
        return result.filePath;
    }
    return null;
});

ipcMain.handle('export-file', async (event, data, ext) => {
    const filters = {
        png: [{ name: 'PNG Image', extensions: ['png'] }],
        svg: [{ name: 'SVG Vector', extensions: ['svg'] }],
        pdf: [{ name: 'PDF Document', extensions: ['pdf'] }]
    };
    const result = await dialog.showSaveDialog(mainWindow, {
        filters: filters[ext] || filters.png,
        defaultPath: `diagram.${ext}`
    });
    if (!result.canceled) {
        if (ext === 'png') {
            const buffer = Buffer.from(data.replace(/^data:image\/png;base64,/, ''), 'base64');
            fs.writeFileSync(result.filePath, buffer);
        } else {
            fs.writeFileSync(result.filePath, data, 'utf-8');
        }
        return result.filePath;
    }
    return null;
});

app.whenReady().then(() => {
    createWindow();
    buildMenu();
});

app.on('window-all-closed', () => {
    app.quit();
});

app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
    }
});
