import React, {FC} from "react";
import {
  ALL_HANDED_OVER,
  hasMailProblems,
  MailReport,
  notSentProblems,
  partialProblems,
  problemLine,
  reportCounts,
  reportNotes,
  reportTitle
} from "./MailReport.functions";

// platform#252 stage 1: send report of a billing run, built from the same blocks as the energy request summary
const MailReportComponent: FC<{ report: MailReport }> = ({report}) => {
  const notSent = notSentProblems(report)
  const partial = partialProblems(report)
  return (
    <div>
      <p>
        <strong><u>{reportTitle(report)}</u></strong>
        <br/>
        {reportCounts(report)}
      </p>
      {!hasMailProblems(report) && <p>{ALL_HANDED_OVER}</p>}
      {notSent.length > 0 && (
        <details open>
          <summary>Nicht versendet ({notSent.length})</summary>
          <ul style={{margin: "4px 0"}}>
            {notSent.map((p, i) => <li key={`${p.participantNumber}-${i}`}>{problemLine(p)}</li>)}
          </ul>
        </details>
      )}
      {partial.length > 0 && (
        <details open>
          <summary>Teilweise versendet ({partial.length})</summary>
          <ul style={{margin: "4px 0"}}>
            {partial.map((p, i) => <li key={`${p.participantNumber}-${i}`}>{problemLine(p)}</li>)}
          </ul>
        </details>
      )}
      <p><small>{reportNotes(report)}</small></p>
    </div>
  )
}

export default MailReportComponent
