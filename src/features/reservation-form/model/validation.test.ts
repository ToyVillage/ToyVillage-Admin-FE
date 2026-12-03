import { afterEach, describe, expect, it, vi } from 'vitest'
import { emptyReservationFormValue } from './types'
import type { ReservationFormValue } from './types'
import {
  isSectionComplete,
  scrollToFirstError,
  sectionRequiredKeys,
  validateReservationForm,
} from './validation'

// 모든 필수 필드가 올바르게 채워진 폼.
const validForm: ReservationFormValue = {
  groupName: '토이빌리지 유치원',
  region: '서울',
  counselDate: '2026-10-01',
  reserverName: '홍길동',
  representativeContact: '010-1234-5678',
  headcount: '30',
  guideCount: '3',
  admissionFee: '10000',
  visitDate: '2026-10-20',
  visitTime: '1000',
  exitTime: '1200',
  surveyCount: '2',
  surveyDate: '2026-10-10',
  surveyEnterTime: '1400',
  surveyExitTime: '1500',
}

function withValues(
  overrides: Partial<ReservationFormValue>,
): ReservationFormValue {
  return { ...validForm, ...overrides }
}

describe('validateReservationForm — 필수값', () => {
  it('모든 필수 필드가 채워지면 에러가 없다', () => {
    expect(validateReservationForm(validForm)).toEqual({})
  })

  it('빈 폼은 종류별 문구로 모든 필수 필드에 에러를 낸다', () => {
    expect(validateReservationForm(emptyReservationFormValue)).toEqual({
      groupName: '내용을 입력해주세요!',
      region: '내용을 입력해주세요!',
      counselDate: '날짜를 선택해주세요!',
      reserverName: '내용을 입력해주세요!',
      representativeContact: '내용을 입력해주세요!',
      headcount: '내용을 입력해주세요!',
      guideCount: '내용을 입력해주세요!',
      admissionFee: '내용을 입력해주세요!',
      visitDate: '날짜를 선택해주세요!',
      visitTime: '시간을 입력해주세요!',
      exitTime: '시간을 입력해주세요!',
      surveyCount: '내용을 입력해주세요!',
      surveyDate: '날짜를 선택해주세요!',
      surveyEnterTime: '시간을 입력해주세요!',
      surveyExitTime: '시간을 입력해주세요!',
    })
  })

  it('공백만 있는 값은 빈 값으로 본다', () => {
    expect(
      validateReservationForm(
        withValues({ groupName: '   ', visitDate: ' ', visitTime: '  ' }),
      ),
    ).toEqual({
      groupName: '내용을 입력해주세요!',
      visitDate: '날짜를 선택해주세요!',
      visitTime: '시간을 입력해주세요!',
    })
  })

  it('비어 있는 필드에만 에러를 낸다', () => {
    expect(validateReservationForm(withValues({ region: '' }))).toEqual({
      region: '내용을 입력해주세요!',
    })
  })

  it('현재 동작 고정: 수치 칸은 숫자인지 보지 않는다', () => {
    expect(
      validateReservationForm(
        withValues({ headcount: '0', guideCount: 'abc', admissionFee: '-1' }),
      ),
    ).toEqual({})
  })
})

describe('validateReservationForm — 시간 형식(24시간제)', () => {
  it.each(['0000', '2359', '0959', '1200'])('%s 는 통과한다', (time) => {
    expect(
      validateReservationForm(
        withValues({ visitTime: '0000', exitTime: time }),
      ),
    ).toEqual({})
  })

  it.each([
    ['2400', '시 24 이상'],
    ['3000', '시 범위 밖'],
    ['1060', '분 60 이상'],
    ['0099', '분 범위 밖'],
  ])('%s(%s)는 `시간을 확인해주세요!`', (time) => {
    expect(
      validateReservationForm(
        withValues({ visitTime: '0000', exitTime: time }),
      ),
    ).toEqual({ exitTime: '시간을 확인해주세요!' })
  })

  it('자릿수가 모자라면 오른쪽을 0으로 채워 판정한다(`1` → 10:00)', () => {
    expect(
      validateReservationForm(withValues({ visitTime: '1', exitTime: '12' })),
    ).toEqual({})
    // `3` 은 30:00 으로 보여 거부된다.
    expect(validateReservationForm(withValues({ exitTime: '3' }))).toEqual({
      exitTime: '시간을 확인해주세요!',
    })
    // `125` 는 12:50 이다.
    expect(
      validateReservationForm(
        withValues({ visitTime: '1240', exitTime: '125' }),
      ),
    ).toEqual({})
  })

  it('현재 동작 고정: 숫자 아닌 글자는 빼고 앞 4자리만 본다', () => {
    expect(
      validateReservationForm(
        withValues({ visitTime: '10:00', exitTime: '12:00' }),
      ),
    ).toEqual({})
    // 앞 4자리 1200 만 보므로 뒤의 99 는 무시된다.
    expect(validateReservationForm(withValues({ exitTime: '120099' }))).toEqual(
      {},
    )
  })

  it('숫자가 하나도 없는 시간은 `시간을 확인해주세요!`', () => {
    expect(
      validateReservationForm(withValues({ surveyEnterTime: 'ab' })),
    ).toEqual({ surveyEnterTime: '시간을 확인해주세요!' })
  })

  it('시간이 아닌 필드는 시간 형식 검사를 하지 않는다', () => {
    expect(validateReservationForm(withValues({ headcount: '9999' }))).toEqual(
      {},
    )
  })
})

