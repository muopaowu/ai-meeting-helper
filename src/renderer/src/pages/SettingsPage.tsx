import React, { useState, useEffect } from 'react'
import { Settings2, Mic2, BrainCircuit, Save } from 'lucide-react'

export default function SettingsPage() {
  const [sttBaseUrl, setSttBaseUrl] = useState('')
  const [sttApiKey, setSttApiKey] = useState('')
  const [sttModel, setSttModel] = useState('')

  const [llmBaseUrl, setLlmBaseUrl] = useState('')
  const [llmApiKey, setLlmApiKey] = useState('')
  const [llmModel, setLlmModel] = useState('')

  const [saved, setSaved] = useState(false)

  useEffect(() => {
    window.api.storeGet('sttBaseUrl').then(v => setSttBaseUrl(v || 'https://dashscope.aliyuncs.com/compatible-mode/v1'))
    window.api.storeGet('sttApiKey').then(v => setSttApiKey(v || ''))
    window.api.storeGet('sttModel').then(v => setSttModel(v || 'qwen3-asr-flash-realtime-2026-02-10'))

    window.api.storeGet('llmBaseUrl').then(v => setLlmBaseUrl(v || 'https://dashscope.aliyuncs.com/compatible-mode/v1'))
    window.api.storeGet('llmApiKey').then(v => setLlmApiKey(v || ''))
    window.api.storeGet('llmModel').then(v => setLlmModel(v || 'qwen-max'))
  }, [])

  const saveSettings = async () => {
    await window.api.storeSet('sttBaseUrl', sttBaseUrl)
    await window.api.storeSet('sttApiKey', sttApiKey)
    await window.api.storeSet('sttModel', sttModel)
    
    await window.api.storeSet('llmBaseUrl', llmBaseUrl)
    await window.api.storeSet('llmApiKey', llmApiKey)
    await window.api.storeSet('llmModel', llmModel)

    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const InputField = ({ label, type = "text", value, onChange, placeholder, hint }: any) => (
    <div>
      <label className="block text-sm font-medium text-slate-700 mb-1.5">{label}</label>
      <input 
        type={type} 
        className="w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all font-mono text-sm" 
        value={value} 
        onChange={onChange} 
        placeholder={placeholder}
      />
      {hint && <p className="mt-1.5 text-xs text-slate-400">{hint}</p>}
    </div>
  )

  return (
    <div className="max-w-3xl pb-10">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
          <Settings2 className="w-6 h-6 text-slate-500" />
          系统设置
        </h2>
        <p className="text-sm text-slate-500 mt-1">配置服务接口及 API 密钥，修改将在下一次录制生效</p>
      </div>
      
      <div className="space-y-6">
        {/* STT Settings */}
        <section className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200/60">
          <h3 className="text-lg font-bold mb-6 text-slate-800 flex items-center gap-2 border-b border-slate-100 pb-4">
            <Mic2 className="w-5 h-5 text-blue-500" />
            语音转文字 (STT) 识别配置
          </h3>
          <div className="space-y-5">
            <InputField 
              label="Base URL (用于 WebSocket 连接)" 
              value={sttBaseUrl} 
              onChange={e => setSttBaseUrl(e.target.value)} 
              placeholder="https://dashscope.aliyuncs.com/compatible-mode/v1"
            />
            <InputField 
              label="API Key" 
              type="password"
              value={sttApiKey} 
              onChange={e => setSttApiKey(e.target.value)} 
              placeholder="sk-..."
            />
            <InputField 
              label="模型名称" 
              value={sttModel} 
              onChange={e => setSttModel(e.target.value)} 
              placeholder="例如: qwen3-asr-flash-realtime-2026-02-10"
              hint="请填入阿里云百炼实时语音识别模型，如 qwen3-asr-flash-realtime"
            />
          </div>
        </section>

        {/* LLM Settings */}
        <section className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200/60">
          <h3 className="text-lg font-bold mb-6 text-slate-800 flex items-center gap-2 border-b border-slate-100 pb-4">
            <BrainCircuit className="w-5 h-5 text-emerald-500" />
            大语言模型 (LLM) 纪要配置
          </h3>
          <div className="space-y-5">
            <InputField 
              label="Base URL" 
              value={llmBaseUrl} 
              onChange={e => setLlmBaseUrl(e.target.value)} 
              placeholder="https://dashscope.aliyuncs.com/compatible-mode/v1"
            />
            <InputField 
              label="API Key" 
              type="password"
              value={llmApiKey} 
              onChange={e => setLlmApiKey(e.target.value)} 
              placeholder="sk-..."
            />
            <InputField 
              label="模型名称" 
              value={llmModel} 
              onChange={e => setLlmModel(e.target.value)} 
              placeholder="例如: qwen-max"
              hint="兼容 OpenAI 接口的模型，如 qwen-plus, qwen-max, gpt-4o 等"
            />
          </div>
        </section>

        <div className="flex justify-end pt-4 sticky bottom-4">
          <button 
            className={`flex items-center gap-2 px-8 py-3 rounded-xl font-medium transition-all shadow-md ${
              saved 
                ? 'bg-emerald-500 text-white shadow-emerald-500/20' 
                : 'bg-blue-600 text-white hover:bg-blue-700 shadow-blue-500/20'
            }`}
            onClick={saveSettings}
          >
            <Save className="w-4 h-4" />
            {saved ? '已保存！' : '保存设置'}
          </button>
        </div>
      </div>
    </div>
  )
}