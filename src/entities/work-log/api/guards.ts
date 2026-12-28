import type {
  PageResponse,
  WorkLogAnswerResponse,
  WorkLogDetailResponse,
  WorkLogListItemResponse,
  WorkLogMessageResponse,
  WorkLogSectionResponse,
  WorkLogTemplateCreateResponse,
  WorkLogTemplateDetailResponse,
  WorkLogTemplateListItemResponse,
} from './types'

export function isPageResponse<T>(
  value: unknown,
  isItem: (item: unknown) => item is T,
): value is PageResponse<T> {
  if (typeof value !== 'object' || value === null) return false

  const page = value as Record<string, unknown>

  return (
    Array.isArray(page.content) &&
    page.content.every(isItem) &&
    Number.isInteger(page.totalPages) &&
    Number.isInteger(page.totalElements)
  )
}

export function isWorkLogListItem(
  value: unknown,
): value is WorkLogListItemResponse {
  if (typeof value !== 'object' || value === null) return false

  const item = value as Record<string, unknown>

  return (
    Number.isInteger(item.workLogId) &&
    typeof item.writer === 'string' &&
    typeof item.writeAt === 'string' &&
    typeof item.templateTitle === 'string'
  )
}

export function isWorkLogTemplateListItem(
  value: unknown,
): value is WorkLogTemplateListItemResponse {
  if (typeof value !== 'object' || value === null) return false

  const item = value as Record<string, unknown>

  return (
    Number.isInteger(item.templateId) &&
    typeof item.templateTitle === 'string' &&
    (item.writer === undefined || typeof item.writer === 'string') &&
    typeof item.createdAt === 'string'
  )
}

export function isWorkLogDetailResponse(
  value: unknown,
): value is WorkLogDetailResponse {
  if (typeof value !== 'object' || value === null) return false

  const detail = value as Record<string, unknown>

  return (
    Number.isInteger(detail.workLogId) &&
    typeof detail.templateTitle === 'string' &&
    typeof detail.writerName === 'string' &&
    typeof detail.writeAt === 'string' &&
    Array.isArray(detail.sections) &&
    detail.sections.every(isSectionResponse)
  )
}

function isSectionResponse(value: unknown): value is WorkLogSectionResponse {
  if (typeof value !== 'object' || value === null) return false

  const section = value as Record<string, unknown>

  return (
    typeof section.sectionName === 'string' &&
    Array.isArray(section.answers) &&
    section.answers.every(isAnswerResponse)
  )
}

function isAnswerResponse(value: unknown): value is WorkLogAnswerResponse {
  if (typeof value !== 'object' || value === null) return false

  const answer = value as Record<string, unknown>

  return (
    Number.isInteger(answer.questionId) &&
    typeof answer.question === 'string' &&
    typeof answer.questionType === 'string' &&
    isOptionalBoolean(answer.required) &&
    Array.isArray(answer.options) &&
    answer.options.every(isAnswerOption)
  )
}

// 보기 배열만 확인하면 null 이나 필드가 빠진 항목이 그대로 시트로 흘러간다.
function isAnswerOption(value: unknown): boolean {
  if (typeof value !== 'object' || value === null) return false

  const option = value as Record<string, unknown>

  return (
    Number.isInteger(option.optionId) &&
    Number.isInteger(option.number) &&
    typeof option.content === 'string' &&
    typeof option.etcOption === 'boolean' &&
    (option.etcText === null || typeof option.etcText === 'string')
  )
}

export function isWorkLogTemplateDetailResponse(
  value: unknown,
): value is WorkLogTemplateDetailResponse {
  if (typeof value !== 'object' || value === null) return false

  const detail = value as Record<string, unknown>

  return (
    Number.isInteger(detail.templateId) &&
    typeof detail.templateTitle === 'string' &&
    (detail.sections === undefined ||
      (Array.isArray(detail.sections) &&
        detail.sections.every(isTemplateSection))) &&
    Array.isArray(detail.questions) &&
    detail.questions.every(isTemplateQuestion)
  )
}

function isTemplateSection(value: unknown): boolean {
  if (typeof value !== 'object' || value === null) return false

  return typeof (value as Record<string, unknown>).sectionName === 'string'
}

function isTemplateQuestion(value: unknown): boolean {
  if (typeof value !== 'object' || value === null) return false

  const question = value as Record<string, unknown>

  return (
    Number.isInteger(question.questionId) &&
    typeof question.question === 'string' &&
    typeof question.questionType === 'string' &&
    isOptionalBoolean(question.required) &&
    Array.isArray(question.options) &&
    question.options.every(isTemplateOption)
  )
}

// `required` 가 생기기 전에 만든 양식은 필드가 빠져 올 수 있다(빠지면 필수가 아니다).
function isOptionalBoolean(value: unknown): boolean {
  return value === undefined || typeof value === 'boolean'
}

function isTemplateOption(value: unknown): boolean {
  if (typeof value !== 'object' || value === null) return false

  const option = value as Record<string, unknown>

  return (
    Number.isInteger(option.optionId) &&
    Number.isInteger(option.number) &&
    typeof option.content === 'string' &&
    typeof option.etcOption === 'boolean'
  )
}

export function isTemplateCreateResponse(
  value: unknown,
): value is WorkLogTemplateCreateResponse {
  if (typeof value !== 'object' || value === null) return false

  const { templateId } = value as Record<string, unknown>
  return Number.isSafeInteger(templateId) && (templateId as number) > 0
}

export function isMessageResponse(
  value: unknown,
): value is WorkLogMessageResponse {
  if (typeof value !== 'object' || value === null) return false

  return typeof (value as Record<string, unknown>).message === 'string'
}
