import icons from './ai-icons.json'

export const toolCategories = ['Learning', 'Writing', 'Coding', 'Research', 'Multimodal'] as const
export type ToolCategory = typeof toolCategories[number]
export interface ExternalAITool {
  id: string
  name: string
  provider: string
  url: string
  icon?: string
  description: string
  categories: ToolCategory[]
  features: string[]
  useCases: string[]
  recommendation: string
}

// Directory metadata only. These links open provider websites; no API credentials are used.
const brandIcons: Record<string, string> = icons
export const aiTools: ExternalAITool[] = [
  {
    id: 'chatgpt', name: 'ChatGPT', provider: 'OpenAI', url: 'https://chatgpt.com/',
    icon: brandIcons.chatgpt, description: 'A versatile conversational assistant for exploring concepts, drafting and problem-solving.',
    categories: ['Learning', 'Writing', 'Coding', 'Multimodal'],
    features: ['Conversational explanations', 'Code assistance', 'Image and file tools'],
    useCases: ['Break down circuit analysis', 'Review a programming approach'],
    recommendation: 'Concept explanations & coding',
  },
  {
    id: 'gemini', name: 'Gemini', provider: 'Google', url: 'https://gemini.google.com/',
    icon: brandIcons.gemini, description: 'Google’s AI assistant for learning, brainstorming and working across different media.',
    categories: ['Learning', 'Research', 'Multimodal', 'Coding'],
    features: ['Multimodal input', 'Research assistance', 'Code explanations'],
    useCases: ['Explore a diagram’s concepts', 'Brainstorm a project approach'],
    recommendation: 'Visual learning & brainstorming',
  },
  {
    id: 'claude', name: 'Claude', provider: 'Anthropic', url: 'https://claude.ai/',
    icon: brandIcons.claude, description: 'A writing and reasoning assistant for analyzing documents and developing clear explanations.',
    categories: ['Learning', 'Writing', 'Coding'],
    features: ['Document analysis', 'Writing feedback', 'Code reasoning'],
    useCases: ['Refine a lab report', 'Review a complex algorithm'],
    recommendation: 'Technical writing & document review',
  },
  {
    id: 'perplexity', name: 'Perplexity', provider: 'Perplexity AI', url: 'https://www.perplexity.ai/',
    icon: brandIcons.perplexity, description: 'An answer and research discovery platform that provides links to sources.',
    categories: ['Research', 'Learning'],
    features: ['Web research', 'Source citations', 'Follow-up questions'],
    useCases: ['Find research starting points', 'Compare emerging technologies'],
    recommendation: 'Source discovery & research',
  },
]
