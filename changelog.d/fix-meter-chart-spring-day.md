### Fixed
- **Day chart of a metering point: the day summer time starts shows its own values** (platform#331). The end of the day
  was its start plus 24 hours; on that 23-hour day it fell on the next day, whose values replaced the right ones.
  Display only.
