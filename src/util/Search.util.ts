// Search ignores case and accents („über“ finds „Uberschuss“): used by the tariff list, the community picker and the member list.
export const foldForSearch = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
