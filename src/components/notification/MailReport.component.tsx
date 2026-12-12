import React, {FC} from "react";
import {
  MAX_LISTED,
  moreLine,
  notSentProblems,
  partialProblems,
  problemLine,
  reportCounts,
  reportNotes,
  reportStatusLine,
  reportTitle
} from "./MailReport.functions";
import {MailReport} from "../../models/eeg.model";

// platform#252 stage 1: send report of a billing run, built from the same blocks as the energy request summary
const MailReportComponent: FC<{ report: MailReport }> = ({report}) => {
  const groups = [
    {title: "Nicht versendet", items: notSentProblems(report)},
    {title: "Teilweise versendet", items: partialProblems(report)},
  ]
  const statusLine = reportStatusLine(report)
  return (
    <div>
      <p>
        <strong><u>{reportTitle(report)}</u></strong>
        <br/>
        {reportCounts(report)}
      </p>
      {statusLine && <p>{statusLine}</p>}
      {groups.filter(g => g.items.length > 0).map(g => (
        <details open key={g.title}>
          <summary>{g.title} ({g.items.length})</summary>
          <ul style={{margin: "4px 0"}}>
            {g.items.slice(0, MAX_LISTED).map((p, i) => <li key={`${p.participantNumber}-${i}`}>{problemLine(p)}</li>)}
            {moreLine(g.items.length) && <li>{moreLine(g.items.length)}</li>}
          </ul>
        </details>
      ))}
      <p><small>{reportNotes(report)}</small></p>
    </div>
  )
}

export default MailReportComponent
