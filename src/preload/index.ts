import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'

const api = {
  getDesktopSources: () => ipcRenderer.invoke('get-desktop-sources'),
  storeGet: (key: string) => ipcRenderer.invoke('store-get', key),
  storeSet: (key: string, value: any) => ipcRenderer.invoke('store-set', key, value),
  storeDelete: (key: string) => ipcRenderer.invoke('store-delete', key),
  startAsr: (config: { baseUrl: string, apiKey: string, model: string }) => ipcRenderer.invoke('start-asr', config),
  sendAudioChunk: (buffer: ArrayBuffer) => ipcRenderer.invoke('send-audio-chunk', buffer),
  stopAsr: () => ipcRenderer.invoke('stop-asr'),
  onAsrResult: (callback: (event: any, result: any) => void) => {
    ipcRenderer.on('asr-result', callback);
    return () => {
      ipcRenderer.removeListener('asr-result', callback);
    }
  },
  generateSummary: (data: { transcripts: string[], baseUrl: string, apiKey: string, model: string }) => ipcRenderer.invoke('generate-summary', data)
}

if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore (define in dts)
  window.electron = electronAPI
  // @ts-ignore
  window.api = api
}