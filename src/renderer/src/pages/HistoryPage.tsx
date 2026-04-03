import React, { useState, useEffect } from 'react'
import ReactMarkdown from 'react-markdown'
import { Calendar, Trash2, FileText, Bot } from 'lucide-react'

interface HistoryItem {
  id: string
  date: string
  transcripts: string[]
  summary: string
}

export default function HistoryPage() {
  const [history, setHistory] = useState<HistoryItem[]>([])
  const [selectedItem, setSelectedItem] = useState<HistoryItem | null>(null)

  useEffect(() => {
    loadHistory()
  }, [])

  const loadHistory = async () => {
    const data = await window.api.storeGet('meetingHistory')
    if (data) {
      setHistory(data)
    }
  }

  const deleteItem = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation()
    if (confirm('确定要删除这条记录吗？')) {
      const newHistory = history.filter(item => item.id !== id)
      await window.api.storeSet('meetingHistory', newHistory)
      setHistory(newHistory)
      if (selectedItem?.id === id) {
        setSelectedItem(null)
      }
    }
  }

  const formatDate = (isoString: string) => {
    const date = new Date(isoString)
    return {
      day: date.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' }),
      time: date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
    }
  }

  return (
    <div className="flex h-full gap-6">
      <div className="w-1/3 bg-white rounded-2xl shadow-sm border border-slate-200/60 flex flex-col min-h-0">
        <div className="p-5 border-b border-slate-100">
          <h2 className="text-xl font-bold text-slate-800">历史记录</h2>
        </div>
        <div className="flex-1 overflow-auto p-3 space-y-2">
          {history.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-400">
              <Calendar className="w-10 h-10 mb-2 opacity-50" />
              <p className="text-sm">暂无历史记录</p>
            </div>
          ) : (
            history.map(item => {
              const { day, time } = formatDate(item.date)
              const isSelected = selectedItem?.id === item.id
              return (
                <div 
                  key={item.id}
                  onClick={() => setSelectedItem(item)}
                  className={`p-4 rounded-xl cursor-pointer transition-all duration-200 border ${
                    isSelected 
                      ? 'border-blue-200 bg-blue-50/50 shadow-sm' 
                      : 'border-transparent hover:bg-slate-50 hover:border-slate-200'
                  }`}
                >
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${isSelected ? 'bg-blue-500' : 'bg-slate-300'}`}></div>
                      <span className="font-medium text-slate-700 text-sm">{day} {time}</span>
                    </div>
                    <button 
                      onClick={(e) => deleteItem(item.id, e)}
                      className="text-slate-400 hover:text-red-500 transition-colors p-1 rounded-md hover:bg-red-50"
                      title="删除记录"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-sm text-slate-500 line-clamp-2 leading-relaxed">
                    {item.summary.replace(/#/g, '').trim() || item.transcripts.join(' ')}
                  </p>
                </div>
              )
            })
          )}
        </div>
      </div>

      <div className="flex-1 bg-white rounded-2xl shadow-sm border border-slate-200/60 flex flex-col min-h-0">
        {selectedItem ? (
          <div className="p-8 overflow-auto h-full flex flex-col gap-8 relative">
            <div>
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center">
                  <Bot className="w-5 h-5 text-emerald-600" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-slate-800">智能纪要</h3>
                  <p className="text-sm text-slate-500">{new Date(selectedItem.date).toLocaleString('zh-CN')}</p>
                </div>
              </div>
              
              <div className="prose prose-slate prose-headings:text-slate-800 prose-a:text-blue-600 max-w-none bg-slate-50/50 p-6 rounded-2xl border border-slate-100">
                <ReactMarkdown>{selectedItem.summary}</ReactMarkdown>
              </div>
            </div>
            
            <div className="pt-6 border-t border-slate-100">
              <h3 className="text-lg font-bold mb-4 flex items-center gap-2 text-slate-700">
                <FileText className="w-5 h-5 text-blue-500" />
                完整转写记录
              </h3>
              <div className="bg-white p-5 rounded-2xl border border-slate-200/60 space-y-3 shadow-sm">
                {selectedItem.transcripts.map((text, i) => (
                  <p key={i} className="text-slate-600 leading-relaxed">{text}</p>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-slate-400">
            <FileText className="w-16 h-16 mb-4 text-slate-200" />
            <p>请在左侧选择一条记录查看详情</p>
          </div>
        )}
      </div>
    </div>
  )
}