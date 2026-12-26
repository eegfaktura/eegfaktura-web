### Fixed
- **Messages that did not match what happened** (platform#321); texts only:
  - Notifications: the community's own revoke reads as requested, not as done; a rejection with code 156 (already
    assigned) says that the metering point is active instead of „abgelehnt. (0)“; an approval message with code 172/173
    no longer reads as confirmed by the member; the offline registration messages have a text instead of being empty.
  - Metering point: one not registered yet says so instead of waiting for the grid operator's answer; the reason for
    code 188 (participation factor of 100 % exceeded) is shown.
  - Error and info messages: no second, technical message when a new tariff cannot be saved; the description limit
    names 100 characters; requesting the metering point list says that the list comes by e-mail; a failed import of
    energy or master data gives the reason instead of calling the file incorrect.
