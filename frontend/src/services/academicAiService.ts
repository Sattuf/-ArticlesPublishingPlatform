import api from './api'
import type {
  AcademicOptions,
  AcademicSource,
  AIStatus,
  ConceptsResult,
  Difficulty,
  GrammarResult,
  ParaphraseMode,
  ParaphraseResult,
  QuestionsResult,
  QuestionType,
  StyleGoal,
  StyleResult,
  SummaryLength,
  SummaryResult,
} from '../types/academic'

// LLM calls on long texts can take a while.
const LLM_TIMEOUT = 120_000

async function post<T>(path: string, body: object): Promise<T> {
  const { data } = await api.post<T>(`/academic-ai/${path}`, body, { timeout: LLM_TIMEOUT })
  return data
}

/** Client for the LLM-powered academic tools (api/academic-ai). */
const academicAiService = {
  status: async (): Promise<AIStatus> => (await api.get<AIStatus>('/academic-ai/status')).data,

  summarize: (source: AcademicSource, length: SummaryLength = 'medium', options: AcademicOptions = {}) =>
    post<SummaryResult>('summarize', { ...source, ...options, length }),

  concepts: (source: AcademicSource, maxConcepts = 10, options: AcademicOptions = {}) =>
    post<ConceptsResult>('concepts', { ...source, ...options, maxConcepts }),

  questions: (
    source: AcademicSource,
    count = 5,
    types: QuestionType[] = ['multiple_choice', 'true_false', 'open_ended'],
    difficulty: Difficulty = 'medium',
    options: AcademicOptions = {},
  ) => post<QuestionsResult>('questions', { ...source, ...options, count, types, difficulty }),

  grammar: (source: AcademicSource, options: AcademicOptions = {}) =>
    post<GrammarResult>('grammar', { ...source, ...options }),

  style: (source: AcademicSource, goal: StyleGoal = 'academic', options: AcademicOptions = {}) =>
    post<StyleResult>('style', { ...source, ...options, goal }),

  paraphrase: (source: AcademicSource, mode: ParaphraseMode = 'academic', options: AcademicOptions = {}) =>
    post<ParaphraseResult>('paraphrase', { ...source, ...options, mode }),
}

export default academicAiService