describe('validateReservationForm — 입장·퇴장 순서', () => {
  it('방문 퇴장이 입장보다 빠르면 퇴장 칸에 에러를 낸다', () => {
    expect(
      validateReservationForm(
        withValues({ visitTime: '1300', exitTime: '1259' }),
      ),
    ).toEqual({ exitTime: '퇴장 시간은 입장 시간보다 빠를 수 없습니다.' })
  })

  it('사전답사 퇴장이 입장보다 빠르면 퇴장 칸에 에러를 낸다', () => {
    expect(
      validateReservationForm(
        withValues({ surveyEnterTime: '1500', surveyExitTime: '0900' }),
      ),
    ).toEqual({
      surveyExitTime: '퇴장 시간은 입장 시간보다 빠를 수 없습니다.',
    })
  })

  it('시가 같아도 분으로 비교한다', () => {
    expect(
      validateReservationForm(
        withValues({ visitTime: '1030', exitTime: '1029' }),
      ),
    ).toEqual({ exitTime: '퇴장 시간은 입장 시간보다 빠를 수 없습니다.' })
  })

  it('현재 동작 고정: 입장과 퇴장이 같으면 통과한다', () => {
    expect(
      validateReservationForm(
        withValues({ visitTime: '1000', exitTime: '1000' }),
      ),
    ).toEqual({})
  })

  it('자릿수가 모자란 값도 화면에 보이는 시각으로 비교한다(`1` = 10:00)', () => {
    expect(
      validateReservationForm(withValues({ visitTime: '1', exitTime: '0930' })),
    ).toEqual({ exitTime: '퇴장 시간은 입장 시간보다 빠를 수 없습니다.' })
  })

  // 아래 값들은 형식 에러를 무시하고 비교하면 순서 에러가 나는 조합이다.
  it('입장이 형식 에러면 퇴장 칸에 순서 에러를 덧붙이지 않는다', () => {
    expect(
      validateReservationForm(
        withValues({ visitTime: '9999', exitTime: '1000' }),
      ),
    ).toEqual({ visitTime: '시간을 확인해주세요!' })
  })

  it('퇴장이 형식 에러면 그 문구를 순서 에러로 덮어쓰지 않는다', () => {
    expect(
      validateReservationForm(
        withValues({ visitTime: '1300', exitTime: '0960' }),
      ),
    ).toEqual({ exitTime: '시간을 확인해주세요!' })
  })
})

describe('isSectionComplete', () => {
  it('섹션 필수 키는 화면 섹션 구성과 같다', () => {
    expect(sectionRequiredKeys).toEqual({
      counsel: [
        'groupName',
        'region',
        'counselDate',
        'reserverName',
        'representativeContact',
      ],
      visit: [
        'headcount',
        'guideCount',
        'admissionFee',
        'visitDate',
        'visitTime',
        'exitTime',
      ],
      survey: [
        'surveyCount',
        'surveyDate',
        'surveyEnterTime',
        'surveyExitTime',
      ],
    })
  })

  it('섹션의 필수 필드가 모두 채워지면 완료다', () => {
    expect(isSectionComplete(validForm, 'counsel')).toBe(true)
    expect(isSectionComplete(validForm, 'visit')).toBe(true)
    expect(isSectionComplete(validForm, 'survey')).toBe(true)
  })

  it('하나라도 비거나 공백뿐이면 미완료다', () => {
    expect(isSectionComplete(withValues({ region: '' }), 'counsel')).toBe(false)
    expect(isSectionComplete(withValues({ exitTime: '  ' }), 'visit')).toBe(
      false,
    )
    expect(isSectionComplete(withValues({ surveyDate: '' }), 'survey')).toBe(
      false,
    )
  })

  it('다른 섹션의 빈 필드는 영향을 주지 않는다', () => {
    expect(isSectionComplete(withValues({ surveyCount: '' }), 'counsel')).toBe(
      true,
    )
  })

  it('현재 동작 고정: 형식이 틀린 시간도 채워져 있으면 완료다', () => {
    expect(isSectionComplete(withValues({ visitTime: '9999' }), 'visit')).toBe(
      true,
    )
  })
})

describe('scrollToFirstError', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('다음 프레임에 문서상 첫 에러 필드를 화면 가운데로 부드럽게 스크롤한다', () => {
    const scrollIntoView = vi.fn()
    const querySelector = vi.fn(() => ({ scrollIntoView }))
    let frame: FrameRequestCallback | undefined
    vi.stubGlobal('document', { querySelector })
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      frame = callback
      return 1
    })

    scrollToFirstError()
    expect(querySelector).not.toHaveBeenCalled()

    frame?.(0)
    expect(querySelector).toHaveBeenCalledWith('[data-field-error="true"]')
    expect(scrollIntoView).toHaveBeenCalledWith({
      behavior: 'smooth',
      block: 'center',
    })
  })

  it('에러 필드가 없으면 아무것도 하지 않는다', () => {
    vi.stubGlobal('document', { querySelector: () => null })
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      callback(0)
      return 1
    })

    expect(() => scrollToFirstError()).not.toThrow()
  })
})
