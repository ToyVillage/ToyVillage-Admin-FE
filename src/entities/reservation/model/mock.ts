import type { ReservationStatus } from './types'

// 상태 라벨(카운트 카드/필터).
export const reservationStatusLabel: Record<ReservationStatus, string> = {
  pending: '사전답사 전',
  approved: '사전답사 완료',
  rejected: '방문 완료',
}

// 카운트 카드 노출 순서.
export const reservationStatuses: ReservationStatus[] = [
  'pending',
  'approved',
  'rejected',
]
