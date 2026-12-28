import { isAxiosError } from 'axios'
import { api } from '@/shared/api/axios'
import type {
  WorkLog,
  WorkLogDetail,
  WorkLogForm,
  WorkLogFormDetail,
  WorkLogFormDraft,
} from '../model/types'
import {
  isMessageResponse,
  isPageResponse,
  isTemplateCreateResponse,
  isWorkLogDetailResponse,
  isWorkLogListItem,
  isWorkLogTemplateDetailResponse,
  isWorkLogTemplateListItem,
} from './guards'
import {
  formTypeByServerType,
  toDraftQuestion,
  toSheetColumns,
  toSheetRow,
  toTemplateCreateRequest,
} from './mappers'
import type {
  WorkLogMessageResponse,
  WorkLogQueryAllRequest,
  WorkLogQueryRequest,
  WorkLogTemplateCreateResponse,
  WorkLogTemplateDetailResponse,
  WorkLogTemplateQueryAllRequest,
  WorkLogTemplateQueryRequest,
} from './types'

export interface WorkLogListPage {
  items: WorkLog[]
  totalPages: number
  totalElements: number
}

interface WorkLogFormListPage {
  items: WorkLogForm[]
  totalPages: number
  totalElements: number
}

// WORK_LOG_QUERY_ALL — 해당 날짜에 작성된 모든 직원의 업무일지(관리자 전용).
export async function getWorkLogs({
  date,
  templateId,
  page,
  size,
}: WorkLogQueryAllRequest): Promise<WorkLogListPage> {
  assertIsoDate(date)
  if (templateId !== undefined) assertId(templateId, '업무일지 양식')
  assertPaging(page, size)

  // templateId 가 없으면 axios 가 파라미터를 빼고 보낸다(전체 양식).
  const { data } = await api.get<unknown>('/work-log', {
    params: { date, templateId, page, size },
  })

  if (!isPageResponse(data, isWorkLogListItem)) {
    throw new Error('업무일지 목록 조회 응답 형식이 올바르지 않습니다.')
  }

  return {
    items: data.content.map((item) => ({
      id: String(item.workLogId),
      authorName: item.writer,
      formName: item.templateTitle,
      date: item.writeAt,
    })),
    totalPages: data.totalPages,
    totalElements: data.totalElements,
  }
}

// WORK_LOG_QUERY — 작성된 답변을 구역 순서대로 묶어 시트로 만든다.
// 시트 열(질문)은 답변 순서 그대로다. 서버가 질문 순서를 정해 내려준다(백엔드 확인, 2026-09-16).
export async function getWorkLogDetail({
  workLogId,
}: WorkLogQueryRequest): Promise<WorkLogDetail> {
  assertId(workLogId, '업무일지')

  const { data } = await api.get<unknown>(`/work-log/${workLogId}`)

  if (!isWorkLogDetailResponse(data)) {
    throw new Error('업무일지 상세 조회 응답 형식이 올바르지 않습니다.')
  }

  return {
    id: String(data.workLogId),
    date: data.writeAt,
    formName: data.templateTitle,
    authorName: data.writerName,
    columns: toSheetColumns(data.sections),
    rows: data.sections.map(toSheetRow),
  }
}

// WORK_LOG_DELETE — 관리자는 모든 직원의 업무일지를 삭제할 수 있다.
export async function deleteWorkLog({
  workLogId,
}: WorkLogQueryRequest): Promise<WorkLogMessageResponse> {
  assertId(workLogId, '업무일지')

  const { data } = await api.delete<unknown>(`/work-log/${workLogId}`)

  if (!isMessageResponse(data)) {
    throw new Error('업무일지 삭제 응답 형식이 올바르지 않습니다.')
  }

  return data
}

// WORK_LOG_TEMPLATE_QUERY_ALL — date 를 보내면 그 날짜에 생성된 양식만 조회한다.
export async function getWorkLogForms({
  date,
  page,
  size,
}: WorkLogTemplateQueryAllRequest): Promise<WorkLogFormListPage> {
  if (date !== undefined) assertIsoDate(date)
  assertPaging(page, size)

  const { data } = await api.get<unknown>('/work-log/template', {
    params: { date, page, size },
  })

  if (!isPageResponse(data, isWorkLogTemplateListItem)) {
    throw new Error('업무일지 양식 목록 조회 응답 형식이 올바르지 않습니다.')
  }

  return {
    items: data.content.map((item) => ({
      id: String(item.templateId),
      name: item.templateTitle,
      authorName: item.writer ?? '',
      date: item.createdAt,
    })),
    totalPages: data.totalPages,
    totalElements: data.totalElements,
  }
}

