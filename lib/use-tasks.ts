import { useState, useEffect } from "react"
import { useBrand } from "@/lib/brand-context"
import type { Task } from "@/lib/brand-structure"

export function useTasks() {
  const { currentBrand } = useBrand()
  const [tasks, setTasks] = useState<Task[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setIsLoading(true)
    setError(null)

    ;(async () => {
      try {
        const res = await fetch(`/api/tasks${currentBrand ? `?brandSlug=${encodeURIComponent(currentBrand)}` : ""}`)
        const result = await res.json()

        if (!res.ok) {
          const errorMessage = result?.message || result?.error || JSON.stringify(result)
          setError(`Failed to load tasks: ${errorMessage}`)
          setTasks([])
        } else {
          const serverTasks: Task[] = (result.tasks || []).map((serverTask: any) => ({
            id: serverTask.id,
            title: serverTask.title || "",
            dueDate: serverTask.due_date || serverTask.dueDate || "",
            owner: serverTask.owner_name || "",
            status: serverTask.status || "pending",
            priority: serverTask.priority || "medium",
          }))
          setTasks(serverTasks)
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to fetch tasks")
        setTasks([])
      } finally {
        setIsLoading(false)
      }
    })()
  }, [currentBrand])

  const addTask = (task: Partial<Task>) => {
    ;(async () => {
      try {
        const payload = {
          title: task.title,
          dueDate: task.dueDate,
          ownerId: (task as any).ownerId ?? null,
          ownerName: (task as any).ownerName ?? task.owner,
          brandSlug: currentBrand || null,
          priority: task.priority || "medium",
          status: task.status || "pending",
        }

        const res = await fetch("/api/tasks", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        })

        const result = await res.json()
        if (!res.ok) {
          const errorMessage = result?.message || result?.error || JSON.stringify(result)
          console.error(`Failed to save task to server (status ${res.status}): ${errorMessage}`)
          return
        }

        const serverTask = result.task
        if (!serverTask || !serverTask.id) {
          console.error("Saved task response missing id:", serverTask)
          return
        }

        const newTask: Task = {
          id: serverTask.id,
          title: serverTask.title || "",
          dueDate: serverTask.due_date || serverTask.dueDate || "",
          owner: serverTask.owner_name || task.owner || "",
          status: serverTask.status || "pending",
          priority: serverTask.priority || "medium",
        }
        setTasks([...tasks, newTask])
      } catch (err) {
        console.error("Error saving task:", err)
      }
    })()
  }

  const updateTask = (id: string, updates: Partial<Task>) => {
    const prevTasks = tasks
    const prevTask = tasks.find((t) => t.id === id) || null

    // Optimistic UI update
    setTasks(tasks.map((t) => (t.id === id ? { ...t, ...updates } : t)))

    ;(async () => {
      try {
        // Build payload for API (map fields to server names)
        const payload: any = {}
        if (updates.title !== undefined) payload.title = updates.title
        if (updates.dueDate !== undefined) payload.dueDate = updates.dueDate
        if (updates.owner !== undefined) payload.ownerName = updates.owner
        if (updates.priority !== undefined) payload.priority = updates.priority
        if (updates.status !== undefined) payload.status = (updates.status as any) === "completed" ? "done" : (updates.status as any)

        // If there's nothing to send, skip network call
        if (Object.keys(payload).length === 0) return

        if (!id) {
          console.error("updateTask: missing id, aborting PATCH", { id, updates })
          return
        }

       // debugger;
        console.log("updateTask: PATCH /api/tasks/", id, payload)
        const res = await fetch(`/api/tasks/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        })

        const result = await res.json()
        if (!res.ok) {
          const errorMessage = result?.message || result?.error || JSON.stringify(result)
          console.error(`Failed to persist task update (status ${res.status}): ${errorMessage}`)
          // rollback
          setTasks(prevTasks)
        }
      } catch (err) {
        console.error("Error persisting task update:", err)
        setTasks(prevTasks)
      }
    })()
  }

  const deleteTask = (id: string) => {
    setTasks(tasks.filter((t) => t.id !== id))
  }

  const completeTask = (id: string) => {
    const currentTask = tasks.find((t) => t.id === id)
    if (!currentTask || !currentTask.id) {
      console.error("Cannot complete task: invalid task id", id)
      return
    }

    const currentStatus = (currentTask.status as any)
    const updatedStatus = (currentStatus === "completed" || currentStatus === "done") ? "pending" : "completed"

    updateTask(id, { status: updatedStatus })

    ;(async () => {
      try {
        console.log("Updating task status, sending PATCH to /api/tasks/", id, { currentTask })
        const payloadStatus = updatedStatus === "completed" ? "done" : updatedStatus
        const res = await fetch(`/api/tasks/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: payloadStatus }),
        })

        const result = await res.json()
        if (!res.ok) {
          const errorMessage = result?.message || result?.error || JSON.stringify(result)
          console.error(
            `Failed to update task status on server (status ${res.status}): ${errorMessage}`
          )
          updateTask(id, { status: currentStatus })
        }
      } catch (err) {
        console.error("Error updating task status:", err)
        updateTask(id, { status: currentStatus })
      }
    })()
  }

  return {
    tasks,
    isLoading,
    error,
    addTask,
    updateTask,
    deleteTask,
    completeTask,
  }
}
