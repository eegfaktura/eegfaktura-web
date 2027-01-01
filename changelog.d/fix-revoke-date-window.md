### Fixed
- **„Zählpunkt abmelden“: the data release can end on the current day** (platform#327); before, the next day was the
  first. The calendar ends at the 30th working day (market rule CM_REV_SP), and a line below the field names both;
  a typed day outside is marked as an error instead of falling back silently. The
  last day comes from the existing `GET /meteringpoint/registration-window` (eegfaktura-backend 1.23.0 or later).
- **A date that is no longer valid on sending shows its message** (platform#327), e.g. a form left open past midnight:
  the form could not focus the shared date field, so the submit ended without a message („Zählpunkt aktivieren“ as well).
