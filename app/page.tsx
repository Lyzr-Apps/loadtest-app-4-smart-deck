'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import {
  uploadAndTrainDocument,
  getDocuments,
  deleteDocuments,
  SUPPORTED_FILE_TYPES,
} from '@/lib/ragKnowledgeBase'
import type { RAGDocument } from '@/lib/ragKnowledgeBase'
import {
  FiSend,
  FiUpload,
  FiTrash2,
  FiSearch,
  FiFileText,
  FiCheck,
  FiX,
  FiAlertCircle,
  FiInfo,
  FiChevronDown,
  FiChevronUp,
  FiExternalLink,
  FiRefreshCw,
} from 'react-icons/fi'
import { AiOutlineLoading3Quarters } from 'react-icons/ai'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'

const AGENT_ID = '698aca1f1fde51ca18699f2e'
const RAG_ID = '698aca11de7de278e55d2e99'

// Theme colors - warm professional palette with deep blues, teals, warm accents
const THEME_VARS = {
  '--background': '210 30% 97%',
  '--foreground': '215 30% 12%',
  '--card': '0 0% 100%',
  '--card-foreground': '215 30% 12%',
  '--popover': '0 0% 100%',
  '--popover-foreground': '215 30% 12%',
  '--primary': '199 70% 38%',
  '--primary-foreground': '0 0% 100%',
  '--secondary': '210 20% 93%',
  '--secondary-foreground': '215 30% 18%',
  '--muted': '210 18% 93%',
  '--muted-foreground': '215 12% 46%',
  '--accent': '27 90% 55%',
  '--accent-foreground': '0 0% 100%',
  '--destructive': '0 72% 51%',
  '--destructive-foreground': '0 0% 100%',
  '--border': '210 18% 87%',
  '--input': '210 18% 90%',
  '--ring': '199 70% 38%',
  '--radius': '0.625rem',
} as React.CSSProperties

// Interfaces
interface AgentResponseData {
  topic?: string
  common_issue_pattern?: string
  resolution_steps?: string[]
  best_practices?: string[]
  relevant_examples?: string[]
  additional_notes?: string
}

interface AgentResult {
  summary?: string
  data?: AgentResponseData
}

interface ConversationEntry {
  id: string
  query: string
  result: AgentResult | null
  timestamp: string
  error?: string
}

