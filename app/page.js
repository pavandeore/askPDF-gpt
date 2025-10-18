'use client'

import { useState } from 'react'
import { FileText, Upload, Send, Loader2, CheckCircle2, X } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { toast } from 'sonner'

export default function Home() {
  const [file, setFile] = useState(null)
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState(0)

  const handleFileChange = (e) => {
    const selectedFile = e.target.files?.[0]
    if (!selectedFile) return

    if (selectedFile.type !== 'application/pdf') {
      toast.error('Please upload a PDF file only.')
      return
    }

    if (selectedFile.size > 5 * 1024 * 1024) {
      toast.error('File size must be less than 5MB.')
      return
    }

    setFile(selectedFile)
    toast.success(`Uploaded: ${selectedFile.name}`)
  }

  const removeFile = () => {
    setFile(null)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!file || !question.trim()) {
      toast.error('Please upload a PDF and enter a question.')
      return
    }

    setLoading(true)
    setAnswer('')
    setProgress(0)

    const interval = setInterval(() => setProgress((old) => (old < 90 ? old + 10 : old)), 300)

    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('question', question)

      const response = await fetch('/api/chat', { method: 'POST', body: formData })
      const data = await response.json()
      clearInterval(interval)
      setProgress(100)

      if (!response.ok) throw new Error(data.error || 'Failed to process request')
      setAnswer(data.answer)
      toast.success('Got an answer from your PDF!')
    } catch (err) {
      toast.error(err.message || 'Something went wrong.')
    } finally {
      setLoading(false)
      setTimeout(() => setProgress(0), 1000)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 flex items-center justify-center py-8 px-4">
      <div className="w-full max-w-2xl space-y-6">
        {/* Header */}
        <div className="text-center space-y-4">
          <div className="flex justify-center">
            <div className="relative">
              <div className="absolute -inset-4 bg-blue-100 rounded-full blur-sm opacity-60"></div>
              <FileText className="relative w-16 h-16 text-blue-600" />
            </div>
          </div>
          <div className="space-y-2">
            <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
              AskPDF
            </h1>
            <p className="text-gray-600 text-lg">Upload a PDF and ask questions about its content</p>
          </div>
        </div>

        {/* Main Card */}
        <Card className="shadow-xl border-0 bg-white/80 backdrop-blur-sm">
          <CardContent className="space-y-6">
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* File Upload */}
              <div className="space-y-3">
                <label className="block text-sm font-medium text-gray-700">Upload PDF</label>
                {!file ? (
                  <div
                    onDragOver={(e) => e.preventDefault()}
                    onDragEnter={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault()
                      const droppedFile = e.dataTransfer.files?.[0]
                      if (!droppedFile) return

                      if (droppedFile.type !== 'application/pdf') {
                        toast.error('Please upload a PDF file only.')
                        return
                      }

                      if (droppedFile.size > 5 * 1024 * 1024) {
                        toast.error('File size must be less than 5MB.')
                        return
                      }

                      setFile(droppedFile)
                      toast.success(`Uploaded: ${droppedFile.name}`)
                    }}
                    onClick={() => document.getElementById('fileInput')?.click()}
                    className="flex flex-col items-center justify-center border-2 border-dashed border-gray-300 rounded-xl p-6 cursor-pointer hover:border-blue-400 transition-all duration-200 bg-white/50 hover:bg-blue-50/50"
                  >
                    <Upload className="w-8 h-8 text-blue-500 mb-2" />
                    <span className="text-gray-600 font-medium">Click or drag & drop PDF here</span>
                    <span className="text-sm text-gray-500 mt-1">Max 5MB</span>
                    <input
                      type="file"
                      accept=".pdf"
                      id="fileInput"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </div>

                ) : (
                  <div className="flex items-center justify-between p-4 bg-green-50 border border-green-200 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <FileText className="w-5 h-5 text-green-600" />
                      <span className="font-medium text-green-800">{file.name}</span>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={removeFile}
                      className="h-8 w-8 p-0 hover:bg-red-50"
                    >
                      <X className="w-4 h-4 text-red-500" />
                    </Button>
                  </div>
                )}
              </div>

              {/* Question Input */}
              <div className="space-y-3">
                <label className="block text-sm font-medium text-gray-700">Your Question</label>
                <Input
                  placeholder="What would you like to know about this PDF?"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  className="h-12 text-base border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                  disabled={loading}
                />
              </div>

              {/* Progress Bar */}
              {loading && (
                <div className="space-y-2">
                  <div className="flex justify-between text-sm text-gray-600">
                    <span>Processing your question...</span>
                    <span>{progress}%</span>
                  </div>
                  <Progress value={progress} className="h-2 rounded-full bg-gray-200" />
                </div>
              )}

              {/* Submit Button */}
              <Button
                type="submit"
                disabled={loading || !file || !question.trim()}
                className="w-full h-12 text-base font-medium bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 transition-all duration-200 shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    Processing...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4 mr-2" />
                    Ask Question
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Answer Card */}
        {answer && (
          <Card className="shadow-xl border-0 bg-gradient-to-br from-green-50 to-emerald-50 backdrop-blur-sm animate-in fade-in duration-500">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-green-800">
                <CheckCircle2 className="w-5 h-5" />
                Answer from your PDF
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="prose prose-green max-w-none">
                <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">{answer}</p>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}