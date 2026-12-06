import {useToasts} from "../../store/hook/useToasts";
import {useLocale} from "../../store/hook/useLocale";

// Feedback after an EDA process request: a short info on success, an error that stays until closed on failure.
export const useProcessFeedback = () => {
  const toasts = useToasts()
  const {t: errorT} = useLocale("error")

  // detail: a note after the confirmation, shown longer
  const sent = (detail?: string) => detail
    ? toasts.info(`${errorT("process.request_ok")} ${detail}`, 8000)
    : toasts.info(errorT("process.request_ok"), 3500)

  // an info instead of the confirmation, e.g. when nothing was sent
  const info = (message: string) => toasts.info(message, 8000)

  const failed = (e: unknown) => {
    const detail = e instanceof Error && e.message ? ` (${e.message})` : ""
    toasts.error(errorT("process.request_error") + detail, undefined, {buttons: [{text: "OK"}]})
  }

  return {sent, failed, info}
}
