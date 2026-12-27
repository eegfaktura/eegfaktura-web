### Fixed
- **Billing settings: long texts are fully visible** (platform#283): the texts before and after the items and the closing
  texts are shown over several lines instead of being cut off. A text stays one paragraph (Enter does nothing, pasted line
  breaks become spaces), so the printed documents do not change.
- **Read-only fields use the app's font** (platform#284): community ID, metering point and participation factor were shown
  in a serif font where Roboto is not installed.
- **A new tariff no longer offers "Tarif löschen"** (platform#285) before it is saved for the first time.
- **Energy data of a metering point: period selection no longer cut off or overlapping** (platform#286): on a narrow card
  the day or period moves to a second line.
- **Hint of the grid operator on a waiting metering point** (platform#276): code 182 (no remotely readable meter yet) or 183
  (sum of the allocation keys above 100 %) is shown next to "Zustimmung des Mitglieds noch ausstehend". Roll out
  the backend with platform#276 first: an older one keeps the code of an earlier rejection, which would be shown as a hint.