// WORK_LOG_TEMPLATE_QUERY — 삭제된 양식은 404 다.
export async function getWorkLogFormDetail({
  workLogTemplateId,
}: WorkLogTemplateQueryRequest): Promise<WorkLogFormDetail> {
  const data = await fetchTemplateDetail(workLogTemplateId)

  return {
    id: String(data.templateId),
    name: data.templateTitle,
    questions: data.questions.map((question) => ({
      id: String(question.questionId),
      label: question.question,
      type: formTypeByServerType[question.questionType] ?? 'TEXT',
      required: question.required === true,
      options: question.options.map((option) => option.content),
    })),
    // 구역은 표로 미리보기에만 쓴다. 응답에 없어도 상세 화면은 그대로 보인다.
    zones: (data.sections ?? []).map((section) => section.sectionName),
  }
}

// WORK_LOG_TEMPLATE_QUERY — 수정 화면이 편집할 초안. 상세와 같은 응답을 쓰지만
// 기타 보기 여부와 구역 저장 여부(삭제 확인 기준)까지 살려 둔다.
export async function getWorkLogFormDraft({
  workLogTemplateId,
}: WorkLogTemplateQueryRequest): Promise<WorkLogFormDraft> {
  const data = await fetchTemplateDetail(workLogTemplateId)

  return {
    name: data.templateTitle,
    questions: data.questions.map(toDraftQuestion),
    // sectionId 는 응답 검증 대상이 아니라 화면용 id 를 따로 만든다.
    zones: (data.sections ?? []).map((section) => ({
      id: crypto.randomUUID(),
      label: section.sectionName,
      persisted: true,
    })),
  }
}

async function fetchTemplateDetail(
  workLogTemplateId: number,
): Promise<WorkLogTemplateDetailResponse> {
  assertId(workLogTemplateId, '업무일지 양식')

  const { data } = await api.get<unknown>(
    `/work-log/template/${workLogTemplateId}`,
  )

  if (!isWorkLogTemplateDetailResponse(data)) {
    throw new Error('업무일지 양식 상세 조회 응답 형식이 올바르지 않습니다.')
  }

  return data
}

// WORK_LOG_TEMPLATE_CREATE — 구역·질문 배열 순서가 그대로 정렬 순서가 된다.
export async function createWorkLogForm(
  draft: WorkLogFormDraft,
): Promise<WorkLogTemplateCreateResponse> {
  const body = toTemplateCreateRequest(draft)

  const { data } = await api.post<unknown>('/work-log/template', body)

  if (!isTemplateCreateResponse(data)) {
    throw new Error('업무일지 양식 생성 응답 형식이 올바르지 않습니다.')
  }

  return data
}

// WORK_LOG_TEMPLATE_UPDATE — 양식 전체를 다시 보낸다(생성과 같은 바디). 성공은 200 이다.
export async function updateWorkLogForm(
  { workLogTemplateId }: WorkLogTemplateQueryRequest,
  draft: WorkLogFormDraft,
): Promise<WorkLogTemplateCreateResponse> {
  assertId(workLogTemplateId, '업무일지 양식')
  const body = toTemplateCreateRequest(draft)

  const { data } = await api.patch<unknown>(
    `/work-log/template/${workLogTemplateId}`,
    body,
  )

  if (!isTemplateCreateResponse(data)) {
    throw new Error('업무일지 양식 수정 응답 형식이 올바르지 않습니다.')
  }

  return data
}

// WORK_LOG_TEMPLATE_DELETE — 소프트 삭제다. 이미 작성된 일지는 그대로 남는다.
export async function deleteWorkLogForm({
  workLogTemplateId,
}: WorkLogTemplateQueryRequest): Promise<WorkLogMessageResponse> {
  assertId(workLogTemplateId, '업무일지 양식')

  const { data } = await api.delete<unknown>(
    `/work-log/template/${workLogTemplateId}`,
  )

  if (!isMessageResponse(data)) {
    throw new Error('업무일지 양식 삭제 응답 형식이 올바르지 않습니다.')
  }

  return data
}

/** 지워진 일지·양식은 404 다. 그 외 실패(500·네트워크)와 구분해 다루기 위한 판별이다. */
export function isWorkLogNotFoundError(error: unknown): boolean {
  return isAxiosError(error) && error.response?.status === 404
}

/** 양식명이 이미 있으면 서버가 409 를 준다(WORK_LOG_TEMPLATE_EXIST). */
export function isDuplicateFormNameError(error: unknown): boolean {
  return isAxiosError(error) && error.response?.status === 409
}

function assertIsoDate(date: string): void {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new Error('조회 날짜 형식이 올바르지 않습니다.')
  }
}

// 명세는 page 를 0부터 적었지만 서버는 1부터 센다(#158).
function assertPaging(page: number, size: number): void {
  if (!Number.isSafeInteger(page) || page < 1) {
    throw new Error('페이지 번호가 올바르지 않습니다.')
  }

  if (!Number.isSafeInteger(size) || size <= 0) {
    throw new Error('페이지 크기가 올바르지 않습니다.')
  }
}

function assertId(id: number, label: string): void {
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new Error(`${label} ID가 올바르지 않습니다.`)
  }
}
