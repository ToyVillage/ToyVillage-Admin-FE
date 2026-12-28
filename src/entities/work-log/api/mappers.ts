import type {
  WorkLogFormDraft,
  WorkLogFormDraftQuestion,
  WorkLogFormEditorType,
  WorkLogQuestionType,
  WorkLogSheetColumn,
  WorkLogSheetRow,
  WorkLogSheetValue,
} from '../model/types'
import type {
  WorkLogAnswerResponse,
  WorkLogSectionResponse,
  WorkLogServerQuestionType,
  WorkLogTemplateCreateQuestion,
  WorkLogTemplateCreateRequest,
  WorkLogTemplateDetailResponse,
} from './types'

// 명세의 질문 유형 → 일지 시트 열 유형.
// `SHORT_TEXT`·`LONG_TEXT` 는 명세 enum 에는 없지만 상세 응답 예시에 나와 함께 받는다.
const sheetTypeByServerType: Record<string, WorkLogQuestionType> = {
  TEXT: 'LONG_TEXT',
  SHORT_TEXT: 'SHORT_TEXT',
  LONG_TEXT: 'LONG_TEXT',
  MULTIPLE_CHOICE: 'CHOICE',
  CHECK_BOX: 'CHECKBOX',
  FILE_UPLOAD: 'FILE',
}

// 명세의 질문 유형 → 양식 화면(상세·편집기) 유형.
export const formTypeByServerType: Record<string, WorkLogFormEditorType> = {
  TEXT: 'TEXT',
  SHORT_TEXT: 'TEXT',
  LONG_TEXT: 'TEXT',
  MULTIPLE_CHOICE: 'CHOICE',
  CHECK_BOX: 'CHECKBOX',
  FILE_UPLOAD: 'FILE',
}

const serverTypeByFormType: Record<
  WorkLogFormEditorType,
  WorkLogServerQuestionType
> = {
  TEXT: 'TEXT',
  CHOICE: 'MULTIPLE_CHOICE',
  CHECKBOX: 'CHECK_BOX',
  FILE: 'FILE_UPLOAD',
}

// 기타 보기의 보기명은 고정이다. 양식을 만드는 쪽은 값을 입력하지 않는다.
const etcOptionContent = '기타'

export function toDraftQuestion(
  question: WorkLogTemplateDetailResponse['questions'][number],
): WorkLogFormDraftQuestion {
  return {
    id: String(question.questionId),
    label: question.question,
    type: formTypeByServerType[question.questionType] ?? 'TEXT',
    required: question.required === true,
    // 기타 보기의 보기명(`기타`)은 고정값이라 편집기에서는 비워 둔다.
    options: question.options.map((option) => ({
      id: String(option.optionId),
      value: option.etcOption ? '' : option.content,
      isEtc: option.etcOption,
    })),
  }
}

export function toTemplateCreateRequest(
  draft: WorkLogFormDraft,
): WorkLogTemplateCreateRequest {
  const templateTitle = draft.name.trim()

  if (templateTitle.length === 0) {
    throw new Error('양식명을 입력해 주세요.')
  }

  if (draft.zones.length === 0) {
    throw new Error('구역을 하나 이상 추가해 주세요.')
  }

  if (draft.questions.length === 0) {
    throw new Error('질문을 하나 이상 추가해 주세요.')
  }

  return {
    templateTitle,
    sections: draft.zones.map((zone) => zone.label),
    questions: draft.questions.map(toCreateQuestion),
  }
}

function toCreateQuestion(
  question: WorkLogFormDraft['questions'][number],
): WorkLogTemplateCreateQuestion {
  if (question.type === null) {
    throw new Error('질문 유형을 선택해 주세요.')
  }

  const questionType = serverTypeByFormType[question.type]
  const options = question.options.map((option) => ({
    content: option.isEtc ? etcOptionContent : option.value.trim(),
    etcOption: option.isEtc,
  }))

  // 객관식·체크박스는 보기가 하나 이상이어야 한다(400 방지).
  if (
    (questionType === 'MULTIPLE_CHOICE' || questionType === 'CHECK_BOX') &&
    options.length === 0
  ) {
    throw new Error('객관식·체크박스 질문은 보기를 하나 이상 등록해야 합니다.')
  }

  return {
    question: question.label.trim(),
    questionType,
    required: question.required,
    options,
  }
}

// 시트 열은 질문이다. 답변이 없는 구역이 있어 모든 구역을 훑어 처음 나온 순서로 모은다.
export function toSheetColumns(
  sections: WorkLogSectionResponse[],
): WorkLogSheetColumn[] {
  const columns = new Map<string, WorkLogSheetColumn>()

  for (const section of sections) {
    for (const answer of section.answers) {
      const id = String(answer.questionId)
      if (columns.has(id)) continue

      columns.set(id, {
        id,
        label: answer.question,
        type: sheetTypeByServerType[answer.questionType] ?? 'LONG_TEXT',
        required: answer.required === true,
      })
    }
  }

  return [...columns.values()]
}

// 시트 행은 구역이다. 답변이 없는 질문은 값이 없다.
export function toSheetRow(section: WorkLogSectionResponse): WorkLogSheetRow {
  const values: WorkLogSheetRow['values'] = {}

  for (const answer of section.answers) {
    values[String(answer.questionId)] = toSheetValue(answer)
  }

  return { zone: section.sectionName, values }
}

function toSheetValue(answer: WorkLogAnswerResponse): WorkLogSheetValue {
  const picked = answer.options.map(
    (option) => option.etcText ?? option.content,
  )

  if (answer.questionType === 'CHECK_BOX') return picked
  if (answer.questionType === 'MULTIPLE_CHOICE') return picked[0] ?? null
  // 파일 답변은 첨부 칩으로 그린다(파일명 + 다운로드).
  if (answer.questionType === 'FILE_UPLOAD') return answer.file ?? null

  return answer.answerText
}
