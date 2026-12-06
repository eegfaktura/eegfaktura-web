// Saves a blob as a file with the given name.
export const downloadBlob = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  // not at once: older Safari/Firefox may cancel the download otherwise
  setTimeout(() => URL.revokeObjectURL(url), 0)
}

// Opens a blob (e.g. a PDF) in a new window; the URL stays valid for as long as the window shows it.
export const openBlob = (blob: Blob) => {
  window.open(URL.createObjectURL(blob), '_blank')
}
