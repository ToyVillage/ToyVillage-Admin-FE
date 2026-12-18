import type { FileType } from './types'

// 파일 유형 탭(전체 포함)
export const fileTypeTabs = ['전체', 'pdf', 'jpg/jpeg', 'png', '기타'] as const

// 탭 라벨 → fileType (전체는 필터 안 함)
export const tabToFileType: Record<string, FileType | null> = {
  전체: null,
  pdf: 'pdf',
  'jpg/jpeg': 'jpg',
  png: 'png',
  기타: 'etc',
}

// fileType → 테이블 pill 라벨
export const fileTypeLabel: Record<FileType, string> = {
  pdf: 'pdf',
  jpg: 'jpg/jpeg',
  png: 'png',
  etc: '기타',
}

// 생성 페이지 분류 칩(전체 제외). tabToFileType 으로 FileType 매핑.
export const resourceCategories = fileTypeTabs.slice(1)
