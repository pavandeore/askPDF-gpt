'use client'

import { useState, useEffect } from 'react'
import { FileText, Upload, Send, Loader2, CheckCircle2, AlertTriangle } from 'lucide-react'

export default function Home() {
  const [file, setFile] = useState(null)
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [status, setStatus] = useState(null)

  const handleFileChange = (e) => {
    const selectedFile = e.target.files?.[0]
    if (!selectedFile) return

    if (selectedFile.type !== 'application/pdf') {
      setStatus({ type: 'error', message: 'Please upload a PDF file only.' })
      return
    }

    if (selectedFile.size > 5 * 1024 * 1024) {
      setStatus({ type: 'error', message: 'File size must be less than 5MB.' })
      return
    }

    setFile(selectedFile)
    setStatus({ type: 'success', message: `Uploaded: ${selectedFile.name}` })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!file || !question.trim()) {
      setStatus({ type: 'error', message: 'Please upload a PDF and enter a question.' })
      return
    }

    setLoading(true)
    setAnswer('')
    setStatus({ type: 'info', message: 'Processing your question...' })
    setProgress(0)

    // Simulated progress (just visual)
    const interval = setInterval(() => {
      setProgress((old) => (old < 90 ? old + 10 : old))
    }, 300)

    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('question', question)

      const response = await fetch('/api/chat', {
        method: 'POST',
        body: formData,
      })

      const data = await response.json()
      clearInterval(interval)
      setProgress(100)

      if (!response.ok) {
        throw new Error(data.error || 'Failed to process request')
      }

      setAnswer(data.answer)
      setStatus({ type: 'success', message: 'Got an answer from your PDF!' })
    } catch (err) {
      setStatus({ type: 'error', message: err.message || 'Something went wrong.' })
    } finally {
      setLoading(false)
      setTimeout(() => setProgress(0), 1000)
    }
  }

  // Auto-hide success/info messages
  useEffect(() => {
    if (status?.type !== 'error') {
      const timer = setTimeout(() => setStatus(null), 4000)
      return () => clearTimeout(timer)
    }
  }, [status])

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50 py-10 px-4">
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <div className="text-center mb-10">
          <h1 className="text-4xl font-bold text-gray-900 flex justify-center items-center gap-2">
            <FileText className="text-blue-600 w-8 h-8" />
            PDF Q&A Assistant
          </h1>
          <p className="text-gray-600 mt-2">
            Upload a PDF and ask any question about its contents
          </p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl shadow-lg p-6 space-y-6 border border-gray-100">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* File Upload */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Upload PDF (max 5MB)
              </label>
              <div className="flex items-center gap-3 border border-gray-300 rounded-lg p-3 hover:bg-gray-50 transition">
                <Upload className="text-blue-600 w-5 h-5" />
                <input
                  type="file"
                  accept=".pdf"
                  onChange={handleFileChange}
                  className="text-sm text-gray-600 cursor-pointer"
                />
              </div>
              {file && (
                <p className="mt-2 text-sm text-green-600 flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4" /> {file.name}
                </p>
              )}
            </div>

            {/* Question Input */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Your Question
              </label>
              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="e.g. Summarize the key findings..."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
              />
            </div>

            {/* Progress Bar */}
            {loading && (
              <div>
                <div className="w-full bg-gray-200 rounded-full h-2.5 overflow-hidden">
                  <div
                    className="bg-blue-600 h-2.5 transition-all duration-300"
                    style={{ width: `${progress}%` }}
                  ></div>
                </div>
                <p className="text-sm text-gray-500 mt-2 flex items-center gap-1">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Processing your PDF...
                </p>
              </div>
            )}

            {/* Button */}
            <button
              type="submit"
              disabled={loading}
              className={`w-full flex justify-center items-center gap-2 py-2.5 px-4 rounded-lg text-white font-medium shadow-md transition ${
                loading
                  ? 'bg-blue-400 cursor-not-allowed'
                  : 'bg-blue-600 hover:bg-blue-700'
              }`}
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Processing...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" /> Ask Question
                </>
              )}
            </button>
          </form>

          {/* Status Message */}
          {status && (
            <div
              className={`flex items-center gap-2 mt-4 text-sm font-medium px-3 py-2 rounded-lg ${
                status.type === 'success'
                  ? 'bg-green-50 text-green-700 border border-green-200'
                  : status.type === 'error'
                  ? 'bg-red-50 text-red-700 border border-red-200'
                  : 'bg-blue-50 text-blue-700 border border-blue-200'
              }`}
            >
              {status.type === 'error' ? (
                <AlertTriangle className="w-4 h-4" />
              ) : status.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4" />
              ) : (
                <Loader2 className="w-4 h-4 animate-spin" />
              )}
              {status.message}
            </div>
          )}
        </div>

        {/* Answer */}
        {answer && (
          <div className="mt-8 bg-white rounded-2xl shadow-md p-6 border border-gray-100">
            <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2 mb-3">
              <CheckCircle2 className="text-green-600 w-5 h-5" />
              Answer
            </h3>
            <p className="text-gray-700 whitespace-pre-wrap leading-relaxed">
              {answer}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
