// "use client"

import { useEffect, useMemo, useState } from "react"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import { X, CheckCircle2, XCircle, ChevronRight, ChevronLeft } from "lucide-react"
import { cn } from "@/lib/utils"
import { calculateStreakStats, formatDateForDB } from "@/lib/power-move-streak"

interface StreakDetailModalProps {
  isOpen: boolean
  onClose: () => void
  powerMoveId: string
  powerMoveName: string
  targetPerCycle: number
  frequency: "daily" | "weekly" | "monthly"
}

type DayStatus = "completed" | "missed" | "today-missed" | "not-due" | "future" | "empty"

type TrackingRow = {
  date: string
  completed: boolean
  notes?: string
}

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
]

const WEEKDAY_HEADERS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate()
}

function getFirstDayOfMonth(year: number, month: number) {
  const d = new Date(year, month, 1).getDay()
  return (d + 6) % 7
}

function addDays(date: Date, days: number) {
  const copy = new Date(date)
  copy.setDate(copy.getDate() + days)
  return copy
}

function getMonthStart(year: number, month: number) {
  return new Date(year, month, 1)
}

function isWeekend(date: Date) {
  const day = date.getDay()
  return day === 0 || day === 6
}

export function StreakDetailModal({
  isOpen,
  onClose,
  powerMoveId,
  powerMoveName,
  targetPerCycle,
  frequency,
}: StreakDetailModalProps) {
  const today = new Date()
  const todayStr = formatDateForDB(today)

  const [calYear, setCalYear] = useState(today.getFullYear())
  const [calMonth, setCalMonth] = useState(today.getMonth())
  const [notes, setNotes] = useState("")
  const [trackingData, setTrackingData] = useState<TrackingRow[]>([])
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    if (!isOpen || !powerMoveId) return

    const loadStreakData = async () => {
      try {
        setIsLoading(true)

        const startDate = addDays(today, -89)

        const params = new URLSearchParams({
          powerMoveId,
          startDate: formatDateForDB(startDate),
          days: "120",
        })

        const response = await fetch(`/api/power-move-streak?${params}`, {
          cache: "no-store",
        })

        const result = await response.json().catch(() => ({}))

        const rows: TrackingRow[] = Array.isArray(result.tracking)
          ? result.tracking.map((item: any) => ({
              date: item.date,
              completed: item.completed || item.status === "completed",
              notes: item.notes,
            }))
          : []

        setTrackingData(rows)
      } catch {
        setTrackingData([])
      } finally {
        setIsLoading(false)
      }
    }

    loadStreakData()
  }, [isOpen, powerMoveId])

  const stats = useMemo(() => {
    return calculateStreakStats(trackingData, targetPerCycle, frequency)
  }, [trackingData, targetPerCycle, frequency])

  const completedDateSet = useMemo(() => {
    return new Set(trackingData.filter((row) => row.completed).map((row) => row.date))
  }, [trackingData])

  const thisMonthCompleted = useMemo(() => {
    return trackingData.filter((row) => {
      const d = new Date(row.date)
      return row.completed && d.getFullYear() === calYear && d.getMonth() === calMonth
    }).length
  }, [trackingData, calYear, calMonth])

  function getDayStatus(day: number): DayStatus {
    const date = new Date(calYear, calMonth, day)
    const dateStr = formatDateForDB(date)

    if (isWeekend(date)) return "not-due"
    if (completedDateSet.has(dateStr)) return "completed"
    if (dateStr === todayStr) return "today-missed"
    if (date > today) return "future"
    return "missed"
  }

  const daysInMonth = getDaysInMonth(calYear, calMonth)
  const firstDow = getFirstDayOfMonth(calYear, calMonth)

  const calCells: Array<{ day: number | null; status: DayStatus }> = []
  for (let i = 0; i < firstDow; i++) calCells.push({ day: null, status: "empty" })
  for (let d = 1; d <= daysInMonth; d++) calCells.push({ day: d, status: getDayStatus(d) })

  const historyRows = useMemo(() => {
    return Array.from({ length: daysInMonth }, (_, i) => i + 1)
      .map((day) => {
        const date = new Date(calYear, calMonth, day)
        const dateStr = formatDateForDB(date)
        const status = getDayStatus(day)

        return {
          date,
          dateStr,
          label: date.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
            weekday: "short",
          }),
          status,
        }
      })
      .filter((row) => row.status !== "future" && row.status !== "not-due")
      .reverse()
  }, [calYear, calMonth, daysInMonth, trackingData])

  function goPrevMonth() {
    const d = new Date(calYear, calMonth - 1, 1)
    setCalYear(d.getFullYear())
    setCalMonth(d.getMonth())
  }

  function goNextMonth() {
    const d = new Date(calYear, calMonth + 1, 1)
    setCalYear(d.getFullYear())
    setCalMonth(d.getMonth())
  }

  const statusLabel =
    stats.status === "on-track" ? "On Track" : stats.status === "at-risk" ? "At Risk" : "Missed"

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent
        className="p-0 gap-0 overflow-hidden rounded-xl border border-gray-200 shadow-2xl w-full"
        style={{ maxWidth: "820px", width: "90vw" }}
      >
        <div className="px-6 pt-5 pb-4 flex items-start justify-between">
          <div>
            <h2 className="text-[17px] font-bold text-gray-900 leading-snug">{powerMoveName}</h2>
            <p className="text-[13px] text-gray-500 mt-0.5">
              {frequency}&nbsp;&bull;&nbsp;{targetPerCycle} total cycles
            </p>
          </div>

          <button
            onClick={onClose}
            className="p-1 rounded hover:bg-gray-100 text-gray-400 transition-colors"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mx-6 mb-4 rounded-xl border border-gray-200 grid grid-cols-4 divide-x divide-gray-200">
          <div className="px-5 py-4">
            <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-2">This Month</p>
            <p className="text-[26px] font-bold text-gray-900 leading-none">
              {thisMonthCompleted}&nbsp;
              <span className="text-[16px] font-normal text-gray-400">completed</span>
            </p>
          </div>

          <div className="px-5 py-4">
            <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-2">Current Streak</p>
            <p className="text-[26px] font-bold text-gray-900 leading-none">
              {stats.currentStreak}&nbsp;<span className="text-[18px]">🔥</span>
            </p>
            <p className="text-[12px] text-gray-500 mt-1">days</p>
          </div>

          <div className="px-5 py-4">
            <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-2">Best Streak</p>
            <p className="text-[26px] font-bold text-gray-900 leading-none">
              {stats.bestStreak}&nbsp;<span className="text-[18px]">🏆</span>
            </p>
            <p className="text-[12px] text-gray-500 mt-1">days</p>
          </div>

          <div className="px-5 py-4">
            <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-2">Status</p>
            <span
              className={cn(
                "inline-block px-4 py-1.5 rounded-lg border text-[13px] font-semibold bg-white mt-1",
                statusLabel === "On Track"
                  ? "border-emerald-400 text-emerald-600"
                  : "border-red-400 text-red-600",
              )}
            >
              {isLoading ? "Loading..." : statusLabel}
            </span>
          </div>
        </div>

        <div className="px-6 pb-6 flex gap-6 items-start">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 mb-3">
              <button onClick={goPrevMonth} className="p-0.5 rounded hover:bg-gray-100 text-gray-400">
                <ChevronLeft className="h-4 w-4" />
              </button>

              <span className="text-[15px] font-bold text-gray-900">
                {MONTH_NAMES[calMonth]} {calYear}
              </span>

              <button onClick={goNextMonth} className="p-0.5 rounded hover:bg-gray-100 text-gray-400">
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-7 gap-y-1">
              {WEEKDAY_HEADERS.map((h) => (
                <div key={h} className="text-center text-[12px] font-semibold text-gray-500 pb-2">
                  {h}
                </div>
              ))}

              {calCells.map((cell, idx) => {
                if (cell.day === null) return <div key={`e-${idx}`} className="h-10" />

                if (cell.status === "completed") {
                  return (
                    <div key={cell.day} className="flex items-center justify-center h-10">
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500">
                        <CheckCircle2 className="h-[18px] w-[18px] text-white" strokeWidth={2.5} />
                      </span>
                    </div>
                  )
                }

                if (cell.status === "today-missed") {
                  return (
                    <div key={cell.day} className="flex items-center justify-center h-10">
                      <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-red-400 text-[13px] font-semibold text-gray-700">
                        {cell.day}
                      </span>
                    </div>
                  )
                }

                if (cell.status === "missed") {
                  return (
                    <div key={cell.day} className="relative flex items-center justify-center h-10">
                      <span className="text-[13px] font-medium text-gray-700">{cell.day}</span>
                      <span className="absolute top-1 right-1">
                        <XCircle className="h-3.5 w-3.5 text-red-500" fill="white" />
                      </span>
                    </div>
                  )
                }

                return (
                  <div key={cell.day} className="flex items-center justify-center h-10">
                    <span className={cn("text-[13px] font-medium", cell.status === "future" ? "text-gray-400" : "text-gray-600")}>
                      {cell.day}
                    </span>
                  </div>
                )
              })}
            </div>

            <div className="flex items-center gap-5 mt-4 pt-3 border-t border-gray-100">
              <div className="flex items-center gap-1.5">
                <span className="flex h-[14px] w-[14px] items-center justify-center rounded-full bg-emerald-500">
                  <CheckCircle2 className="h-2.5 w-2.5 text-white" strokeWidth={3} />
                </span>
                <span className="text-[12px] text-gray-500">Completed</span>
              </div>

              <div className="flex items-center gap-1.5">
                <XCircle className="h-[14px] w-[14px] text-red-500" />
                <span className="text-[12px] text-gray-500">Missed</span>
              </div>

              <div className="flex items-center gap-1.5">
                <span className="h-[14px] w-[14px] rounded-full border-2 border-gray-300 bg-white inline-block" />
                <span className="text-[12px] text-gray-500">Not Due / Future</span>
              </div>
            </div>
          </div>

          <div className="w-[220px] flex-shrink-0 flex flex-col gap-5">
            <div className="border border-gray-200 rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-gray-100">
                <p className="text-[13px] font-semibold text-gray-700">History</p>
              </div>

              <div className="divide-y divide-gray-100 max-h-[260px] overflow-y-auto">
                {historyRows.length === 0 ? (
                  <div className="px-4 py-3 text-[12px] text-gray-500">No history yet.</div>
                ) : (
                  historyRows.map((row) => (
                    <div key={row.dateStr} className="flex items-center justify-between px-4 py-2.5 gap-2">
                      <span className="text-[12px] text-gray-600 leading-snug">{row.label}</span>

                      {row.status === "completed" && (
                        <div className="flex items-center gap-1 flex-shrink-0">
                          <span className="text-[12px] font-medium text-gray-700">Completed</span>
                          <CheckCircle2 className="h-[14px] w-[14px] text-emerald-500" strokeWidth={2.5} />
                        </div>
                      )}

                      {row.status === "missed" || row.status === "today-missed" ? (
                        <div className="flex items-center gap-1 flex-shrink-0">
                          <span className="text-[12px] font-semibold text-red-500">Missed</span>
                          <XCircle className="h-[14px] w-[14px] text-red-500" />
                        </div>
                      ) : null}
                    </div>
                  ))
                )}
              </div>
            </div>

            <div>
              <p className="text-[13px] font-semibold text-gray-700 mb-2">Notes (Optional)</p>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add any notes here..."
                className="w-full h-[88px] text-[13px] text-gray-600 placeholder:text-gray-400 border border-gray-200 rounded-lg p-3 resize-none focus:outline-none focus:ring-2 focus:ring-emerald-200 focus:border-emerald-300 transition-colors"
              />
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}