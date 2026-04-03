import { app, shell, BrowserWindow, ipcMain, desktopCapturer } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import Store from 'electron-store'
import WebSocket from 'ws'

const store = new Store()

ipcMain.handle('store-get', (_, key) => store.get(key))
ipcMain.handle('store-set', (_, key, value) => store.set(key, value))
ipcMain.handle('store-delete', (_, key) => store.delete(key))

let asrWs: WebSocket | null = null;

ipcMain.handle('start-asr', async (event, { baseUrl, apiKey, model }) => {
  if (asrWs) {
    asrWs.close();
  }
  
  let wsUrl = 'wss://dashscope.aliyuncs.com/api-ws/v1/realtime';
  if (baseUrl.includes('dashscope-intl.aliyuncs.com')) {
    wsUrl = 'wss://dashscope-intl.aliyuncs.com/api-ws/v1/realtime';
  }

  wsUrl += `?model=${model}`;

  return new Promise<void>((resolve, reject) => {
    try {
      asrWs = new WebSocket(wsUrl, {
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'OpenAI-Beta': 'realtime=v1'
        }
      });

      asrWs.on('open', () => {
        const sessionUpdate = {
          event_id: `event_${Date.now()}`,
          type: 'session.update',
          session: {
            modalities: ['text'],
            input_audio_format: 'pcm',
            sample_rate: 16000,
            input_audio_transcription: {
              language: 'zh'
            },
            turn_detection: {
              type: 'server_vad',
              threshold: 0.0,
              silence_duration_ms: 400
            }
          }
        };
        asrWs?.send(JSON.stringify(sessionUpdate));
        resolve();
      });

      asrWs.on('message', (data) => {
        try {
          const msg = JSON.parse(data.toString());
          if (msg.type === 'conversation.item.input_audio_transcription.completed') {
            event.sender.send('asr-result', { type: 'completed', text: msg.transcript || '' });
          } else if (msg.type === 'conversation.item.input_audio_transcription.text') {
            event.sender.send('asr-result', { type: 'text', text: msg.text || '', item_id: msg.item_id });
          }
        } catch (e) {
          console.error('WebSocket parse error', e);
        }
      });

      asrWs.on('error', (err) => {
        console.error('ASR WebSocket error:', err);
        reject(err);
      });

      asrWs.on('close', () => {
        asrWs = null;
      });
    } catch (err) {
      reject(err);
    }
  });
});

ipcMain.handle('send-audio-chunk', async (_, buffer: ArrayBuffer) => {
  if (asrWs && asrWs.readyState === WebSocket.OPEN) {
    const encoded = Buffer.from(buffer).toString('base64');
    const appendEvent = {
      event_id: `event_${Date.now()}`,
      type: 'input_audio_buffer.append',
      audio: encoded
    };
    asrWs.send(JSON.stringify(appendEvent));
  }
});

ipcMain.handle('stop-asr', async () => {
  if (asrWs && asrWs.readyState === WebSocket.OPEN) {
    const finishEvent = {
      event_id: `event_${Date.now()}`,
      type: 'session.finish'
    };
    asrWs.send(JSON.stringify(finishEvent));
    
    // We can leave connection open to receive the final finished event,
    // or we can close it after a short delay. For now, server closes it upon session.finished.
  }
});

ipcMain.handle('generate-summary', async (_, { transcripts, baseUrl, apiKey, model }) => {
  const text = transcripts.join('\n')
  
  if (!text.trim()) {
    return '无内容可总结。'
  }

  const endpoint = baseUrl.endsWith('/') ? `${baseUrl}chat/completions` : `${baseUrl}/chat/completions`

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: model,
      messages: [
        {
          role: 'system',
          content: '你是一个专业的会议助理。请根据提供的会议/录音转写文本，生成一份结构清晰的会议纪要，包括：\n1. 核心主题\n2. 主要讨论点\n3. 待办事项 (To-Do)'
        },
        {
          role: 'user',
          content: `这是转写文本：\n\n${text}`
        }
      ]
    })
  })

  if (!response.ok) {
    const errorText = await response.text()
    throw new Error(`LLM API Error: ${response.status} ${errorText}`)
  }

  const data = await response.json()
  return data.choices[0]?.message?.content || '生成摘要失败'
})

function createWindow(): void {
  // Create the browser window.
  const mainWindow = new BrowserWindow({
    width: 900,
    height: 670,
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  mainWindow.webContents.on('console-message', (event, level, message, line, sourceId) => {
    console.log('RENDERER CONSOLE:', message, 'at', sourceId, 'line', line);
  });

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

app.whenReady().then(() => {
  electronApp.setAppUserModelId('com.electron')
  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  createWindow()

  ipcMain.handle('get-desktop-sources', async () => {
    return await desktopCapturer.getSources({ types: ['window', 'screen'] })
  })

  app.on('activate', function () {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})