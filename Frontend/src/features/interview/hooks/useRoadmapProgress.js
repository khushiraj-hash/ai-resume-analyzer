import { useContext, useState } from "react"
import { InterviewContext } from "../InterviewContext"
import { saveTaskProgress } from "../services/interview.api"

export function useRoadmapProgress(reportId) {
    const { setReport } = useContext(InterviewContext)
    const [saves, setSaves] = useState({})

    async function toggle(dayId, index, completed) {
        const key = dayId + ":" + index
        if (saves[key]?.pending) return
        // Preview the choice while keeping the last confirmed value in the report.
        setSaves(old => ({ ...old, [key]: { pending: true, completed } }))
        try {
            await saveTaskProgress(reportId, dayId, index, completed)
            setReport(report => {
                if (report?._id !== reportId) return report
                const preparationPlan = report.preparationPlan.map(day => {
                    if (day._id !== dayId) return day
                    const tasks = new Set(day.completedTasks)
                    if (completed) tasks.add(index)
                    else tasks.delete(index)
                    return { ...day, completedTasks: [...tasks] }
                })
                return { ...report, preparationPlan }
            })
            setSaves(old => ({ ...old, [key]: undefined }))
        } catch {
            setSaves(old => ({ ...old, [key]: { error: true } }))
        }
    }

    return { saves, toggle }
}
