### Fixed
- **Process history shows all response codes of a message** (platform#316): grid operators reject an energy data
  request with two codes (e.g. 55 "Zählpunkt nicht dem Lieferanten zugeordnet" and 76 "Ungültige Anforderungsdaten");
  the history showed only the last one. Same for the answer to a participation factor change.
