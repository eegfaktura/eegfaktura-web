### Fixed
- **„Zählpunkt abmelden“: the data release can end on the current day** (platform#327); before, the next day was the
  first. The calendar ends at the 30th working day (market rule CM_REV_SP), and a line below the field names both. The
  last day comes from the existing `GET /meteringpoint/registration-window` (eegfaktura-backend 1.23.0 or later).
