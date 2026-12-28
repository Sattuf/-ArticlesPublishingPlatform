/** Where the AI tool reads its text from. */
export type AcademicSource =
  | { text: string; articleId?: never; chapterId?: never }
  | { articleId: number; text?: never; chapterId?: never }
  | { chapterId: number; text?: never; articleId?: never }

export interface AcademicOptions {
  language?: string
  provider?: 'OpenAI' | 'Gemini' | 'Local'
}

export type SummaryLength = 'short' | 'medium' | 'long'
export type QuestionType = 'multiple_choice' | 'true_false' | 'open_ended'
export type Difficulty = 'easy' | 'medium' | 'hard'
export type StyleGoal = 'academic' | 'concise' | 'formal' | 'clear'
export type ParaphraseMode = 'academic' | 'standard' | 'simplify' | 'expand'

export interface AcademicResultBase {
  provider: string
  isFallback: boolean
  notice?: string | null
  truncated: boolean
  /** Sunucudaki işlem süresi (ms) */
  durationMs?: number
  fromCache?: boolean
}

export interface SummaryResult extends AcademicResultBase {
  summary: string
  keyPoints: string[]
  originalWordCount: number
  summaryWordCount: number
  chunkCount: number
}

export interface Concept {
  term: string
  definition: string
  importance: number
  relatedTerms: string[]
}

export interface ConceptsResult extends AcademicResultBase {
  concepts: Concept[]
  keywords: string[]
}

export interface GeneratedQuestion {
  type: QuestionType
  question: string
  options: string[]
  correctOptionIndex: number
  answer: string
  explanation: string
}

export interface QuestionsResult extends AcademicResultBase {
  questions: GeneratedQuestion[]
}

export interface LanguageIssue {
  original: string
  suggestion: string
  type: 'grammar' | 'spelling' | 'punctuation' | 'style' | 'clarity' | string
  explanation: string
}

export interface GrammarResult extends AcademicResultBase {
  correctedText: string
  issues: LanguageIssue[]
  score: number
}

export interface StyleResult extends AcademicResultBase {
  improvedText: string
  changes: string[]
}

export interface ParaphraseResult extends AcademicResultBase {
  paraphrased: string
  alternatives: string[]
}

export interface AIStatus {
  activeProvider: string
  llmEnabled: boolean
  providers: { name: string; model: string; isConfigured: boolean }[]
}
