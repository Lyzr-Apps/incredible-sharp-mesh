'use client'

import React, { useState, useCallback, useMemo } from 'react'
import {
  ChevronDown,
  ChevronUp,
  Loader2,
  FileText,
  Database,
  Zap,
  Download,
  RotateCcw,
  Briefcase,
  DollarSign,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'

interface CostBreakdown {
  component: string
  quantity: number
  unitPrice: number
  subtotal: number
  category: string
}

interface ArchitectureComponent {
  type: string
  count: number
  description: string
}

interface CalculationResult {
  success: boolean
  architecture: {
    agents: number
    knowledgeBases: number
    tools: number
  }
  components: ArchitectureComponent[]
  costBreakdown: CostBreakdown[]
  assumptions: {
    tokensPerMessage: number
    retrievalCallsPerSession: number
    dailySessions: number
    messagesPerSession: number
    modelChoice: string
  }
  monthlyTotal: number
  annualTotal: number
}

const DEMO_DATA = {
  problemStatement:
    'I need a resume screening agent with job description matching and email notifications to candidates',
  dailySessions: 50,
  messagesPerSession: 15,
  modelChoice: 'GPT-5',
  result: {
    success: true,
    architecture: {
      agents: 2,
      knowledgeBases: 1,
      tools: 1,
    },
    components: [
      {
        type: 'Agents',
        count: 2,
        description: 'AI agent instances',
      },
      {
        type: 'Knowledge Bases',
        count: 1,
        description: 'Vector databases',
      },
      {
        type: 'Tools',
        count: 1,
        description: 'External integrations',
      },
    ],
    costBreakdown: [
      {
        component: 'Agent Creation',
        quantity: 2,
        unitPrice: 25,
        subtotal: 50,
        category: 'Creation Costs',
      },
      {
        component: 'Knowledge Base Creation',
        quantity: 1,
        unitPrice: 25,
        subtotal: 25,
        category: 'Creation Costs',
      },
      {
        component: 'Vector Retrieval',
        quantity: 3000,
        unitPrice: 0.001,
        subtotal: 3,
        category: 'Retrieval Costs',
      },
      {
        component: 'LLM API Calls',
        quantity: 562500,
        unitPrice: 0.00002,
        subtotal: 11.25,
        category: 'Model Costs',
      },
    ],
    assumptions: {
      tokensPerMessage: 250,
      retrievalCallsPerSession: 2,
      dailySessions: 50,
      messagesPerSession: 15,
      modelChoice: 'GPT-5',
    },
    monthlyTotal: 89.25,
    annualTotal: 1071,
  },
}

export function CreditCalculatorClient() {
  const [problemStatement, setProblemStatement] = useState('')
  const [dailySessions, setDailySessions] = useState(100)
  const [messagesPerSession, setMessagesPerSession] = useState(15)
  const [modelChoice, setModelChoice] = useState('GPT-5')
  const [isLoading, setIsLoading] = useState(false)
  const [result, setResult] = useState<CalculationResult | null>(DEMO_DATA.result)
  const [expandedAssumptions, setExpandedAssumptions] = useState(false)
  const [expandedCostCategory, setExpandedCostCategory] = useState<string | null>(
    null
  )
  const [error, setError] = useState('')

  const characterCount = problemStatement.length
  const maxCharacters = 1000

  const handleCalculate = useCallback(async () => {
    if (!problemStatement.trim()) {
      setError('Please describe your app idea')
      return
    }

    setError('')
    setIsLoading(true)

    try {
      const response = await fetch('/api/calculate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          problemStatement,
          dailySessions,
          messagesPerSession,
          modelChoice,
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to calculate estimate')
      }

      const data = await response.json()

      if (data.success) {
        setResult(data)
      } else {
        setError('Failed to generate estimate. Please try again.')
      }
    } catch (err) {
      setError('An error occurred while calculating. Please try again.')
      console.error(err)
    } finally {
      setIsLoading(false)
    }
  }, [problemStatement, dailySessions, messagesPerSession, modelChoice])

  const costsByCategory = useMemo(() => {
    if (!result) return {}

    const grouped: Record<string, CostBreakdown[]> = {}
    result.costBreakdown.forEach((item) => {
      if (!grouped[item.category]) {
        grouped[item.category] = []
      }
      grouped[item.category].push(item)
    })
    return grouped
  }, [result])

  const handleExportPDF = useCallback(() => {
    if (!result) return

    const content = `
LYZR CREDIT CALCULATOR - ESTIMATE
Generated: ${new Date().toLocaleDateString()}

PROBLEM STATEMENT:
${problemStatement}

ARCHITECTURE SUMMARY:
- Agents: ${result.architecture.agents}
- Knowledge Bases: ${result.architecture.knowledgeBases}
- Tools: ${result.architecture.tools}

COST BREAKDOWN:
${result.costBreakdown
  .map(
    (item) =>
      `${item.component}: $${item.subtotal.toFixed(2)} (${item.quantity} x $${item.unitPrice.toFixed(5)})`
  )
  .join('\n')}

MONTHLY ESTIMATE: $${result.monthlyTotal.toFixed(2)}
ANNUAL PROJECTION: $${result.annualTotal.toFixed(2)}

ASSUMPTIONS:
- Daily Sessions: ${result.assumptions.dailySessions}
- Messages Per Session: ${result.assumptions.messagesPerSession}
- Tokens Per Message: ${result.assumptions.tokensPerMessage}
- Retrieval Calls Per Session: ${result.assumptions.retrievalCallsPerSession}
- Model Choice: ${result.assumptions.modelChoice}
    `.trim()

    const blob = new Blob([content], { type: 'text/plain' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `lyzr-estimate-${Date.now()}.txt`
    a.click()
  }, [result, problemStatement])

  const handleRecalculate = useCallback(() => {
    setResult(null)
    setProblemStatement('')
    setError('')
  }, [])

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <div className="border-b border-gray-200 bg-white sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-[#4f6ef7] to-[#1a1f36] rounded-lg flex items-center justify-center">
              <Zap className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-[#1a1f36]">
              Lyzr Credit Calculator
            </h1>
          </div>
          <p className="text-gray-600 mt-2">
            Estimate the cost of your AI agent application
          </p>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {!result ? (
          // Input Section
          <div className="max-w-2xl mx-auto">
            <Card className="border-0 shadow-lg">
              <CardHeader className="border-b border-gray-200 pb-6">
                <CardTitle className="text-2xl text-[#1a1f36]">
                  Describe Your AI Agent App
                </CardTitle>
                <CardDescription>
                  Tell us about your project and we'll estimate the costs
                </CardDescription>
              </CardHeader>

              <CardContent className="pt-6 space-y-6">
                {/* Problem Statement */}
                <div className="space-y-3">
                  <Label className="text-base font-semibold text-[#1a1f36]">
                    Problem Statement
                  </Label>
                  <Textarea
                    value={problemStatement}
                    onChange={(e) => {
                      setProblemStatement(e.target.value.slice(0, maxCharacters))
                      setError('')
                    }}
                    placeholder="Describe your app idea... e.g., Customer support bot with knowledge base and Slack integration"
                    rows={6}
                    className="resize-none border-gray-300 focus:border-[#4f6ef7] focus:ring-[#4f6ef7]"
                  />
                  <div className="flex justify-between items-center">
                    <span
                      className={cn(
                        'text-sm',
                        characterCount > maxCharacters * 0.9
                          ? 'text-red-600'
                          : 'text-gray-500'
                      )}
                    >
                      {characterCount} / {maxCharacters} characters
                    </span>
                  </div>
                </div>

                {/* Estimation Parameters */}
                <div className="space-y-4 pt-4 border-t border-gray-200">
                  <h3 className="text-lg font-semibold text-[#1a1f36]">
                    Estimation Parameters
                  </h3>

                  {/* Daily Sessions */}
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <Label className="text-sm font-medium text-[#1a1f36]">
                        Daily Sessions
                      </Label>
                      <span className="text-2xl font-bold text-[#4f6ef7]">
                        {dailySessions}
                      </span>
                    </div>
                    <Input
                      type="number"
                      min="1"
                      max="10000"
                      value={dailySessions}
                      onChange={(e) =>
                        setDailySessions(Math.max(1, parseInt(e.target.value) || 1))
                      }
                      className="border-gray-300 focus:border-[#4f6ef7] focus:ring-[#4f6ef7]"
                    />
                  </div>

                  {/* Messages Per Session */}
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <Label className="text-sm font-medium text-[#1a1f36]">
                        Avg Messages Per Session
                      </Label>
                      <span className="text-2xl font-bold text-[#4f6ef7]">
                        {messagesPerSession}
                      </span>
                    </div>
                    <Slider
                      value={[messagesPerSession]}
                      onValueChange={(value) =>
                        setMessagesPerSession(value[0])
                      }
                      min={5}
                      max={50}
                      step={1}
                      className="py-4"
                    />
                    <div className="flex justify-between text-xs text-gray-500">
                      <span>5</span>
                      <span>50</span>
                    </div>
                  </div>

                  {/* Model Preference */}
                  <div className="space-y-3">
                    <Label className="text-sm font-medium text-[#1a1f36]">
                      Model Preference
                    </Label>
                    <Select value={modelChoice} onValueChange={setModelChoice}>
                      <SelectTrigger className="border-gray-300 focus:border-[#4f6ef7] focus:ring-[#4f6ef7]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="GPT-5">GPT-5</SelectItem>
                        <SelectItem value="GPT-5 Mini">GPT-5 Mini</SelectItem>
                        <SelectItem value="GPT-5 Nano">GPT-5 Nano</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Error Message */}
                {error && (
                  <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                    <p className="text-sm text-red-800">{error}</p>
                  </div>
                )}

                {/* Calculate Button */}
                <Button
                  onClick={handleCalculate}
                  disabled={isLoading || !problemStatement.trim()}
                  className="w-full h-12 text-base font-semibold bg-[#4f6ef7] hover:bg-[#3d55d4] text-white"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                      Calculating...
                    </>
                  ) : (
                    'Calculate Estimate'
                  )}
                </Button>
              </CardContent>
            </Card>
          </div>
        ) : (
          // Results Section
          <div className="space-y-6">
            {/* Results Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Architecture Summary */}
              <Card className="border-0 shadow-lg lg:col-span-3">
                <CardHeader className="border-b border-gray-200 pb-4">
                  <CardTitle className="text-[#1a1f36]">
                    Architecture Summary
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-6">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {result.components.map((component) => (
                      <div
                        key={component.type}
                        className="p-4 bg-gradient-to-br from-blue-50 to-blue-100 border border-blue-200 rounded-lg"
                      >
                        <div className="flex items-start justify-between">
                          <div>
                            <p className="text-3xl font-bold text-[#4f6ef7]">
                              {component.count}
                            </p>
                            <p className="text-sm font-medium text-[#1a1f36] mt-2">
                              {component.type}
                            </p>
                            <p className="text-xs text-gray-600 mt-1">
                              {component.description}
                            </p>
                          </div>
                          <div className="w-10 h-10 bg-[#4f6ef7] rounded-lg flex items-center justify-center flex-shrink-0">
                            {component.type === 'Agents' && (
                              <Briefcase className="w-5 h-5 text-white" />
                            )}
                            {component.type === 'Knowledge Bases' && (
                              <Database className="w-5 h-5 text-white" />
                            )}
                            {component.type === 'Tools' && (
                              <Zap className="w-5 h-5 text-white" />
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Cost Breakdown Table */}
              <Card className="border-0 shadow-lg lg:col-span-2">
                <CardHeader className="border-b border-gray-200 pb-4">
                  <CardTitle className="text-[#1a1f36]">
                    Cost Breakdown
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-6">
                  <div className="space-y-4">
                    {Object.entries(costsByCategory).map(
                      ([category, items], index) => (
                        <div key={category}>
                          <button
                            onClick={() =>
                              setExpandedCostCategory(
                                expandedCostCategory === category
                                  ? null
                                  : category
                              )
                            }
                            className="w-full flex items-center justify-between p-3 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors"
                          >
                            <h4 className="font-semibold text-[#1a1f36]">
                              {category}
                            </h4>
                            {expandedCostCategory === category ? (
                              <ChevronUp className="w-5 h-5 text-gray-600" />
                            ) : (
                              <ChevronDown className="w-5 h-5 text-gray-600" />
                            )}
                          </button>

                          {expandedCostCategory === category && (
                            <div className="overflow-x-auto mt-2">
                              <table className="w-full text-sm">
                                <thead>
                                  <tr className="border-b border-gray-200">
                                    <th className="text-left py-2 px-3 font-semibold text-[#1a1f36]">
                                      Component
                                    </th>
                                    <th className="text-right py-2 px-3 font-semibold text-[#1a1f36]">
                                      Qty
                                    </th>
                                    <th className="text-right py-2 px-3 font-semibold text-[#1a1f36]">
                                      Unit Price
                                    </th>
                                    <th className="text-right py-2 px-3 font-semibold text-[#1a1f36]">
                                      Subtotal
                                    </th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {items.map((item, itemIndex) => (
                                    <tr
                                      key={itemIndex}
                                      className={cn(
                                        'border-b border-gray-100',
                                        itemIndex % 2 === 0
                                          ? 'bg-white'
                                          : 'bg-gray-50'
                                      )}
                                    >
                                      <td className="py-3 px-3 text-gray-800">
                                        {item.component}
                                      </td>
                                      <td className="py-3 px-3 text-right text-gray-700">
                                        {item.quantity.toLocaleString()}
                                      </td>
                                      <td className="py-3 px-3 text-right text-gray-700">
                                        ${item.unitPrice.toFixed(5)}
                                      </td>
                                      <td className="py-3 px-3 text-right font-semibold text-[#4f6ef7]">
                                        ${item.subtotal.toFixed(2)}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </div>
                      )
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Total Cost Badge */}
              <Card className="border-0 shadow-lg bg-gradient-to-br from-[#1a1f36] to-[#2a2f46] text-white">
                <CardContent className="pt-8">
                  <div className="text-center space-y-4">
                    <div className="flex items-center justify-center gap-2">
                      <DollarSign className="w-8 h-8" />
                      <p className="text-5xl font-bold">
                        {result.monthlyTotal.toFixed(2)}
                      </p>
                    </div>
                    <p className="text-gray-300 font-medium">Monthly Estimate</p>
                    <div className="pt-4 border-t border-gray-600">
                      <p className="text-gray-400 text-sm">Annual Projection</p>
                      <p className="text-3xl font-bold">
                        ${result.annualTotal.toFixed(2)}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Assumptions Panel */}
            <Card className="border-0 shadow-lg">
              <button
                onClick={() => setExpandedAssumptions(!expandedAssumptions)}
                className="w-full"
              >
                <CardHeader className="border-b border-gray-200 pb-4 hover:bg-gray-50 transition-colors">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-[#1a1f36]">
                      Calculation Assumptions
                    </CardTitle>
                    {expandedAssumptions ? (
                      <ChevronUp className="w-5 h-5 text-gray-600" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-gray-600" />
                    )}
                  </div>
                </CardHeader>
              </button>

              {expandedAssumptions && (
                <CardContent className="pt-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div>
                      <p className="text-sm text-gray-600">Daily Sessions</p>
                      <p className="text-xl font-semibold text-[#1a1f36]">
                        {result.assumptions.dailySessions}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">
                        Messages Per Session
                      </p>
                      <p className="text-xl font-semibold text-[#1a1f36]">
                        {result.assumptions.messagesPerSession}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Tokens Per Message</p>
                      <p className="text-xl font-semibold text-[#1a1f36]">
                        {result.assumptions.tokensPerMessage}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">
                        Retrieval Calls Per Session
                      </p>
                      <p className="text-xl font-semibold text-[#1a1f36]">
                        {result.assumptions.retrievalCallsPerSession}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Model Choice</p>
                      <p className="text-xl font-semibold text-[#1a1f36]">
                        {result.assumptions.modelChoice}
                      </p>
                    </div>
                  </div>

                  <div className="mt-6 pt-6 border-t border-gray-200">
                    <p className="text-sm text-gray-600 mb-3">Problem Statement</p>
                    <p className="text-gray-800 leading-relaxed">
                      {problemStatement}
                    </p>
                  </div>
                </CardContent>
              )}
            </Card>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button
                onClick={handleRecalculate}
                variant="outline"
                className="flex items-center gap-2 border-gray-300 text-[#1a1f36] hover:bg-gray-50"
              >
                <RotateCcw className="w-4 h-4" />
                Recalculate
              </Button>
              <Button
                onClick={handleExportPDF}
                variant="ghost"
                className="flex items-center gap-2 text-[#4f6ef7] hover:bg-blue-50"
              >
                <Download className="w-4 h-4" />
                Export Estimate
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
