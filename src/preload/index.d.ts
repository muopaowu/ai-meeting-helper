import { ElectronAPI } from '@electron-toolkit/preload'

declare global {
  interface Window {
    electron: ElectronAPI
    api: {
      getDesktopSources: () => Promise<Electron.DesktopCapturerSource[]>
      storeGet: (key: string) => Promise<any>
      storeSet: (key: string, value: any) => Promise<void>
      storeDelete: (key: string) => Promise<void>
      startAsr: (config: { baseUrl: string, apiKey: string, model: string }) => Promise<void>
      sendAudioChunk: (buffer: ArrayBuffer) => Promise<void>
      stopAsr: () => Promise<void>
      onAsrResult: (callback: (event: any, result: any) => void) => () => void
      generateSummary: (data: { transcripts: string[], baseUrl: string, apiKey: string, model: string }) => Promise<string>
    }
  }
}