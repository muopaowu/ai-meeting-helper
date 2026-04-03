import React, { useState, useEffect, useRef } from 'react'
import AudioRecorder from '../components/AudioRecorder'
import { generateSummary } from '../services/llm'
import ReactMarkdown from 'react-markdown'
import { useNavigate } from 'react-router-dom'
import { FileText, Sparkles, History } from 'lucide-react'

export default function RecordPage() {
  const [transcripts, setTranscripts] = useState<string[]>([])
  const [currentText, setCurrentText] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)
  const [summary, setSummary] = useState('')
  const navigate = useNavigate()

  const [settings, setSettings] = useState({
    sttBaseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    sttApiKey: '',
    sttModel: 'qwen3-asr-flash-realtime-2026-02-10',
    llmBaseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    llmApiKey: '',
    llmModel: 'qwen-max'
  })

  useEffect(() => {
    Promise.all([
      window.api.storeGet('sttBaseUrl'),
      window.api.storeGet('sttApiKey'),
      window.api.storeGet('sttModel'),
      window.api.storeGet('llmBaseUrl'),
      window.api.storeGet('llmApiKey'),
      window.api.storeGet('llmModel')
    ]).then(([sBaseUrl, sApiKey, sModel, lBaseUrl, lApiKey, lModel]) => {
      setSettings({
        sttBaseUrl: sBaseUrl || 'https://dashscope.aliyuncs.com/compatible-mode/v1',
        sttApiKey: sApiKey || '',
        sttModel: sModel || 'qwen3-asr-flash-realtime-2026-02-10',
        llmBaseUrl: lBaseUrl || 'https://dashscope.aliyuncs.com/compatible-mode/v1',
        llmApiKey: lApiKey || '',
        llmModel: lModel || 'qwen-max'
      })
    })

    const unsubscribe = window.api.onAsrResult((event, result) => {
      if (result.type === 'text') {
        setCurrentText(result.text)
      } else if (result.type === 'completed' || result.type === 'final') {
        if (result.text) {
          setTranscripts(prev => [...prev, result.text])
          setCurrentText('')
        }
      }
    })

    return () => {
      unsubscribe()
    }
  }, [])

  const handleStart = async () => {
    if (!settings.sttApiKey) {
      alert('未配置 STT API Key，请先前往设置页面配置。')
      return
    }
    setTranscripts([])
    setCurrentText('')
    setSummary('')
    try {
      await window.api.startAsr({
        baseUrl: settings.sttBaseUrl,
        apiKey: settings.sttApiKey,
        model: settings.sttModel
      })
    } catch (err) {
      console.error('Failed to start ASR:', err)
      alert('连接语音识别服务失败。')
    }
  }

  const handleStop = async () => {
    await window.api.stopAsr()
  }

  const handleGenerateSummary = async () => {
    if (!settings.llmApiKey) {
      alert('未配置 LLM API Key，请先前往设置页面配置。')
      return
    }

    setIsGenerating(true)
    const result = await generateSummary(transcripts, settings.llmBaseUrl, settings.llmApiKey, settings.llmModel)
    setSummary(result)
    setIsGenerating(false)

    // Save to history
    const historyItem = {
      id: Date.now().toString(),
      date: new Date().toISOString(),
      transcripts,
      summary: result
    }

    const existingHistory = await window.api.storeGet('meetingHistory') || []
    await window.api.storeSet('meetingHistory', [historyItem, ...existingHistory])
  }

  return (
    <div className="flex flex-col h-full gap-6">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">录制主控台</h2>
          <p className="text-sm text-slate-500 mt-1">捕捉系统声音，实时语音转写</p>
        </div>
        
        {transcripts.length > 0 && !isGenerating && !summary && (
          <button 
            onClick={handleGenerateSummary}
            className="flex items-center gap-2 bg-gradient-to-r from-emerald-500 to-teal-500 text-white px-5 py-2.5 rounded-xl hover:from-emerald-600 hover:to-teal-600 transition shadow-sm font-medium"
          >
            <Sparkles className="w-4 h-4" />
            结束并生成纪要
          </button>
        )}
        {isGenerating && (
          <div className="flex items-center gap-2 text-emerald-600 font-medium px-4 py-2 bg-emerald-50 rounded-xl border border-emerald-100">
            <Sparkles className="w-4 h-4 animate-pulse" />
            <span>正在生成智能纪要...</span>
          </div>
        )}
      </div>
      
      {!summary ? (
        <div className="flex flex-col xl:flex-row gap-6 h-full min-h-0">
          <div className="xl:w-1/3 bg-white p-6 rounded-2xl shadow-sm border border-slate-200/60 flex flex-col">
            <h3 className="text-lg font-semibold mb-6 flex items-center gap-2 text-slate-700">
              <span className="w-1.5 h-5 bg-blue-500 rounded-full"></span>
              音频采集源
            </h3>
            <AudioRecorder onStart={handleStart} onStop={handleStop} />
          </div>

          <div className="flex-1 bg-white p-6 rounded-2xl shadow-sm border border-slate-200/60 flex flex-col min-h-0">
            <h3 className="text-lg font-semibold mb-6 flex items-center gap-2 text-slate-700">
              <span className="w-1.5 h-5 bg-indigo-500 rounded-full"></span>
              实时转写内容
            </h3>
            <div className="flex-1 bg-slate-50/50 rounded-xl p-5 overflow-auto border border-slate-100">
              {transcripts.length === 0 && !currentText ? (
                <div className="h-full flex flex-col items-center justify-center text-slate-400">
                  <FileText className="w-12 h-12 mb-3 text-slate-300" />
                  <p>等待录制开始...</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {transcripts.map((text, i) => (
                    <p key={i} className="text-slate-700 leading-relaxed">{text}</p>
                  ))}
                  {currentText && (
                    <p className="text-blue-600 leading-relaxed flex items-center gap-2">
                      <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
                      </span>
                      {currentText}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 bg-white p-8 rounded-2xl shadow-sm border border-slate-200/60 flex flex-col min-h-0 overflow-auto relative">
          <div className="flex justify-between items-center mb-8 border-b border-slate-100 pb-4">
            <h3 className="text-xl font-bold flex items-center gap-2 text-slate-800">
              <Sparkles className="w-6 h-6 text-emerald-500" />
              AI 会议纪要
            </h3>
            <button 
              onClick={() => navigate('/history')}
              className="flex items-center gap-2 text-slate-500 hover:text-blue-600 transition font-medium bg-slate-50 hover:bg-blue-50 px-4 py-2 rounded-lg"
            >
              <History className="w-4 h-4" />
              查看历史记录
            </button>
          </div>
          <div className="prose prose-slate prose-headings:text-slate-800 prose-a:text-blue-600 max-w-none">
            <ReactMarkdown>{summary}</ReactMarkdown>
          </div>
        </div>
      )}
    </div>
  )
}