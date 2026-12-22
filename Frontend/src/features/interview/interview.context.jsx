import { useState } from "react"
import { InterviewContext } from "./InterviewContext"

export const InterviewProvider = ({ children }) => {
    const [report, setReport] = useState(null)
    const [reports, setReports] = useState([])

    return (
        <InterviewContext.Provider value={{ report, setReport, reports, setReports }}>
            {children}
        </InterviewContext.Provider>
    )
}
