import { useCallback } from 'react'
import styled from '@emotion/styled'
import { useNavigate } from 'react-router-dom'
import { TaskForm } from '@/features/create-task'
import { useFormLeaveGuard } from '@/shared/lib'
import { LeaveConfirmationDialog } from '@/shared/ui'
import { TaskBackLink } from './ui/TaskBackLink'

export function CreateTaskPage() {
  const navigate = useNavigate()
  const { blocker, setIsDirty, allowNavigation } = useFormLeaveGuard()

  // 생성 성공으로 목록에 돌아오면 목록이 `데이터 생성에 성공했습니다` 토스트를 띄운다.
  const handleCompleted = useCallback(() => {
    allowNavigation()
    navigate('/tasks', { state: { toast: 'create-success' } })
  }, [allowNavigation, navigate])

  return (
    <Page>
      <Content>
        <TaskBackLink />
        <TaskForm
          mode="create"
          onCompleted={handleCompleted}
          onDirtyChange={setIsDirty}
        />
      </Content>
      {blocker.state === 'blocked' && (
        <LeaveConfirmationDialog
          onCancel={blocker.reset}
          onConfirm={blocker.proceed}
        />
      )}
    </Page>
  )
}

const Page = styled.main`
  min-height: 100vh;
  padding: 0 32px 32px;
  background: ${({ theme }) => theme.colors.background};
  font-family: ${({ theme }) => theme.font.body};
`

const Content = styled.div`
  display: flex;
  width: min(100%, 1320px);
  flex-direction: column;
  gap: 32px;
  margin: 0 auto;
  padding-top: 75px;
`
