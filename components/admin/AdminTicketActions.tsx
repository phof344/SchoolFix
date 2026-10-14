'use client'

import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { AssignTicketModal } from './AssignTicketModal'
import { ConfirmDeleteModal } from './ConfirmDeleteModal'
import { AdminStatusModal } from './AdminStatusModal'
import { PostProgressModal } from '../maintenance/PostProgressModal'
import { Ticket } from '@/lib/types/database'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'react-hot-toast'
import { useRouter } from 'next/navigation'

interface AdminTicketActionsProps {
  ticket: Ticket
  onUpdate?: () => void
  onDeleted?: () => void
  onActionComplete?: () => void
}

export function AdminTicketActions({
  ticket,
  onUpdate,
  onDeleted,
  onActionComplete,
}: AdminTicketActionsProps) {
  const [showAssign, setShowAssign] = useState(false)
  const [showDelete, setShowDelete] = useState(false)
  const [showStatusUpdate, setShowStatusUpdate] = useState(false)
  const [showProgress, setShowProgress] = useState(false)
  // post_progress_step() only accepts assigned / in-progress tickets.
  const canPostProgress = ticket.status === 'assigned' || ticket.status === 'in_progress'
  const [deleting, setDeleting] = useState(false)
  const [currentUserId, setCurrentUserId] = useState<string | null>(null)
  const router = useRouter()

  useEffect(() => {
    createClient()
      .auth.getUser()
      .then(({ data }) => setCurrentUserId(data.user?.id ?? null))
  }, [])

  const handleDelete = async () => {
    setDeleting(true)
    const supabase = createClient()
    const { error } = await supabase.from('tickets').delete().eq('id', ticket.id)
    if (error) {
      toast.error('Could not delete the ticket. Please try again.')
    } else {
      toast.success('Ticket deleted')
      setShowDelete(false)
      if (onUpdate) onUpdate()
      if (onDeleted) {
        onDeleted()
      } else {
        router.push('/admin/tickets')
      }
    }
    setDeleting(false)
  }

  const handleStatusClose = () => {
    setShowStatusUpdate(false)
    if (onUpdate) onUpdate()
    if (onActionComplete) onActionComplete()
  }

  const handleAssignClose = () => {
    setShowAssign(false)
    if (onUpdate) onUpdate()
    if (onActionComplete) onActionComplete()
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button
        size="sm"
        onClick={() => setShowAssign(true)}
        disabled={!currentUserId}
        className="min-h-[44px]"
      >
        Assign
      </Button>
      <Button
        size="sm"
        onClick={() => setShowStatusUpdate(true)}
        disabled={!currentUserId}
        className="min-h-[44px]"
      >
        Update status
      </Button>
      {canPostProgress && (
        <Button size="sm" variant="secondary" onClick={() => setShowProgress(true)} className="min-h-[44px]">
          Post update
        </Button>
      )}
      <Button size="sm" variant="danger" onClick={() => setShowDelete(true)} className="min-h-[44px]">
        Delete
      </Button>

      <AssignTicketModal
        isOpen={showAssign}
        onClose={handleAssignClose}
        ticketId={ticket.id}
        userId={currentUserId ?? ''}
        currentStatus={ticket.status}
      />

      <AdminStatusModal
        isOpen={showStatusUpdate}
        onClose={handleStatusClose}
        ticketId={ticket.id}
        userId={currentUserId ?? ''}
        currentStatus={ticket.status}
        hasAssignee={!!ticket.assigned_to}
      />

      <PostProgressModal
        isOpen={showProgress}
        onClose={() => setShowProgress(false)}
        ticketId={ticket.id}
        onPosted={() => {
          if (onUpdate) onUpdate()
          if (onActionComplete) onActionComplete()
        }}
      />

      <ConfirmDeleteModal
        isOpen={showDelete}
        onClose={() => setShowDelete(false)}
        onConfirm={handleDelete}
        title="Delete ticket"
        message="Are you sure you want to delete this ticket? This action cannot be undone."
        loading={deleting}
      />
    </div>
  )
}