// Sample data
const SAMPLE_CONVERSATIONS: ConversationEntry[] = [
  {
    id: 'sample-1',
    query: 'How should I handle a customer complaint about a delayed order shipment?',
    result: {
      summary: 'Guidance on handling customer complaints about delayed order shipments',
      data: {
        topic: 'Handling Delayed Order Shipment Complaints',
        common_issue_pattern: 'Customers often express frustration when their orders are delayed beyond the expected delivery time, leading to dissatisfaction and increased inquiry volume.',
        resolution_steps: [
          'Acknowledge the customer\'s complaint and apologize for the inconvenience caused by the delay.',
          'Provide clear information about the current status of the order and any reasons for the delay, including expected resolution time.',
          'Offer practical solutions such as expedited shipping, refund for shipping fees, or a replacement if available.',
          'Follow up with the customer after the issue is resolved to ensure satisfaction.',
        ],
        best_practices: [
          'Always keep customers informed about their order status proactively, especially if delays are anticipated.',
          'Offer a form of compensation or goodwill gesture, such as a discount or a future coupon, to maintain customer loyalty.',
          'Document the interaction thoroughly for future reference and pattern analysis.',
        ],
        relevant_examples: [
          'In a past ticket, a customer reported a delayed shipment. The agent promptly apologized, explained the shipping issues due to bad weather, and offered a 10% discount on their next order, which helped to ease the customer\'s frustration.',
        ],
        additional_notes: 'Be empathetic and patient; showing understanding can significantly improve customer satisfaction even in situations of inconvenience.',
      },
    },
    timestamp: '2024-01-15T10:30:00Z',
  },
  {
    id: 'sample-2',
    query: 'What are the best practices for handling escalations?',
    result: {
      summary: 'Best practices and procedures for handling customer escalations',
      data: {
        topic: 'Customer Escalation Handling',
        common_issue_pattern: 'Escalations typically occur when initial support fails to resolve the issue, the customer is highly frustrated, or the issue requires manager-level authority to resolve.',
        resolution_steps: [
          'Listen actively to the customer without interrupting to fully understand the situation.',
          'Validate the customer\'s frustration and acknowledge the issue was not resolved previously.',
          'Summarize the issue to confirm understanding and set clear expectations for resolution.',
          'Take ownership and provide a concrete timeline for resolution.',
          'Escalate internally with full context and notes from prior interactions.',
        ],
        best_practices: [
          'Never make the customer repeat their entire issue -- review prior ticket notes before engaging.',
          'Use warm transfers whenever possible so the customer does not feel abandoned.',
          'Set realistic expectations and always under-promise and over-deliver.',
          'Follow up within 24 hours even if the issue is not yet resolved to show active progress.',
        ],
        relevant_examples: [
          'A Tier 2 escalation where a billing discrepancy was resolved by offering a full refund and a complimentary month, combined with a personal apology call from the team lead.',
        ],
        additional_notes: 'Escalation handling quality is a key driver of customer retention. Measure and track escalation resolution times.',
      },
    },
    timestamp: '2024-01-15T11:15:00Z',
  },
  {
    id: 'sample-3',
    query: 'How to handle requests for refunds?',
    result: {
      summary: 'Guidelines for processing refund requests effectively',
      data: {
        topic: 'Refund Request Processing',
        common_issue_pattern: 'Customers request refunds due to product defects, service dissatisfaction, billing errors, or change of mind within the return window.',
        resolution_steps: [
          'Verify the customer\'s order details and confirm the refund eligibility based on company policy.',
          'Ask the customer for the reason for the refund to identify root causes.',
          'Process the refund through the appropriate system and provide a confirmation number.',
          'Inform the customer of the expected processing time for the refund to appear.',
        ],
        best_practices: [
          'Be transparent about refund policies and timelines from the start of the conversation.',
          'If a full refund is not possible, explore partial refunds, store credit, or exchanges as alternatives.',
          'Use refund requests as feedback to improve products and services.',
        ],
        relevant_examples: [
          'A customer requested a refund for a defective product. The agent verified the order, processed an immediate refund, and arranged a free replacement shipment, turning a negative experience into a positive one.',
        ],
        additional_notes: 'Refund processing speed directly impacts customer satisfaction scores. Aim for same-day processing when possible.',
      },
    },
    timestamp: '2024-01-15T11:45:00Z',
  },
]

const SUGGESTED_QUERIES = [
  'How to handle refund requests?',
  'Best practices for escalations',
  'Handling angry customers',
  'Shipping delay complaints',
  'Account access issues',
  'Product return procedures',
]

// Helper: generate a simple ID
function generateId(): string {
  return 'id-' + Array.from({ length: 8 }, () => Math.floor(Math.random() * 16).toString(16)).join('')
}

