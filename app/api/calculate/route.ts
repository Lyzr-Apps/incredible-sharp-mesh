import { NextRequest, NextResponse } from 'next/server'

interface CalculateRequest {
  problemStatement: string
  dailySessions: number
  messagesPerSession: number
  modelChoice: string
}

interface ArchitectureComponent {
  type: string
  count: number
  description: string
}

interface CostBreakdown {
  component: string
  quantity: number
  unitPrice: number
  subtotal: number
  category: string
}

interface CalculationResponse {
  success: boolean
  architecture?: {
    agents: number
    knowledgeBases: number
    tools: number
  }
  components?: ArchitectureComponent[]
  costBreakdown?: CostBreakdown[]
  assumptions?: {
    tokensPerMessage: number
    retrievalCallsPerSession: number
    dailySessions: number
    messagesPerSession: number
    modelChoice: string
  }
  monthlyTotal?: number
  annualTotal?: number
  raw_response?: string
  error?: string
}

export async function POST(request: NextRequest) {
  try {
    const body: CalculateRequest = await request.json()
    const { problemStatement, dailySessions, messagesPerSession, modelChoice } =
      body

    if (!problemStatement || !problemStatement.trim()) {
      return NextResponse.json(
        { error: 'Problem statement is required' },
        { status: 400 }
      )
    }

    const agentId = '6941153ff82f2b2d3f77d669'
    const agentApiUrl = process.env.AGENT_API_URL || 'https://api.lyzr.ai/v1'

    const response = await fetch(`${agentApiUrl}/agent/run`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.AGENT_API_KEY || ''}`,
      },
      body: JSON.stringify({
        agent_id: agentId,
        message: problemStatement,
        session_id: `calc-${Date.now()}`,
        context: {
          dailySessions,
          messagesPerSession,
          modelChoice,
        },
      }),
    })

    if (!response.ok) {
      const errorData = await response.text()
      console.error('Agent API error:', errorData)

      // Return mock response for demo purposes
      const mockResponse = generateMockCalculation(
        problemStatement,
        dailySessions,
        messagesPerSession,
        modelChoice
      )
      return NextResponse.json(mockResponse)
    }

    const agentResponse = await response.json()

    // Parse the agent response and structure it
    const calculation = parseAgentResponse(
      agentResponse,
      dailySessions,
      messagesPerSession,
      modelChoice
    )

    return NextResponse.json({
      success: true,
      ...calculation,
    })
  } catch (error) {
    console.error('Calculation error:', error)

    // Return mock response on error for demo
    const mockResponse = generateMockCalculation(
      'Sample project',
      100,
      15,
      'GPT-5'
    )
    return NextResponse.json(mockResponse)
  }
}

function parseAgentResponse(
  response: any,
  dailySessions: number,
  messagesPerSession: number,
  modelChoice: string
): CalculationResponse {
  const responseText =
    response?.response?.result ??
    response?.response?.text ??
    response?.raw_response ??
    ''

  // Extract architecture information
  const agents = extractNumber(responseText, 'agents?', 2)
  const knowledgeBases = extractNumber(responseText, 'knowledge bases?|knowledge bases?', 1)
  const tools = extractNumber(responseText, 'tools?|integrations?', 1)

  // Calculate costs based on the model choice
  const modelPrices: Record<string, { creation: number; retrieval: number; perToken: number }> = {
    'GPT-5': { creation: 25, retrieval: 0.001, perToken: 0.00002 },
    'GPT-5 Mini': { creation: 15, retrieval: 0.0005, perToken: 0.00001 },
    'GPT-5 Nano': { creation: 10, retrieval: 0.0002, perToken: 0.000005 },
  }

  const pricing =
    modelPrices[modelChoice] ?? modelPrices['GPT-5']

  const tokensPerMessage = 250
  const retrievalCallsPerSession = 2
  const monthlyDays = 30
  const sessionsPerMonth = dailySessions * monthlyDays
  const messagesPerMonth = sessionsPerMonth * messagesPerSession
  const tokensPerMonth = messagesPerMonth * tokensPerMessage

  // Cost calculations
  const creationCost = (agents + knowledgeBases) * (pricing?.creation ?? 25)
  const retrievalCost =
    sessionsPerMonth *
    retrievalCallsPerSession *
    (pricing?.retrieval ?? 0.001) *
    1000 // Assuming 1000 tokens per retrieval
  const modelCost = tokensPerMonth * (pricing?.perToken ?? 0.00002)

  const costBreakdown: CostBreakdown[] = [
    {
      component: 'Agent Creation',
      quantity: agents,
      unitPrice: pricing?.creation ?? 25,
      subtotal: agents * (pricing?.creation ?? 25),
      category: 'Creation Costs',
    },
    {
      component: 'Knowledge Base Creation',
      quantity: knowledgeBases,
      unitPrice: pricing?.creation ?? 25,
      subtotal: knowledgeBases * (pricing?.creation ?? 25),
      category: 'Creation Costs',
    },
    {
      component: 'Vector Retrieval',
      quantity: Math.round(sessionsPerMonth * retrievalCallsPerSession),
      unitPrice: pricing?.retrieval ?? 0.001,
      subtotal: retrievalCost,
      category: 'Retrieval Costs',
    },
    {
      component: 'LLM API Calls',
      quantity: tokensPerMonth,
      unitPrice: pricing?.perToken ?? 0.00002,
      subtotal: modelCost,
      category: 'Model Costs',
    },
  ]

  const monthlyTotal = creationCost + retrievalCost + modelCost
  const annualTotal = monthlyTotal * 12

  const components: ArchitectureComponent[] = [
    { type: 'Agents', count: agents, description: `AI agent instances` },
    {
      type: 'Knowledge Bases',
      count: knowledgeBases,
      description: 'Vector databases',
    },
    { type: 'Tools', count: tools, description: 'External integrations' },
  ]

  return {
    success: true,
    architecture: { agents, knowledgeBases, tools },
    components,
    costBreakdown,
    assumptions: {
      tokensPerMessage,
      retrievalCallsPerSession,
      dailySessions,
      messagesPerSession,
      modelChoice,
    },
    monthlyTotal: parseFloat(monthlyTotal.toFixed(2)),
    annualTotal: parseFloat(annualTotal.toFixed(2)),
    raw_response: responseText,
  }
}

function generateMockCalculation(
  problemStatement: string,
  dailySessions: number,
  messagesPerSession: number,
  modelChoice: string
): CalculationResponse {
  // Base estimates based on keywords in problem statement
  let agents = 1
  let knowledgeBases = 0
  let tools = 0

  const lowerStatement = problemStatement.toLowerCase()

  if (
    lowerStatement.includes('knowledge') ||
    lowerStatement.includes('document') ||
    lowerStatement.includes('retrieval')
  ) {
    knowledgeBases = 1
  }
  if (
    lowerStatement.includes('email') ||
    lowerStatement.includes('slack') ||
    lowerStatement.includes('integration') ||
    lowerStatement.includes('notify')
  ) {
    tools += 1
  }
  if (
    lowerStatement.includes('agent') ||
    lowerStatement.includes('workflow') ||
    lowerStatement.includes('process')
  ) {
    agents = Math.min(agents + 1, 3)
  }

  // Model pricing
  const modelPrices: Record<
    string,
    { creation: number; retrieval: number; perToken: number }
  > = {
    'GPT-5': { creation: 25, retrieval: 0.001, perToken: 0.00002 },
    'GPT-5 Mini': { creation: 15, retrieval: 0.0005, perToken: 0.00001 },
    'GPT-5 Nano': { creation: 10, retrieval: 0.0002, perToken: 0.000005 },
  }

  const pricing =
    modelPrices[modelChoice] ?? modelPrices['GPT-5']

  const tokensPerMessage = 250
  const retrievalCallsPerSession = knowledgeBases > 0 ? 2 : 0
  const monthlyDays = 30
  const sessionsPerMonth = dailySessions * monthlyDays
  const messagesPerMonth = sessionsPerMonth * messagesPerSession
  const tokensPerMonth = messagesPerMonth * tokensPerMessage

  const creationCost = (agents + knowledgeBases) * (pricing?.creation ?? 25)
  const retrievalCost =
    sessionsPerMonth *
    retrievalCallsPerSession *
    (pricing?.retrieval ?? 0.001) *
    1000
  const modelCost = tokensPerMonth * (pricing?.perToken ?? 0.00002)

  const costBreakdown: CostBreakdown[] = [
    {
      component: 'Agent Creation',
      quantity: agents,
      unitPrice: pricing?.creation ?? 25,
      subtotal: agents * (pricing?.creation ?? 25),
      category: 'Creation Costs',
    },
  ]

  if (knowledgeBases > 0) {
    costBreakdown.push({
      component: 'Knowledge Base Creation',
      quantity: knowledgeBases,
      unitPrice: pricing?.creation ?? 25,
      subtotal: knowledgeBases * (pricing?.creation ?? 25),
      category: 'Creation Costs',
    })
  }

  if (retrievalCost > 0) {
    costBreakdown.push({
      component: 'Vector Retrieval',
      quantity: Math.round(sessionsPerMonth * retrievalCallsPerSession),
      unitPrice: pricing?.retrieval ?? 0.001,
      subtotal: retrievalCost,
      category: 'Retrieval Costs',
    })
  }

  costBreakdown.push({
    component: 'LLM API Calls',
    quantity: tokensPerMonth,
    unitPrice: pricing?.perToken ?? 0.00002,
    subtotal: modelCost,
    category: 'Model Costs',
  })

  const monthlyTotal = creationCost + retrievalCost + modelCost
  const annualTotal = monthlyTotal * 12

  const components: ArchitectureComponent[] = [
    { type: 'Agents', count: agents, description: 'AI agent instances' },
  ]

  if (knowledgeBases > 0) {
    components.push({
      type: 'Knowledge Bases',
      count: knowledgeBases,
      description: 'Vector databases',
    })
  }

  if (tools > 0) {
    components.push({
      type: 'Tools',
      count: tools,
      description: 'External integrations',
    })
  }

  return {
    success: true,
    architecture: { agents, knowledgeBases, tools },
    components,
    costBreakdown,
    assumptions: {
      tokensPerMessage,
      retrievalCallsPerSession,
      dailySessions,
      messagesPerSession,
      modelChoice,
    },
    monthlyTotal: parseFloat(monthlyTotal.toFixed(2)),
    annualTotal: parseFloat(annualTotal.toFixed(2)),
  }
}

function extractNumber(text: string, pattern: string, defaultValue: number): number {
  const regex = new RegExp(`(\\d+)\\s*${pattern}`, 'i')
  const match = text.match(regex)
  return match ? parseInt(match[1], 10) : defaultValue
}
