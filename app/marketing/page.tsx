// "use client"

// import { AppShell } from "@/components/app-shell"
// import { DepartmentPage, type DepartmentConfig } from "@/components/department-page"
// import { DepartmentPageSkeleton } from "@/components/skeleton-loader"
// import { Megaphone } from "lucide-react"
// import { useBrandDepartment } from "@/lib/use-brand-department"
// import { useBrand } from "@/lib/brand-context"
// import { useDepartmentUsers } from "@/lib/use-department-users"
// import { useDepartmentPowerMoves } from "@/lib/use-department-power-moves"
// import { useDepartmentVictoryTargets } from "@/lib/use-department-victory-targets"

// export default function MarketingPage() {

//   // Fetch brand configuration and department-specific data
//   const { brandConfig, isReady: brandReady } = useBrand()

  
//   const departmentData = useBrandDepartment("marketing")

//   console.log("Department Data:", departmentData)
//   //Fetching department users
//   const { users: departmentUsers } = useDepartmentUsers("marketing")

//   // Fetch department-specific victory targets and power moves


//   const {
//     victoryTargets: departmentVictoryTargets,
//     isLoading: victoryTargetsLoading,
//     error: victoryTargetsError,
//   } = useDepartmentVictoryTargets("M")
//   const {
//     powerMoves: departmentPowerMoves,
//     isLoading: powerMovesLoading,
//     error: powerMovesError,
//   } = useDepartmentPowerMoves("M")

//   if (!brandReady || powerMovesLoading || victoryTargetsLoading) {
//     return (
//       <AppShell>
//         <DepartmentPageSkeleton />
//       </AppShell>
//     )
//   }

//   debugger;
//   console.log("Department Power Moves", departmentPowerMoves)

  

//   const config: DepartmentConfig = {
//     name: `${brandConfig.name} - ${departmentData?.name ?? "Marketing"}`,
//     icon: Megaphone,
//     wig: brandConfig.companyWIG.goal,
//     status: "on-track",
//     coreObjective: departmentData?.coreObjective,
//     users: departmentUsers,
//     victoryTargets:
//       victoryTargetsLoading || victoryTargetsError
//         ? []
//         : departmentVictoryTargets.map((vt) => ({
//             ...vt,
//             status: vt.achieved / vt.target >= 0.7 ? "on-track" : ("at-risk" as "on-track" | "at-risk"),
//           })),
          
//     powerMoves:
//       powerMovesLoading || powerMovesError
//         ? []
//         : departmentPowerMoves.map((pm) => ({
          
          
//             id: pm.id,
//             name: pm.name,
//             frequency: pm.frequency,
//             targetPerCycle: pm.currentTarget ?? pm.weeklyTarget,
//             progress: pm.currentActual ?? pm.weeklyActual ?? 0,
//             owner: pm.owner,
//             linkedVictoryTarget: pm.linkedVictoryTargetTitle || "",
//             weeklyTarget: pm.weeklyTarget,
//             weeklyActual: pm.weeklyActual ?? pm.currentActual ?? 0,
//             selectedDays: pm.selectedDays ?? ["Mon", "Tue", "Wed", "Thu", "Fri"],
//             startDate: pm.startDate,
//             endDate: pm.endDate,
//             activityCompleted: false,
//           }
        
//         )
        
//         ),

          
          
//     commitments: [],
//     tasks: (departmentData?.tasks ?? []).map((t) => ({
//       id: t.id,
//       task: t.title,
//       owner: t.owner,
//       due: t.dueDate,
//       status: t.status === "completed" ? ("done" as const) : ("todo" as const),
//       priority: t.priority,
//     })),
//   }

//   return (
//     <AppShell>
//       <DepartmentPage config={config} departmentKey="marketing" />
//     </AppShell>
//   )
// }
"use client"

