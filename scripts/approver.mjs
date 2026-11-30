// approver.mjs — 퍼블리싱·API 하네스가 함께 쓰는 승인자 확인.
// 승인은 개발자가 자기 터미널에서 직접 한다. 승인자는 git 사용자 이름이고 승인자 목록에 있어야 한다.

import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

// 이 환경 변수가 설정돼 있으면(빈 문자열 포함) AI 세션 안에서 실행된 것으로 보고 승인을 거부한다.
const aiSessionEnvNames = ['CLAUDECODE']

export function readGitUserName(root) {
  const result = spawnSync('git', ['-C', root, 'config', 'user.name'], {
    encoding: 'utf8',
  })
  return result.status === 0 ? result.stdout.trim() : ''
}

export function approversPath(root) {
  return join(root, 'harness', 'api', 'approvers.json')
}

export function readApprovers(root) {
  const path = approversPath(root)
  if (!existsSync(path)) throw new Error(`승인자 목록 없음: ${path}`)
  return JSON.parse(readFileSync(path, 'utf8'))
}

export function resolveApprover({
  root,
  env = process.env,
  gitUserName = readGitUserName(root),
}) {
  const aiSession = aiSessionEnvNames.find((name) => env[name] !== undefined)
  if (aiSession) {
    throw new Error(
      `AI 세션(${aiSession})에서는 승인할 수 없음 — 개발자가 직접 터미널에서 실행`,
    )
  }
  if (!gitUserName) {
    throw new Error('git user.name 없음 — git config user.name 설정 필요')
  }
  if (!readApprovers(root).includes(gitUserName)) {
    throw new Error(
      `승인자 목록(harness/api/approvers.json)에 없는 git 사용자: ${gitUserName}`,
    )
  }
  return gitUserName
}