// Response Card Component
function ResponseCard({ entry, isLatest }: { entry: ConversationEntry; isLatest: boolean }) {
  const [expanded, setExpanded] = useState(isLatest)
  const data = entry.result?.data
  const resolutionSteps = Array.isArray(data?.resolution_steps) ? data.resolution_steps : []
  const bestPractices = Array.isArray(data?.best_practices) ? data.best_practices : []
  const relevantExamples = Array.isArray(data?.relevant_examples) ? data.relevant_examples : []

  return (
    <Card className={`transition-all duration-300 border-border/60 overflow-hidden ${isLatest ? 'shadow-lg ring-1 ring-primary/20' : 'shadow-sm'}`}>
      <CardHeader className="cursor-pointer pb-3" onClick={() => setExpanded(!expanded)}>
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <FiSearch className="h-4 w-4 text-primary flex-shrink-0" />
              <span className="text-xs text-muted-foreground">{entry.timestamp ? new Date(entry.timestamp).toLocaleString() : ''}</span>
              {isLatest && <Badge className="bg-primary text-primary-foreground text-xs px-1.5 py-0">Latest</Badge>}
            </div>
            <p className="text-sm font-medium text-foreground truncate">{entry.query}</p>
            {entry.result?.summary && (
              <p className="text-xs text-muted-foreground mt-1 line-clamp-1">{entry.result.summary}</p>
            )}
          </div>
          <Button variant="ghost" size="sm" className="h-7 w-7 p-0 flex-shrink-0">
            {expanded ? <FiChevronUp className="h-4 w-4" /> : <FiChevronDown className="h-4 w-4" />}
          </Button>
        </div>
      </CardHeader>

      {expanded && (
        <CardContent className="pt-0 space-y-5">
          {entry.error && (
            <div className="flex items-center gap-2 p-3 bg-destructive/10 rounded-lg border border-destructive/20">
              <FiAlertCircle className="h-4 w-4 text-destructive flex-shrink-0" />
              <span className="text-sm text-destructive">{entry.error}</span>
            </div>
          )}

          {data?.topic && (
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                <FiFileText className="h-4 w-4 text-primary" />
              </div>
              <h3 className="font-semibold text-foreground text-lg">{data.topic}</h3>
            </div>
          )}

          {data?.common_issue_pattern && (
            <div className="p-4 rounded-lg bg-secondary/60 border border-border/40">
              <div className="flex items-center gap-2 mb-2">
                <FiAlertCircle className="h-4 w-4 text-muted-foreground" />
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Common Issue Pattern</span>
              </div>
              <p className="text-sm text-foreground leading-relaxed">{data.common_issue_pattern}</p>
            </div>
          )}

          {resolutionSteps.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-3">
                <div className="h-6 w-6 rounded-md bg-primary/10 flex items-center justify-center">
                  <FiRefreshCw className="h-3.5 w-3.5 text-primary" />
                </div>
                <span className="text-sm font-semibold text-foreground">Resolution Steps</span>
              </div>
              <div className="space-y-2 ml-1">
                {resolutionSteps.map((step, idx) => (
                  <div key={idx} className="flex items-start gap-3 p-2.5 rounded-lg hover:bg-secondary/40 transition-colors">
                    <span className="flex-shrink-0 h-6 w-6 rounded-full bg-primary text-primary-foreground text-xs font-bold flex items-center justify-center mt-0.5">{idx + 1}</span>
                    <p className="text-sm text-foreground leading-relaxed">{step}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {bestPractices.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-3">
                <div className="h-6 w-6 rounded-md bg-emerald-500/10 flex items-center justify-center">
                  <FiCheck className="h-3.5 w-3.5 text-emerald-600" />
                </div>
                <span className="text-sm font-semibold text-foreground">Best Practices</span>
              </div>
              <div className="space-y-2 ml-1">
                {bestPractices.map((practice, idx) => (
                  <div key={idx} className="flex items-start gap-3 p-2.5 rounded-lg hover:bg-secondary/40 transition-colors">
                    <FiCheck className="h-4 w-4 text-emerald-500 flex-shrink-0 mt-0.5" />
                    <p className="text-sm text-foreground leading-relaxed">{practice}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {relevantExamples.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-3">
                <div className="h-6 w-6 rounded-md bg-amber-500/10 flex items-center justify-center">
                  <FiExternalLink className="h-3.5 w-3.5 text-amber-600" />
                </div>
                <span className="text-sm font-semibold text-foreground">Relevant Examples</span>
              </div>
              <div className="space-y-2">
                {relevantExamples.map((example, idx) => (
                  <div key={idx} className="p-3 bg-amber-50/60 border border-amber-200/50 rounded-lg">
                    <p className="text-sm text-foreground leading-relaxed italic">{example}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data?.additional_notes && (
            <div className="flex items-start gap-3 p-3 bg-blue-50/60 border border-blue-200/40 rounded-lg">
              <FiInfo className="h-4 w-4 text-blue-500 flex-shrink-0 mt-0.5" />
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-blue-600 block mb-1">Additional Notes</span>
                <p className="text-sm text-foreground leading-relaxed">{data.additional_notes}</p>
              </div>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}

// Knowledge Base Panel Component
function KnowledgeBasePanel({
  documents,
  isLoadingDocs,
  uploadStatus,
  onUpload,
  onDelete,
  onRefresh,
}: {
  documents: RAGDocument[]
  isLoadingDocs: boolean
  uploadStatus: { type: 'success' | 'error' | 'loading' | 'idle'; message: string }
  onUpload: (file: File) => void
  onDelete: (name: string) => void
  onRefresh: () => void
}) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [dragOver, setDragOver] = useState(false)

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files?.[0]
    if (file) onUpload(file)
  }, [onUpload])

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(true)
  }, [])

  const handleDragLeave = useCallback(() => {
    setDragOver(false)
  }, [])

  return (
    <Card className="border-border/60 shadow-sm">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
              <FiFileText className="h-4 w-4 text-primary" />
            </div>
            <div>
              <CardTitle className="text-sm">Knowledge Base</CardTitle>
              <CardDescription className="text-xs">Upload support ticket files to train the assistant</CardDescription>
            </div>
          </div>
          <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={onRefresh} disabled={isLoadingDocs}>
            <FiRefreshCw className={`h-3.5 w-3.5 ${isLoadingDocs ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-3 pt-0">
        {/* Upload area */}
        <div
          className={`border-2 border-dashed rounded-lg p-4 text-center transition-colors cursor-pointer ${dragOver ? 'border-primary bg-primary/5' : 'border-border/60 hover:border-primary/40'}`}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onClick={() => fileInputRef.current?.click()}
        >
          <FiUpload className="h-5 w-5 text-muted-foreground mx-auto mb-1.5" />
          <p className="text-xs text-muted-foreground">
            Drop files here or click to browse
          </p>
          <p className="text-xs text-muted-foreground/70 mt-0.5">PDF, DOCX, TXT</p>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx,.txt"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) onUpload(file)
              if (e.target) e.target.value = ''
            }}
          />
        </div>

        {/* Upload status */}
        {uploadStatus.type !== 'idle' && (
          <div className={`flex items-center gap-2 p-2.5 rounded-lg text-xs ${uploadStatus.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/50' : uploadStatus.type === 'error' ? 'bg-destructive/10 text-destructive border border-destructive/20' : 'bg-primary/5 text-primary border border-primary/20'}`}>
            {uploadStatus.type === 'loading' && <AiOutlineLoading3Quarters className="h-3.5 w-3.5 animate-spin flex-shrink-0" />}
            {uploadStatus.type === 'success' && <FiCheck className="h-3.5 w-3.5 flex-shrink-0" />}
            {uploadStatus.type === 'error' && <FiAlertCircle className="h-3.5 w-3.5 flex-shrink-0" />}
            <span>{uploadStatus.message}</span>
          </div>
        )}

        {/* Documents list */}
        {isLoadingDocs ? (
          <div className="flex items-center justify-center py-4">
            <AiOutlineLoading3Quarters className="h-4 w-4 animate-spin text-muted-foreground" />
          </div>
        ) : documents.length > 0 ? (
          <ScrollArea className="max-h-48">
            <div className="space-y-1.5">
              {documents.map((doc, idx) => (
                <div key={doc.id || idx} className="flex items-center justify-between p-2 rounded-lg bg-secondary/40 hover:bg-secondary/60 transition-colors group">
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <FiFileText className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
                    <span className="text-xs text-foreground truncate">{doc.fileName}</span>
                    {doc.status && (
                      <Badge variant={doc.status === 'active' ? 'default' : 'secondary'} className="text-xs px-1 py-0 h-4">
                        {doc.status}
                      </Badge>
                    )}
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:text-destructive"
                    onClick={() => onDelete(doc.fileName)}
                  >
                    <FiTrash2 className="h-3 w-3" />
                  </Button>
                </div>
              ))}
            </div>
          </ScrollArea>
        ) : (
          <p className="text-xs text-muted-foreground text-center py-2">No documents uploaded yet</p>
        )}
      </CardContent>
    </Card>
  )
}

// Session Stats Component
function SessionStats({ conversations, sampleMode }: { conversations: ConversationEntry[]; sampleMode: boolean }) {
  const topics = new Set(
    conversations
      .map((c) => c.result?.data?.topic)
      .filter(Boolean)
  )

  return (
    <Card className="border-border/60 shadow-sm">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm">Session Overview</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 pt-0">
        <div className="grid grid-cols-2 gap-3">
          <div className="p-3 rounded-lg bg-primary/5 border border-primary/10 text-center">
            <p className="text-2xl font-bold text-primary">{conversations.length}</p>
            <p className="text-xs text-muted-foreground">Queries Asked</p>
          </div>
          <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200/30 text-center">
            <p className="text-2xl font-bold text-emerald-600">{topics.size}</p>
            <p className="text-xs text-muted-foreground">Topics Explored</p>
          </div>
        </div>
        {conversations.length > 0 && (
          <div>
            <p className="text-xs font-medium text-muted-foreground mb-2">Recent Questions</p>
            <div className="space-y-1.5">
              {conversations.slice(-3).reverse().map((c) => (
                <div key={c.id} className="flex items-center gap-2 p-1.5 rounded text-xs text-foreground/80">
                  <FiSearch className="h-3 w-3 text-muted-foreground flex-shrink-0" />
                  <span className="truncate">{c.query}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

// Agent Status Component
function AgentStatusCard({ isActive }: { isActive: boolean }) {
  return (
    <Card className="border-border/60 shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm">Agent Status</CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="flex items-center gap-3 p-2 rounded-lg bg-secondary/40">
          <div className={`h-2.5 w-2.5 rounded-full flex-shrink-0 ${isActive ? 'bg-amber-400 animate-pulse' : 'bg-emerald-400'}`} />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-foreground truncate">Support Ticket Training Assistant</p>
            <p className="text-xs text-muted-foreground">{isActive ? 'Processing query...' : 'Ready'}</p>
          </div>
          <Badge variant="secondary" className="text-xs px-1.5 py-0 h-4 flex-shrink-0">RAG</Badge>
        </div>
      </CardContent>
    </Card>
  )
}

export default function Home() {
  // State
  const [query, setQuery] = useState('')
  const [conversations, setConversations] = useState<ConversationEntry[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [sampleMode, setSampleMode] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState('')

  // KB state
  const [documents, setDocuments] = useState<RAGDocument[]>([])
  const [isLoadingDocs, setIsLoadingDocs] = useState(false)
  const [uploadStatus, setUploadStatus] = useState<{ type: 'success' | 'error' | 'loading' | 'idle'; message: string }>({ type: 'idle', message: '' })

  const responseAreaRef = useRef<HTMLDivElement>(null)

  // Load sample data or clear on toggle
  useEffect(() => {
    if (sampleMode) {
      setConversations(SAMPLE_CONVERSATIONS)
    } else {
      setConversations([])
    }
  }, [sampleMode])

  // Fetch documents on mount
  useEffect(() => {
    fetchDocs()
  }, [])

  const fetchDocs = async () => {
    setIsLoadingDocs(true)
    try {
      const result = await getDocuments(RAG_ID)
      if (result.success && Array.isArray(result.documents)) {
        setDocuments(result.documents)
      }
    } catch {
      // silent fail
    }
    setIsLoadingDocs(false)
  }

  const handleUpload = async (file: File) => {
    setUploadStatus({ type: 'loading', message: `Uploading ${file.name}...` })
    try {
      const result = await uploadAndTrainDocument(RAG_ID, file)
      if (result.success) {
        setUploadStatus({ type: 'success', message: `${file.name} uploaded and training started.` })
        await fetchDocs()
      } else {
        setUploadStatus({ type: 'error', message: result.error || 'Upload failed.' })
      }
    } catch {
      setUploadStatus({ type: 'error', message: 'Network error during upload.' })
    }
    setTimeout(() => setUploadStatus({ type: 'idle', message: '' }), 5000)
  }

  const handleDeleteDoc = async (fileName: string) => {
    try {
      const result = await deleteDocuments(RAG_ID, [fileName])
      if (result.success) {
        setDocuments((prev) => prev.filter((d) => d.fileName !== fileName))
      }
    } catch {
      // silent fail
    }
  }

  const handleSubmit = async () => {
    const trimmed = query.trim()
    if (!trimmed || isLoading) return

    setIsLoading(true)
    setActiveAgentId(AGENT_ID)
    setErrorMessage('')
    setQuery('')

    try {
      const apiResult = await callAIAgent(trimmed, AGENT_ID)

      const entry: ConversationEntry = {
        id: generateId(),
        query: trimmed,
        result: null,
        timestamp: new Date().toISOString(),
      }

      if (apiResult.success) {
        const agentResult = apiResult?.response?.result as AgentResult | undefined
        entry.result = agentResult ?? null
      } else {
        entry.error = apiResult?.error || 'Failed to get a response from the agent.'
      }

      setConversations((prev) => [...prev, entry])

      // Scroll to bottom
      setTimeout(() => {
        if (responseAreaRef.current) {
          responseAreaRef.current.scrollTo({ top: responseAreaRef.current.scrollHeight, behavior: 'smooth' })
        }
      }, 100)
    } catch (err) {
      setErrorMessage('An unexpected error occurred. Please try again.')
    }

    setIsLoading(false)
    setActiveAgentId(null)
  }

  const handleSuggestedQuery = (q: string) => {
    setQuery(q)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit()
    }
  }

  return (
    <div style={THEME_VARS} className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="border-b border-border/60 bg-card/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center shadow-md shadow-primary/20">
                <FiFileText className="h-5 w-5 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-foreground tracking-tight">Support Ticket Training Assistant</h1>
                <p className="text-xs text-muted-foreground">Learn best practices from historical support data</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground">Sample Data</Label>
              <Switch
                id="sample-toggle"
                checked={sampleMode}
                onCheckedChange={setSampleMode}
              />
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Sidebar */}
          <div className="lg:col-span-3 space-y-4 order-2 lg:order-1">
            <KnowledgeBasePanel
              documents={documents}
              isLoadingDocs={isLoadingDocs}
              uploadStatus={uploadStatus}
              onUpload={handleUpload}
              onDelete={handleDeleteDoc}
              onRefresh={fetchDocs}
            />
            <SessionStats conversations={conversations} sampleMode={sampleMode} />
            <AgentStatusCard isActive={isLoading} />
          </div>

          {/* Main Content Area */}
          <div className="lg:col-span-9 space-y-4 order-1 lg:order-2">
            {/* Query Input Card */}
            <Card className="border-border/60 shadow-sm">
              <CardContent className="p-4 space-y-3">
                <div className="flex gap-2">
                  <Textarea
                    placeholder="Ask a training question, e.g. 'How should I handle a customer requesting a refund?'"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={handleKeyDown}
                    className="min-h-[60px] resize-none bg-background border-border/60 focus:border-primary/40 text-sm"
                    rows={2}
                  />
                  <Button
                    onClick={handleSubmit}
                    disabled={isLoading || !query.trim()}
                    className="h-auto px-4 bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm"
                  >
                    {isLoading ? <AiOutlineLoading3Quarters className="h-4 w-4 animate-spin" /> : <FiSend className="h-4 w-4" />}
                  </Button>
                </div>

                {/* Suggested queries */}
                <div className="flex flex-wrap gap-1.5">
                  {SUGGESTED_QUERIES.map((sq) => (
                    <button
                      key={sq}
                      onClick={() => handleSuggestedQuery(sq)}
                      className="px-2.5 py-1 text-xs rounded-full bg-secondary/60 text-secondary-foreground hover:bg-secondary transition-colors border border-border/40"
                    >
                      {sq}
                    </button>
                  ))}
                </div>

                {errorMessage && (
                  <div className="flex items-center gap-2 p-2.5 bg-destructive/10 text-destructive rounded-lg text-xs border border-destructive/20">
                    <FiAlertCircle className="h-3.5 w-3.5 flex-shrink-0" />
                    <span>{errorMessage}</span>
                    <button onClick={() => setErrorMessage('')} className="ml-auto">
                      <FiX className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Loading indicator */}
            {isLoading && (
              <Card className="border-border/60 shadow-sm border-l-4 border-l-primary animate-pulse">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <AiOutlineLoading3Quarters className="h-5 w-5 animate-spin text-primary" />
                    <div>
                      <p className="text-sm font-medium text-foreground">Analyzing your question...</p>
                      <p className="text-xs text-muted-foreground">Searching knowledge base for relevant training materials</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Response area */}
            <div ref={responseAreaRef} className="space-y-4">
              {conversations.length === 0 && !isLoading ? (
                <Card className="border-border/60 shadow-sm">
                  <CardContent className="p-8 text-center">
                    <div className="max-w-md mx-auto">
                      <div className="h-16 w-16 rounded-2xl bg-primary/5 flex items-center justify-center mx-auto mb-4">
                        <FiSearch className="h-8 w-8 text-primary/50" />
                      </div>
                      <h3 className="text-lg font-semibold text-foreground mb-2">Ready to Train</h3>
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        Ask a training question about handling support tickets. The assistant will provide structured guidance including resolution steps, best practices, and relevant examples from your knowledge base.
                      </p>
                      <div className="flex items-center justify-center gap-4 mt-6 text-xs text-muted-foreground">
                        <div className="flex items-center gap-1.5">
                          <FiFileText className="h-3.5 w-3.5" />
                          <span>Upload ticket data</span>
                        </div>
                        <Separator orientation="vertical" className="h-4" />
                        <div className="flex items-center gap-1.5">
                          <FiSearch className="h-3.5 w-3.5" />
                          <span>Ask questions</span>
                        </div>
                        <Separator orientation="vertical" className="h-4" />
                        <div className="flex items-center gap-1.5">
                          <FiCheck className="h-3.5 w-3.5" />
                          <span>Learn best practices</span>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ) : (
                conversations.map((entry, idx) => (
                  <ResponseCard
                    key={entry.id}
                    entry={entry}
                    isLatest={idx === conversations.length - 1}
                  />
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
