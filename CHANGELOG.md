# Changelog

All notable changes to **eegfaktura-web (React frontend)** are documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/), and
versioning follows the deployment release tags. Detailed diffs stay in the `git log`;
this changelog highlights the changes relevant for overview and operations.

Changes that are merged but not released yet are in `changelog.d/` (one file per pull request, see its
README); the release moves them here.

## [Unreleased]

## [1.41.0] – 2026-12-27

### Changed
- **CHANGELOG entries as one file per pull request in `changelog.d/`** (decided 2026-12-14): pull requests no longer
  conflict at `[Unreleased]`; the release folds the files into this CHANGELOG (format in `changelog.d/README.md`). CI
  skips commits that change only `CHANGELOG.md` and `changelog.d/` (release pull requests), as before for
  `CHANGELOG.md` alone.
- **Upload of the registration documents opens at the top centre** instead of the middle of the screen, so files dragged in
  from the file manager reach it without moving windows (pilot feedback).

### Fixed
- **Process history shows all response codes of an energy data request answer** (platform#316): grid operators reject
  an energy data request with two codes (e.g. 55 "Zählpunkt nicht dem Lieferanten zugeordnet" and 76 "Ungültige
  Anforderungsdaten"); the history showed only one of them (76).
- **Messages that did not match what happened** (platform#321); texts only:
  - Notifications: the community's own revoke reads as requested, not as done; a rejection with code 156 (already
    assigned) says that the metering point is active instead of „abgelehnt. (0)“; an approval message with code 172/173
    no longer reads as confirmed by the member; the answer to a registration names the grid operator's hint (code
    182/183); the offline registration messages have a text instead of being empty.
  - Metering point: one without a confirmed registration says so instead of waiting for the grid operator's answer; the
    reason is shown for the codes 82, 180, 182, 183, 187, 188 and 189 too.
  - Error and info messages: no second, technical message when a new tariff cannot be saved; the description limit
    names 100 characters; requesting the metering point list says that the list comes by e-mail; a failed import of
    energy or master data gives the reason instead of calling the file incorrect.
- **Approving a member no longer claims that an info mail was sent** (platform#320): no mail goes out at that moment. The
  message now says that the registration was sent to the grid operator and that the member gets a mail once the grid
  operator confirms its receipt; without online connection it only confirms the membership.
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

## [1.40.1] – 2026-12-13

### Fixed
- **Names in translated texts no longer show "&amp;" or "&#x2F;".** i18next escaped interpolated values (member,
  tariff or file name: "Huber & Co", "WP/Heizung"); React escapes itself, so `interpolation.escapeValue` is now off.
- **The supply-gap texts of the "Lastverlauf" card and of the check row "Versorgungslücken" are translated** (de/en,
  platform#310). They come from `locales/<lng>/common.json` (`supplyGapCheck.*`) instead of being fixed German strings.
  The label and hint of the supply gaps below the energy chart (`meteringPoint-supply-gaps*`) now exist in en too.
- **The check before billing no longer shows "nicht geprüft" for supply gaps without a gap** (platform#310). With an
  older energystore (answer without `gapValueDays`) the row was always "nicht geprüft", even when no metering point of
  the check has a gap in the period; it now shows OK ("Keine Werte in Versorgungslücken."). With a gap and an older energystore it
  stays "nicht geprüft".

## [1.40.0] – 2026-12-13

### Changed
- **Info icons open a small bubble on click or tap.** The hint at the greyed-out sort "Energiemenge" no longer
  expands below the list. The help texts next to "Produziert", "Verteilt" and "EVU" on the dashboard opened only on
  mouse hover, so they did not work on phones and tablets; they now open on click, like the balance help next to them.
- **Reports and pre-billing checks pass the supply gaps of a metering point to energystore** (platform#310). The energy
  report and the billing check send `gaps` (first and last day of each gap, start of the local day) per metering point,
  taken from `participantState.gaps` of the backend. Works with an older backend (no gaps, nothing is sent) and an older
  energystore (ignores the field). Smart re-request (via the billing check) no longer requests gap days from the grid
  operator, and the check after an energy-data request respects gaps too; a metering point whose whole active part lies
  in a gap is no longer listed as incomplete. The `useFieldArray<EegParticipant,'meters'>` type is now given explicitly.
  A gap never hides existing values: when energystore reports values inside a gap (`gapValueDays`; with an older
  energystore without the field the row shows "nicht geprüft"), the check before billing shows the warning "Werte in
  einer Versorgungslücke (<days>) – vor der Abrechnung klären" per metering point, and the "Lastverlauf" card marks such
  bars with "!" like a Bilanzdifferenz (not in the day view). The card asks energystore only for the metering points
  whose gap overlaps its period; the bar tooltip and the help popover name the reason (the line under the title counts
  all marked bars), and a failed check is shown as "Prüfung auf Werte in Versorgungslücken nicht möglich".
- **Supply gaps are shown read only below the energy chart of a metering point** (platform#310): label
  "Nicht in der Gemeinschaft (Versorgungslücken)" and the gaps in one line, separated by ", "; nothing without gaps. An info icon (popover on click) explains that gaps are recorded from December 2026
  and older interruptions still show L0.

## [1.39.0] – 2026-12-12

### Changed
- **The send button of a billing run opens the send report after the send** (platform#309). Instead of the grey
  "Bereits versendet (date)" it shows "Versandbericht (date)"; with problems "Versandbericht · N nicht versendet" in red.
  A click opens the report (the same component as under Messages) in a window; the hint "Den Versandbericht findest du
  unter Nachrichten." is gone. After a failed send "Erneut senden" stays and a small report icon sits next to it. Runs
  without a report keep the grey button. Needs billing with `GET /api/billingRuns/{billingRunId}/mailReport`: roll
  billing out before this web version, otherwise the hint under the button is gone without a replacement.

## [1.38.0] – 2026-12-12

### Added
- **Send report of the billing under Messages, and two billing settings** (platform#252 stage 1, #305). Messages
  lists the send reports of the latest 20 billing runs (only runs sent after the billing release with the report)
  next to the backend notifications, newest first: "Versandbericht
  Abrechnung <period>" (while sending: "Versand Abrechnung <period> läuft …") with the numbers of documents, mails handed over to
  the mail server and mails not sent, the groups "Nicht versendet" / "Teilweise versendet" with member, address (shown once: billing's bracketed
  addresses are dropped when they are exactly the shown ones, platform#306) and
  reason, the note that no delivery status is available (stage 2) and that the mail server sends throttled, so the
  last mails of a large billing reach the members some hours later. A failing billing leaves the other messages
  untouched and shows its error once. After a send the billing run points to the report. The card "Abrechnungseinstellungen"
  gets two switches: copy of every invoice/credit note mail to the EEG (`ccToEeg`, default off) and the EEG's phone number
  on documents (`printIssuerPhone`, default on); a missing field of an older billing counts as the default. **Contract
  dependency:** needs the eegfaktura-billing release with `GET /billingRuns/tenant/{tenant}/mailReports` and the two
  settings; without it the report is not shown (one error hint) and the switches show their defaults.

### Changed
- **CI: the security scan restores the sbt cache** (shared `security-scan.yml`, synced from eegfaktura-testbench). Its
  "Build dependencies" job started sbt without a cache and fetched sbt and the build's plugins from Maven Central on every
  run (HTTP 429 in eda-xp on 2026-12-06); it now restores the repository's sbt cache, read only. The m2 cache key also
  follows `project/build.properties` and `project/*.scala` (W-261028-mm7). Without `build.sbt` nothing changes.
- **CI: the security scan also runs for a commit that changes only the CHANGELOG** (shared `security-scan.yml`).
  Such a commit skipped the whole scan, the secret scan included, and the next push's range starts after it; release
  commits still build no image (`rolling-release.yml`). The scan results kept for the CI report now carry the line numbers
  of misconfigurations (W-261207-mm2) and no scan metadata; the secrets summary names the range step's outcome.

## [1.37.0] – 2026-12-06

### Changed
- **Code cleanup without behaviour change** (full code review 2026-12): commented-out code and unused exports,
  selectors, state, actions, i18n keys and stylesheets removed (261205-mm4-21, -22, -10, -5); no more optional token
  arguments in the services (-9); `isAdmin`/`isOwner`/`isUser` are plain booleans (-17); one `useToasts` helper (-15);
  one blob download/open helper, a failed document open now shows a message (-16); selector factories and derived
  lists memoised (-19, -6); `AuthProvider` as function component (-3); the business-type update goes through the
  participant service and so also sends `Content-Type: application/json` (-11); `toDayString` for date values (-7),
  leftovers of the input components (-8); one `requestJson` helper in the base service (-1);
  a fixed sleep in a test replaced by `waitFor` (-23).

### Security
- **Dependencies: Dependabot alerts closed by pnpm overrides** (no major jump): cross-spawn 7.0.6 → 7.1.1 (#143, #145, #146),
  terser 5.34.1 → 5.51.3 (#142, replaces PR #338), yaml 1.10.2 → 1.10.3 (#48), @babel/runtime 7.25.7 → 7.26.10 (#14),
  @tootallnate/once 2.0.0 → 2.0.1 (#65). glob 7.2.3 (development only, fix in 14.x only) and i18next are not changed.

### Fixed
- **Aborted registration (ABBRUCH_ECON / ABBRUCH_ECOF) shows a text and the reason** (eda-xp 261205-mm4,
  eegfaktura-backend#191): the notification card was empty; it now names the metering points and the reason. Codes
  203 („Das Mitglied hat die Zustimmung im Netzbetreiber-Portal entzogen“) and 204 („Für den Zählpunkt ist derzeit keine ausreichend stabile Kommunikation möglich“)
  are shown as the reason of the metering point (REJECTED / INVALID); for 203 the metering point detail says "Die
  Anmeldung wurde abgebrochen." instead of "vom Netzbetreiber abgewiesen". The process history shows the reasons only for
  the online process (ABBRUCH_ECOF is protocol EC_REQ_OFF; the web has no history for it). New text for the offline
  rejection ABLEHNUNG_ECOF (the card was empty as well). Deploy together with or after eegfaktura-backend#191.
- **Request metering point list: the tenant is sent as tenant** (261205-mm6), not the RC number; they differ for
  GEA communities (e.g. `GC123456-001`). The backend takes the community from the tenant only.
- **Period selector: no state is set while rendering, and the fallback month without a period end is 1-based**
  (261205-mm5). The options and the selected entry are derived, not stored; the visible list is unchanged.
- **Metering point: the field „Aktiv ab“ of an offline community or of a metering point reported active shows its own
  error** (261205-mm1). It was given the error of the requested day (`registeredSince`); no visible effect today, as
  the field has no rule of its own.
- **Tests: the billing settings test no longer fails the run now and then** (pre-existing): `ion-img` loaded its image
  in a timer that fired after the test environment was gone („requestAnimationFrame is not defined“).
- **Export dialog: „Export“ without a period says so** („Bitte zuerst einen Zeitraum wählen.“). Before, nothing
  happened and nothing said why; the hint goes once a period is chosen.

### Changed
- **Member search ignores accents** like the tariff search and the community picker (261205-mm2-10): „muller“ finds
  „Müller“, „zoe“ finds „Zoë“, in names, member numbers, e-mail addresses and metering points.
- **Code quality** (code-quality review 2026-12-05, 261205-mm2-1, -2, -4 to -9, -11, -13): one helper each for the
  date range of a period (the copy for the active members lacked season and day; neither reaches it today), the
  window of a metering point in the energy report requests, the list of registration states and the member selection
  of the process forms; month names of the date picker for the settlement periods; the member sort takes the chosen
  sort as one value; no async wrapper for the preselected period, one reducer case for a changed EEG; leftovers
  removed. In „Zählpunkt abmelden“ a member without last name now reads „7 - Anna“ as in the other process forms
  (before with doubled spaces). Tests: Api services and stubbed globals are reset after every test (`stubApi`,
  `unstubGlobals`), one `flush` helper, no fixed wait in the paste test, one test directory for utilities.
- **Energy export: the sheet „Energiedaten“ (quarter-hour values) only when ticked** (platform#303, project group
  04.12.2026). The export dialog has a checkbox „Mit Viertelstundenwerten“, off by default:
  the file then holds only the summary, much smaller. Needs energystore with `summaryOnly`
  (eegfaktura-energystore, platform#303): roll out energystore first. An older energystore ignores the field and
  sends the full file as before.
- **Member list: the sorts „Nachname“ and „Vorname“ become one sort „Name“** (platform#302, project group
  03.12.2026). A private member is sorted by last name, equal last names by first name; a company by its company name.
  A private member without a last name is sorted by the first name the list shows; a member without the private role
  counts as a company, as in the list. Before, companies (no last name) always stood at the end with „Nachname“. A stored „Nachname“ or „Vorname“ is read
  as „Name“ with its direction. 5 criteria left.
- **Dashboard: a switch of the period type opens the segment of the last data, not of today** (decision
  02.12.2026). The reference is the last day with energy data of the community (at most yesterday) instead of
  today: with „Okt–Dez 2026“ chosen on 2 December and data until 30 November, „Monat“ opens November instead of the
  almost empty December. The reference is held within the chosen period, so the switch never leaves it: in the
  first days of a period, whose data still end in the one before, it opens the period's first segment (before, with
  today as reference, the upper bound alone sufficed). From a chosen day, a longer type opens the month, quarter or
  half year containing that day (before: the one of today). From summer or winter the switch stays in the season.
  Without a data range the reference stays today.

## [1.36.0] – 2026-12-02

### Changed
- **Metering point chart: a switch of the period type stays inside the chosen period** (decision 02.12.2026).
  A shorter type („Monat“, „Quartal“, „Halbjahr“, „Tag“) opens on this metering point's last data, but not later
  than the period shown before: with „Jul–Sep 2026“ chosen, „Monat“ opens September 2026 and „Tag“ 30.09.2026, also
  when the data goes on. A type at least as long opens the period containing the chosen one (a click on „Tag“ in the day view keeps
  the day; before, it jumped to the last day with data). Before, month,
  quarter and half year jumped to the end of the whole community's data (e.g. Dezember 2026), and the day of an
  earlier period opened on the start of the data range. If the metering point's data ends before the chosen period,
  a shorter type opens on its last data, also in an earlier year, as the day did before; without a known end at most
  on yesterday (day) or today.

### Fixed
- **Flaky test `AppOutlet.tenantSwitch` fixed** (tracking web 261202-mm1, tests only). The first page change ran
  through Ionic's real, animated commit before the test's replacement was in place, and sometimes left the first page
  invisible; the replacement now sits on the element class before the first render.

## [1.35.1] – 2026-12-02

### Changed
- **Member list sort menu shorter** (platform#293, decided 02.12.2026 after the pilot look). The sorts „Einzugsart“
  and „Ort“ are gone (6 criteria left, each in both directions); a stored choice of one of them falls back to the
  member number. The hint why „Energiemenge“ is greyed out sits behind an ⓘ next to it and opens on a tap (tooltip on
  hover), instead of taking four lines below the list.

## [1.35.0] – 2026-12-02

### Changed
- **Member list: every sort in both directions** (platform#293). The sort menu lists each criterion once (8 instead
  of 10 entries) with a switch for the direction below, named the way the list looks: „1 → 9 / 9 → 1“, „A → Z /
  Z → A“, „neueste / älteste zuerst“, „größte / kleinste zuerst“. Another criterion starts in its usual direction, so
  picking a criterion sorts as before. Empty values stay at the end in both directions (energy: a metering point
  without values still counts as the smallest amount); the debit type has one order only (switch greyed out). A choice stored by 1.34.0 (e.g. „Mitglied seit (älteste zuerst)“) is taken over; the
  direction is kept in the browser under `eegfaktura.memberSortReversed`.

## [1.34.0] – 2026-12-02

### Fixed
- **Community settings: the legal form is saved** (tracking web 261130-mm1, pre-existing). Choosing another legal
  form changed only the form; it was never sent, unlike every other field of the page, and was lost on reload.

### Changed
- **Communities with time-based tariffs (Zeitfenster-Tarif) load as fast as others** (platform#289, concept day sums
  stage 5). The member list and the metering point view request the energy report without time windows, so
  energystore 1.13.0 answers it from its day sums. Only a billing run or preview reads the per-window sums: it fetches
  the report once more with the windows, for the time-based metering points of the billed members and the billing
  period, and builds their allocations from that answer as before. If that fetch fails or a time-based metering point
  comes back without per-window sums, the run does not start („Die Energiemengen der Zeitfenster-Tarife konnten nicht
  geladen werden …“) and nothing is sent to billing. Communities without time-based tariffs make no extra request.
- **Label of the register number in the community settings follows the legal form** (platform#263). „Verein“ shows
  „ZVR-Zahl“, „Genossenschaft“ and „Gesellschaft“ „Firmenbuchnummer“, „Keine“ „Registernummer“; without a legal form
  it stays „Firmennummer“. The label follows the form at once, before saving; the stored value is unchanged.
  Below the field a hint asks admins for the number only, without „ZVR“ or „FN“ in front (the documents print the
  label themselves); a user who can only read sees no hint. **Deploy no later than eegfaktura-billing#120**: billing
  prints the label by the stored legal form, which an older web did not save.

## [1.33.0] – 2026-11-29

### Fixed
- **Chart of a metering point: the period chosen last stays** (platform#288). Switching the period while an earlier
  one was still loading (the year view of a metering point takes up to 30 s in production) showed the earlier one
  when its answer came in; now an earlier request is cancelled and its answer dropped. While a period loads, the chart
  says „Energiedaten werden geladen …“ and is dimmed; a failed load says so and dims the former chart, which stayed
  without a word before. A period loaded once is shown again without a new request while the metering point stays
  selected and no new community report came in. The chart no longer takes the community report while it is still
  loading (it held the values of the former period under the new one).
  Also: any re-render of the details pane (e.g. another tab) reset the chart to the community period, because the pane
  built a new report selector on each render; and with an owner change the chart of a metering point stayed when the
  other participation was selected, with that participation's periods (now one chart per participation).

## [1.32.0] – 2026-11-29

### Added
- **Legal form „Keine“** (platform#287): the community settings offer „Keine“ (`keine`) besides Verein,
  Genossenschaft and Gesellschaft, for communities without a legal entity (GEA, P2P). The backend stores the value
  as it comes; no backend change is needed for saving.

## [1.31.0] – 2026-11-28

### Added
- **„Aktiv ab“ is the requested activation day of an online community** (platform#272, concept konzepte#29). Before,
  the field did nothing for an online community: the registration started tomorrow or on „Mitglied seit“.
  - Creating a member, adding a metering point to a member: „Aktiv ab“ is tomorrow unless chosen otherwise and goes
    to the backend as `registeredSince` (the requested day). The calendar offers tomorrow up to the 30th Austrian
    working day only; a day typed outside is an error. The bounds come from the new backend endpoint
    `GET /meteringpoint/registration-window`; until it answers, tomorrow is the lower bound and there is no upper one.
    A hint under the field says what the day does; for an inactive or revoked metering point it adds that a
    re-activation keeps the date of the first activation. Creating a member no longer overwrites `registeredSince` of the
    metering points with „Mitglied seit“ for online communities (offline unchanged).
  - The metering point form shows by state: „Aktiv ab (noch nicht beantragt)“ (NEW, editable), „Aktiv ab (beantragt)“
    (INIT, PENDING, APPROVED, read only), „Aktiv ab“ (rejected, invalid, revoked, inactive: editable, the day of the
    next registration) and „Aktiv ab (vom Netzbetreiber gemeldet)“ (active: the activation date, read only). Before
    the activation the field shows and saves `registeredSince`, no longer the activation date. Offline unchanged.
  - Activating a member (online): the dialog notes each selected metering point where „Mitglied seit“ decides the
    start, i.e. is after its day and after tomorrow („es gilt „Mitglied seit““); it does not block. Adding a metering
    point to a member shows the same note before saving. A refusal of the backend now shows its reason in the toast.
  - „Zählpunkt aktivieren“ (processes): after choosing the metering point an „Aktiv ab“ field shows its stored day
    (a day already past: tomorrow), with the same bounds, and sends it as `from` of `POST /meteringpoint/{pid}/register`.
    While the registration is under way (INIT, PENDING, APPROVED) the field shows the stored day read only
    („Aktiv ab (beantragt)“) and a resend sends no `from`. A reload of the members keeps a changed day.
    The unused calendar remnant of the page is removed.
  - Meter details: an active metering point whose „Aktiv ab“ is still ahead shows „Zählpunkt aktiv ab 01.12.2026“
    instead of „Zählpunkt aktiv“ (the grid operator can report the activation days before; EEG Perg, 28.11.2026).
    Text only: it stays active and green; energy data and the billing check count from „Aktiv ab“ as before.
  - **Needs eegfaktura-backend with the registration window** (`GET /meteringpoint/registration-window`, `from` of
    `register` evaluated, `registeredSince` kept on `create`, bounds checked): deploy the backend first. With an
    older backend the window request fails, the calendar has no upper bound, and nothing checks it.
- **Member list, billing: hint when the mails went out with the default text** (platform#280). When billing could not
  use the community's own text of the mail „Rechnung / Gutschrift“ and sent the default text, an orange line below the
  send button of the sent run says „Beim Versand konnte euer eigener Mailtext nicht verwendet werden, die Mails gingen
  mit dem Standardtext hinaus. Bitte den Text „Rechnung / Gutschrift“ unter „E-Mail-Texte“ auf der Seite eurer
  Gemeinschaft prüfen.“ It shows right after the send (the run is reloaded once, as before) and whenever the run is
  opened again; only for a run with the mail status „SENT“. Before, billing noted it only in the run's internal mail
  protocol. Needs eegfaktura-billing with the run field `mailTemplateFallback`; with an
  older billing the field is missing and no hint shows.

### Changed
- **Energy report and dashboard charts load again only when their request changes** (performance). For a large
  community the energy report takes several seconds. It loaded again on every change of a member or metering point
  (name, participation factor, tariff, …), and the dashboard charts did as well. The report now loads again only when
  the community, the period, the metering points (added, removed, direction, active range) or the ZVT time windows of
  their tariffs change; the dashboard charts when the community, the period or the metering points change. A refresh
  and „Erneut versuchen“ load as before. Selecting the same period again or editing member data no longer loads the
  report again: energy data that arrived meanwhile shows after a refresh or a period change.
- **Cache headers from Caddy** (performance). Scripts and style sheets of the build (`/assets/<name>-<hash>.js|css`)
  are sent with `Cache-Control: public, max-age=31536000, immutable`; the browser loads them once per release.
  Everything else is sent with `Cache-Control: no-cache`: `manifest.json` and the unhashed icons and images under
  `/assets` are revalidated (304 if unchanged); `index.html`, the SPA routes and `/config/keycloak-config.json` are
  small and loaded again on every visit (they are rendered as templates, so they carry no ETag). A missing file under
  `/assets` stays a 404 (no `index.html` fallback there).

### Fixed
- **„Mitglied seit“ of a new member was the day before when the form was opened shortly after midnight**
  (web 261128-mm5). The default „today“ was a `Date`, which goes out as UTC: between 00:00 and 01:00 (02:00 in
  summer) that is the day before, and the backend keeps the date part. The default is now the local day as
  `YYYY-MM-DD`.
- **A date chosen with the form date picker went to the backend as the day before** (web 261128-mm5; „Mitglied seit“
  when creating a member, „Aktiv ab“ of a metering point). The picker put a `Date` of local midnight into the form, which serialises
  as the UTC time of the day before („01.01.2027“ went out as `2026-12-31T23:00:00.000Z`), and the backend keeps the
  date part. A day picked in the calendar usually kept the time of the shown date and was right; a typed day was
  one day early. The picker now writes the day as `YYYY-MM-DD`, as the other date pickers since 1.0.13.
- **Member list: metering points with „Anmeldung gesendet“ (INIT) and „Zustimmung erteilt“ (APPROVED) are orange**
  like the other states of a registration under way (platform#277). They were red. Red now means rejected, revoked
  or invalid only, also for a member whose registration is still pending (such a metering point used to be orange).
- **EEG page: „Netzbetreiber-ID“ and „Netzbetreiber-Name“ are read only for non-admins**, like the other fields of the
  page (platform#281). They could be typed into, but the backend rejected the change, so nothing was saved.
- **„Registrieren“ only with a metering point** (platform#278). With a metering point typed in but not added, the
  member is not registered and an orange hint „Der Zählpunkt ist noch nicht hinzugefügt. Bitte zuerst „Hinzufügen“
  (bzw. „Übernehmen“) klicken oder die Eingabe mit „Abbrechen“ verwerfen.“ shows instead; before, the member was
  created without that metering point and was missing from the default view of the member list. Without any
  metering point the page refuses too, with „Zuerst einen Zählpunkt hinzufügen.“, as its hint „Jedes Mitglied benötigt
  mindestens einen Zählpunkt.“ says (decided 28.11.2026); before, such a member was created. Only this page changes:
  the master data import and adding or removing metering points of an existing member work as before.
- **Process history: the last day of the range is complete on the autumn DST day** (pre-existing, web 261128-mm1,
  found in the review of backend#173). The page asked the backend for the range up to the last day + 24 hours. The
  day the clocks go back has 25 hours, so a range ending on that day (e.g. 25.10.2026) stopped on the same day, and
  all messages of that day were missing. The end is now 00:00 of the following calendar day; other days are
  unchanged.
- **Process history: a message without response data no longer empties the list** (pre-existing, web 261128-mm2,
  found in the review of #313). The backend leaves `responseData` out of a message when it is empty. The page read it
  without a check for answers, rejections and revocations, so one such message threw, and the whole list of the
  process stayed empty. Such a message now counts as one without entries (no metering point, response code „-“);
  the other entries show.
- **Members active in a period: a period ending on the autumn DST day ends at 00:00 of the next day** (pre-existing,
  web 261128-mm3, found in the review of #313). The filter of the members and metering points active in a period
  (member list, reports, export) compared with the last day + 24 hours, which stays on the same day when that day
  has 25 hours (e.g. a month ending on 31.10.2027). It now uses 00:00 of the following calendar day, like the process
  history. The dates from the backend are read as 00:00 UTC, so with them the result does not change; only dates set
  in local time in the page could fall into the missing hour.

## [1.30.0] – 2026-11-28

### Changed
- **SEPA files in the ISO 20022 version 2019** (platform#270). Direct debits (CORE and B2B) are written as
  `pain.008.001.08` instead of `pain.008.001.02`, and credit transfers as `pain.001.001.09` instead of `pain.001.001.03`.
  A Sparkasse had warned that the 2009 version no longer meets current requirements. In the file, the bank code is
  now written as `BICFI` instead of `BIC`, and the execution date of a transfer as `ReqdExctnDt/Dt`. Content does not
  change: the files still carry no postal address, which is allowed within the EEA. Banks that accept only the
  2009 version reject the new files.
- **SEPA direct debits: two details the EPC guidelines ask for** (self-review of platform#270, present before). The
  creditor identifier names its scheme (`SchmeNm/Prtry` = `SEPA`), and the direct debit carries the service level
  `SEPA` (`PmtTpInf/SvcLvl`), as the credit transfer already did. Both are optional in the ISO schema; a bank that
  checks the stricter EPC rules no longer has a reason to reject the file.

## [1.29.0] – 2026-11-25

## [1.28.1] – 2026-11-25

### Added
- **Side menu: „Handbuch“** above „Info“ opens the user guide (eegfaktura.github.io/eegfaktura-user-guide) in a new tab,
  for every user (support request 25.11.2026). The address lives in one place (`src/util/UserGuide.util.ts`); the help
  link of the settlement interval dialog uses it as well.

## [1.28.0] – 2026-11-25

### Changed
- **Deleting a tariff while the support runs a bulk change of the community** (backend 409, code 4003,
  eegfaktura-backend#165, platform#267): a yellow hint „Gerade läuft eine Massenänderung für diese Gemeinschaft. Bitte in
  ein paar Minuten erneut versuchen.“ instead of the raw key with „Bitte kontaktieren Sie Ihren Administrator“.
- **Adding a metering point to an existing member: participation factor prefilled with 100 %**, as when the member
  is registered. It used to start empty. The value can still be changed before „Registrieren“.

### Fixed
- **Adding a metering point: „Registrieren“ stayed grey when the address was typed by hand** (support 25.11.2026). It
  turned active only after „Adresse vom Besitzer übernehmen“. The form validated only when a field was left, and the
  shared input does not report that (since April 2024); it now validates on every change, as the edit form of a
  metering point does (error messages show while typing). The button is enabled once all required fields are valid
  (in a community with static allocation also the allocation factor).

## [1.27.0] – 2026-11-19

### Added
- **Member list: sort by energy** (platform#259, decided 14.11.2026 with @hargei). The sort menu has „Energiemenge
  (größte zuerst)“ and „Energiemenge (kleinste zuerst)“, by the kWh of the selected period that the metering point
  cards show outside the billing view (consumer: drawn from the community, producer: fed into it); in the billing view
  the cards show € and the order stays by kWh. They are greyed out with a hint until „Nur Erzeuger“ or „Nur
  Verbraucher“ is chosen, and not offered in „Nur Mitglieder“. In „Nur Zählpunkte“ the metering points are sorted
  across all members; with members shown, and in the billing view (one € sum per member), members by the sum of their
  shown metering points and these within the member. A metering point without energy in the period counts as 0 kWh.
  „Mitglieder mit nötiger Aktion oben“ still applies, judged by the shown metering points. While the energy sort is
  not available the list uses the member number; the choice is kept (also when the menu is applied unchanged) and
  applies again once a direction is chosen. Web only, no backend change.

## [1.26.0] – 2026-11-16

### Added
- **Joining fee: text on the invoice** (platform#260). The section „Einmalige Beitrittsgebühr“ of the tariff dialog
  has the new field „Bezeichnung auf der Rechnung“ (at most 80 characters), filled with „Beitrittsgebühr“ for
  existing and new tariffs, so the dialog shows what the invoice prints. With a joining fee above 0 the text is
  required; only characters the invoice PDF prints are accepted (Windows-1252: letters with umlauts and accents,
  digits, punctuation such as – „ “ €; no emoji). Needs eegfaktura-backend with the tariff field `joiningFeeText` and
  eegfaktura-billing that prints it (deploy both before web). With an older backend the field shows
  „Beitrittsgebühr“ and saving works, but a changed text is not stored. The app itself keeps the term
  „Beitrittsgebühr“ (tariff card, member, export).

## [1.25.1] – 2026-11-14

### Changed
- **Dashboard charts: the half-year list is grouped** (platform#258, user decision 14.11.2026): first the calendar
  half years, then summer and winter („Apr-Sep“, „Okt-Mär“), each newest first. Before, both were mixed by their
  first month.

## [1.25.0] – 2026-11-14

### Added
- **Dashboard charts: summer and winter as period** (platform#258). In the period popover of „Lastverlauf“ and
  „Tagesverlauf“ the list „Halbjahr“ also offers summer (01.04.–30.09., „Apr-Sep 2026“) and winter (01.10.–31.03.
  across the year end, „Okt 2026-Mär 2027“), sorted with the calendar half years by their first month, newest first;
  only the seasons that overlap the energy data. Both charts already query the energystore by start and end, so the
  energystore is unchanged. The member list and the overview keep their periods (billing intervals).

### Changed
- Dependabot (Docker base images): no more major updates (legacy system, replaced by v3 in the medium term; majors
  only for security reasons, decision 23.10.2026), patch and minor updates come in one weekly grouped PR, new versions
  only after a 7-day cooldown. Security updates for the language ecosystems are unaffected.

- **„Aktiv seit“ of a metering point is now „Aktiv ab“** (platform#257), also in the member list sort „Aktiv ab
  (neueste zuerst)“ (was „Aktiviert seit“). „seit“ reads wrong for a date in the future, which is common when a metering
  point is added. Text only; the field and its value are unchanged.

### Fixed
- **Pasting into „Zählpunkt“ and „Telefon“ inserted RTF instead of the text** (`{\rtf1\ansi…`, platform#256). Both
  fields took the first item of the clipboard, which is RTF or HTML when copying from a PDF viewer or Word, depending
  on the browser. „Zählpunkt“ now takes the plain text; spaces, `-` and `_` are still removed, the cleaned number is
  validated again, and a clipboard without text (an image, a file) no longer empties the field. „Telefon“ has no
  paste handling of its own any more: the browser pastes the plain text at the cursor, as in every other field (before,
  the pasted text replaced the whole number, also in read-only fields).
- **„Datenfreigabe aufheben“: the optional „Begründung“ reaches the grid operator** (revoke reason, 2026-10-30). The
  field was never read: the request always went out without a reason. It is now sent as `reason`, cleaned as the
  backend cleans it (format characters such as soft hyphens and zero-width spaces and characters XML does not allow are
  dropped, control characters and runs of white space become one space, ends trimmed; blank is not sent).
  A counter under the field counts the cleaned text in characters (as the backend and CMRevoke count them) up to 50;
  above 50 „Höchstens 50 Zeichen.“ appears and „Anfordern“ stays disabled. A hint says that the reason goes to the grid
  operator and is stored in the history (user decision 2026-10-30) and asks not to enter personal data. The
  confirmation names the reason. Needs eegfaktura/eegfaktura-backend#127 (reads `reason`; an older backend ignores the
  field) and eegfaktura/eegfaktura-eda-xp#59 (ReasonKey 0 + Reason); deploy order eda-xp → backend → web.
  When the backend refuses a revoke (codes 5011 reason too long, 5012 a metering point of another member or without
  grid operator, 5013 a metering point without active consent of the member, 5014 no consent end), the error shows the
  backend's German text instead of a raw key `E_<code>_…`.

## [1.24.0] – 2026-11-11

### Changed
- **Peer-to-peer and self-supply: all billing functions, a preview only** (platform#255, decision 11.11.2026): web no
  longer hides billing for communities of type P2P or EVA (hidden since platform#229). Tariffs (menu, page, member and
  metering point), the billing switch with preview, the totals, „Meine Rechnungen“, joining fee, direct debit, the
  creditor ID, the settlement interval, the billing settings and the billing mail texts are there as for any
  community. After a preview, instead of „ABRECHNUNG DURCHFÜHREN“ the member list says „Bei Peer-to-Peer und
  Eigenversorgung erstellt eegFaktura nur eine Vorschau, keine endgültige Abrechnung.“; billing refuses a final run
  for them as well. The tariffs load for every community again.

## [1.23.1] – 2026-11-10

### Fixed
- **„Gemeinschaft wechseln“ is always offered in the user menu** (platform#254): since 1.22.1 (platform#241) the entry
  showed only when the backend named more than one community. In the pilot it names only the communities that exist
  there, so a user whose current community exists only in prod (e.g. CC101172) got „E_1000_sql: no rows in result set“
  and had no way to switch to the pilot community. The entry is there again with a single community too, as before
  1.22.1; the picker lists the communities of this zone.

## [1.23.0] – 2026-11-10

### Changed
- **EEG page: no card „Einstellungen“, the interval under „Allgemeines“** (platform#245): the second community select
  „Auswahl Gemeinschaft“ is gone — the community is switched in the user menu only. The settlement interval is the first
  field of „Allgemeines“ and is called **„Abrechnungsintervall“**, also in the change dialog and its message; same rules
  as before (shown only with billing, changeable only by `EEG_ADMIN`).
- **Member search with several terms** (platform#244): the search field of the member list splits the input at spaces
  and finds the members that have **every** term in one of their fields — last name, first name, member number,
  e-mail, or a metering point's number or name — e.g. „huber maria“ or „huber 0815“; the order does not matter. Before,
  the whole input was searched as one text, so a first and a last name together found nothing. Meters: a member's
  metering points are narrowed to those holding every term that the member's own fields do not cover („pv dach“ shows
  „PV Dach“ only; if no meter holds them all, those holding any); if the fields cover every term, all meters stay („maria huber“ keeps all meters of Maria Huber).
  Spaces at the edges are ignored.
  **A hit in the member's own fields keeps all its meters** (platform#253): „markt“ shows every metering point of
  „Marktgemeinde …“, also when meter names such as „Pumpwerk Marktplatz“ contain the term; „markt pumpwerk“ shows its
  pumping stations, „pumpwerk“ alone still only the pumping stations. Before (also in 1.22), a single term that hit
  the member and some meter names showed only those meters.
- **Member list: the member number in brackets after the name** (08.11.2026), e.g. „Max Mustermann (001)“. A long name
  is cut before the number, so the number stays visible. Members without a number show the name only.
- **„Beitrittsgebühr nachverrechnen“ only for members billed with energy already** (decision 08.11.2026): with the
  status „offen – wird mit der ersten Energieabrechnung verrechnet“ the button is no longer shown, because the fee comes
  with the first final energy billing anyway; it stays for „nicht verrechnet – Mitglied wurde schon abgerechnet“, as in
  the status list of the concept. „Außerhalb bezahlt erfassen“ stays in both states. billing is unchanged.

### Fixed
- **Register a member: correct or remove a metering point** (platform#249): on „Mitglied registrieren“ an added
  metering point could not be removed, and changing its number added a second entry and kept the wrong one — the
  member could then not be registered, the input had to be entered again. Now the form of an added metering point
  has **„Entfernen“**, and **„Übernehmen“** replaces exactly that entry, also with a changed number. A new metering point
  with the number of a listed one still replaces that one; an entry changed to the number of another one replaces it,
  so each number is listed once.
- **„Bankverbindung“ is optional and called „Bank (optional)“** (platform#249): on registration and in the member
  data, with direct debit (CORE, B2B) the field was required, so a space was entered in its place. It is the name of
  the bank and is only printed on the invoice („Bankverbindung: <Bank> | ******1234 | <Inhaber>“) and exported with
  the members. The EEG page keeps its label.
- **Clear messages instead of „E_…“ keys** (platform#248): web shows the backend's own text for the codes **1207**
  (metering point assigned to another member — on „Mitglied anlegen“ and on „+“ at a member), **1110** (invalid e-mail
  address — on create, on saving the member and on changing the e-mail), **1112** (direct debit without IBAN) and
  **1064** (import sheet missing), as already for 1206. Example: „Das Mitglied konnte nicht angelegt werden. Deine
  Eingaben bleiben erhalten. (Der Zählpunkt … ist schon einem anderen Mitglied dieser Gemeinschaft zugeordnet. …)“
  instead of „(E_1104_participant could not be registered)“. Other codes keep the key, so raw database or decoder
  texts are not shown as if they were meant for the user. The master data import shows „Stammdaten sind nicht
  korrekt. <Text>“ without the prefix „Error: “. The texts come from eegfaktura-backend with platform#248; with an
  older backend the messages stay as before.
- **Adding a metering point the member already has** (platform#247): the reason in brackets after „Der Zählpunkt
  konnte nicht angelegt werden.“ is no longer „E_1111_Bad Process“ but the text of backend code 1206, e.g. „Dieser
  Zählpunkt ist bei diesem Mitglied schon vorhanden. Einen inaktiven Zählpunkt meldest du unter Prozesse → Zählpunkt
  aktivieren wieder an.“ (with an older backend the former text stays).
- **Metering point details without TechCode and FuelCode** (platform#246, decision 08.11.2026): the two read-only
  fields of the metering point list (platform#229, since 1.20.0) showed as empty boxes in an own style at every existing
  metering point, and nothing in V1 uses the codes. They are no longer shown; the backend still stores them from the
  metering point list, for V3.
- **„Zählpunkt aktivieren“ registers the metering point for the chosen member** (reported 08.11.2026): after an owner
  change one metering point number is at two members (the old one inactive). The process took the first member holding
  the number — the participant list is sorted alphabetically in place, so often the old owner — in the confirmation and
  in the request sent to the grid operator, and choosing the metering point replaced the chosen member. Now the chosen
  member counts; without a choice the member follows from the metering point only when one member holds it, otherwise
  the member has to be chosen (the field is required). The member list is no longer sorted in place.

## [1.22.1] – 2026-11-08

### Changed
- **CI: no image build for a commit that only changes `CHANGELOG.md`** (platform#239): pushes and pull requests whose
  only change is the CHANGELOG, such as the release PR, skip the image build and the checks (PR checks, security
  scan, Snyk Code; the weekly schedules still run). Tag pushes still build. A release promotes
  the image of the last commit before the release PR; it has the same content.

### Fixed
- **User menu: current community as information, switching as an entry of its own** (platform#241 follow-up): the
  caption and the community stood side by side and the name wrapped into a narrow column. The menu now shows
  „Aktuelle Gemeinschaft“ with number and name on the next line (not clickable) and, with more than one community, an
  entry „Gemeinschaft wechseln“ next to „Passwort ändern“ and „Abmelden“ that opens the picker.

## [1.22.0] – 2026-11-08

### Added
- **Search field in „Auswahl Gemeinschaft“** (platform#241, Harald): the community picker of the user menu is a dialog
  of its own now. With more than one community it has a search field that filters by number and name, ignoring case
  and accents, like the tariff list („Keine Gemeinschaft gefunden.“ without hits). The current community is marked;
  switching still asks first when a form holds unsaved input. The user menu shows the current community and opens the
  dialog. The search folding of the tariff list moved to `util/Search.util.ts` and is shared.

### Changed
- **EEG master data: the field „Region“ is now called „Modell“** (Harald, 07.11.2026). It shows the community model
  (e.g. „EEG regional“, „EEG lokal“, BEG, P2P), and „Region“ also appeared in the zone level below („Regionalbereich“).
  The field now shows the long form in brackets after the short form of admin, e.g. „EEG regional
  (Erneuerbare-Energie-Gemeinschaft, regional)“, „GEA (Gemeinschaftliche Erzeugungsanlage)“, „BEG
  (Bürgerenergiegemeinschaft)“, „P2P (Peer-to-Peer)“, „EVA (Eigenversorgungsanlage)“.
- **EEG master data: „Nahebereich“ shows the official name of the zone level in brackets** (ElWG, from Harald):
  e.g. „4 (Regionalbereich – gleiches Umspannwerk eines Netzbetreibers)“ instead of „4 Regionalbereich: ein
  Netzgebiet“. Levels 6 and 7 are now „Gebotszone – mehrere Umspannwerke eines/verschiedener Netzbetreiber“ (before
  „Keine Verbindung: ein/mehrere Netzgebiete“).
- **Dashboard „Übersicht EEG“ shows today's state as a whole:** The card names „Stand heute“ once instead of the selected
  period and the two „(Stand heute)“ marks.
  - **Counting basis:** Active metering points, consumers/producers and the energy tariffs are now counted like the
    members over all members as of today. Before, they came from the members of the selected period, so the card mixed
    two bases.
  - **Active:** „aktive“ metering points are the ones with an active participation, each number once. Registrations
    are shown apart as „in Anmeldung“, like for members. Before, the period filter counted them as active.
  - **Tariff list:** It is split into energy tariffs (counted per active metering point) and membership fees (counted
    per active member), with the numbers right-aligned.
  - The energy cards of the dashboard stay per period.

## [1.21.0] – 2026-11-07

### Changed
- **A rejected deregistration shows the grid operator's reason** (platform#238): the notification „Anfrage auf
  AUFHEBUNG der DATENFREIGABE abgelehnt“ (`ABLEHNUNG_CCMS`) shows the reason the backend stores before the full stop,
  as for `ABLEHNUNG_CPF` (e.g. „Keine Datenfreigabe vorhanden“, „ConsentID abgelaufen“, „Prozessdatum falsch“,
  „ConsentID und Zählpunkt passen nicht zusammen“; an unknown code as its number). Without a code the text stays as
  before. A rejected participation factor change with an empty reason list no longer shows „()“.
- **After an interval change the first open period is selected** (eegfaktura-dev#54 #7): after „Wechseln“ the first
  open period of the new interval is selected and named in the
  message (the one starting at the new interval's start, which may lie in the past, e.g. „Als Nächstes abzurechnen:
  2. Quartal 2026.“; today's period without that sentence when the change applies at once, because earlier periods
  may still be open; eegfaktura-dev#54 #7). Opening the app still
  selects today's period. Before, the current period of the new interval was selected.
- **A refused interval change shows the backend's reason** (eegfaktura-dev#54 #2): A refused change shows the
  backend's reason, including the months not yet billed final that block it (eegfaktura-dev#54 #2, text from the
  backend; needs eegfaktura-backend#148).

## [1.20.0] – 2026-11-06

### Added
- **Admins can change the settlement interval on the EEG page** (platform#230). Choosing another „Abrechnungszeitraum“
  opens a dialog: web reads the billing state from billing (`GET /api/billingRuns/tenant/{tenantId}/settlementState`)
  and has the backend check the change (`POST /eeg/settlementinterval`, `dryRun`). The dialog shows the old and new
  interval, from when the new one applies or why the change is not possible yet and from when it is, the last final
  period, two hints (existing documents stay; membership fee, metering point fee and free energy apply per billing, so
  the yearly amount changes with the same tariff) and a link to the user guide. „Wechseln“ reads the billing state again and saves the change with it
  (the dialog cannot be closed meanwhile), then the current period of the new interval is selected; „Abbrechen“ keeps the stored interval. Needs billing and backend
  with these endpoints (deploy them first).
- **Peer-to-peer (`P2P`) and self-supply (`EVA`) communities** (vfeeg-development/eegfaktura-platform#229). The EEG
  page shows the community type in the field „Region“ with the short forms of admin (EEG lokal, EEG regional, GEA,
  BEG, P2P, EVA). eegfaktura provides no billing for P2P and EVA: web hides the menu item „Tarife“ (for admins and
  members), the billing mode, totals and invoice details in the member area, „Meine Rechnungen“, the tariff selects of
  members and metering points, the joining fee, the direct debit fields in the member forms (details and new member;
  stored values stay, the IBAN is not required then), the billing settings, the settlement interval and the Creditor-ID on the EEG
  page (IBAN, BIC, Kontoinhaber and Bankverbindung stay; eegfaktura-dev#56 #13),
  the billing mail in „E-Mail-Texte“ (the backend mails stay), and on the dashboard the tariff block and the box
  „Energiemengen“ (bought/sold count only metering points with a tariff, and its hint on metering points without
  one). A direct URL to the tariffs shows a notice instead of the tariff editor.
  web does not request billing data for them either: the tariffs are loaded only after the community's own load
  returned a type with billing (so they now load after the EEG, not beside it, for every community; after a failed EEG
  load they load as before, and another community's tariffs are cleared first), „E-Mail-Texte“ shows the load state
  until the community is there and then asks billing only with billing, and the member area looks up no billing runs
  and no joining fees. Energy data,
  dashboard, metering points and processes stay as they are; the other types are unchanged. billing rejects runs for
  these communities itself. Deploy order: eda-xp → backend → billing, admin-backend → admin, web.
- **P2P and EVA run like a BEG; zone level and metering point codes** (platform#229, addendum 05.11.2026). One helper
  „several grid operators possible“ (BEG, P2P, EVA) replaces the BEG checks: P2P/EVA metering points show their grid
  operator, and „Zählpunktliste anfordern“ asks for the grid operator. Its choice lists the grid operators of the
  metering points and the community's own one (trimmed, upper case), preselected, so a community without metering points sees where its
  first list is requested (eegfaktura-dev#56 #8). A community without any grid operator (for every type) gets a
  hint instead, and the button stays disabled (for EEG lokal/regional and GEA it was active before and sent nothing). The EEG page shows the community's zone level
  („Nahebereich“, GET /eeg `ecZoneLevel`: 1 Hauptleitung … 7 Keine Verbindung: mehrere Netzgebiete, none = „unbekannt“),
  the metering point details show `techCode` and `fuelCode` as code; all three read only (zone level names in the
  locales, de and en). The metering point saves send the codes along unchanged: the backend ignores them on insert and
  update and returns the sent metering point, so the codes stay shown after a save. The EEG save sends single fields
  only, never `ecZoneLevel`. Needs the backend with these fields (empty until then).

### Changed
- **The general EEG save no longer sends the settlement interval** (platform#230); the backend ignores it there too.

### Security
- **brotli-libs 1.2.1-r0 in the image** (CVE-2026-111497, from the weekly base image scan): `caddy:2.11.7` ships 1.2.0
  and there is no newer Caddy image yet, so the Dockerfile updates the package.

### Fixed
- **After switching the community, the menu shows the page of the URL again** (platform#237, reported 05.11.2026,
  since web 1.10.0). The app keeps a page left through the menu, hidden. While the new community loaded, the EEG
  page, the members and the processes swapped their page for a loading page; a hidden page that came back took over
  the page shown, so e.g. `/page/participants` showed the EEG settings, and every later menu entry showed something
  else until the browser was reloaded. The same happened after a failed EEG load and „Erneut versuchen“. These pages
  now keep their page and only swap its content; the first-load spinner of the dashboard is wrapped the same way.
- **The dashboard has the menu button below 992 px also while its first period loads.** The spinner showed no header,
  so on narrow screens the menu could not be opened until the dashboard had loaded.
- **Deleting a member and changing the business type recover from an expiring session like every other call**
  (WEB-CQ-24). Their token lookup started the session refresh without waiting for it and failed; it now waits and
  uses the refreshed token. A 401 on these two calls now leads to the login when the session expired; otherwise they
  show their existing error text, as before. When no session can be found at all, the calls now fail with
  „Not Authenticated“: error messages that add the reason end in „(Not Authenticated)“ instead of „(new Error())“.

### Removed
- **Code-quality cleanup** (code-quality review 2026-11-03): about 2,000 lines of code no module used — the old
  registration forms (they live in eegfaktura-admin), second copies of member/meter forms and the number input, the
  Login and test pages, the commented-out keycloak-js service, unused selectors and helpers, the old virtual-list
  code of the member list, the Create-React-App/webpack/nginx leftovers and the Makefile; the packages
  `@loadable/component`, `react-viewport-list`, `react-virtualized-auto-sizer`, `react-window` and
  `redux-mock-store`. Tests run in one time zone (Europe/Vienna) and wait for conditions instead of fixed sleeps;
  pure function tests run without a DOM.

## [1.19.2] – 2026-11-02

### Fixed
- **A saved tariff no longer stays „unsaved“.** The save worked, but the form counted the empty fields of the answer as
  changes: „Änderungen speichern“ stayed active, and another tariff or „Zurück“ asked before discarding. A failed save now
  shows a message; before, nothing happened on screen.

## [1.19.1] – 2026-11-02

### Fixed
- **The house number of a metering point takes the same characters as the one of a member.** „8a+b“, „8.1“ or „8,10“
  were rejected only in the metering point form, and „Adresse vom Besitzer übernehmen“ failed for such a member. The
  character check is gone, the field stays required. The address is not part of any message to the grid operator.
- **All calendars look and work the same, and a date can be typed** (reported from the pilot). Every date picker has
  one header with arrows, year and month and the colours of the app; before, half of them had a header without year
  and month, and all showed the blue of the library. The calendar always shows six week rows, so the arrows stay in
  place from month to month. A date can be typed or overwritten in every field; so far the text jumped back. In the
  range pickers („Zählpunktdaten nachfordern“, download of the energy data) a complete „01.08.2026 - 01.10.2026“ is
  taken over. The year and month of a calendar in the download dialog and in the billing download can be selected;
  Ionic took the focus away from them. A field now also opens its calendar when reached with the Tab key. A date is
  saved once, when the calendar closes or the field is left, and only when the day has changed; Escape discards a
  typed date, and text that is no date falls back to the stored date. A typed range that is not valid empties the
  range, so that no other period is requested or exported than the field shows. The arrows and the year and month of
  a calendar only change the month shown, also in the registration and at „aktiv seit“.

## [1.19.0] – 2026-10-31

### Added
- **Unsaved input in the tariff editor and in „add metering point“ asks before it is lost** (platform#228 step 4).
  Selecting another tariff, „+“ (new tariff) or „Zurück“ with unsaved changes in the tariff editor, and „Zurück“ or
  selecting another member or metering point while „Zählpunkt hinzufügen“ holds input, now ask „Die Eingaben sind noch
  nicht gespeichert. Verwerfen und fortfahren?“. Leaving the page through the menu, browser back, reload or closing the
  tab asks as well (the existing `UnsavedChangesGuard`, as in the mail templates). Switching to the billing view or to
  another community while „Zählpunkt hinzufügen“ holds input asks too (declined, the switch and the community select
  stay). The community switch also asks while the tariff editor holds unsaved changes. In the registration,
  „Abbrechen“ and opening another metering point ask while the metering point form holds input (the card of the open
  metering point keeps it), and that input now also counts when leaving the page. The energy direction counts as
  input.
- **Member details show whether every change is saved** (platform#228 step 4). The member details save each field on
  its own; a status above the form now says „Alle Änderungen gespeichert“, „Wird gespeichert …“ or „Nicht gespeichert –
  erneut versuchen“. A failed save keeps the typed value in the field, and „erneut versuchen“ sends every failed
  change again.
  The metering point details (they save on their own as well, the participation factor separately) show the same
  status, and so do the business type switch and the joining fee actions of the member. Invalid input (e.g. a required
  field emptied) is not saved; the status then says „Nicht gespeichert – bitte die markierten Felder prüfen“. Stored
  incomplete data the user did not change does not count.
  Invalid or failed changes count as unsaved: selecting another member or metering point, another tab of the details
  (Details, Dokumente, Rechnungen, Zählpunkt), the billing view, another
  community and leaving the page ask first. Only the answer to the latest save of a field counts, and input typed
  while a metering point save runs stays.

### Changed
- **Tariff names may contain umlauts and ß** (platform#228 step 4). The tariff editor rejected „ä ö ü Ä Ö Ü ß“. Checked
  before: the backend stores the name unchecked (`text`), billing prints it on the invoice PDF (Helvetica/WinAnsi,
  covers these letters, as member names already do) and in the XLSX „Details“ sheet; the SEPA file is built from the
  „Liste“ sheet, which has no tariff name; no mail text uses it. Other characters stay rejected, they may not print in
  the PDF.
- **Processes to the grid operator ask first, with a summary** (platform#228 step 3). Changing the participation
  factor, registering a metering point, requesting energy data without „Smart“, revoking the data consent and requesting
  the metering point list now show what is sent before sending it: the metering point(s), the old and new factor, the
  period, the end of the consent or the grid operator. „Abbrechen“ sends nothing; „Senden“/„Anfordern“/„Aufheben“ sends
  the same request as before. The smart energy data request already asked and is unchanged; the approval of a new
  member keeps its own dialog.
- **Billing mails: „Senden“ names the number of documents; after the send the button is disabled** (platform#228
  step 3). The question before sending the billing mails of a run says how many documents go out by mail. billing
  refuses every further send of a run once it recorded the send (since bc52c5b), so the button no longer offers it: it
  is disabled and reads „Bereits versendet (<Datum, Uhrzeit>)“, and „Wird versendet …“ while billing sends (with a hint
  to contact support if it stays). The line „Versand gestartet (…)“ above it is gone, the button shows it. Invoice
  mails could not go out twice before either; the button just led to a refusal.
  A double click opens one dialog; the process forms stay disabled while their dialog is open and the request runs
  (before, the metering point list and the revoke could be sent twice). The participation factor is checked against
  the time window again after the confirmation.
- All these confirmations use the shared confirmation dialog (`useConfirm`).
- **One German notation for numbers and dates on screen** (platform#228, step 1). Numbers use a decimal comma and a
  thousands dot everywhere: the dashboard showed „185.337 kWh“ for 185,337 kWh, which reads as 185 thousand; it now
  shows „185,337 kWh“ (energy overview, load curve and day charts, meter chart tooltips). The tariff card shows
  „12,5 Cent“, „1.234,50 €“, „2,5 %“ instead of mixed „12.5 €“/„12,5 Cent“; amounts that already used a comma now group
  thousands with a dot instead of a space („1.234,56“, which the amount fields read back). All date fields
  (invoice date of a billing run, SEPA dates, member and metering point dates, process dates) show „28.10.2026“
  instead of „October 28, 2026“ (process dates before: „10/28/2026“), with German month and weekday names and Monday
  as first day of the week. Typed input is read as „28.10.2026“ or „1.2.2026“ and anything else is rejected (before,
  „05.13.2026“ could become 13 May) in the fields that pass typed text on: the billing run dates (invoice date,
  SEPA collection and transfer date), „Mitglied seit“ in the registration and older member form, and „aktiv seit“ of
  a metering point. The SEPA mandate date and „Mitglied seit“ in the member form take calendar clicks only, as before;
  the process and period fields use the same rule for whatever their input passes on. Billing run status times show „28.10.2026 14:05“ instead of
  „2026-10-28, 14:05“. Display only: values sent to the services, exports, SEPA files and documents do not change.
  `date-fns` 2.30.0 (already shipped as part of react-datepicker) is now a direct dependency for the German calendar.

### Removed
- **No offline registration (ECOF) of metering points from the GUI anymore** (decision 2026-10-30). This changes what
  is sent to the grid operator: every registration from the GUI is now the online EDA registration. Removed are the
  checkbox „Offline-Registrierung“ with the field „Aktivierungs-Code“ in „Zählpunkt hinzufügen“ and in the metering
  point details, the online/offline switch with „Aktivierungs-Code“ per metering point in „Zulassen“, and the
  checkbox „Offline-Registrierung“ in the process „Zählpunkt aktivieren“. The requests always send
  `activationMode: "ONLINE"` and no activation code („Zulassen“ sends `activationCode` empty, as before, also for a
  metering point that still holds a code from an earlier offline registration). Backend 1.14.0 no longer sends offline
  registrations and refuses `OFFLINE` for online communities (**roll out this release first**). It still processes answers
  to offline registrations made earlier, and those metering points keep their state. A metering point
  whose earlier offline registration is still pending stays in the list of „Zählpunkt aktivieren“ (as every metering
  point that is not active), so it can be registered online now; this is deliberate, an offline registration can no
  longer be completed from the GUI. Admins of a community that is not online still set „Noch nicht registriert /
  Bereits registriert“ as before.

### Fixed
- **A billing run whose mails all failed can be sent again.** The send button showed „Wird versendet …“ for good; it now
  shows „Erneut senden“ with the hint that the mail server confirmed no mail and that single mails can have arrived anyway. A
  send that ends this way says so in a toast. **Rollout:** billing with the matching change first, an older
  billing refuses the send with an error message.
- **A refused member delete says why** (backend 261005-ca10). Backend refuses the delete of a member with a metering
  point that took part (409, code 1109); the toast now names the reason. Without that backend the delete goes through as
  before.
- **A mail the mail server did not confirm in time is no longer shown as failed** (261030-mm7, with backend#132).
  A notification entry with code `W_MAIL_UNCONFIRMED` now reads „Mailversand nicht bestätigt: <Zählpunkt> —
  Zeitüberschreitung – die Mail wurde vermutlich trotzdem verschickt. Vor einem erneuten Versand bitte beim Empfänger
  nachfragen.“ instead of „Mailversand fehlgeschlagen: …“. Other mail errors and the template notices are shown as
  before.
- **„Zulassen“: an unticked metering point stays unticked** (261030-mm3). The dialog now keeps the list of metering
  points it opened with; before, a re-render of the member details while the dialog was open ticked an unticked
  metering point again, and it was registered with the member.
- **Registration: another metering point no longer shows the input of the one before.** With the metering point form
  open, selecting another metering point card (or „Zählpunkt hinzufügen“) kept the old values in the form, and
  „Hinzufügen“ then wrote them to the old metering point. The form now starts anew for every opened metering point.
- **A refused send of the billing mails is shown** (web 261030-mm1). When billing refuses the send (the run is busy,
  409, or it was sent from elsewhere meanwhile) the pane now says „Der Mailversand ist fehlgeschlagen.“ with billing's reason;
  before, the result was ignored and nothing (or only a generic text) appeared.
- **Dashboard: the load curve card waits for the load curve, the first chart request waits for the community**
  (pre-existing errors found in platform#228 step 2). The load curve card was shown as soon as the day curve data was
  there. The chart data was requested before the community was loaded (to `/eeg/v2/undefined/…`) and not again once
  it was.
- **Dashboard: a failed chart load shows an error instead of an endless spinner** (platform#228 step 2). When the
  load and day curve data could not be loaded, or the answer held no data, both chart cards kept spinning. A failed
  load now shows „Die Diagrammdaten konnten nicht geladen werden.“ with „Erneut versuchen“, which loads them again; an
  answer without data shows „Für diesen Zeitraum liegen keine Diagrammdaten vor.“ A late answer for a period that is no
  longer selected is ignored.
- **Dashboard: inactive metering points are counted** (platform#228 step 2). „Übersicht EEG“ showed a fixed
  „0 inaktive“ next to the metering points. It now counts the metering points that have left (left or revoked) and are
  neither active nor being registered at any member, over all members and marked „(Stand heute)“ like the member
  counts; a metering point that moved to another member is not counted. The „aktive“ count of the period is unchanged.
- **Member list: closing the search clears it** (platform#228 step 2). After closing the search bar the list kept
  filtering by the last search text, so members were missing without a visible reason. Reopening starts empty; text
  typed just before closing is not applied afterwards.
- **Member details: an empty company name shows „Firmenname fehlt!“** (pre-existing error found in platform#228 step 2).
  It showed the raw text key „company-name_missing“.
- **Member and metering point forms: invalid input shows a message** (platform#228 step 2). A participation or
  allocation factor outside 0–100 was rejected with an empty message; it now reads „Teilnahmefaktor muss größer als 0
  und höchstens 100 sein!“ or „Verteilungsfaktor muss größer als 0 und höchstens 100 sein!“. An empty street in the member details showed no red message, because the
  message was read from the resident address while the rule sits on the billing address; it now shows „Straße fehlt!“.
- **Text fields: the caret no longer jumps to the end while typing.** Renaming a tariff moved the caret to the end of
  the field after the first typed character, so the rest landed at the end („Beitritt2 weiterer ZP026“). The input
  wrote the form's value back into the field on every render; it now does so only when the value differs from what the
  field shows (after a reset or when another record is selected). All text fields of the app use this input; the
  tariff dialog showed it at once because it validates on every keystroke.
- **Joining fee: the count of members who get the fee is asked a second time when the first call fails.** In prod one
  save showed „konnte nicht ermittelt werden (Abrechnung nicht erreichbar)“ while billing answered every request with
  200, so the call failed in the browser (cause unknown: network or token lookup). The tariff dialog, the member's
  joining fee status and the master data export all use this call. The dialog and the export hint no longer claim that
  billing is unreachable: the count, or the joining fee state, could not be determined *right now*.
- **Menu reachable below 992 px** (261024-ca9). Below 992 px window width (tablet in portrait, half-width laptop
  window) the side menu is hidden, and only the register page had a button to open it. Every page now has one: in the
  existing toolbar on the member and tariff lists and on „Nachrichten“; the other pages (Dashboard, Meine EEG,
  E-Mail-Texte, Prozesse, Profile, the not-found page and the EEG load/error page) get a small header with the menu
  button that shows only below 992 px. From 992 px on nothing changes.
- **Tariff amounts: 0 is shown, thousands separators are read** (261005-ca5). The amount fields of the tariff form
  (price per kWh, metering point fee and its VAT, member fee, joining fee and its VAT, time-window prices) showed a
  stored 0 as an empty field, as if nothing were set; they now show „0“. Their value is now read like the other amount
  fields: „1.234,56“ is 1234.56 (before 1.234), „1234.56“ stays 1234.56. Stored values do not change.

### Security
- **`i18next-http-backend` removed** (Dependabot alerts GHSA-3cmx-xjww-583x, GHSA-9jhj-wvmw-cfx5, GHSA-xvq9-wjp8-hwqf,
  GHSA-q89c-q3h5-w34g; supersedes Dependabot #248, which would have bumped it 2 → 4). The package was never imported:
  the translations are bundled at build time by `vite-plugin-i18next-loader`. Its now-unused transitive dependencies
  (`cross-fetch`, `node-fetch` 2 and their helpers) leave the lockfile too. No change in behaviour.
- **SheetJS (`xlsx`) 0.18.5 → 0.20.3 from the SheetJS CDN** (Dependabot alerts GHSA-4r6h-8v6p-xvw6, fixed in 0.19.3,
  and GHSA-5pgg-2g8v-p4x9, fixed in 0.20.2). SheetJS no longer publishes to npm (latest there is 0.18.5), so the
  package now comes from `https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz`, pinned in `pnpm-lock.yaml` by URL and
  sha512 integrity. Dependabot does not track this source: updates are made by hand (see README → Dependencies).
  The new workflow `sheetjs-check.yml` fails a pull request whose lockfile lost the hand-added integrity, and fails
  its weekly run when SheetJS has a newer release. OSV-Scanner keeps reporting xlsx 0.20.3 with both GHSA IDs (the
  advisories have no fixed version because the fix is not on npm); Trivy does not.
  Reading the billing export for the SEPA files gives the same values as before (new test with dates and amounts).
- `vite` 6.4.4 → 6.4.5 (build tool, Dependabot).

## [1.18.0] – 2026-10-28

### Added
- **Contract upload by drag & drop.** While the upload dialog for a member's documents is open, dropped files join the
  list as if chosen one by one, several at once, also when they land beside the dialog (the browser no longer opens
  them). Only PDF, JPEG and PNG are taken, the types the filestore accepts; other files are named in a hint. A file
  dropped twice is listed once.
  Files can also be dropped right on the „Verträge“ area of a member: the upload dialog opens with them in its list,
  to be confirmed with „Hochladen“. A file dropped beside the area no longer makes the browser open it (and leave the
  app); this holds once a member's contracts have been shown, also on other pages, as the app keeps them mounted.

## [1.17.0] – 2026-10-28

### Added
- **Tariff list grouped, collapsible, sorted and searchable, with compact cards** (pilot group). The tariffs page groups the tariffs under
  „Mitgliedstarife“, „Erzeugertarife“ and „Verbrauchertarife“ (the kinds of the tariff form) and sorts them by name,
  numbers in natural order („Beitritt 2 ZP“ before „Beitritt 10 ZP“); before, they came in the backend's order. A tariff
  of another kind shows under „Sonstige Tarife“. Every tariff selection (metering point, member) uses the same order.
  A click on a heading collapses or expands its group (all open when the page opens; the heading shows the number of
  tariffs). Search as in the member list: the magnifier next to the plus button opens a search bar that filters by
  tariff name (ignoring case and accents) and opens the groups with hits; the selected tariff always stays visible. The cards
  on the tariffs page are smaller, in the size of the member list.
- **Optional Dynatrace Real User Monitoring (`DYNATRACE_RUM_URL`).** When the container sets the variable to the URL of
  the Dynatrace JavaScript tag, Caddy renders the tag into `index.html` at request time, loaded `async` so it never
  blocks the page. Without the variable no tag is emitted: self-hosted installations send no session data. **Operations:**
  set `DYNATRACE_RUM_URL` in the deployments that should report (README, Configuration).
- **Upload by drag & drop** (pilot group). While the upload dialog of the member list (cloud icon) is open, a dropped
  file is taken like one chosen with the star, also when it lands beside the dialog (the browser no longer opens it).
  One file per import, as before: several dropped files are refused with a hint and clear an earlier choice.
- **Tooltip on the € switch in the member list** (pilot group). It names what a click does: „Abrechnungsmodus
  aktivieren“ switches to the billing view, „Abrechnungsmodus beenden“ leaves it. While the switch is off-limits it shows the reason (no period
  chosen, energy data loading or not loadable, no billable member in the period).

### Changed
- **Mail editor: a new image starts small (200 px)** (users' request). Before, it kept its own size until a size was
  chosen. Applies to „Bild einfügen“, paste and drop; the size buttons change it as before.

### Fixed
- **Upload: the sheet name typed in the upload dialog is used** (eegfaktura-dev tracking 261028-mm2). The field never passed
  its value on, so every import read the default sheet („EEG Stammdaten“ / „Energiedaten“); a workbook with another
  sheet name had to be renamed in Excel first. The name now goes to the selected import type; an emptied field falls
  back to the default, surrounding spaces are removed.

### Security
- **CI: the release workflow pins its actions by commit SHA** (eegfaktura-dev tracking W-261028-mm6). `rolling-release.yml`
  builds and pushes the shipped image, but used floating tags (`@v4`, `@v3`, …); a moved tag ran in the job that holds
  the push credentials. Now every action is pinned to a commit, the same SHAs `pr-checks.yml` and `security-scan.yml` already
  use where the action is the same, otherwise the commit the floating tag pointed to on 2026-10-28.

## [1.16.0] – 2026-10-28

### Changed
- **Billing always covers the whole community, without a selection (platform#194).** The check boxes in the member
  list („alle auswählen“ in the period header, one per member) are gone. The billing mode can be switched on as soon
  as the energy report of the selected period is loaded and holds an entry of at least one billable member (also with 0 kWh);
  „Vorschau“ and „Abrechnung durchführen“ send all active members with a tariff (on the member or on a registered metering
  point, the rule of the former „alle auswählen“), built when the run starts. Before, the selection stayed when the
  period changed, so members new in that period were left out without a note. Members without a tariff are named by
  „Daten prüfen“ (unchanged). **Visible change** for the EEG admins (release note).

### Fixed
- **No billing run without energy (platform#189, web part).** A run is only started with entries of at least one
  billable member from the loaded report of the selected period; while the report loads, after it failed or without
  any such entry, „Vorschau“ / „Abrechnung durchführen“ say why („Abrechnung nicht möglich“) instead of sending an
  empty list (which billing finished as a run without documents). Switching the billing mode off no longer greys
  out the switch. A period without any energy gives no run, also for members marked „Beitrittsgebühr
  nachverrechnen“: the fee stays requested for the first run with energy (decided 28.10.2026).

### Security
- Runtime image `caddy:2.8.4` → `caddy:2.11.7` (release 2026-10-03, Docker image tag 2026-10-05). 2.8.4 sat on
  Alpine 3.20 (end of support) and Go 1.22; the prod image scan of 2026-10-28 counted 7 CRITICAL / 89 HIGH,
  the new image 0 CRITICAL / 10 HIGH (Trivy 0.75.0). Caddyfile unchanged; responses (`/`, SPA routes, assets,
  `/config/keycloak-config.json`) are identical apart from the ETag format. New in Caddy 2.11.6: request headers
  are limited to 16 KiB (larger → `431`).

## [1.15.0] – 2026-10-28

### Added
- **Member export with the joining fee (platform#217).** „Stammdaten exportieren“ first reads billing's
  `joiningFeeState` and sends it as JSON body of **`POST /eeg/export/masterdata`** (before `GET` without body); the
  backend fills the new columns „Beitrittsgebühr (€)“ and „Beitrittsgebühr Status“ of sheet „Mitglieder“ from it
  (the list is passed on unchanged, incl. `requested` and `paidExternally`). If billing cannot be reached, the export
  runs without body and a toast says „Die Abrechnung ist nicht erreichbar: Der Export enthält alle Mitglieder, die
  Spalte „Beitrittsgebühr Status“ bleibt aber leer.“ **Contract:** needs
  eegfaktura-backend with `POST /eeg/export/masterdata` (an older backend answers the POST with an error, the export
  then fails) — deploy the backend first.
- **Joining fee in the membership fee tariff (platform#217).** The tariff dialog of type „Mitgliedsbeitrag“ has a new
  section „Einmalige Beitrittsgebühr“: the amount in € (net, with cents, e.g. 49,90) and its own VAT setting
  (yes/no, rate), independent of the running membership fee; empty or 0 means no fee. The tariff card shows the fee
  (and its VAT rate) when set. Saving a fee above 0 asks first when (a) the fee's VAT rate is above 0 % and no tariff
  of the community uses it („Dieser USt-Satz kommt in der EEG sonst nicht vor. …“; checked in the browser against the
  loaded tariffs) or (b) active members (an active metering point, the rule of the member list's „Aktive“) with this
  tariff were never billed with energy in eegfaktura („N aktive Mitglieder mit diesem Tarif wurden in eegfaktura noch
  nie mit Energie abgerechnet und bekommen die Beitrittsgebühr mit ihrer nächsten Abrechnung.“); if billing cannot
  be reached, the question says the number could not be determined. Saving stays possible in every case.
  **Contract:** sends and reads the new tariff JSON fields `joiningFee`, `joiningFeeUseVat`,
  `joiningFeeVatInPercent` (eegfaktura-backend `POST/GET /eeg/tariff`) and calls the new billing endpoint
  `GET /api/billingDocuments/tenant/{tenantId}/joiningFeeState` (header `tenant`). Needs eegfaktura-backend and
  eegfaktura-billing with the joining fee first; deploy them before this version.
- **Joining fee in the member details (platform#217, extension of 2026-10-27).** For EEG admins, below the member's
  tariff, when some tariff of the community has a joining fee:
  - a status line „Beitrittsgebühr: …“ with one of „verrechnet mit RG… vom TT.MM.JJJJ“, „außerhalb bezahlt am
    TT.MM.JJJJ“ (+ note), „zur Verrechnung im nächsten Abrechnungslauf vorgemerkt“, „offen – wird mit der ersten
    Energieabrechnung verrechnet“, „nicht verrechnet – Mitglied wurde schon abgerechnet“, „kein Tarif mit
    Beitrittsgebühr“;
  - „Beitrittsgebühr nachverrechnen“ (confirm dialog with amount and VAT from the tariff; only when no fee was charged,
    no payment is recorded and the member's tariff has a fee) and „Vormerkung zurücknehmen“;
  - „Außerhalb bezahlt erfassen“ (date required, note optional, no amount), „Zahlung korrigieren“, „Zahlung entfernen“;
    request and payment exclude each other, nothing can be changed once the fee is charged (billing's 409 shows „Die
    Beitrittsgebühr wurde inzwischen verrechnet – die Änderung ist nicht mehr möglich.“ and reloads the state);
  - the hint at the tariff assignment for a member billed with energy already and never charged a fee: „Dieses
    Mitglied wurde schon abgerechnet – die Beitrittsgebühr wird ihm nicht mehr automatisch verrechnet. Mit
    „Beitrittsgebühr nachverrechnen“ lässt sie sich im nächsten Abrechnungslauf verrechnen.“ (not when requested or
    paid outside). Assigning stays possible.

  The tariff dialog's count of members that get the fee with their next billing leaves out members with a recorded
  payment. Without an answer from billing nothing is shown. **Contract:** reads the new `joiningFeeState` fields
  `requested` and `paidExternally` (missing = none, older billing) and calls the new billing endpoints
  `PUT` / `DELETE /api/billingDocuments/tenant/{tenantId}/participants/{participantId}/joiningFee` (body
  `{"kind":"CHARGE_REQUESTED"}` or `{"kind":"PAID_EXTERNALLY","paidOn":"YYYY-MM-DD","note":…}`). Needs
  eegfaktura-billing with these endpoints first.
- **Joining fee in the billing amounts (platform#217).** The member's billing details (preview and final runs) show
  an own line „Beitrittsgebühr:“ from the new field `ParticipantAmount.joiningFee` (gross) of billing's
  `POST /api/billing` / `GET /api/billingRuns/{id}/participantAmounts`, and the member's sum, the member list amount
  and the run's sum include it. Without the fee the amounts are unchanged; an older billing without the field counts
  as 0 (before, such a billing would show a joining fee as „Mitgliedsbeitrag“).

### Changed
- **Member list: one choice „Anzeige“ instead of the two tabs.** The tab „Periode“ and the filter tab (Alle / Aktive /
  Inaktive behind the filter icon) are one entry „Anzeige: …“; a click opens the choice Standard, Alle, Aktive,
  Inaktive. „Standard“ is the former „Periode“ (members with metering points active in the selected period plus
  metering points with an open problem, the view for billing) and stays the default; the others are unchanged
  (status as of today, independent of the period). A tooltip (desktop) explains the chosen view; the entry can be opened with the keyboard. Switching
  back to „Standard“ now takes the choice (open, pick, Übernehmen) instead of one tab click. The four buttons below
  the list got tooltips: „Nur Mitglieder (Zählpunkte einklappen)“, „Nur Zählpunkte“, „Nur Erzeuger“, „Nur Verbraucher“.

### Fixed
- **CI: the Snyk Code scan fails visibly when it cannot run.** An invalid `SNYK_TOKEN` ended the weekly and
  push scan green without any result (`continue-on-error`); now only „issues found“ keeps the run green (the
  issues go to Code Scanning), an authentication or tool error fails it. The Snyk CLI is pinned to 1.1308.1
  instead of the latest version.

## [1.14.0] – 2026-10-27

### Changed
- **Process metering point selections show the direction.** „Teilnahmefaktor ändern“, „Zählpunkt anmelden“,
  „Zählpunkt abmelden“ and „Zählpunktdaten nachfordern“ now label each metering point with „Verbraucher“ or
  „Erzeuger“ (the terms of the meter form), then the equipment name when set, then the number. „Zählpunktdaten
  nachfordern“ uses the shared label helper instead of its own copy (eegfaktura-platform#222).
- **Dashboard „Tarife“ shows the membership fees.** Below the metering point tariffs (counted as before) each
  membership-fee tariff is listed with the number of active members that have it (active as in the member count
  above and the member list filter „Aktive“: at least one active metering point, all members as of today), plus a
  line „ohne Mitgliedsbeitrag“ when active members have none (eegfaktura-platform#223).
- **Process history: time for „Versenden von Energiedaten“, German date format.** „Abgewickelt am:“ of „Versenden von
  Energiedaten“ now shows the time below the date like the other tables. All dates of the process history (incl. the date range in the header of „Prozess History“ and the process header, „Abgewickelt
  am:“, „Energiedaten von/bis“, consent end, requested period) are shown as DD.MM.YYYY instead of e.g. „Tue Oct 27
  2026“, times as HH:mm:ss instead of „09:15:00 GMT+0100 (…)“ (eegfaktura-platform#224).
### Removed
- Unused `src/components/processDetails/ProcessHistory.component.tsx` (an older copy of the process history; the
  app imports `processDetails/ProcessHistory/ProcessHistory.component`).

### Fixed
- **Emptied number fields keep the old value (261027-mm1).** Clearing a number field (e.g. a price or fee in the
  tariff dialog) left the previous value in the form, so it was saved again. An emptied field now counts as 0, as
  typing 0 does.
- **Tariff dialog: VAT range messages were swapped (261027-mm2).** Above 100 % it said „0% nicht erlaubt!“, below 0
  „Nur 100% erlaubt!“. Now „Höchstens 100 % erlaubt!“ and „Negative Werte sind nicht erlaubt!“.
- **Member list sort popover: long texts are no longer cut off.** Options such as „Mitglieder mit nötiger Aktion
  oben“ or „Mitglied seit (neueste zuerst)“ ended in „…“ in the narrow popover; they now wrap onto a second line
  (also on mobile).

## [1.13.0] – 2026-10-26

### Added
- **„E-Mail-Texte“: font size, image size, pasting images, fixed footer.** A toolbar group „Schriftgröße“ sets
  Klein / Normal / Groß on the paragraph(s), heading(s) or list item(s) at the cursor (stored as
  `style="font-size: 13px"` / no style / `font-size: 20px`, combinable with the alignment); the client-side copy of
  the HTML policy keeps exactly these two values and drops other sizes, as the services do with
  `mail-html-policy.json` version 2. A selected image gets „Bildgröße“ Klein / Mittel / Groß (`width` 200 / 400 /
  600); a newly inserted image keeps its size as before. Pasting or dropping a PNG/JPEG file into the text uploads
  it like „Bild einfügen“ (same limits, 1200 px downscaling, draft until saved) and inserts it at the cursor or
  drop position; only with „Eigenen Text verwenden“ on. Copied text that comes with a picture of itself (e.g. from
  Word) is still pasted as text, other pasted content is unchanged (`data:` images are still dropped). Below the
  text a grey line „Wird immer angehängt: …“ shows the new optional field `fixedFooter` of the mail-template
  definition (the footer the services append to every mail); nothing is shown when a service does not send it.
  Needs eegfaktura-backend and eegfaktura-billing with policy version 2 to save font sizes (an older service drops
  them); deploy them before or together with this version.
- **„E-Mail-Texte“: link rules, no PDF where none is allowed, images without metadata.** When the mail-template
  definition's `limits` carry the new optional numbers `maxLinks` and `maxLinkDomains`, the editor shows „Links:
  höchstens 3, zu höchstens 2 Domains; keine Kurz-Links, keine IP-Adressen“ next to the image limits, and the link
  dialog refuses a new link once the text holds `maxLinks` links („Höchstens 3 Links pro Mail.“). The services check
  the rules on save, preview and test mail; their 400 messages appear in the „Nicht gespeichert:“ list as before.
  The „PDF-Anhang“ section is hidden for every mail whose `maxAttachments` is 0 (member mails now too), and a PDF
  stored before is no longer sent with the save (it would be refused). Every JPEG is drawn anew in the browser
  before the upload (quality 0.8, at most 1200 px wide), so EXIF/GPS data of photos no longer leaves the browser;
  a PNG is only redrawn when wider than 1200 px (an optimised logo would grow), the services re-encode every image.
  An image the browser can not draw gets a clear message, and an image pasted while an upload or save still runs
  gets „Bitte warten …“ instead of vanishing. The client copy of the HTML policy now keeps the last
  `font-size`/`text-align` declaration of a style, as the browser does. Needs eegfaktura-backend and
  eegfaktura-billing with the link rules for the numbers; without them nothing is shown.

### Changed
- **Member list sorting: fixed sorts only, default „Mitgliedsnummer“** (platform#214, feedback on 1.9.0). „Standard“
  (the unordered backend order) is gone; without a stored choice, or with the stored „Standard“, the list is sorted by
  member number (numbers compared as numbers, also in „A006“). A stored other choice is kept. New sorts: „Aktiviert
  seit“ (earliest „Aktiv seit“ of the member's metering points, newest first, members without one last),
  „Einzugsart“ (CORE, B2B, Kein SEPA, none; then by last name) and „Ort“ (city of the residence address, German
  collation, empty last; then by last name). The sort choice is a small popover instead of an alert, because it now
  also has the checkbox „Mitglieder mit nötiger Aktion oben“ (default on, kept per browser like the sort); off, the
  sort runs over all members without the action groups. Its buttons read „Abbrechen“ / „Übernehmen“.
- **Metering points of a member: consumers before producers** (platform#214), the order within each direction
  unchanged; in all views.
- **Member list filters „Alle“, „Aktive“, „Inaktive“** (platform#214) replace „Aktive“, „Ausstehende“, „Inaktive“ and
  „Abgewiesene“. „Alle“ shows every metering point, „Aktive“ the active ones (status ACTIVE, the rule of the
  dashboard count), „Inaktive“ every other one (registration in progress, rejected, invalid, revoked, left) and also an active one
  whose process needs action (e.g. a revocation running or rejected) — such a point is under both. A member
  is listed with exactly the matching metering points and not at all without one, so „Ausstehende“ no longer lists
  members without such a metering point; members waiting for admission (status NEW / PENDING) are listed under
  „Alle“ and „Inaktive“ also without one. The filtered views are sorted with the chosen sort (on all metering points
  of a member); the Erzeuger / Verbraucher toggles still apply. The default filter is „Inaktive“ (it replaces
  „Ausstehende“ as the view of what needs a look). The filter alert buttons read „Abbrechen“ / „Übernehmen“ instead
  of „Cancel“ / „Select“. No backend change.

### Fixed
- Member list: sorting no longer crashes for a member without metering points (the backend can send `meters: null`;
  pre-existing, found in the review of platform#214).

## [1.12.0] – 2026-10-26

### Changed
- **„E-Mail-Texte“: switch „Eigenen Text verwenden“ instead of „Auf Standard zurücksetzen“.** Off (standard): a
  coloured status box says „Verschickt wird der Standardtext von eegfaktura.“; subject, text, toolbar and
  placeholder pickers show the standard text and are locked, the image/PDF section is hidden; preview and test mails
  still work (with the standard text). On: the editor starts from a copy of the standard text, the box adds „Noch
  nicht gespeichert – verschickt wird weiterhin der Standardtext.“ until it is saved; a saved own version shows a green
  box „Verschickt wird eure eigene Fassung (gespeichert am … von …).“ Switching off asks first: with a saved version it
  deletes it (with its images and PDF, as the former reset), with unsaved edits only it discards them and deletes the
  drafts uploaded since. The list shows a label „Standard“ or „Eigener Text“ per mail instead of the grey status text.
  The notice for hand-made templates on the volume (`legacyTemplateActive`) is gone: backend no longer uses them (see
  the backend change); the field is ignored if a service still sends it. Preview and test mail no longer send
  `useDefault` (the locked standard text is the draft). Needs eegfaktura-backend 1.9.0 (or later): deploy the backend
  first or together with this version, because an older backend still sends a hand-made volume template while this
  page says „Standardtext“.

## [1.11.0] – 2026-10-26

### Fixed
- **Dashboard "Übersicht Stromproduktion": "Verteilt" showed the total consumption** (pre-existing). The number next to
  "Verteilt" now is the energy distributed in the community (also for the previous period); the bar still shows
  distributed / consumption. Before, "Verteilt" could read larger than "Produziert" (pilot 25.10.2026: 8480 kWh
  next to 2801 kWh).
- **"Energiemengen": metering points without a valid tariff are named** (pilot 25.10.2026). "Eingekauft" and
  "Verkauft" count only metering points with a tariff of the community; a note now says how many metering points
  with energy in the period have none (or an archived one) and how much energy that is (e.g. "1 Zählpunkt ohne
  gültigen Tarif ist hier nicht enthalten (224.386 kWh)") — a consumer without tariff gets energy from the community
  that is not billed. Shown once the tariffs are loaded; metering points without energy are not counted.
- Member registration (ca18, 1.10.0): after leaving the form with unsaved input through the menu, every later
  page change asked again ("Die Eingaben sind noch nicht gespeichert"), because the hidden page stays mounted. The
  question now only comes while the form is shown.

### Added
- **„E-Mail-Texte“: EEG admins edit the member mails themselves** (konzept-mail-texte-editierbar.md). New page
  `/page/mailtemplates`, reached from the card „E-Mail-Texte“ on the EEG page, left column below „Netzbetreiber“ (admins only). One list of the four mails —
  `consent-request`, `zp-active`, `zp-inactive` from backend (`/eeg/mailtemplates`) and `billing-document` from
  billing (`/api/mailtemplates`) — with status „Standard“ / „Angepasst“ and a hint when the default text changed.
  Editor (TipTap 3.32.0) for subject and text: bold, italic, underline, H1–H3, lists, https/mailto links,
  alignment, images; placeholders from the mail's catalogue as non-editable chips (`<span|div data-ph>`; blocks
  only at the top level), in the subject as plain text `{key}` (inline keys only, within 200 characters).
  Images are reduced to at most 1200 px width in the browser before the upload and stored as `mailfile:{id}`
  (UUID, or the built-in `mailfile:eegfaktura-logo` of the default texts). Uploads are drafts until saved: the
  images and the PDF (sent as `attachmentFileId`) are listed as draft/saved with remove. Hint when a hand-made
  template still applies (`legacyTemplateActive`). Preview in a sandboxed iframe, test mail to the own login or
  to the community address, preview and test mail with the chosen PDF (`attachmentFileId`; for the unchanged default of a mail without
  stored version with `useDefault`, so they show a hand-made template that still applies), save with version check (409 → „wurde inzwischen geändert“, reload; 400 messages
  shown), reset to the default. With unsaved edits, the back button, the menu links, browser back, a reload and
  closing the tab ask first (switching the community in the menu does not ask yet). While a save runs, subject, text,
  toolbar, placeholder pickers, the file chips and the "Standard übernehmen" / reload buttons are locked, so nothing
  done meanwhile is replaced by the saved version. A community switch clears the list's load errors of the previous
  community, and a save of its editor that ends after the switch does not reload the old list into the new one. The page and the editor load as a separate chunk (~138 kB gzip), the main
  bundle grows by ~2 kB gzip. Needs backend and billing with the mail template API.
- Messages: the backend's notices about customised mails (`Mail` with message code `I_MAIL_TEMPLATE_DEFAULT` — new
  default available — or `E_MAIL_TEMPLATE` — default sent instead) show their own text under „E-Mail-Texte:“
  instead of „Mailversand fehlgeschlagen“; failed mails in the same notification are still listed.

## [1.10.1] – 2026-10-25

### Fixed
- **Dashboard crashed in 1.10.0** ("Etwas ist schiefgelaufen", `Cannot read properties of undefined (reading
  'split')`): the hourly report of the "Tagesverlauf" card has no bar names (energystore IntraDay), and the new
  Bilanzdifferenz read `name.split`. A missing name now counts as one day.

## [1.10.0] – 2026-10-25

### Added
- **Member list filter "Aktive"** (wish from pilot). The filter next to "Periode" also offers "Aktive": members with
  at least one active metering point, showing only their active metering points (status, not the period), like
  "Inaktive" for inactive ones.
- **Dashboard: period in the upper cards** (user feedback). "Übersicht EEG" and "Übersicht Stromproduktion und
  Verteilung" show "Zeitraum: …" of the selected period, like the load curve and day curve cards; the footnote names
  the previous period ("*) vorherige Periode: Okt-Dez 2025"). The member counts are marked "(Stand heute)": they
  count all members by their current state, not by the period. Metering points and tariffs count the members of
  the period, each metering point with its current tariff (unchanged). A late answer for the previous period of an
  earlier selection no longer overwrites the values of the current one.
- **Dashboard load curve: "Bilanzdifferenz"** (platform#220). Production − self-coverage (Eigendeckung) − surplus
  (Überschuss); with complete energy data it is 0 (checked on pilot data, also for one EEG with multiple
  participation; a check on production data is open, platform#220). A difference shows that energy data of single
  metering points is missing (negative: probably producers, positive: probably consumers; explained behind a help
  icon, also on touch). Shown as a number only, no extra curve (decision 25.10.2026): in the sums line of the day
  view (also of the "Tagesverlauf" card, which shares it) and under "Zeitraum" in the period views (month, quarter,
  …). Per bar (a day in the month view, a week or month in longer views): its axis label turns red and bold and a
  "!" appears above the bar when the bar does not balance; the tooltip shows the value. The period sum reads
  "ausgeglichen" only when no bar is marked (gaps of opposite sign can cancel out in the sum). Rounding reads "Bilanz
  ausgeglichen": below 0.01 kWh per day of the period. For the newest days a difference is normal until all data
  has arrived. energystore already sent the surplus; no backend change.

### Changed
- **Metering point chart: the day view opens on the last day with data** (wish Harald). "D" opened on yesterday,
  which usually has no data yet; it now opens on the metering point's last day with energy data (end of its data
  range), at most yesterday, also in an earlier selected year. Without a known data end it stays yesterday. Gaps
  inside the range are not looked for.
- **Dashboard: community data range without energy meta begins on today's date** (pre-existing error): it used the
  weekday (e.g. "0.10.2026" on a Sunday) instead of the day of the month.
- **Dashboard period popover: day picker without arrows** (user feedback on pilot). The row "Tag" only has the date
  chip to choose a day; stepping day by day stays with the arrows of the card in day mode.

### Security
- **vitest 4.1.11 → 4.1.12** (Dependabot #133, #134, `@vitest/mocker`, medium, test tooling only; published
  2026-10-15). Not part of the delivered app.

## [1.9.0] – 2026-10-25

### Added
- **Member list sorting can be chosen** (platform#214). A sort icon next to the filter ("Periode / Ausstehende")
  offers "Standard" (the order so far, the default), "Nachname", "Vorname", "Mitgliedsnummer" and "Mitglied seit"
  (newest or oldest first). Members needing an action (not active, or a metering point not active: open problem or
  registration in progress) stay on top as before; the chosen sort applies within the groups and also in the
  filtered views ("Ausstehende", "Inaktive", "Abgewiesene"). Names compare in German collation, member numbers as
  numbers, empty values last. The choice is kept per browser (localStorage), no backend change.
- **Day picker in the period popover like the meter chart** (platform#210, feedback from dev). The row "Tag" uses
  the day picker of the metering-point energy chart (MeterChartNavbar): a date chip ("23. Okt. 2026") opening a
  calendar, with arrows for the previous / next day; still limited to the energy data range and yesterday.
- **Dashboard day view per card** (platform#210, feedback from dev). "Tag" in a card's period popover switches only
  that card (Lastverlauf or Tagesverlauf) to the day view; the other card keeps its period. Each card in day mode has
  its own gear, arrows and day sums. The day Lastverlauf lines follow the day chart of a metering point (MeterChart:
  monotone, width 2, no dots, grid); Produktion is drawn on top, so it is no longer hidden under Eigendeckung when the
  community uses all of its production.
- **Dashboard day view in the period menu** (platform#210, user feedback). The day view is chosen in the period
  popover (gear) as a new row "Tag" with a date field, limited to the energy data range and yesterday; any other row
  returns to the period view with that period. The separate switch "Zeitraum | Tag" is gone; the day view keeps its
  arrows and day sums and has the same gear to go back.
- **Dashboard day view** (platform#210, konzept-dashboard-tagesansicht). The day view shows one day for the whole community: "Lastverlauf" with
  quarter-hour lines Produktion, Verbrauch, Eigendeckung and "Tagesverlauf" with hourly bars EEG, EVU, Produziert,
  plus the day sums (Produktion, Verbrauch, Eigendeckung, Überschuss), to check whether production matches
  Eigendeckung plus surplus. Arrows step one day, limited to the community's energy data and yesterday. Data from the existing energystore load-curve report for one day (no energystore change); the hourly
  bars are summed from the quarter hours (the intra-day report shifts hour 0 to 23, energystore known-errors #26).
  A metering point with an owner change counts once (sums per stored metering point, not per participation). DST
  days show 23 / 25 hours. "Zeitraum" is unchanged.
- **Smart re-request of energy data** (konzept-smart-nachfordern). **Needs the eegfaktura-backend change "smart
  re-request" (per-meter periods, one-hour lock, live entry) deployed first or together**; an older backend ignores
  the per-meter periods and requests the whole period for the metering points with gaps or L3 values.
  - "Zählpunktdaten nachfordern" has a new checkbox "Nur fehlende Daten oder L3-Werte anfordern (Smart)", on by
    default. It checks the energy data of the selected metering points first and requests only those with gaps or L3
    values (substitute values), each from its first to its last day missing or with L3 values; a day with L3 values
    counts like a missing day (decision 24.10.2026). A question names the numbers first ("Bei 214 von 2.380
    Zählpunkten gibt es fehlende Daten oder L3-Werte (zusammen 1.033 Tage). Diese 214 jetzt anfordern?"). Metering
    points whose data could not be checked are named there and requested over the whole period only on request;
    otherwise the message after sending names them as not requested. If nothing could be checked (energystore down
    or timed out), the question warns that every metering point would be requested for the whole period. Nothing
    missing and no L3 values: an info ("Für den Zeitraum gibt es keine fehlenden Daten oder L3-Werte, es wird nichts
    angefordert."), nothing is sent. Metering points not registered or not active in the period are left out with
    Smart. After an owner change or a new registration every entry of a metering point is checked; it counts as
    complete only if all entries are, and its gaps are requested as one period from the first to the last missing or
    L3 day over its entries. A period that reaches today is checked and requested up to yesterday (energy data of
    today cannot exist yet); the question says so.
  - Without Smart the request is as before; "Gesamte Gemeinschaft" now asks first with the number of metering
    points.
  - Metering points requested in the last hour are skipped by the backend; the dialog names how many and when
    they are all free again ("3 Zählpunkte wurden in der letzten Stunde schon angefordert, alle wieder frei ab
    14:40.").
  - Messages: a running request shows as one entry "Energiedaten-Anforderung läuft" (with "Antwort noch offen"),
    reloaded every minute while it is shown. Summary and live entry have the new groups "Bereits angefordert" (with
    "frei ab") and "Keine fehlenden Daten oder L3-Werte (nicht angefordert)". "Datenstand prüfen" also lists the
    accepted metering points still with L3 values ("Noch mit L3-Werten", with their days).

### Fixed
- **UX defects from the v2 catalogue, round 3** (eegfaktura-dev 261024-ca18–ca25, user decision: only the cheap and
  useful parts, the rest is left for the v2 web):
  - ca25: the invoice details and the add-meter pane no longer remount on every render (React.lazy moved out of render).
  - ca21: German texts instead of "Something went wrong", "Invoicing loading ...", "Enter text" and the validation
    fallback "error message"; typo "Zählpunkt inaktiv am/seit".
  - ca19: the messages page is titled "Nachrichten"; its menu entry shows for admins only (the call behind it is admin-only).
  - ca23: `<html lang="de">` (only this part).
  - ca20: amounts on screen in Austrian notation ("12,34 €"), dates as DD.MM.YYYY (meter inactive, notifications);
    display only, SEPA files and exports are unchanged.
  - ca18: the member registration asks before unsaved input is lost (leaving, reload, closing the tab); other forms
    unchanged.
- Metering-point detail pane showed the raw key `meter.status_text_WARN` for a meter in process state
  `WARN` (pre-existing). It now reads "Zählpunkt hat eine Warnung, bitte die Prozess History prüfen.";
  the backend defines `WARN` but no code path on its master sets it, so it only comes from older or
  manually changed data. The state `ARCHIVED` (set when a meter is archived) had no text either and now
  reads "Zählpunkt wurde archiviert.". Any other state without a text shows "Zählpunkt-Status <STATE>."
  instead of the raw key.
- Metering-point detail pane could show the previous meter's active/inactive state after
  switching between meters (stale render of the disabled `ion-toggle`, observed on
  Safari/WebKit; text and toggle even contradicted each other). The meter detail block now
  remounts per metering point via a React `key`, so every switch renders the selected
  meter's real state (#101).
- **Energy data request: "angenommen" does not mean the data is there yet.** The single answer
  ("Energiedatenanfrage … angenommen") and the summary of a request now say that the grid operator sends the data in
  own messages afterwards and that it can take a while, with many metering points several hours, until it shows
  in eegFaktura. The summary points to "Datenstand prüfen" for the current state.
- **Community switch** (261024-ca13): after switching the community, the members, metering points, selected member,
  checked members (billing selection), tariffs, energy and billing data of the previous community are cleared at
  once; until the new community is loaded the lists stay empty instead of showing the old community's entries.
  Answers to requests of the previous community that arrive after the switch are ignored, and a load of the previous
  community no longer ends the new community's loading state or sets its period.
- **GUI defects, second bundle (eegfaktura-dev tracking):**
  - **A failed save of the EEG settings showed the load text (261024-ca7):** "Fehler beim Laden der
    EEG-Basisdaten!" or a raw key such as `Bad Gateway_eeg_load`. It now shows "Die Änderung der EEG-Daten konnte
    nicht gespeichert werden." with the reason. An unknown load error shows "Die EEG-Daten konnten nicht geladen
    werden." with the reason instead of the raw key; the known load texts stay.
  - **A failed energy report load was silent (261024-ca6):** the dashboard and the member list just showed no
    energy. It now shows "Die Energiedaten konnten nicht geladen werden." with the reason (only for the latest
    request; an older one replaced by a newer one stays quiet). A community without any imported energy data yet
    (energystore answers "Record doesn't exist") still shows an empty report, without an error.
  - **Billing ZIP and Excel download without busy state, failures only in the console (261024-ca14, part of
    261024-ca6):** the buttons "ZIP", "DOWNLOAD" and "EXCEL" of a billing run now show "ZIP-Datei wird erstellt
    ..." / "Excel-Datei wird erstellt ..." while the file is built (no second click meanwhile) and on failure "Die
    ZIP-Datei konnte nicht erstellt werden." / "Die Excel-Datei konnte nicht erstellt werden." with the reason.
  - **Billing settings showed "Änderung gespeichert" together with the error (261024-ca15):** a failed save now
    shows only "Fehler beim Ändern der Abrechnungseinstellungen.". Deleting the logo asks first ("Soll das Bild
    für das Logo gelöscht werden?").
  - **"Tarif löschen" archived at once and ignored metering point tariffs (261024-ca16):** it now asks first
    ("Soll der Tarif „…“ gelöscht werden?"). A tariff that a metering point still uses is refused like one a
    member uses; the hint names the members and metering points (at most 10 each, then "und N weitere"). Rule (as
    in eegfaktura-backend#106): members of any status count; a metering point counts only with its current entry,
    any status. The old owner's entry after an owner change and archived entries do not count. The web has no flag
    for this: the current entry is the one with the latest start, archived ones have the process state ARCHIVED,
    and entries with the same start are left to the backend. Until eegfaktura-backend#106 the backend's
    own check did not stop the archive; with it the backend refuses a used tariff (400, code 4002) and the toast
    says "Der Tarif wird noch von Mitgliedern oder Zählpunkten verwendet und kann nicht gelöscht werden." (the
    former check for a code 900 never matched).
  - **Start: "Keine aktive EEG geladen" while the EEG loads, blank EEG page after a failed load (261024-ca11):**
    the member list and the EEG page now show a spinner while the EEG loads, and after a failed load the error
    with "Erneut versuchen" (loads the community again). An account without any community gets "Ihrem Konto ist
    keine Gemeinschaft zugeordnet. Bitte wenden Sie sich an den Support." instead of "Keine aktive EEG geladen".
  - **English crash page without a way back, empty page for an unknown URL (261024-ca12):** a render error
    shows "Etwas ist schiefgelaufen." with "Neu laden" and "Zur Startseite" instead of "Something went wrong".
    An unknown URL (e.g. an old bookmark) shows "Diese Seite gibt es nicht." with "Zur Startseite". Still one
    error boundary for the whole app (no boundary per page), nothing is reported to a server.
  - **Dashboard without error state (261024-ca26):** after a failed energy load it shows "Die Energiedaten
    konnten nicht geladen werden." with the reason and "Erneut versuchen" above the charts (the layout and its
    period selection stay), so empty charts no longer read as "no energy"; while the page code loads a spinner
    instead of "Dashboard loading ...". The page file is now spelled `Dashboard.page.tsx` (URL unchanged).
  - **A contract file vanished from the list although the server kept it (261005-ca3):** the delete counted
    every answer as success (no check of the HTTP status or of GraphQL errors). The file now leaves the list only
    after the filestore deleted it; otherwise "Die Datei … konnte nicht gelöscht werden." with the reason.
  - **"Passwort ändern" built the Keycloak URL by hand (261005-ca4):** without state or PKCE and with an
    unencoded `redirect_uri`, so the way back could fail and leave a spinner. It is now a regular sign-in
    request (state and PKCE, like the login) with the Keycloak action `UPDATE_PASSWORD`.
- **Error reasons showed "E_undefined_undefined"** (pre-existing). An error answer whose JSON `error` field is
  a plain text (energystore, e.g. `{"error": "Record doesn't exist"}`; Spring's error body in billing) was looked
  up as an error code. The toast now names that text, e.g. "(Internal Server Error)".
- **Dashboard "Energiemengen – Eingekauft/Verkauft" wrong after an owner change** (support 6611112, 6611148).
  A metering point with two participations in the period (old and new member) counted the value of one of them
  twice, e.g. 160 or 10 kWh instead of 5 + 80 = 85 kWh. Each participation now adds its own value once.
  Billing was not affected.
- **Dashboard "Übersicht EEG" counted a metering point twice after an owner change** (platform#211). A metering
  point with two participations in the period (old and new member) counted twice in "Zählpunkte – N aktive",
  "Abnehmer"/"Einspeiser" and under "Tarife". Each metering point now counts once; under "Tarife" it counts with the
  tariff of its current participation (the active one before one still being registered, then the newest in the
  period), so the tariff counts add up to the metering points that have a known tariff. Billing was not affected.
- **Error messages showed "body stream already read" instead of the real error** (pre-existing). When a server
  error had no JSON body (e.g. 502 from the ingress), the error handler read the body a second time and the
  browser's read error replaced the status text. The body is now read once; the toast names e.g. "Bad Gateway".
- **Messages: a card's data check moved to another card after a reload.** The list keyed its cards by position, so
  when a newer notification came first, the result of "Datenstand prüfen" showed on the wrong summary. Cards are
  now keyed by the notification id. More likely since the list reloads every minute while a request runs.
- **Messages: a failed load went unnoticed** (unhandled promise rejection). It now shows "Die Nachrichten konnten
  nicht geladen werden." with the reason, once until a load works again (the reload every minute during a running
  request does not repeat it). Switching the community empties the list first, so a failed load never shows the
  previous community's messages.
- **UX defects from Karl's analysis (23.10.2026), ids UX-1 … UX-8:**
  - **Participation factor 0 % was sent as 100 % (UX-4):** "Teilnahmefaktor ändern" sent `partFact || 100`, so
    an entered 0 reached the grid operator as 100 %. The field now accepts 1–100 only (like the meter form) and
    sends the entered value.
  - **"1.234,56" was saved as 1.234 (UX-8):** text fields with number input (`Input`, `isNumber`) replaced
    only the first comma. With a comma present, dots now count as thousand separators; dot-only input keeps its
    meaning ("1.5" stays 1.5). The tariff price fields (`NumberInput`) were not affected: they accept no dot.
  - **Expired session (UX-5):** a 401 counted as success. It now fails the call with "Deine Sitzung ist
    abgelaufen. Bitte melde Dich neu an." and starts the login (at most once per minute). A 401 with a valid
    session (the backend also uses 401 for a missing access group) shows "Dafür fehlt Dir die Berechtigung."
    instead and does not redirect.
  - **EDA process forms (UX-2):** Change participation factor, register metering point, revoke and request energy
    data now confirm "Die Anforderung wurde an den Netzbetreiber gesendet.". On failure the input stays and an
    error stays until it is closed. Before, the form was cleared either way and, except for the energy request,
    showed nothing. While a request runs, its button is disabled (no duplicate request to the grid operator).
    "Teilnahmefaktor ändern" parsed the backend's empty 204 answer as JSON; that no longer counts as a failure.
  - **Confirmations (UX-3):** revoking a data consent ("Anfordern" in the revoke form), deleting a new member
    ("Nein, Löschen") and deleting a metering point now ask first. A failed delete shows an error.
  - **New member and new metering point (UX-1):** a failed save no longer loses the form. The page or pane
    closes only after the save worked; on failure an error names the reason. "Registrieren" is disabled while
    saving, so a double click no longer creates the member twice.
  - **Silent failures (UX-6):** failed loads of members and tariffs and failed saves of member, metering
    point, participation factor, moving a metering point and a new metering point now show an error. A
    failed partial member update showed the raw key "Rejected_participant_update"; it now shows readable
    text.
  - **Auto-saved fields (UX-7):** an invalid value no longer resets the whole form, a store update no longer
    overwrites unsaved input in other fields, and a metering point field counts as saved only after the save
    worked. Saving the participation factor no longer clears the other fields of the form. Unsaved input stays
    with its member or meter and does not move to the next selection.
  - Not in this change: navigation below 992 px and the member screen on phones (UX-9, deferred).
- **New member: „Mandatsdatum fehlt!“ stayed after picking a date** (support 23.10.2026). Switching the debit type
  to CORE/B2B checks the still empty mandate date; the form validates on blur, but the date picker's input never
  passes the blur on, so picking a date did not re-check the field and the red message stayed — the member could
  not be saved. Picking a date now re-validates the field. Workaround until release: after picking the date, switch
  to „Kein SEPA“ and back to CORE/B2B.
- **Wording: „Teilnahmefaktor“ instead of „Teilnehmerfaktor“** (pilot feedback 22.10.2026). The title and the
  field label of „Teilnahmefaktor ändern“ and the warning for a missing factor said „Teilnehmerfaktor“, the info
  text and the other places already „Teilnahmefaktor“.

### Security
- **vitest 3.2.6 → 4.1.11** (dev dependency, published 2026-08-18). Removes `tinypool` 1.1.1 and its two critical
  advisories (prototype pollution in worker options, GHSA alerts of 2026-10-17); vitest 4 no longer uses tinypool.
  Test tooling only, the delivered app is unchanged. All 62 test files / 378 tests pass unchanged.
- `js-yaml` 3.14.1 → 3.15.2 (via xmlbuilder2) and 4.1.0 → 4.3.2 (build/lint tooling) through `pnpm.overrides`: GHSA-2883-xcg3-v3hh, GHSA-52cp-r559-cp3m, GHSA-5p4m-2wfm-xmqj (CVE-2026-59869, CVE-2026-84375) and two moderate advisories (platform#179).
- `lodash` 4.17.21 → 4.18.1 (via recharts) through `pnpm.overrides`: GHSA-r5fr-rjxr-66jc (CVE-2026-4800, HIGH) and two moderate advisories (platform#179).
- `vite` 6.4.3 → 6.4.4 (dev server/build): GHSA-587h-7wmj-h5pm (HIGH) and four moderate/low dev-server advisories; replaces Dependabot PR #173. 6.4.5 follows once it is 7 days old (platform#179).
- `immutable` 4.3.7 → 4.3.9 (via sass, build only) through `pnpm.overrides`: GHSA-wf6x-7x77-mvgw (CRITICAL per CVSS 9.8 (Trivy/NVD); GitHub rates it high), GHSA-v56q-mh7h-f735 and GHSA-xvcm-6775-5m9r (HIGH) (platform#179).
- `brace-expansion` 1.1.11 → 1.1.21 (via minimatch, dev tooling) through `pnpm.overrides`: GHSA-3jxr-9vmj-r5cp, GHSA-6j4f-fj2g-mc7p, GHSA-mh99-v99m-4gvg, GHSA-qhr7-859c-m2p7, GHSA-rgw5-rvv9-x895 (HIGH) and three moderate/low advisories (platform#179).
- `minimatch` 3.1.2 → 3.1.5 (eslint/test tooling) through `pnpm.overrides`: GHSA-23c5-xmqv-rm74, GHSA-3ppc-4f35-3m26, GHSA-7r86-cg39-jmmj (HIGH) (platform#179).
- `cross-spawn` 7.0.3 → 7.0.6 (eslint tooling) through `pnpm.overrides`: GHSA-3xgq-45jj-v275 (HIGH) (platform#179).
- `flatted` 3.3.1 → 3.4.4 (eslint cache) through `pnpm.overrides`: GHSA-rf6f-7fwh-wjgh, GHSA-25h7-pfq9-p65f (HIGH) (platform#179).
- `picomatch` 2.3.1 → 2.3.2 (build tooling) through `pnpm.overrides`: GHSA-c2c7-rcm5-vvqj (HIGH) and GHSA-3v7f-55p6-f55p (platform#179).
- `source-map-js` 1.2.1 → 1.2.2 (via postcss/vite, build only) through `pnpm.overrides`: GHSA-68fv-2mgg-jv7q (HIGH) (platform#179).
- `ws` 8.18.0 → 8.22.0 (via jsdom, tests only) through `pnpm.overrides`: GHSA-96hv-2xvq-fx4p (HIGH) and GHSA-58qx-3vcg-4xpx (platform#179).

### CI
- `rolling-release.yml`: no image build on a draft pull request — it runs when the pull request is marked ready for review (`ready_for_review`) and on every later push to it; `pr-checks.yml` still checks drafts. Pushes, tags and the deploy dispatch are unchanged.

## [1.8.0] – 2026-10-21

### Added
- **Time-of-use tariffs (ZVT)**: consumer and producer tariffs gain a
  "Einfach | Zeitbasiert" mode in the tariff dialog. Time-based tariffs
  configure a base price plus up to two named time windows (Von/Bis on the
  15-min raster, midnight crossing allowed, one shared discount, no free
  kWh). Client-side plausibility checks (raster, Von ≠ Bis, cyclic overlap)
  mirror the backend validation. During billing the app sends the tariff's
  generic time windows with the energystore report request, receives the
  per-window sums (`buckets`) per metering point and forwards them together
  with the window definitions to the billing service (consistency guard;
  simple tariffs are completely unchanged and never carry buckets).
- The Info/Impressum footer names the licence (AGPL-3.0) and links the source code of all components
  (github.com/eegfaktura), as AGPL-3.0 §13 asks for a network service.

### Changed
- Billing runs are started asynchronously (requires billing service with async billing run):
  `POST /api/billing` now answers `202`/`409` with the run id and the UI polls
  `GET /api/billingRuns/{id}` every 2s until the run is `DONE`/`NEW` (preview) or `FAILED`.
  While a run is `RUNNING` the start buttons disappear and a progress note is shown — an
  impatient second click can no longer queue a duplicate full run, and proxy timeouts on
  long runs are gone. Opening the billing panel while a colleague's run is in progress
  attaches to that run instead of starting a new one. Failures now surface the persisted
  `errorSummary` from the billing run (the old `abstractText` string-matching is removed)
  with a retry path via a fresh preview.
- **Billing breakdown expanded by default** (feedback 21.10.2026). The breakdown under the billing (net, VAT, gross
  …) now starts expanded and can be collapsed with the arrow; it was collapsed by default. A viewer who collapsed
  it before keeps that choice (stored in the browser). The small business margin reads „nach Abzug der rechnerischen
  USt bei Reverse Charge“ instead of „abzgl. …“: the amount is already deducted.
- **Participation factor: the time window is shown** (platform#176). The grid operator accepts a change only
  between 09:00 and 17:00 (Austrian time) and applies it from the next day; outside it rejects with „Prozessdatum
  falsch“ (ebUtilities EC_PRTFACT_CHANGE 1.09; prod logs 16.09.–20.10.2026: 67 such rejections in 30
  communities, mostly 08:00–09:00). The form „Teilnehmerfaktor ändern“ and the process description now say so,
  and outside the window the form warns before sending (sending stays possible; if the window closed while the
  form was open, the first click shows the warning). The message of a rejected change in Messages now shows the
  reason (it showed none, and an empty metering point because the rejection names none) and, for „Prozessdatum
  falsch“, says when to send it again.
- **Build: lockfile in sync, release with tsc** (platform#179). `pnpm-lock.yaml` now records the `form-data`
  override from `package.json` (form-data stays 4.0.6; no package version changes), so every CI install runs with
  `--frozen-lockfile` and the check „Lockfile in sync“ fails a PR instead of only warning. The release image
  and the full test suite build with `pnpm run build` (`tsc && vite build`), so a type error stops the release.
  `tsconfig.node.json` (vite.config.ts) uses `moduleResolution: bundler` and is type-checked in „Type check“.
- **Build: pnpm version in `package.json`** (platform#179). `packageManager: pnpm@9.12.1` records the pnpm
  version in the project; the release workflow reads it from there instead of its own `version:`.
- **Build: Vite plugins for Vite 6** (platform#179). `@vitejs/plugin-legacy` 5.4 → 6.1 and `@vitejs/plugin-react`
  4.3.2 → 4.7 declare Vite 6 as supported (the old versions expected Vite ≤ 5). The build output has the same
  files, legacy chunks included; the legacy polyfill chunk is larger (newer core-js).

### Fixed
- **ZVT (env/billing): a time-based tariff without an active window could be saved** (platform#175). web billed
  it as a simple tariff, billing as time-based, and the billing run stopped („keine Fenster-Teilsummen (buckets)“).
  The tariff form (producer and consumer tariffs) now shows a warning and keeps „Änderungen speichern“ disabled
  while „Zeitbasiert“ has no active window with Von and Bis (the same rule web uses for billing). Windows are still
  activated only with the checkbox „Zeitraum aktiv“. Tariffs already saved in that state still stop billing until
  they are opened and fixed.
- **ZVT (env/billing): billing failed after a tariff was switched to time-based** (platform#174). The energy report
  was only fetched again when members or the period changed, so after switching a tariff to „Zeitbasiert“ (or
  editing its windows) it had no buckets; billing then got the time
  windows without buckets and stopped („keine Fenster-Teilsummen (buckets)“). Now:
  - the report is also fetched again when the time windows of a tariff of the EEG's metering points change (EEGs
    without time-based tariffs and edits of tariffs no metering point has fetch as before); not while the
    application reloads EEG, tariffs and members (tenant switch, refresh) — that load ends with one fetch;
  - billing gets the time windows the energystore computed the buckets for (echoed in the report), not those of the
    current tariff. Billing started while the new report is still loading stops (missing buckets, a differing
    window, or buckets for a tariff that is no longer time-based) instead of billing buckets of other windows; it
    works once the report is there. billing checks the windows against the tariff, so a mismatch never bills;
  - an older report response that arrives after a newer one, or after the report was cleared, no longer replaces
    or clears it.
- Tariff card showed `Umsatzsteuer 0 %` for tariffs that actually carry a VAT rate. The backend
  serializes `vatInPercent` as `IntOrString`, so it can arrive as a JSON number; the card guarded
  it with `vatInPercent.length > 0`, which is `undefined` for a number and fell back to `0`. The
  card now coerces via `String(...)`, rendering the real rate for both number and string. Display
  only — the stored value was always correct.
- **Billing: retry after a failed run skipped the check before billing** (web#175 review). „Vorschau erstellen“
  after a failed run started the preview directly; like every other start button it now opens the check before
  billing (platform#148/#163) first.
- **Billing: a second poller for the same run** (web#175 review). With the member amounts shown, every status poll
  of a running run reloaded the amounts, and that reload cleared the flag the panel uses to see that a poller is
  already active; on the next poll the panel attached a second poller to the run (and so on), each polling
  `GET /api/billingRuns/{id}` every 2s. A separate polling flag, set only by the two pollers, now guards it.
  Internal: the unused state `failedRunId` is removed (no behaviour change).

## [1.7.2] – 2026-10-20

### Fixed
- **Messages showed an old list** (feedback 20.10.2026). The page loaded its notifications only when it was first
  opened; Ionic keeps the page mounted, so switching between Mitglieder and Messages never reloaded it (a new
  summary of an energy request was missing until the browser was reloaded), and after switching the community it
  still showed the previous community's messages. It now loads on every visit and when the community changes.
- **Billing mode info text** (feedback 20.10.2026). It said „OK“ creates the draft invoices; „OK“ only switches to
  billing mode. The text now names the steps as the buttons do: „Vorschau erstellen“ (drafts, Excel, ZIP),
  „Vorschau Akt.“, and „Abrechnung durchführen“ (final, not reversible). The cancel button reads „Abbrechen“.

## [1.7.1] – 2026-10-20

### Fixed
- **Member status: a metering point that left never counts as „in Anmeldung“** (platform#165). The rule after the
  prod query of 20.10.2026 (36 members with only left metering points in a stale registration state) was not part
  of the merged change: such members showed as „in Anmeldung“. They now count as inactive; a re-registered metering
  point counts once it is active again.

### Changed
- **Check before billing: buttons** (pilot feedback 20.10.2026). „Abbrechen“ and „Abrechnen“ were hard to tell apart:
  „Abbrechen“ is now grey on the left, the run on the right reads „Abrechnung durchführen“ („Trotzdem Abrechnung
  durchführen“ with warnings). While the check runs, the run button is disabled and reads „Prüfung läuft …“.
- **Billing breakdown toggle shows only the chevron** (feedback 20.10.2026), without the text „Aufstellung“; the
  label stays as tooltip and for screen readers.

## [1.7.0] – 2026-10-20

### Changed
- **Members without an active metering point count as inactive** (platform#165, decision 20.10.2026). The dashboard
  counted every member as active and always showed „0 inaktive“. It now counts, over all members and by the current
  state of their metering points: active (at least one active metering point), inactive (all left, archived or
  rejected, or moved to another member) and, if any, „in Anmeldung“ (one being registered, or none yet). The member
  list marks inactive members with „inaktiv“, from all their metering points (not only the ones the filter or the
  period shows); nothing is hidden. Stored data is unchanged.

## [1.6.0] – 2026-10-20

### Changed
- **Billing breakdown can be collapsed** (feedback 20.10.2026, platform#169). The table, the margins and the
  explanation take much height in the pane footer, so on small screens only a few metering points stayed visible.
  „Aufstellung“ collapses them to the line „Saldo Zahlungen (brutto)“; collapsed is the default, each viewer's choice
  is kept in the browser. The note on paid-out VAT to producers with a VAT ID stays visible when collapsed.
- **Margin wording:** the reverse charge VAT has its own line („Rechnerische USt bei Reverse Charge (20 %): …“) below
  the small business margin („… brutto, abzgl. rechnerischer USt bei Reverse Charge): …“). In one sentence the first
  amount read like the margin.

### Added
- **Messages: summary of an energy data request** (platform#173, with the backend of the same feature). The new
  notification shows the period, how many metering points were requested and accepted, and collapsible groups with
  the metering points (and their equipment names): rejected with reason, no answer, not requested with reason,
  requested again later. „Datenstand prüfen“ checks the energy data of the accepted metering points over the period
  the backend requested for each, with the check before billing (platform#148), and lists the metering points with
  incomplete data and those that cannot be checked (not loaded); „Erneut prüfen“ checks again.
  - **Deploy order:** this web release before the backend; on its own it changes nothing.

## [1.5.1] – 2026-10-19

### Fixed
- **Process history: „Datenfreigabe-Aufhebung“ was always empty** (platform#170). Since 1.2.0 the view asks for three
  protocols at once (`CM_REV_IMP;CM_REV_SP;CM_REV_CUS`). The backend (Go) drops a query parameter with a raw `;`, so
  the protocol arrived empty and no entry matched. The list is now sent encoded (`%3B`); the backend splits it as
  before. The other history categories ask for one protocol and were not affected.

## [1.5.0] – 2026-10-19

### Added
- **Billing: totals per document type and margins** (platform#169). The billing dialog shows invoices and credit
  notes with count, net, VAT and gross, read from the run's documents (billing
  `GET /billingRuns/{id}/billingDocuments`, no change in billing), in the preview and after billing.
  - „Gesamte EEG (brutto)“ is now „Saldo Zahlungen (brutto)“ with the explanation „Rechnungen minus Gutschriften,
    die zu erwartende Kontobewegung aus dieser Abrechnung“, in the same number format as the table (de-AT).
  - Below, two computed margins: „Marge bei Regelbesteuerung (netto)“ = invoices net minus credit notes net (VAT and
    reverse charge are neutral with input tax), and „Marge bei Kleinunternehmerregelung (brutto)“ = invoices gross
    minus credit notes and info documents gross minus the reverse charge VAT. The reverse charge VAT is 20 % (fixed, the standard rate
    for electricity) on the credit note lines without VAT to producers with a VAT ID; billing does not compute it, and
    for a credit note that mixes lines with and without VAT the net without VAT is taken back from the VAT sums and
    can be a few cents off. Info documents, if a run still has any, get their own row and count as paid out.
  - Only the margin that fits is shown, read from today's consumer tariffs of the metering points billed in the run
    (per member): all with VAT (rate above 0) → standard taxation, all without → small business scheme. For an older
    run whose tariffs changed since, the choice follows today's tariffs. Mixed tariffs show both lines and
    „Verbrauchertarife teils mit, teils ohne USt. Bitte prüfen.“; without a known consumer tariff both lines show.
    The membership fee does not count, it can be without VAT under standard taxation as well.
  - If credit notes to producers with a VAT ID show VAT, a note names the VAT and the producers (up to 10).
  - All texts describe the documents only, „Rechnerische Werte, keine steuerliche Beratung“; whether reverse charge
    applies is for the community's tax adviser. The reverse charge sentence appears only when the run has credit notes
    to producers with a VAT ID. Nothing blocks.

### Fixed
- **Billing: the totals include the metering point fees.** The billing dialog total (before „Gesamte EEG“, now
  „Saldo Zahlungen (brutto)“), the amount per member
  in the list and the total in the member's billing details now add the metering point fees, which billing already
  delivered (`meteringPointFeeSum`). Before, these totals were lower than the documents and the Excel export by the
  fees. The details show a line „Zählpunktgebühren“; their energy
  lines say „brutto“ instead of „netto“, which is what the amounts always were. A member with fees but no energy
  amounts in the period now gets the details too; before, the panel stayed empty.

### Removed
- **Dashboard: no money amounts.** The block „Finanzen“ is now „Energiemengen“ and shows only kWh. The euro amounts
  for „Eingekauft“ and „Verkauft“ and the „Marge EEG“ are gone: they were an estimate from the current tariffs
  (net, without membership and metering point fees, with a wrong VZP discount and the unused EZP base fee) and did
  not match the billing. The amounts are in the billing dialog.

## [1.4.0] – 2026-10-19

### Added
- **SEPA export: separate date for the credit transfers** (platform#167). The SEPA dialog has two dates: „Einzug am“
  for the direct debits (`ReqdColltnDt`) and „Überweisung am“ for the credit transfers (`ReqdExctnDt`), so the
  community's account is covered when the credit notes are paid. The transfer date starts 5 days after the debit date
  (a weekend moves to the Monday) and follows it until it is changed by hand; a transfer before the debit shows a
  warning. The EndToEndId of a credit transfer carries the transfer date. Changing a date discards files generated
  before. Before, one due date applied to all files.

### Fixed
- **A rejected metering point no longer disappears from the member list** (feedback Manuel Wurzinger, 19.10.2026).
  A metering point that had left and whose new registration was rejected kept its old inactive date and dropped
  out of the list for later periods; the filter „Abgelehnt“ did not show it either. The member list now always shows
  metering points with a rejected, invalid or revoked registration or a registration in progress, „Abgelehnt“
  shows the rejected, invalid and revoked ones, until the community acts (register again or archive). Only the list changes: billing, energy
  reports, export and dashboard counts still use the metering points of the period. Metering points that simply left
  still drop out after their period.
- Metering point card (member list, invoice details, registration): the exclamation mark of a metering point that
  has left is red, like that of a rejected one (from the day after its last day of participation); an invalid
  registration also shows the exclamation mark. In the member list, metering points with an open problem are
  sorted with the members that need attention.

## [1.3.1] – 2026-10-18

### Changed
- **Checks before billing: the energy balance is green or yellow** (feedback of the project group). It is OK
  (green) when the production was distributed completely (difference production – allocated below 0,01 kWh) and
  a warning (yellow) otherwise, with the text „Nicht die ganze Produktion wurde verteilt.“ or, as before, „Es wurde
  mehr Energie verteilt als produziert.“ (without production in the period: „Keine Produktion im Zeitraum.“, green).
  Before, it was only an info. The difference is shown with three decimals (cut off, not rounded),
  so a warning never shows „0 kWh“. A warning changes the button to „Trotzdem …“ like the other checks.

## [1.3.0] – 2026-10-18

### Added
- **Checks before billing** (platform#148). Before a preview and before the final billing run, an
  overview shows four checks for the selected period: metering points active in the period without a
  tariff (also an archived tariff; the member fee tariff is not checked), L3 values per metering point
  with days, the energy balance of the community (info; a warning only if more was distributed than
  produced) and whether every metering point has energy data for its active part of the period (from the
  period start or its activation day to the period end or its inactive day); gaps in the middle are shown
  with the number of missing quarter hours and the days, e.g. „96 Viertelstunde(n) fehlen (14.02.)“. The checks only warn; the run starts with
  „Trotzdem abrechnen“ / „Trotzdem Vorschau erstellen“, also while the checks are still loading. For the
  final run the overview replaces the confirmation „Abrechnungslauf“, repeats its text and highlights
  that the run cannot be undone. The picked invoice date now survives re-renders
  of the billing pane. The energy checks need energystore 1.6.0 (`POST /eeg/v2/{ecId}/billing-check`);
  without it they show „nicht geprüft“ and billing works as before.

## [1.2.3] – 2026-10-18

### Added
- CI: PR checks (tests on every pull request) and a security scan (leaked secrets in new commits,
  vulnerable dependencies, Dockerfile/Kubernetes misconfigurations). Dependency and misconfiguration
  findings are only reported and do not block; a leaked secret in new commits fails the check. Jobs for
  known failing tests are report-only.
- CI: every run keeps its scan and test results as artifacts for 30 days (`scan-*`,
  `test-results-<job>`, `known-errors-<job>`) for a CI report collector; the secret scan keeps
  outcomes and counts only.

### Fixed
- **The bank accepts more than one SEPA file per year** (user report 18.10.2026). Austrian banks take the first
  16 characters of the payment information id (`PmtInfId`) as the "Bestandskontrollnummer" and refuse a file
  whose first 16 characters they have seen before („Die Bestandskontrollnummer muss auf 16 Zeichen eindeutig
  sein“). The id was name, year and settlement interval, e.g. `EEGSTRASSH-2026-QY003`: the credit transfer and
  the direct debit of one period always had the same id, and for most names (from 9 characters) every file of a
  year had the same first 16 characters. After the first file (e.g. the direct debit) the bank refused the next
  one (e.g. the credit transfer for the credit notes, or the next period). The id now starts with the file kind
  (`G` credit transfer, `C` direct debit CORE, `B` direct debit B2B), the year and the billed period, followed
  by the name, e.g. `G2026YQ003-EEGSTRASSH`. Every file kind of every period is unique; the same file uploaded
  a second time still has the same id and is refused by a bank that checks the Bestandskontrollnummer (no
  double debit). The period is the billed one (before, a monthly community's quarterly billing read `MY003`),
  the name part keeps only A–Z and 0–9, and the B2B file no longer ends in `-B2B`. A `|` in the community name
  no longer breaks the export. The message id (`MsgId`) is now the file kind and the UTC time to the second (`MC20261018105307`), unique in its first 16 characters.
  Files exported before this version are unchanged. **For a period already submitted with an older version,
  upload only the files the bank has not taken yet:** a new export carries new ids, so the bank would accept
  e.g. the direct debit a second time.

## [1.2.2] – 2026-10-17

### Fixed
- **Contract upload stores every selected file and reports failures** (finding 261005-ca2). The upload
  dialog lets you add several files, but only the first one was stored; the others were dropped without
  notice. Each file is now uploaded on its own (also when a member is activated with documents). When the
  filestore rejects a file (e.g. „Invalid content_type“) or answers with a GraphQL error, the contract
  pane shows a red toast with the file name and the reason, the other files are still stored, and the
  list is reloaded from the filestore. When a member is activated with documents, a failed upload no
  longer stops the activation: the member is activated and gets the info mail as before, and a warning
  toast names the files that were not stored and says they can be uploaded later under „Verträge“
  (before, an HTTP error from the filestore stopped the activation and other filestore errors were ignored). The file name is sent as a GraphQL variable, so names with quotes no longer break the request.
- **The due date in the SEPA file is exactly the date chosen in the dialog** (finding 261005-ca1). The
  execution/collection date (`ReqdExctnDt`, `ReqdColltnDt`) was written as the UTC date, so in Austria it
  could be one day earlier than chosen, depending on the time of day carried by the chosen date (e.g. a
  date taken while the clock was between 00:00 and 02:00). It is now the local calendar date.

## [1.2.1] – 2026-10-15

### Fixed
- **EDA processes send a metering point only once** (support ticket 66110076). After an owner change a
  metering point exists twice in a community (the old member's inactive entry and the new active one).
  „Teilnahmefaktor ändern“ looked the selected numbers up in all meters and sent both entries, so the
  grid operator rejected the request. „Zählpunkt aufheben“ and „Energiedaten anfordern“ had the same
  lookup (revoke could fail with „Consent-ID leer“ or include the old consent). All three now send one
  entry per selected metering point, from the meters of the chosen participant (or the whole community),
  the active entry first; a selection that matches none is not sent.

## [1.2.0] – 2026-10-14

### Changed
- **The direct debit type has to be chosen consciously** (platform#143, objection from the team on
  14.10.: CORE as default could debit members without a signed mandate).
  - New member: no direct debit type is preselected; „Kein SEPA“, CORE or B2B must be chosen before
    saving. IBAN, mandate reference and mandate date stay required only for CORE/B2B.
  - A member **without a direct debit type is no longer debited**. Until now an empty type counted as
    CORE. The SEPA download leaves them out of the direct debit file and lists them („keine Einzugsart
    gewählt“); credit notes are still paid. The member form shows a hint while no type is set.
- **SEPA remittance text keeps all document numbers when several documents are combined** (support
  ticket 6610818). With „Mitglieder zusammenfassen“ the text listed every document and was cut off at the
  140 characters banks allow, so document numbers went missing without notice. If the full list is too
  long, numbers of the same type are written once with their common prefix
  („Rechnung202600135/136/138 / Gutschrift202600070/082“); if that is still too long, the longest group
  gives up numbers first (every document type stays visible) and the rest is counted („… (+3 weitere)“).
  A list that fits stays unchanged.

### Fixed
- **Mandate reference suggestion only when the member number is not yet a mandate reference of
  another member of the community** (platform#143, review E): a mandate reference must be unique per
  creditor id. If the number becomes unusable while typing, the untouched earlier suggestion is cleared
  instead of leaving a half-typed number; a reference typed by hand is never changed.
- **SEPA payment information id uses the year of the billed period** (platform#143, review A). It
  used the current year, so an annual run done in January carried the wrong year.

### Changed
- **Payment modes per member instead of one switch per EEG** (platform#143).
  - The EEG setting „SEPA aktiv“ is gone. A finished billing run always offers both downloads:
    **EXCEL** (all documents) and **SEPA** (XML files); the preview offers EXCEL only (no bank
    files from preview invoices). A file without any transaction is no longer created (banks reject
    an empty pain.008/pain.001); a run with nothing to pay or collect says so.
  - The direct debit type of the member decides alone: „Kein SEPA“ (`NONE`) is never debited; an
    empty type is not debited either (see the entry above).
  - **B2B debits get their own file** (`…SEPA_Direct_Debit_B2B`, `LclInstrm` `B2B`, own message
    id). Until now every debit was submitted as CORE in one file, which does not match a B2B
    mandate. The CORE file is unchanged; the B2B file only appears when the run has B2B debits.
    „Mitglieder zusammenfassen“ now sums per account, debit type and mandate reference, so a CORE
    and a B2B (or „Kein SEPA“) member sharing an account are no longer merged under the first one.
    Two members on one account with different mandates are no longer netted either: an invoice of
    one and a credit note of the other become a debit and a transfer (same total). The message id
    of each file now includes the time, so two exports on one day do not repeat it.
  - **Without a creditor ID** the SEPA dialog no longer fails: it creates the credit transfer file
    and says that the direct debit file needs a creditor ID in the EEG master data.
  - **IBAN optional for „Kein SEPA“** (support ticket #6610550), for consumers and producers:
    without IBAN the member is settled in cash and appears in the dialog's „ohne IBAN“ list. With
    CORE/B2B the IBAN stays required; an entered IBAN is still checked. When registering a member,
    the account owner is only required for a debit or when an IBAN is entered.
  - **Mandate reference suggestion.** The mandate reference is suggested from the member number
    while it is empty (on registration it follows the member number until typed over); switching
    an existing member to CORE/B2B fills an empty reference once. An existing reference is never
    replaced, and a member number that is no valid SEPA mandate id (blanks, umlauts, `_`, more
    than 35 characters) is not suggested. Switching a new member to „Kein SEPA“ removes an
    untouched suggestion. A hint under the debit type says that CORE/B2B needs a signed mandate,
    and the mandate date is now required for CORE/B2B (the bank file needs it).
- **IBAN check digits are verified** in every IBAN field (member and EEG): a typo or two swapped
  digits now shows „IBAN ist ungültig (Prüfziffer stimmt nicht)“, and the field is not saved,
  instead of failing later at the bank. Existing IBANs are only checked when edited.

## [1.1.0] – 2026-10-11

### Changed
- **Grid operator of a metering point is no longer entered by hand** (platform#107). The backend
  derives it from the metering point number. For BEGs the fields "Netzbetreiber-ID" and
  "Netzbetreiber-Name" in the metering point dialog are display only and can no longer be
  corrected by hand (a new operator merger needs the backend's alias list). While no value is
  stored and the metering point can be saved, a hint says that the value is determined from the
  metering point number. New metering points are no longer prefilled with the EEG's grid
  operator, and a new metering point number must start with `AT` and 6 digits (existing numbers
  keep the old rule, so metering points with a typo in the prefix stay editable).
  **Deploy order:** the backend with platform#107 first; with an old backend a new BEG metering
  point would get no grid operator.

### Fixed
- **Revocations of the data release by the member were missing in the history.** The history view
  for "Aufhebung der Datenfreigabe" only queried the protocols `CM_REV_IMP` (grid operator) and
  `CM_REV_SP` (community). Revocations the member triggers, e.g. in the grid operator's portal
  (`CM_REV_CUS` / `AUFHEBUNG_CCMC`), were stored but never shown. They are now queried and
  shown with metering point and end date like `AUFHEBUNG_CCMI`.
- **SEPA direct debit no longer contains members with direct debit type "Kein SEPA".** Members who
  pay by invoice (e.g. municipalities) had to be deleted from `…SEPA_Direct_Debit.xml` by hand
  before every import. They are now left out; `NbOfTxs` and `CtrlSum` are computed from the
  remaining transactions, so the totals match. The dialog lists who was left out. The credit
  transfer file (`…SEPA_Credit_Transfer.xml`) is unchanged.
- **Names and remittance text are reduced to the SEPA character set.** Accents outside it were
  exported unchanged and rejected by the bank (e.g. "René" → "Rene"); umlauts and ß stay, `&`
  becomes `+`, other characters become a space; names are cut at 70, the remittance text at 140
  characters. Mandate references are left as entered.
- **SEPA export no longer fails for members without an IBAN.** An empty IBAN cell aborted the whole
  export (`E_SEPA_DOWNLOAD`), and a credit note could end up with an empty `<IBAN/>`. Rows without
  an IBAN are now left out of both files and listed in the dialog ("Ohne IBAN, bitte manuell
  abwickeln") by account owner, like the "Kein SEPA" list. Names cut at the length limit no longer
  end with a blank.

## [1.0.13] – 2026-10-04

### Fixed
- **SEPA mandate date saved one day early when creating a member.** The date picker showed the
  correct day, but after saving the record held the day before. react-hook-form clones the
  form values in `handleSubmit` and turns every `Date` — including the `LocalDate` the picker
  stored — into a plain `Date`, which serialises as UTC: local midnight on 4 June became
  `2026-06-03T22:00:00.000Z`, and the backend kept that date. Editing an existing member was
  not affected, because that path sends the `LocalDate` directly without the clone. The picker
  now writes the date into the form as a `YYYY-MM-DD` string, which survives the clone.
  Mandate dates entered at creation before this fix are still one day early in the data.

### Security
- The image no longer runs as root. Caddy listens on `:8080` per `caddy.conf`, well above
  1024, so it never needed the privileges in the first place. A dedicated `app` user
  (UID/GID 1000) now owns Caddy's XDG directories `/data` and `/config` — without that it
  fails on startup while writing its own state. The served files under `/var/www` stay
  root-owned; Caddy only reads them.

### Added
- CI builds `env/**` branches and deploys the resulting image into the matching feature
  environment (ADR-0008): a push to `env/<name>` pins this service in namespace `env-<name>`
  to that branch's `sha-…` image. Previously only the default branch, tags and `preview/**`
  produced an image at all. The environment itself is still provisioned manually.

### Removed
- Cypress and Capacitor, neither of which was ever used here. Cypress had a config file but not
  a single spec, so `test.e2e` ran nothing; Capacitor had no imports anywhere in `src/`, no
  `android/` or `ios/` project, and a `capacitor.config.ts` that was still the untouched Ionic
  starter — `appId: 'io.ionic.starter'`, `webDir: 'build'` rather than Vite's `dist`, and a
  missing comma that made the file syntactically invalid. It cannot ever have run.

  Removed: the five `@capacitor/*` runtime packages, `@capacitor/cli`, `cypress`, both config
  files, the `test.e2e` script and the Capacitor entry in `ionic.config.json`. The dependency
  tree drops from 601 to 472 packages.

  To be clear about the motive: this closes **no** additional security alerts — the vite,
  cypress and capacitor upgrades already did that work. This is about not carrying scaffolding
  that produces alerts, install time and maintenance questions without ever being used. Should
  end-to-end tests or a mobile build become real goals, they are better set up deliberately
  than inherited from a starter template three majors out of date.

### Security
- `vite` 5.4.9 -> 6.4.3, which also pulls `rollup` 4.63.1, `esbuild` 0.25.12, `postcss` 8.5.28
  and `nanoid` 3.3.18 through the build tree. This closes **22 of the 75 open Dependabot
  alerts** (6 HIGH, 14 MEDIUM, 2 LOW) — among them CVE-2026-53571 (vite) and CVE-2026-27606
  (rollup). All of it is build tooling that never reaches the browser bundle, so this is about
  the integrity of the build, not about the shipped application.
- `cypress` 13.15.0 -> 16.0.0. Cypress dragged in most of the remaining vulnerable build
  packages; the upgrade drops `extract-zip`, `@xmldom/xmldom`, `@babel/core`,
  `@babel/plugin-transform-modules-systemjs`, `@babel/runtime` and `@tootallnate/once` from the
  tree entirely and lifts `tmp` to 0.2.7. Notably `extract-zip` carried a HIGH advisory with
  **no fix published**, so an upgrade was the only way to be rid of it. Together with the vite
  bump this closes 37 of the 75 open alerts (13 HIGH, 18 MEDIUM, 6 LOW).
- `@capacitor/cli` 5.6.0 -> 8.5.1, lifting `tar` 6.2.1 -> 7.5.22. `tar` alone accounted for six
  HIGH advisories and reached the tree solely through this package. Only the CLI moved: the
  Capacitor plugins declare a peer range on `@capacitor/core`, not on the CLI, so the family
  stays consistent. Cumulative across the three bumps: **45 of the 75 alerts closed**
  (19 HIGH, 20 MEDIUM, 6 LOW).
- The `pnpm.overrides` pin on `form-data` survived the update (resolved: 4.0.6). That is worth
  checking on every dependency change here: pnpm 10 and newer no longer read that field and
  drop the pin silently, with only a warning. Build with pnpm 9.12.1, as CI does.

## [1.0.12] – 2026-09-07

### Changed
- Deployment-only release: rebuilt against a refreshed base image, with Dependabot now
  watching the `docker` ecosystem. No changes to the application itself — the version
  exists so the production pin matches a named release.

## [1.0.11] – 2026-07-16

### Fixed
- SEPA export with "Mitglieder zusammenfassen" enabled booked the **net** amount for credit
  notes (Gutschriften) instead of the **gross** amount, so payouts to VAT-liable producers were
  short by the VAT. The summarize path (`summerizeSepaModel`) subtracted
  `Rechnungsbetrag Netto` for non-invoice documents, while the non-summarize path and invoices
  use `Rechnungsbetrag Brutto`. The checkbox is a pure per-IBAN aggregation and must not change
  the amount basis; it now uses gross for credit notes too, matching the other path.
- Member view bottom filter buttons (person/consumption, producer/consumer) no longer showed the
  active-filter highlight, so the selected filter was only inferrable from the result list. The
  `.isActive` state set `--background` on an `IonButton` that defaults to `fill="clear"` inside
  `IonButtons`, where the current Ionic (7.8.6) no longer paints it. The highlight now targets the
  button's `::part(native)` with a real `background` (the pattern already used elsewhere, e.g.
  `FilterSegment.component.scss`), so it renders regardless of the clear-button `--background`
  handling. Visual/CSS-only — the filter logic is unchanged.

## [1.0.10] – 2026-07-06

### Changed
- Billing run status label "Versendet" renamed to "Versand gestartet". The mails are handed to
  the mail relay (rate-limited, so they trickle out over time) — "Versendet" wrongly implied
  they were already delivered. The reworded label reflects that the send was started, not that
  delivery is confirmed.

### Fixed
- Billing run "Versendet" / "Abgerechnet" timestamps showed the raw UTC time (2h early in
  summer). `reformatDateTimeStamp` sliced the naive timestamp string with no timezone
  conversion; billing sends these from `LocalDateTime.now()` in a UTC container. It now
  interprets the value as UTC and renders it in the viewer's local time (DST-aware). Output
  format unchanged.

## [1.0.9] – 2026-07-05

### Fixed
- Billing period selector, follow-up to v1.0.8: the selectable range is no longer capped by
  where energy data ends. Billing is time-driven, but the range came straight from the energy
  metadata, so an EEG whose data is frozen in the past (e.g. the platform-fee EEG `RC000000`
  with a single stale 2022 record) only offered that old period plus the current one — every
  quarter in between (incl. the one being billed) was missing. The upper bound is now always
  the current period; the lower bound stays the energy start, or the EEG creation date
  (`createdAt`) when there is no energy data. EEGs with up-to-date energy data are unaffected.

## [1.0.8] – 2026-07-05

### Fixed
- Billing period selector: for an EEG **without energy data** (e.g. the platform-fee EEG
  `RC000000`) the selectable periods no longer collapse to the current period. The period
  range was derived solely from energy metadata, which degenerates to "today" without data,
  so once a quarter ended its period could no longer be selected for billing. It now falls
  back to the EEG creation date (`createdAt`, newly provided by the backend) as the lower
  bound. EEGs **with** energy data are unaffected (range still comes from their metadata).

## [1.0.7] – 2026-07-05

### Added
- Member e-mail hardening (web side of the suite-wide mail-address hardening; prod log
  review found 73 failed sends across 11 tenants in one week):
  - The **registration** form now validates the e-mail format — it only had a
    required-check, so `'x'` or a bare space were accepted; the edit form already
    validated. Both forms now use one shared rule (`src/util/EmailAddress.util.ts`:
    ASCII local part, TLD >= 2 letters, `;`-separated lists without spaces).
  - The participant service normalizes the address on **create, update and partial
    update** (trim per `;`-part, canonical `;`-join) before sending — the backend
    enforces the same rule server-side.
  - Member detail pane shows an **"E-Mail ungültig"** chip when the stored address
    does not match the rule (legacy data), so admins can spot and fix it.
  - Notifications: failed mail sends (`Mail` log notifications from the backend) now
    render with a readable text — previously the error row appeared with an icon but
    an **empty** message line; Excel-import notifications now list their hint messages
    (e.g. rows whose e-mail was not imported).

### Fixed
- EEG master data: the e-mail field's validation rule used `regex:` — not a
  react-hook-form rule key — so it never ran; now a working `pattern` with the shared rule.

### Changed
- CI: Preview-Deployments (ADR-0007) — Push auf `preview/**` baut+deployt on-demand in die Dev-Zone (sha-pinned, kein `:latest`), Auto-Reset bei Branch-Delete.
- Billing config: removed the "Erzeuge Gutschriften für UST-pflichtige Erzeuger" toggle.
  UST-registered producers (companies) now always receive the reverse-charge credit note; the
  "Abrechnungsinfo" variant is no longer offered. `createCreditNotesForAllProducers` is now sent
  as `true` on both create and update of the billing config (the primitive-boolean field would
  otherwise fall back to `false` on save and re-enable the info document). The three
  "Abrechnungsinfos: …" text fields are relabeled "Gutschriften für Firmen: …" — same fields,
  they feed the reverse-charge credit note. (Existing EEGs still on the old setting are switched
  over by a one-off DB update; billing service, document type and schema are unchanged, so
  historical info documents stay intact.)
- Billing config: the credit-note text fields are now labeled by member type —
  "Gutschriften für Mitgliedstyp Privat: …" (producers without a VAT ID) and
  "Gutschriften für Mitgliedstyp Firma: …" (VAT-registered, reverse-charge) — so it is clear
  which member type drives the assignment (the tariff models will follow the same Firma/Privat split).

### Fixed
- Day view previous/next-day arrows stepped wrong in **summer** (any date after
  the spring-forward DST change, e.g. reported in prod on June dates): forward got
  stuck on the same day and backward jumped two days. `dateToDayOfYear` counted
  days by dividing wall-clock milliseconds by 24h, which loses a day once a 23h
  DST day sits between 1 January and the date. Count calendar days via `Date.UTC`
  instead (DST-immune). Winter was unaffected, which is why it only showed on
  current-period (summer) data. Added a regression test that runs under
  `Europe/Vienna` and round-trips every day of the year across the DST boundary. (#67)
- Repaired two stale unit tests (`FilterHelper.util`, `ParticipantPane.functions`) that had drifted
  from the code they cover: `filterActiveParticipantAndMeter` now gets realistic meter `status` and
  the call-site `.filter(p => p.meters.length > 0)`; `buildAllocationMapFromSelected` reads the
  energy report from the store, so the test mocks the store and asserts current behaviour
  (zero-kWh meters included, `participantId` present). Test-only — no production change.
- German UI text: spelling/grammar corrections across the German locale resources
  (`locales/de/common.json`, `error.json`) and several components — real typos
  (Steuernummer, Periode, vorhanden, Aktivierungs-Code, Produktion), missing inflection
  (Mitgliedsbeitrag, Mandatsreferenz, "des Teilnahmefaktors", "mit den Marktpartnern",
  "wenn alle Daten", polite "Ihren"), and compound spacing/hyphenation (Zählpunktgebühr,
  Kontaktperson, Kontoinhaber, Filteroptionen, Netzbetreiber-ID, Gemeinschafts-ID,
  Online-/Offline-Registrierung, E-Mail-Adresse, USt., SEPA). Billing config card additionally:
  "führenden Nullen", "z. B.", "Rechnungsnummern". Text-only — no logic change. (Fable spell-audit)


## [1.0.5] – 2026-07-04

### Added
- Metering point day view: previous/next-day arrows around the date, so you can
  step through days without opening the calendar and see the chart update in
  place. The arrows are clamped to (and disabled at the edges of) the same
  billing-period range as the date picker; the calendar stays for larger jumps.

### Changed
- Metering point day view now defaults to **yesterday** instead of today, because
  today's 15-minute data is still incomplete when the view opens. When a
  **non-current billing period** is selected, it opens on that period's **first
  day** (period start) instead of 1 January.

### Fixed
- Member registration: the suggested next member number was derived from the
  count of *active* members (`activeParticipants.length + 1`), which recycled the
  numbers of archived members and collided with the per-tenant unique index on
  `base.participant` (customer report: the suggestion is often wrong). Derive it
  instead from the highest numeric tail across *all* members (incl. archived),
  preserving any prefix and zero-padding (`001→002`, `MG-001→MG-002`), and
  re-sync the form field once the member list resolves unless the user already
  edited it. Ported from an AGPL-3.0 sibling deployment.
- Day view X-axis labels overlapped on narrow screens (e.g. Safari on mobile):
  the fixed `interval={6}` rendered ~14 time labels regardless of width, which
  fit on a wide desktop chart but ran together on a phone. Use responsive tick
  thinning (`interval="preserveStart"` + `minTickGap`) so recharts drops labels
  to fit the available width, with even spacing (`preserveStartEnd` forced the
  last label and left an uneven gap before it).
- Day view date button wrapped onto three lines ("1." / "Jan." / "2023") next to
  the new prev/next arrows: as a flex item it collapsed to min-content. Keep it on
  a single line (`flexShrink: 0`) and let the day control size to its content
  instead of the fixed 30% width used by the other period selectors.

## [1.0.4] – 2026-06-30

### Security
- Cleared the critical Dependabot dev-dependency alerts: bumped `vitest`
  to `^3.2.6` (UI-server arbitrary file read/execute) and forced
  `form-data` `^4.0.4` via a `pnpm.overrides` entry. Both are development
  dependencies (never shipped in the production bundle); the production
  `vite build` is unchanged.

### Fixed
- Type-check: `tsc` now passes (0 errors). The `vitest` bump restored the
  test-global types and a type-only fix to `NewDatePickerForm` (`rules` prop
  now uses the parameterized `RegisterOptions` type) cleared the last error.
  No runtime/UI change — types are erased at compile time. The CI build step
  may drop its `tsc`-skip workaround.
- Test tooling: bumped `@testing-library/jest-dom` to `^6` so the unit suite
  runs again under vitest (`src/setupTests.ts` already imported the v6-only
  `/vitest` entry point while the package was pinned to v5).

### Added
- Metering point energy chart: a day view (`D`) showing the day's 15-minute
  values as a line chart (EEG vs EVU), with day-by-day navigation. Pulls raw
  interval data from the energystore `/eeg/v2/{ec}/raw` endpoint. Ported from an
  AGPL-3.0 sibling deployment.

### Changed
- Day view: restrict the date picker to the billing-period range so only days with data are selectable (mirrors the month selector). (#72)
- Chart period switch now defaults to the current date's segment instead of the
  EEG period end (which often has no data yet).
- Day view date navigation uses Ionic's localized `IonDatetime` picker
  (`de-DE`, `DD.MM.YYYY`) instead of a raw native `<input type="date">`.

## [1.0.3] – 2026-06-29

### Fixed
- Dashboard finances: "Verkauft" and "Marge EEG" no longer show `NaN €` when an
  active tariff leaves the optional fields `freeKWh` (VZP) or `baseFee` (EZP)
  empty — they are now treated as `0`, matching `TariffHelper`. (#59)

## [1.0.2] – 2026-06-28

### Fixed
- Notifications: 24-hour time format (`HH:mm:ss`) instead of 12h without AM/PM. (#56)

## [1.0.1] – 2026-06-28

### Fixed
- Billing period: defaults to the current date again instead of a hardcoded
  `2026-02-01`. (#55)

## [1.0.0] – 2026-06-28

First production release built entirely from public source.

### Fixed
- Configuration: `keycloak-config.json` is baked into the image as an env template
  instead of an empty `{}`. (#54)

### Changed
- CI: stage-1 source build; push to the registry's development tier with an
  auto-rollout bridge (dispatch-deploy). (#51, #52)
- Added README with service overview and tech stack. (#53)