import { AppShell } from "@/components/app-shell"
import { DepartmentPage, type DepartmentConfig } from "@/components/department-page"
import { DepartmentPageSkeleton } from "@/components/skeleton-loader"
import { Megaphone } from "lucide-react"
import { useBrandDepartment } from "@/lib/use-brand-department"
import { useBrand } from "@/lib/brand-context"
import { useDepartmentUsers } from "@/lib/use-department-users"
import { useDepartmentPowerMoves } from "@/lib/use-department-power-moves"
import { useDepartmentVictoryTargets } from "@/lib/use-department-victory-targets"

export default function MarketingPage() {
  // Fetch brand configuration and department-specific data
  const { brandConfig, isReady: brandReady } = useBrand()
  const departmentData = useBrandDepartment("marketing")

  // Fetching department users
  const { users: departmentUsers } = useDepartmentUsers("marketing")

  // Fetch department-specific victory targets and power moves
  const {
    victoryTargets: departmentVictoryTargets,
    isLoading: victoryTargetsLoading,
    error: victoryTargetsError,
  } = useDepartmentVictoryTargets("M")

  const {
    powerMoves: departmentPowerMoves,
    isLoading: powerMovesLoading,
    error: powerMovesError,
  } = useDepartmentPowerMoves("M")

  if (!brandReady || powerMovesLoading || victoryTargetsLoading) {
    return (
      <AppShell>
        <DepartmentPageSkeleton />
      </AppShell>
    )
  }

  // console.log("Department Data:", departmentData)
  // console.log("Department Power Moves", departmentPowerMoves)

  const config: DepartmentConfig = {
    name: `${brandConfig.name} - ${departmentData?.name ?? "Marketing"}`,
    icon: Megaphone,
    wig: brandConfig.companyWIG.goal,
    status: "on-track",
    coreObjective: departmentData?.coreObjective,
    users: departmentUsers,

    victoryTargets:
      victoryTargetsLoading || victoryTargetsError
        ? []
        : departmentVictoryTargets.map((vt) => ({
            ...vt,
            status: vt.achieved / vt.target >= 0.7 ? "on-track" : ("at-risk" as "on-track" | "at-risk"),
          })),

    powerMoves:
      powerMovesLoading || powerMovesError
        ? []
        : departmentPowerMoves.map((pm) => {
         // debugger
            // console.log("PM Mapping Debug", {
            //   name: pm.name,
            //   weeklyTarget: pm.weeklyTarget,
            //   currentTarget: pm.currentTarget,
            //   currentActual: pm.currentActual,
            //   weeklyActual: pm.weeklyActual,
            //   selectedDays: pm.selectedDays,
            //   startDate: pm.startDate,
            //   endDate: pm.endDate,
            // })

            return {
              id: pm.id,
              name: pm.name,
              frequency: pm.frequency,

              // IMPORTANT:
              // pm.weeklyTarget is currently mapped from DB target_per_cycle.
              // Do NOT use pm.currentTarget here, because currentTarget can become today's target = 1.
              targetPerCycle: pm.weeklyTarget,

              // Completed cycles should come from tracking actual.
              progress: pm.currentActual ?? 0,

              owner: pm.owner,
              linkedVictoryTarget: pm.linkedVictoryTargetTitle || "",

              // Keep weekly values separate. Do NOT fallback weeklyActual to currentActual.
              weeklyTarget: pm.weeklyTarget,
              weeklyActual: pm.weeklyActual ?? 0,

              selectedDays: pm.selectedDays ?? ["Mon", "Tue", "Wed", "Thu", "Fri"],
              startDate: pm.startDate,
              endDate: pm.endDate,

              activityCompleted: false,
            }
          }),

    commitments: [],

    tasks: (departmentData?.tasks ?? []).map((t) => ({
      id: t.id,
      task: t.title,
      owner: t.owner,
      due: t.dueDate,
      status: t.status === "completed" ? ("done" as const) : ("todo" as const),
      priority: t.priority,
    })),
  }

  return (
    <AppShell>
      <DepartmentPage config={config} departmentKey="marketing" />
    </AppShell>
  )
}
