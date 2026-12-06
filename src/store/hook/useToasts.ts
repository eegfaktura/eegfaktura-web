import {useMemo} from "react";
import {useIonToast, UseIonToastResult} from "@ionic/react";

// the options of the toast besides its message, e.g. buttons or another position
type ToastOptions = Omit<Parameters<UseIonToastResult[0]>[0], "message">

type ToastColor = "success" | "warning" | "danger"

// One toast helper for every component: the message first, then how long it stays (omitted: until closed),
// then further options of the toast.
export const useToasts = () => {
  const [present] = useIonToast()
  return useMemo(() => {
    const toast = (color?: ToastColor) =>
      (message: string, duration?: number, options?: Partial<ToastOptions>) =>
        present({message, position: "bottom", ...(duration === undefined ? {} : {duration}), ...(color ? {color} : {}), ...options})
    return {info: toast(), success: toast("success"), warning: toast("warning"), error: toast("danger")}
  }, [present])
}
