import deAT from "date-fns/locale/de-AT";

// Month names of the date picker's header and of the settlement periods ("Jänner" … "Dezember").
export const MONTH_NAMES = Array.from({length: 12}, (_, i) => deAT.localize!.month(i) as string)
