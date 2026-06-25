"use client"
import { useEffect, useMemo, useState } from "react"
import { Badge } from "@/components/ui/badge"
import { Calendar, ChevronDown, Flame, CheckCircle2, AlertCircle } from "lucide-react"
import { Checkbox } from "@/components/ui/checkbox"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { PowerMoveCardRedesigned } from "@/components/power-move-card-redesigned"
import { TaskCard } from "@/components/task-card"
import { TaskModal } from "@/components/task-modal"
import { useTasks } from "@/lib/use-tasks"
import { cn } from "@/lib/utils"
import { useUser } from "@/lib/user-context"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { formatDateForDB } from "@/lib/power-move-streak"
import Image from "next/image"

type TimePeriod = "today" | "this-week" | "this-month" | "this-quarter"

type IndividualDashboardProps = {
  isAdmin: boolean
  currentUserName?: string
  currentUserId?: string
}

export function IndividualDashboard({
  isAdmin,
  currentUserName = "",
  currentUserId = "",
}: IndividualDashboardProps) {
  const { currentUser, isLoading: isUserLoading } = useUser()
  const [powerMoves, setPowerMoves] = useState<any[]>([])
  const [victoryTargets, setVictoryTargets] = useState<any[]>([])
  const [isLoadingData, setIsLoadingData] = useState(true)
  const [isTrackingLoading, setIsTrackingLoading] = useState(true)
  const [selectedPeriod, setSelectedPeriod] = useState<TimePeriod>("today")
  const [cycleProgress, setCycleProgress] = useState<Record<string, number>>({})
  
  // Tasks state
  const { tasks, addTask, updateTask, deleteTask, completeTask } = useTasks()
  const [showTaskModal, setShowTaskModal] = useState(false)
  const [editingTask, setEditingTask] = useState<any>(null)

  useEffect(() => {
    let isActive = true

    const load = async () => {
      try {
        setIsLoadingData(true)
        const [pmResponse, vtResponse] = await Promise.all([
          fetch("/api/admin/power-moves", { cache: "no-store" }),
          fetch("/api/admin/victory-targets", { cache: "no-store" }),
        ])

        const pmResult = await pmResponse.json().catch(() => ({}))
        const vtResult = await vtResponse.json().catch(() => ({}))
        


        if (!isActive) return

        setPowerMoves(Array.isArray(pmResult.powerMoves) ? pmResult.powerMoves : [])
        setVictoryTargets(Array.isArray(vtResult.targets) ? vtResult.targets : [])
      } catch {
        if (!isActive) return
        setPowerMoves([])
        setVictoryTargets([])
      } finally {
        if (isActive) setIsLoadingData(false)
      }
    }

    load()

    return () => {
      isActive = false
    }
  }, [])

  const getPowerMoveOwnerId = (powerMove: any) => powerMove.owner_id ?? powerMove.ownerId ?? ""
  const getPowerMoveOwnerName = (powerMove: any) => powerMove.owner ?? powerMove.ownerName ?? ""

  const getVictoryTargetOwnerId = (target: any) => target.owner_id ?? target.ownerId ?? ""
  const getVictoryTargetOwnerName = (target: any) => target.owner ?? target.ownerName ?? ""

  const effectiveUserId = currentUser?.id || currentUserId
  const effectiveUserName = currentUser?.name || currentUserName

  const displayName = currentUser?.name || currentUserName || "—"
  const displayRole = currentUser?.role || (isAdmin ? "Admin" : "Member")
  const displayBrands = currentUser?.assignments
    ? new Set(currentUser.assignments.map((assignment) => assignment.brand)).size
    : 0
  const displayAvatar = currentUser?.avatar || ""
  const displayStreak = 0


  const myPowerMoves = isAdmin
    ? powerMoves
    : effectiveUserId || effectiveUserName
      ? powerMoves.filter((pm: any) => {
          if (effectiveUserId) {
            return getPowerMoveOwnerId(pm) === effectiveUserId
          }
          return getPowerMoveOwnerName(pm) === effectiveUserName
        })
      : []

  const myVictoryTargets = isAdmin
    ? victoryTargets
    : effectiveUserId || effectiveUserName
      ? victoryTargets.filter((vt: any) => {
          if (effectiveUserId) {
            return getVictoryTargetOwnerId(vt) === effectiveUserId
          }
          return getVictoryTargetOwnerName(vt) === effectiveUserName
        })
      : []



      

  const getTodayTarget = (pm: any) => {
    return pm.dailyTarget ?? 1
  }

  const getTodayActual = (pm: any) => {
    return pm.dailyActual ?? 0
  }
  // console.log("GetTodayActual values:", {getTodayActual});

  // Period-specific values are used only for saving tracking rows.
  // Overall Power Move progress should use cycle target/actual below.
  const getTrackingTarget = (pm: any, period: TimePeriod) => {
    switch (period) {
      case "today":
        return pm.dailyTarget ?? 1
      case "this-week":
        return pm.weeklyTarget ?? pm.targetPerCycle ?? 1
      case "this-month":
        return pm.monthlyTarget ?? pm.targetPerCycle ?? 1
      case "this-quarter":
        return pm.quarterlyTarget ?? pm.targetPerCycle ?? 1
    }
  }

  const getTrackingActual = (pm: any, period: TimePeriod) => {
    switch (period) {
      case "today":
        return pm.dailyActual ?? 0
      case "this-week":
        return pm.weeklyActual ?? 0
      case "this-month":
        return pm.monthlyActual ?? 0
      case "this-quarter":
        return pm.quarterlyActual ?? 0
    }
  }

  // Cycle-based values for overall Power Move progress.
  // targetPerCycle / weeklyTarget comes from power_moves.target_per_cycle in DB.
  // Do not replace this with tracking API target because today tracking target is usually 1.
  const getCycleTarget = (pm: any) => {
    return pm.targetPerCycle ?? pm.weeklyTarget ?? 1
  }

  console.log("GetCycleTarget values:", {getCycleTarget});

  const getCycleActual = (pm: any) => {
    //debugger;
    // return pm.progress ?? pm.weeklyActual ?? pm.currentActual ?? pm.dailyActual ?? 0
    const actual = cycleProgress[pm.id] ?? pm.progress ?? pm.weeklyActual ?? pm.currentActual ?? pm.dailyActual ?? 0
    console.log("GetCycleActual values:", {pm, actual});
    return actual
     

  }

  


  const getActualFieldForPeriod = (pm: any, period: TimePeriod) => {
    switch (period) {
      case "today":
        return "dailyActual"
      case "this-week":
        return "weeklyActual"
      case "this-month":
        return "monthlyActual"
      case "this-quarter":
        return "quarterlyActual"
    }
    return "weeklyActual"
  }

  const getTargetFieldForPeriod = (period: TimePeriod) => {
    switch (period) {
      case "today":
        return "dailyTarget"
      case "this-week":
        return "weeklyTarget"
      case "this-month":
        return "monthlyTarget"
      case "this-quarter":
        return "quarterlyTarget"
    }
    return "weeklyTarget"
  }

  const powerMoveIds = useMemo(
    () => powerMoves.map((pm) => pm.id).filter(Boolean).join(","),
    [powerMoves],
  )

  useEffect(() => {
    if (!powerMoveIds) {
      setIsTrackingLoading(false)
      return
    }

    const controller = new AbortController()
    let isActive = true

    setIsTrackingLoading(true)

    const loadTracking = async () => {
      try {
        const response = await fetch(
          `/api/power-move-tracking?period=${encodeURIComponent(selectedPeriod)}&powerMoveIds=${encodeURIComponent(
            powerMoveIds,
          )}`,
          { signal: controller.signal },
        )
        const result = await response.json().catch(() => ({}))

        if (!response.ok || !Array.isArray(result.tracking)) return

        const trackingMap = new Map<string, { actual: number; target: number }>(
          result.tracking.map((row: any) => [row.power_move_id, row]),
        )

        setPowerMoves((prev) =>
          prev.map((pm) => {
            const tracked = trackingMap.get(pm.id)
            const actualField = getActualFieldForPeriod(pm, selectedPeriod)
            const targetField = getTargetFieldForPeriod(selectedPeriod)
            const fallbackTarget =
              selectedPeriod === "today"
                ? pm.dailyTarget ?? pm.weeklyTarget ?? pm.targetPerCycle ?? 0
                : pm[targetField] ?? 0

            const nextPm: any = {
              ...pm,
              [actualField]: tracked?.actual ?? 0,
              // currentActual: tracked?.actual ?? 0,
              currentActual:
  selectedPeriod === "today"
    ? pm.currentActual ?? pm.progress ?? pm.weeklyActual ?? tracked?.actual ?? 0
    : tracked?.actual ?? 0,
              currentTarget: tracked?.target ?? fallbackTarget,
            }

            // Preserve weeklyTarget/targetPerCycle as the total cycle target from DB.
            // The tracking API may return target: 1 for today's tracking; that must not overwrite total cycles.
            if (targetField !== "weeklyTarget") {
              nextPm[targetField] = tracked?.target ?? fallbackTarget
            }

            return nextPm
          }),
        )
      } catch {
        // Ignore tracking failures
      } finally {
        if (isActive) setIsTrackingLoading(false)
      }
    }

    loadTracking()

    return () => {
      isActive = false
      controller.abort()
    }
  }, [selectedPeriod, powerMoveIds])


  useEffect(() => {
  if (!powerMoveIds) {
    setCycleProgress({})
    return
  }

  const controller = new AbortController()

  const loadCycleProgress = async () => {
    try {
      const response = await fetch(
        `/api/power-move-cycle-progress?powerMoveIds=${encodeURIComponent(powerMoveIds)}`,
        { signal: controller.signal }
      )

      const result = await response.json().catch(() => ({}))

      if (!response.ok || !Array.isArray(result.progress)) return

      const progressMap: Record<string, number> = {}

      result.progress.forEach((row: any) => {
      //  progressMap[row.power_move_id] = row.actual ?? 0
        progressMap[row.power_move_id] =     (progressMap[row.power_move_id] ?? 0) + Number(row.actual ?? 0)


     
        
      })

      setCycleProgress(progressMap)
    } catch {
      // ignore
    }
  }

  loadCycleProgress()

  return () => {
    controller.abort()
  }
}, [powerMoveIds])

  const periodData = myPowerMoves.reduce(
    (acc, pm) => {
      const target = getCycleTarget(pm)
      if (!target) return acc
      const safeActual = Math.max(getCycleActual(pm) || 0, 0)
     // const safeActual = Math.max(cycleProgress[pm.id] ?? 0, 0)
      return {
        completed: acc.completed + Math.min(safeActual, target),
        total: acc.total + target,
        target: acc.target + target,
      }
    },
    { completed: 0, total: 0, target: 0 },
  )

  const executionPercentage = periodData.total > 0 ? Math.round((periodData.completed / periodData.total) * 100) : 0

  const handleCompletePowerMove = async (id: string) => {
    
    const selectedPm = powerMoves.find((pm) => pm.id === id)
    if (!selectedPm) return

    const target = getTrackingTarget(selectedPm, selectedPeriod)
   // const actual = getTrackingActual(selectedPm, selectedPeriod)
    const actual = getCycleActual(selectedPm)
    console.log(actual, target)
    if (target <= 0) return

    const actualField = getActualFieldForPeriod(selectedPm, selectedPeriod)
  //  const nextActual = Math.min((actual || 0) + 1, target)
    const nextActual = Math.min((actual || 0) + 1, getCycleTarget(selectedPm))
    const payload = {
      powerMoveId: selectedPm.id,
      period: selectedPeriod,
      target,
      actual: nextActual,
      completedById: effectiveUserId || undefined,
    }

    setPowerMoves((prev) =>
      prev.map((pm) => {
        if (pm.id !== id) return pm

        const nextCycleActual = Math.min((getCycleActual(pm) || 0) + 1, getCycleTarget(pm))

        const updatedPm: any = {
          ...pm,
          [actualField]: nextActual,
          progress: nextCycleActual,
          currentActual: nextCycleActual,
        }

        if (selectedPeriod === "today") {
          updatedPm.dailyTarget = pm.dailyTarget ?? target
          const weeklyTarget = pm.weeklyTarget ?? target
          const nextWeeklyActual = Math.min((pm.weeklyActual ?? 0) + 1, weeklyTarget)
          updatedPm.weeklyActual = nextWeeklyActual
        }

        return updatedPm
      }),
    )

    try {
      await fetch("/api/power-move-tracking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      // if (selectedPeriod === "today") {
      //   const weeklyTarget = selectedPm.weeklyTarget ?? target
      //   const nextWeeklyActual = Math.min((selectedPm.weeklyActual ?? 0) + 1, weeklyTarget)
      //   await fetch("/api/power-move-tracking", {
      //     method: "POST",
      //     headers: { "Content-Type": "application/json" },
      //     body: JSON.stringify({
      //       powerMoveId: selectedPm.id,
      //       period: "this-week",
      //       target: weeklyTarget,
      //       actual: nextWeeklyActual,
      //       completedById: effectiveUserId || undefined,
      //     }),
      //   })
      // }
    } catch {
      // Ignore tracking failures to avoid blocking UI
    }
  }

  const getPeriodLabel = (period: TimePeriod) => {
    switch (period) {
      case "today":
        return "Today"
      case "this-week":
        return "This Week"
      case "this-month":
        return "This Month"
      case "this-quarter":
        return "This Quarter"
    }
  }

  const getExecutionStatus = () => {
    if (executionPercentage >= 70) return "on-track"
    if (executionPercentage >= 50) return "at-risk"
    return "needs-momentum"
  }

  const executionStatus = getExecutionStatus()



  const completedPowerMoves = myPowerMoves.filter((pm) => {
    const target = getCycleTarget(pm)
    const actual = getCycleActual(pm)
    return target > 0 && actual >= target
  }).length

  const weeklyMomentumDisplay = periodData.total > 0 ? `${executionPercentage}%` : '—'
  const consistencyDisplay = periodData.total > 0 ? `${executionPercentage}%` : '—'
  const targetsOnPaceDisplay = myPowerMoves.length > 0
    ? `${completedPowerMoves} / ${myPowerMoves.length}` : '_'
   

  // console.log("My Targets on Pace:", targetsOnPaceDisplay);
  const executionTrendLabel = executionPercentage >= 60 ? 'Rising' : executionPercentage >= 30 ? 'Stable' : 'Falling'

  // Calculate today's power moves
  const todayPowerMoves = myPowerMoves.filter((pm) => getTodayTarget(pm) > 0)
  const todayCompletedCount = todayPowerMoves.filter((pm) => {
    return getTodayActual(pm) >= getTodayTarget(pm)
  }).length

  // Task handlers
  const handleSaveTask = (taskData: any) => {
    if (editingTask) {
      updateTask(editingTask.id, taskData)
      setEditingTask(null)
    } else {
      addTask(taskData)
    }
    setShowTaskModal(false)
  }

  const handleEditTask = (task: any) => {
    setEditingTask(task)
    setShowTaskModal(true)
  }

  const handleDeleteTask = (taskId: string) => {
    deleteTask(taskId)
  }

  const handleCompleteTask = (taskId: string) => {
    completeTask(taskId)
  }

  if (isLoadingData || isUserLoading || isTrackingLoading) {
    return (
      <div className="flex items-center justify-center min-h-[420px]">
        <p className="text-sm text-stone-500">Loading dashboard data...</p>
      </div>
    )
  }

  return (
    <section className='px-4 sm:px-6 lg:px-8 pb-8 space-y-8' aria-labelledby='personal-dashboard-heading'>
      {/* HERO SECTION - Premium 3-Column Execution Cockpit */}
      <div className='grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8'>
        
        {/* LEFT COLUMN - USER IDENTITY */}
        <div className='flex flex-col items-center justify-center text-center p-8 bg-white rounded-2xl shadow-sm border border-stone-200/60 hover:shadow-md transition-shadow'>
          {/* Large Avatar */}
          <div className='relative mb-6'>
            <div className='h-24 w-24 rounded-full overflow-hidden border-3 border-stone-200 shadow-md bg-stone-100'>
              <Image
                src={displayAvatar || '/placeholder.svg'}
                alt={displayName}
                width={96}
                height={96}
                className='h-full w-full object-cover'
                onError={(e) => {
                  const target = e.target as HTMLImageElement
                  target.style.display = 'none'
                  target.parentElement?.classList.add('flex', 'items-center', 'justify-center', 'bg-stone-100')
                }}
              />
            </div>
            {displayStreak > 0 && (
              <div className='absolute -bottom-2 -right-2 bg-orange-500 text-white text-sm font-black rounded-full h-8 w-8 flex items-center justify-center shadow-lg border-2 border-white'>
                <Flame className='h-4 w-4' />
              </div>
            )}
          </div>
          
          {/* User Info */}
          <h2 className='text-2xl font-black text-stone-900 tracking-tight'>{displayName} </h2>
          <p className='text-sm font-semibold text-stone-600 mt-2'>
            {displayRole}
          </p>
          <p className='text-xs text-stone-500 mt-1'>
            {displayBrands} {displayBrands === 1 ? 'Brand' : 'Brands'}
          </p>
          
          {/* Streak Badge */}
          {displayStreak > 0 && (
            <div className='mt-4 px-4 py-2 bg-orange-50 rounded-full'>
              <p className='text-xs font-bold text-orange-700'>
                🔥 {displayStreak} Day Execution Streak
              </p>
              <p className='text-xs text-orange-600 mt-1'>Keep the momentum going</p>
            </div>
          )}
        </div>

        {/* CENTER COLUMN - EXECUTION SCORE (HERO) */}
        <div className={cn(
          'flex flex-col items-center justify-center p-8 rounded-2xl shadow-md border-2 transition-all',
          executionStatus === 'on-track' 
            ? 'bg-gradient-to-br from-emerald-50 to-emerald-100/50 border-emerald-300'
            : executionStatus === 'at-risk'
            ? 'bg-gradient-to-br from-amber-50 to-amber-100/50 border-amber-300'
            : 'bg-gradient-to-br from-rose-50 to-rose-100/50 border-rose-300'
        )}>
          <p className='text-xs font-bold uppercase tracking-widest text-stone-600 mb-4'>
            {getPeriodLabel(selectedPeriod)} Score_test
          </p>
          
          {/* Giant Circular Score */}
          <div className='relative w-40 h-40 flex items-center justify-center mb-6'>
            <svg className='w-full h-full -rotate-90' viewBox='0 0 100 100'>
              <circle
                cx='50'
                cy='50'
                r='45'
                fill='none'
                stroke='currentColor'
                strokeWidth='3'
                className='text-stone-200'
              />
              <circle
                cx='50'
                cy='50'
                r='45'
                fill='none'
                stroke={executionStatus === 'on-track' ? '#22C55E' : executionStatus === 'at-risk' ? '#F59E0B' : '#EF4444'}
                strokeWidth='3'
                strokeDasharray={`${2.83 * 45 * (executionPercentage / 100)} ${2.83 * 45}`}
                strokeLinecap='round'
                className='transition-all duration-700'
              />
            </svg>
            <div className='absolute inset-0 flex flex-col items-center justify-center'>
              <div className='text-5xl font-black' style={{
                color: executionStatus === 'on-track' ? '#22C55E' : executionStatus === 'at-risk' ? '#F59E0B' : '#EF4444'
              }}>
                {executionPercentage}
              </div>
              <div className='text-sm font-semibold text-stone-500'>/100</div>
            </div>
          </div>

          {/* Status Label */}
          <div className={cn(
            'inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-bold',
            executionStatus === 'on-track' 
              ? 'bg-emerald-200 text-emerald-900'
              : executionStatus === 'at-risk'
              ? 'bg-amber-200 text-amber-900'
              : 'bg-rose-200 text-rose-900'
          )}>
            {executionStatus === 'on-track' ? <CheckCircle2 className='h-4 w-4' /> : <AlertCircle className='h-4 w-4' />}
            {executionStatus === 'on-track' ? 'ON TRACK' : executionStatus === 'at-risk' ? 'NEEDS MOMENTUM' : 'AT RISK'}
          </div>

          {/* Detail Stats */}
          <div className='mt-6 pt-6 border-t-2 border-stone-200/40 w-full text-center'>
            <div className='text-3xl font-black text-stone-900 tabular-nums'>
              {periodData.completed} <span className='text-stone-400'>/</span> {periodData.total}
            </div>
            <p className='text-xs font-semibold text-stone-600 mt-2 uppercase tracking-wide'>
              Power Move Actions Complete_TEST
            </p>
          </div>
        </div>

        {/* RIGHT COLUMN - TODAY'S FOCUS */}
        <div className='p-8 bg-white rounded-2xl shadow-sm border border-stone-200/60'>
          <div className='flex items-center gap-2 mb-6'>
            <h3 className='text-base font-black text-stone-900 uppercase tracking-wide'>Today&apos;s Focus</h3>
            <span className='text-xs font-bold bg-blue-100 text-blue-700 px-2 py-1 rounded-full'>
              {todayPowerMoves.length - todayCompletedCount}/{todayPowerMoves.length}      </span>
          </div>
          
          {/* Top 3 Power Moves */}
          <div className='space-y-3'>
            {todayPowerMoves.slice(0, 3).length === 0 ? (
              <p className='text-xs text-stone-500 text-center py-4'>No power moves for today</p>
            ) : (
              todayPowerMoves.slice(0, 3).map((pm, index) => {
                const target = getTodayTarget(pm)
                const actual = getTodayActual(pm)
                const isCompleted = actual >= target
                return (
                  <div
                    key={pm.id}
                    className={cn(
                      'flex items-start gap-3 p-3 rounded-lg border transition-all',
                      isCompleted
                        ? 'bg-emerald-50 border-emerald-200'
                        : 'bg-stone-50 border-stone-200 hover:border-stone-300'
                    )}
                  >
                    <Checkbox
                      checked={isCompleted}
                      onCheckedChange={() => handleCompletePowerMove(pm.id)}
                      className='mt-1'
                      disabled={isCompleted}
                    />
                    <div className='flex-1 min-w-0'>
                      <p className={cn(
                        'text-sm font-semibold text-stone-900 truncate',
                        isCompleted && 'line-through text-stone-500'
                      )}>
                        {pm.name}
                      </p>
                      <p className='text-xs text-stone-500 mt-0.5'>{actual}/{target} completed</p>
                    </div>
                  </div>
                )
              })
            )}
          </div>
          
          {todayPowerMoves.length > 3 && (
            <p className='text-xs text-stone-500 text-center pt-2 font-semibold'>
              +{todayPowerMoves.length - 3} more today
            </p>
          )}
        </div>
      </div>

      {/* TIME PERIOD SELECTOR */}
      <div className='flex justify-between items-center px-6 py-4 bg-white rounded-xl border border-stone-200/60 shadow-sm'>
        <p className='text-sm font-semibold text-stone-600 uppercase tracking-wide'>Time Period</p>
        <Select value={selectedPeriod} onValueChange={(v) => setSelectedPeriod(v as TimePeriod)}>
          <SelectTrigger className='w-40 bg-stone-50 border-stone-200'>
            <Calendar className='h-4 w-4 mr-2 text-stone-500' />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value='today'>Today</SelectItem>
            <SelectItem value='this-week'>This Week</SelectItem>
            <SelectItem value='this-month'>This Month</SelectItem>
            <SelectItem value='this-quarter'>This Quarter</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* MOMENTUM STRIP - 4 KPI Cards */}
      <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4'>
        {/* Weekly Momentum */}
        <div className='bg-white p-6 rounded-xl border border-stone-200/60 shadow-sm'>
          <div className='flex items-center justify-between mb-2'>
            <p className='text-xs font-bold text-stone-500 uppercase tracking-wide'>Weekly Momentum</p>
          </div>
          <p className='text-3xl font-black text-stone-900'>{weeklyMomentumDisplay}</p>
          <p className='text-xs text-stone-500 mt-2 font-semibold'>vs last week</p>
        </div>

        {/* Consistency */}
        <div className='bg-white p-6 rounded-xl border border-stone-200/60 shadow-sm'>
          <div className='flex items-center justify-between mb-2'>
            <p className='text-xs font-bold text-stone-500 uppercase tracking-wide'>Consistency</p>
          </div>
          <p className='text-3xl font-black text-emerald-600'>{consistencyDisplay}</p>
          <p className='text-xs text-stone-500 mt-2 font-semibold'>Great consistency</p>
        </div>

        {/* Targets On Pace */}
        <div className='bg-white p-6 rounded-xl border border-stone-200/60 shadow-sm'>
          <div className='flex items-center justify-between mb-2'>
            <p className='text-xs font-bold text-stone-500 uppercase tracking-wide'>Targets On Pace_TEST</p>
          </div>
          <p className='text-3xl font-black text-amber-600'>{targetsOnPaceDisplay}</p>
          <p className='text-xs text-stone-500 mt-2 font-semibold'>On track</p>
        </div>

        {/* Execution Trend */}
        <div className='bg-white p-6 rounded-xl border border-stone-200/60 shadow-sm'>
          <div className='flex items-center justify-between mb-2'>
            <p className='text-xs font-bold text-stone-500 uppercase tracking-wide'>Execution Trend</p>
          </div>
          <p className='text-3xl font-black text-blue-600'>{executionTrendLabel}</p>
          <p className='text-xs text-stone-500 mt-2 font-semibold'>Last 7 days</p>
        </div>
      </div>

      POWER MOVES SECTION - Horizontal Cards Grid_TEST
      <div>
        <div className='flex items-center justify-between mb-4'>
          <div>
            <h2 className='text-lg font-black uppercase tracking-wide text-stone-900'>Power Moves</h2>
            <p className='text-xs text-stone-500 mt-1'>Lead Measures - Recurring Actions</p>
          </div>
          <div className='flex items-center gap-3'>
            <p className='text-sm font-semibold text-stone-600'>
              {myPowerMoves.length} active
            </p>
          </div>
        </div>

        {myPowerMoves.length === 0 ? (
          <div className='bg-white p-8 rounded-xl border border-stone-200/60 text-center'>
            <p className='text-sm text-stone-500'>No power moves yet for this period.</p>
          </div>
        ) : (
          <div className='flex flex-col gap-4'>
            {myPowerMoves.map((pm, index) => {
              const target = getCycleTarget(pm)
              const actual = getCycleActual(pm)
              const isPrimary = index < 2
              return (
                <PowerMoveCardRedesigned
                  key={pm.id}
                  pm={pm}
                  target={target}
                  actual={actual}
                  period={selectedPeriod}
                  onComplete={handleCompletePowerMove}
                  isPrimary={isPrimary}
                  showMarkTodayCompleteButton
                />
              )
            })}
          </div>
        )}
      </div>

      {/* Tasks Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-stone-900">Tasks</h2>
            <p className="text-xs text-stone-500 mt-1">Specific Tasks & Assignments</p>
          </div>
          <div className="flex items-center gap-3">
            <p className="text-sm font-semibold text-stone-600">
              {tasks.filter((t) => t.status === "pending").length} pending
            </p>
            <Button size="sm" className="gap-1.5" onClick={() => {
              setEditingTask(null)
              setShowTaskModal(true)
            }}>
              {/* <span>Add Task</span> */}
            </Button>
          </div>
        </div>

        {tasks.length === 0 ? (
          <div className="bg-white p-8 rounded-xl border border-stone-200/60 text-center">
            <p className="text-sm text-stone-500">No tasks yet. Create one to get started.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {tasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                onComplete={handleCompleteTask}
                onEdit={handleEditTask}
                onDelete={handleDeleteTask}
              />
            ))}
          </div>
        )}
      </div>

      <TaskModal
        open={showTaskModal}
        onOpenChange={(open) => {
          setShowTaskModal(open)
          if (!open) setEditingTask(null)
        }}
        onSave={handleSaveTask}
        initialTask={editingTask}
      />
    </section>
  )
}
