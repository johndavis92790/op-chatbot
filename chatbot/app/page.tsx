'use client'

import { useState, useRef, useEffect } from 'react'
import { Send, Bot, User, Loader2, Sparkles, BarChart3, Cookie, Tag, AlertTriangle, Play, CheckCircle, Activity, FileText, Search, Key, Eye, EyeOff, Settings } from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
}

interface PromptCategory {
  title: string
  icon: any
  color: string
  bgColor: string
  prompts: string[]
}

const PROMPT_CATEGORIES: PromptCategory[] = [
  {
    title: "Daily Health Checks",
    icon: Search,
    color: "text-blue-600",
    bgColor: "bg-blue-50 hover:bg-blue-100",
    prompts: [
      "Show me the status of my recent audits",
      "Did any audits fail in the last 24 hours?",
      "What's my current audit score for the main website?",
      "Which audits are currently running?",
      "Show me audits with scores below 80%",
      "Compare this week's audit results to last week",
    ],
  },
  {
    title: "Tag Inventory & Discovery",
    icon: Tag,
    color: "text-green-600",
    bgColor: "bg-green-50 hover:bg-green-100",
    prompts: [
      "What tags are deployed on my sites?",
      "Show me all Google Analytics tags across my sites",
      "Which pages have Facebook Pixel installed?",
      "Find pages missing Google Tag Manager",
      "Show me duplicate tags on my site",
      "What marketing tags are firing on checkout pages?",
    ],
  },
  {
    title: "Cookie Compliance (GDPR/CCPA)",
    icon: Cookie,
    color: "text-orange-600",
    bgColor: "bg-orange-50 hover:bg-orange-100",
    prompts: [
      "Give me a cookie compliance report",
      "What third-party cookies are being set on my site?",
      "Show me cookies that don't have the Secure flag",
      "Which cookies have expiration longer than 1 year?",
      "List all cookies set before user consent",
      "Show me cookies without SameSite attribute",
    ],
  },
  {
    title: "Accessibility Monitoring (WCAG)",
    icon: Sparkles,
    color: "text-pink-600",
    bgColor: "bg-pink-50 hover:bg-pink-100",
    prompts: [
      "Show me critical accessibility issues",
      "What accessibility problems are on the homepage?",
      "How many WCAG violations do we have?",
      "Which pages have the most accessibility issues?",
      "Show me WCAG 2.1 AA violations",
      "List images missing alt text",
    ],
  },
  {
    title: "Rule Validation",
    icon: CheckCircle,
    color: "text-red-600",
    bgColor: "bg-red-50 hover:bg-red-100",
    prompts: [
      "Are there any failing rules I should know about?",
      "Show me pages where Google Analytics is missing required parameters",
      "Which pages failed the ecommerce tracking validation?",
      "What percentage of pages pass all validation rules?",
      "Show me the most commonly failing rules",
      "List pages with data layer errors",
    ],
  },
  {
    title: "Web Journey Monitoring",
    icon: Play,
    color: "text-purple-600",
    bgColor: "bg-purple-50 hover:bg-purple-100",
    prompts: [
      "What's the status of my web journeys?",
      "Did the checkout journey pass its last run?",
      "Show me journey failures from this week",
      "Which journey actions are failing most often?",
      "Show me journeys that haven't run in 7 days",
      "List journeys with the longest run times",
    ],
  },
  {
    title: "Executive Reporting",
    icon: FileText,
    color: "text-slate-600",
    bgColor: "bg-slate-50 hover:bg-slate-100",
    prompts: [
      "Give me a summary of our analytics health",
      "How many pages did we audit this month?",
      "What's our account usage?",
      "Show me trends in audit scores over time",
      "Which domains have the most issues?",
      "Generate a weekly analytics health report",
    ],
  },
]

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [openaiKey, setOpenaiKey] = useState('')
  const [observepointKey, setObservepointKey] = useState('')
  const [showOpenaiKey, setShowOpenaiKey] = useState(false)
  const [showObservepointKey, setShowObservepointKey] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  const hasApiKeys = openaiKey.trim() !== '' && observepointKey.trim() !== ''

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim() || isLoading || !hasApiKeys) return

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input.trim(),
      timestamp: new Date(),
    }

    setMessages(prev => [...prev, userMessage])
    setInput('')
    setIsLoading(true)

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || '/api/chat'
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [...messages, userMessage].map(m => ({
            role: m.role,
            content: m.content,
          })),
          openaiKey,
          observepointKey,
        }),
      })

      const data = await response.json()
      
      if (!response.ok) {
        throw new Error(data.error || 'Failed to get response')
      }
      
      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: data.content,
        timestamp: new Date(),
      }

      setMessages(prev => [...prev, assistantMessage])
    } catch (error) {
      console.error('Error:', error)
      const errorText = error instanceof Error ? error.message : 'Unknown error occurred'
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: `**Error:** ${errorText}`,
        timestamp: new Date(),
      }
      setMessages(prev => [...prev, errorMessage])
    } finally {
      setIsLoading(false)
    }
  }

  const handleSuggestedPrompt = (prompt: string) => {
    setInput(prompt)
    inputRef.current?.focus()
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit(e)
    }
  }

  return (
    <div className="flex flex-col h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 px-6 py-4 shadow-sm">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMessages([])}
              className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center shadow-lg hover:from-blue-600 hover:to-blue-700 transition-all hover:scale-105 cursor-pointer"
              title="Start new chat"
            >
              <Bot className="w-6 h-6 text-white" />
            </button>
            <div>
              <h1 className="text-xl font-bold text-slate-800">ObservePoint Analytics Assistant</h1>
              <p className="text-sm text-slate-500">Ask questions about your analytics data in natural language</p>
            </div>
          </div>
          <button
            onClick={() => setShowSettings(!showSettings)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all ${
              hasApiKeys 
                ? 'bg-green-50 text-green-700 hover:bg-green-100' 
                : 'bg-amber-50 text-amber-700 hover:bg-amber-100'
            }`}
          >
            <Key className="w-4 h-4" />
            <span className="text-sm font-medium">{hasApiKeys ? 'API Keys Set' : 'Set API Keys'}</span>
          </button>
        </div>
      </header>

      {/* API Key Settings Panel */}
      {showSettings && (
        <div className="bg-slate-50 border-b border-slate-200 px-6 py-4">
          <div className="max-w-2xl mx-auto space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-slate-800 flex items-center gap-2">
                <Settings className="w-5 h-5" />
                API Configuration
              </h3>
              <p className="text-xs text-slate-500">Keys are stored in memory only and never saved</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  OpenAI API Key
                </label>
                <div className="relative">
                  <input
                    type={showOpenaiKey ? 'text' : 'password'}
                    value={openaiKey}
                    onChange={(e) => setOpenaiKey(e.target.value)}
                    placeholder="sk-..."
                    className="w-full px-3 py-2 pr-10 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowOpenaiKey(!showOpenaiKey)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showOpenaiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Get from <a href="https://platform.openai.com/api-keys" target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline">platform.openai.com</a>
                </p>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  ObservePoint API Key
                </label>
                <div className="relative">
                  <input
                    type={showObservepointKey ? 'text' : 'password'}
                    value={observepointKey}
                    onChange={(e) => setObservepointKey(e.target.value)}
                    placeholder="Your ObservePoint API key"
                    className="w-full px-3 py-2 pr-10 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowObservepointKey(!showObservepointKey)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showObservepointKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Get from <a href="https://app.observepoint.com/my-profile" target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline">app.observepoint.com/my-profile</a>
                </p>
              </div>
            </div>

            {hasApiKeys && (
              <div className="flex items-center gap-2 text-green-600 text-sm">
                <CheckCircle className="w-4 h-4" />
                <span>Both API keys are set. You're ready to start chatting!</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Messages Area */}
      <main className="flex-1 overflow-y-auto px-4 py-6">
        <div className={`mx-auto space-y-6 ${messages.length === 0 ? 'max-w-6xl' : 'max-w-4xl'}`}>
          {messages.length === 0 ? (
            <div className="py-8">
              <div className="text-center mb-8">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center mx-auto mb-4 shadow-xl">
                  <Sparkles className="w-8 h-8 text-white" />
                </div>
                <h2 className="text-2xl font-bold text-slate-800 mb-2">Welcome to ObservePoint Assistant</h2>
                <p className="text-slate-500 max-w-lg mx-auto">
                  I can help you explore your analytics data using natural language. Choose a category below or type your own question.
                </p>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-w-5xl mx-auto">
                {PROMPT_CATEGORIES.map((category, catIndex) => (
                  <div key={catIndex} className={`rounded-xl border border-slate-200 overflow-hidden bg-white shadow-sm`}>
                    <div className={`px-4 py-3 ${category.bgColor} border-b border-slate-200`}>
                      <div className="flex items-center gap-2">
                        <category.icon className={`w-5 h-5 ${category.color}`} />
                        <h3 className={`font-semibold text-sm ${category.color}`}>{category.title}</h3>
                      </div>
                    </div>
                    <div className="p-2">
                      {category.prompts.map((prompt, promptIndex) => (
                        <button
                          key={promptIndex}
                          onClick={() => handleSuggestedPrompt(prompt)}
                          className="w-full text-left px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 rounded-lg transition-colors hover:text-slate-900"
                        >
                          {prompt}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            messages.map((message) => (
              <div
                key={message.id}
                className={`flex gap-4 message-animate ${
                  message.role === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                {message.role === 'assistant' && (
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center flex-shrink-0 shadow-md">
                    <Bot className="w-5 h-5 text-white" />
                  </div>
                )}
                <div
                  className={`rounded-2xl px-5 py-3 shadow-sm ${
                    message.role === 'user'
                      ? 'max-w-[80%] bg-gradient-to-br from-blue-500 to-blue-600 text-white'
                      : 'max-w-[95%] bg-white border border-slate-200 overflow-x-auto'
                  }`}
                >
                  {message.role === 'assistant' ? (
                    <div className="prose prose-sm max-w-none prose-slate prose-table:w-full prose-th:bg-slate-100 prose-th:px-3 prose-th:py-2 prose-td:px-3 prose-td:py-2 prose-table:border-collapse prose-th:border prose-th:border-slate-300 prose-td:border prose-td:border-slate-200 prose-th:text-left prose-th:font-semibold prose-th:text-slate-700 prose-td:text-slate-600">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>{message.content}</ReactMarkdown>
                    </div>
                  ) : (
                    <p className="whitespace-pre-wrap">{message.content}</p>
                  )}
                  <p className={`text-xs mt-2 ${
                    message.role === 'user' ? 'text-blue-100' : 'text-slate-400'
                  }`}>
                    {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
                {message.role === 'user' && (
                  <div className="w-8 h-8 rounded-lg bg-slate-200 flex items-center justify-center flex-shrink-0">
                    <User className="w-5 h-5 text-slate-600" />
                  </div>
                )}
              </div>
            ))
          )}
          
          {isLoading && (
            <div className="flex gap-4 justify-start message-animate">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center flex-shrink-0 shadow-md">
                <Bot className="w-5 h-5 text-white" />
              </div>
              <div className="bg-white border border-slate-200 rounded-2xl px-5 py-4 shadow-sm">
                <div className="flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-blue-500" />
                  <span className="text-sm text-slate-500">Analyzing your data...</span>
                </div>
              </div>
            </div>
          )}
          
          <div ref={messagesEndRef} />
        </div>
      </main>

      {/* Input Area */}
      <footer className="bg-white border-t border-slate-200 px-4 py-4">
        <form onSubmit={handleSubmit} className="max-w-4xl mx-auto">
          <div className="flex gap-3 items-end">
            <div className="flex-1 relative">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask about your analytics data..."
                rows={1}
                className="w-full resize-none rounded-xl border border-slate-300 px-4 py-3 pr-12 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent shadow-sm"
                style={{ minHeight: '48px', maxHeight: '120px' }}
              />
            </div>
            <button
              type="submit"
              disabled={!input.trim() || isLoading}
              className="h-12 w-12 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 text-white flex items-center justify-center hover:from-blue-600 hover:to-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-md hover:shadow-lg"
            >
              {isLoading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Send className="w-5 h-5" />
              )}
            </button>
          </div>
          <p className="text-xs text-slate-400 mt-2 text-center">
            Press Enter to send, Shift+Enter for new line
          </p>
        </form>
      </footer>
    </div>
  )
}
