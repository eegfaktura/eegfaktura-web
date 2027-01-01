### Fixed
- **SheetJS (`xlsx`): checksum restored in `pnpm-lock.yaml`**. The vite update by Dependabot (#356) had dropped the
  hand-added sha512 of the tarball from the SheetJS CDN, so the install no longer verified the download and
  `SheetJS check` was red on master. Same version (0.20.3); the checksum was compared with the file on the CDN.
