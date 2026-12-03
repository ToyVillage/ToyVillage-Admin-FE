import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  calendarYearSpan,
  clampCalendarDate,
  daysInMonth,
  formatIsoDate,
  formatIsoDateWithWeekday,
  shiftIsoDate,
  toIsoDate,
  todayCalendarDate,
} from './calendarDate'

describe('calendarYearSpan', () => {
  it('년 선택지는 최근 5개 연도다', () => {
    expect(calendarYearSpan).toBe(5)
  })
})

describe('todayCalendarDate', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('오늘 날짜를 1부터 세는 월로 돌려준다', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 0, 31, 12, 0))
    expect(todayCalendarDate()).toEqual({ year: 2026, month: 1, day: 31 })
  })

  it('현재 동작 고정: 로컬 시간대 날짜를 쓴다(UTC 15시 = KST 다음 날 0시)', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-31T15:00:00Z'))
    expect(todayCalendarDate()).toEqual({ year: 2027, month: 1, day: 1 })
  })
})

describe('daysInMonth', () => {
  it.each([
    [2026, 1, 31],
    [2026, 2, 28],
    [2024, 2, 29],
    [2000, 2, 29],
    [1900, 2, 28],
    [2026, 4, 30],
    [2026, 12, 31],
  ])('%i년 %i월은 %i일까지다', (year, month, expected) => {
    expect(daysInMonth(year, month)).toBe(expected)
  })
})

describe('clampCalendarDate', () => {
  it('그 달에 없는 일은 그 달의 마지막 날로 보정한다', () => {
    expect(clampCalendarDate({ year: 2026, month: 2, day: 31 })).toEqual({
      year: 2026,
      month: 2,
      day: 28,
    })
    expect(clampCalendarDate({ year: 2024, month: 2, day: 30 })).toEqual({
      year: 2024,
      month: 2,
      day: 29,
    })
  })

  it('그 달에 있는 일은 그대로 둔다(마지막 날 포함)', () => {
    const lastDay = { year: 2026, month: 4, day: 30 }
    expect(clampCalendarDate(lastDay)).toEqual(lastDay)
    expect(clampCalendarDate({ year: 2026, month: 4, day: 1 })).toEqual({
      year: 2026,
      month: 4,
      day: 1,
    })
  })
})

describe('toIsoDate', () => {
  it('월·일을 두 자리로 채운 YYYY-MM-DD 로 만든다', () => {
    expect(toIsoDate({ year: 2026, month: 3, day: 7 })).toBe('2026-03-07')
    expect(toIsoDate({ year: 2026, month: 12, day: 25 })).toBe('2026-12-25')
  })
})

describe('formatIsoDate', () => {
  it('YYYY-MM-DD 를 YYYY.MM.DD 로 바꾼다', () => {
    expect(formatIsoDate('2026-10-20')).toBe('2026.10.20')
  })

  it('뒤에 붙은 시간은 버린다', () => {
    expect(formatIsoDate('2026-10-20T09:30:00')).toBe('2026.10.20')
    expect(formatIsoDate('2026-10-20 09:30:00')).toBe('2026.10.20')
  })
})

describe('shiftIsoDate', () => {
  it('날수를 더하고 뺀다', () => {
    expect(shiftIsoDate('2026-10-20', 1)).toBe('2026-10-21')
    expect(shiftIsoDate('2026-10-20', -1)).toBe('2026-10-19')
    expect(shiftIsoDate('2026-10-20', 0)).toBe('2026-10-20')
  })

  it('달·해 경계를 넘는다', () => {
    expect(shiftIsoDate('2026-01-31', 1)).toBe('2026-02-01')
    expect(shiftIsoDate('2026-03-01', -1)).toBe('2026-02-28')
    expect(shiftIsoDate('2024-03-01', -1)).toBe('2024-02-29')
    expect(shiftIsoDate('2026-12-31', 1)).toBe('2027-01-01')
    expect(shiftIsoDate('2027-01-01', -1)).toBe('2026-12-31')
  })
})

describe('formatIsoDateWithWeekday', () => {
  it('날짜 이동 칸 표기 `2026. 10. 20 (화)` 로 만든다', () => {
    expect(formatIsoDateWithWeekday('2026-10-20')).toBe('2026. 10. 20 (화)')
  })

  it.each([
    ['2026-10-18', '2026. 10. 18 (일)'],
    ['2026-10-19', '2026. 10. 19 (월)'],
    ['2026-10-21', '2026. 10. 21 (수)'],
    ['2026-10-22', '2026. 10. 22 (목)'],
    ['2026-10-23', '2026. 10. 23 (금)'],
    ['2026-10-24', '2026. 10. 24 (토)'],
    ['2026-03-05', '2026. 03. 05 (목)'],
  ])('%s → %s', (isoDate, expected) => {
    expect(formatIsoDateWithWeekday(isoDate)).toBe(expected)
  })
})
