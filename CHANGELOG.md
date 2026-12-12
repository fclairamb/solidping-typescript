# Changelog

## [0.8.0](https://github.com/fclairamb/solidping-typescript/compare/v0.7.0...v0.8.0) (2026-12-12)

The client now follows the SolidPing API up to v0.68.0.

### Features

* **api:** account: a user can export their data (`exportMe`) and delete their account, confirming with their email (`deleteMe`) ([#31](https://github.com/fclairamb/solidping-typescript/issues/31))
* **api:** scheduling: a super admin can read the verdicts of the last daily scheduling review per region (`getLastSchedulingReview`); a region's advice comes as a code to word on the client side (`adviceCode`), with the pool per worker, the capacity left without the largest worker, and the busiest seconds and minute peaks of the hour ([#31](https://github.com/fclairamb/solidping-typescript/issues/31))
* **api:** SolidPing API bumped from v0.67.1 to [v0.68.0](https://github.com/fclairamb/solidping-typescript/commit/ff5de40afcad68abf4893a27eafdd1abf80a4970) ([#31](https://github.com/fclairamb/solidping-typescript/issues/31))

## [0.7.0](https://github.com/fclairamb/solidping-typescript/compare/v0.6.0...v0.7.0) (2026-12-10)

The client now follows the SolidPing API up to v0.67.1.

### Features

* **api:** org settings: `availabilityExcludeMaintenance` now also applies to the availability API, badges and the uptime report email, not only the dashboard; status pages and SLOs keep their own setting (documentation of the field updated) ([#28](https://github.com/fclairamb/solidping-typescript/issues/28))
* **api:** SolidPing API bumped from v0.67.0 to [v0.67.1](https://github.com/fclairamb/solidping-typescript/commit/dc84ec3fb11374eea1108e1254375f35f146e6c9) ([#28](https://github.com/fclairamb/solidping-typescript/issues/28))

## [0.6.0](https://github.com/fclairamb/solidping-typescript/compare/v0.5.0...v0.6.0) (2026-12-10)

The client now follows the SolidPing API up to v0.67.0.

### Features

* **api:** availability: planned maintenance can be left out of availability. An availability bucket gains a `maintenance` status and counts the probes taken during a maintenance window (`maintenanceChecks`, `maintenanceFailures`); a status page sets it with `excludeMaintenance` in its availability settings, and an organization for its dashboards with `availabilityExcludeMaintenance` (`getOrgSettings`, `updateOrgSettings`) ([#26](https://github.com/fclairamb/solidping-typescript/issues/26))
* **api:** SolidPing API bumped from v0.66.0 to [v0.67.0](https://github.com/fclairamb/solidping-typescript/commit/a5da3049841e4223c31d0c7754f308ffa99dd1de) ([#26](https://github.com/fclairamb/solidping-typescript/issues/26))

## [0.5.0](https://github.com/fclairamb/solidping-typescript/compare/v0.4.0...v0.5.0) (2026-12-08)

The client now follows the SolidPing API up to v0.66.0.

### Features

* **api:** teams: manage teams, their members and their rights on check groups (`listTeams`, `createTeam`, `getTeam`, `updateTeam`, `deleteTeam`, `addTeamMember`, `removeTeamMember`, `setTeamLink`, `removeTeamLink`, `listCheckGroupTeams`), and checks and check groups report whether the caller may edit them (`canEdit`) ([#24](https://github.com/fclairamb/solidping-typescript/issues/24))
* **api:** check groups: nest a group in another (`parentUid`), and get a free slug for a name (`suggestCheckGroupSlug`) ([#24](https://github.com/fclairamb/solidping-typescript/issues/24))
* **api:** incidents: a declared incident covers any number of checks and check groups (`checks`, `checkGroups`, `targets`), editable while it is open (`addIncidentTargets`, `removeIncidentTarget`) ([#24](https://github.com/fclairamb/solidping-typescript/issues/24))
* **api:** status pages: a component can aggregate checks picked by labels or by hand (`selector`, `ResourceSelector`) ([#24](https://github.com/fclairamb/solidping-typescript/issues/24))
* **api:** the dependency graph can include checks without dependencies (`includeIsolated`), and a super admin can preview the daily scheduling review (`getSchedulingReview`) ([#24](https://github.com/fclairamb/solidping-typescript/issues/24))
* **api:** SolidPing API bumped from v0.65.0 to [v0.66.0](https://github.com/fclairamb/solidping-typescript/commit/0864124ba7ba5d8617fed825b2a92cb7e03cd088) ([#24](https://github.com/fclairamb/solidping-typescript/issues/24))

## [0.4.0](https://github.com/fclairamb/solidping-typescript/compare/v0.3.0...v0.4.0) (2026-12-06)

The client now follows the SolidPing API up to v0.65.0.

### Features

* **api:** system: read the anonymous usage ping's state and its exact payload (`getUsage`, `UsageResponse`) ([#22](https://github.com/fclairamb/solidping-typescript/issues/22))
* **api:** status pages: configure the visitor subscription widget (`subscriptions` in a page's settings, `SubscriptionsSettings`, with `hidden` to hide it on the public page) ([#22](https://github.com/fclairamb/solidping-typescript/issues/22))
* **api:** `getCurrentUser` reports `credentialsEncryptionDisabled` to a super admin when stored secrets are not encrypted ([#22](https://github.com/fclairamb/solidping-typescript/issues/22))
* **api:** SolidPing API bumped from v0.64.0 to [v0.65.0](https://github.com/fclairamb/solidping-typescript/commit/ffe5a7d9c62bc80ddbd053b3331b8f4c9ac73bec) ([#22](https://github.com/fclairamb/solidping-typescript/issues/22))

## [0.3.0](https://github.com/fclairamb/solidping-typescript/compare/v0.2.0...v0.3.0) (2026-12-04)

The client now follows the SolidPing API up to v0.64.0.

### Features

* **api:** checks: reset a check's history before a date (`resetCheckHistory`), with `dryRun` to preview what would be deleted ([#20](https://github.com/fclairamb/solidping-typescript/issues/20))
* **api:** incidents: a publication and its updates declare the impact on each status page component (`components`, `ComponentImpact`: `degraded_performance`, `partial_outage`, `major_outage`), and report what changed (`componentChanges`); a page's rollup and its sections gain a `partial` status and `statusCounts` ([#20](https://github.com/fclairamb/solidping-typescript/issues/20))
* **api:** status pages: a section's display options live under `settings` (`columns`: 1, 2 or 3, and `collapsedByDefault`) ([#20](https://github.com/fclairamb/solidping-typescript/issues/20))
* **api:** an update appended to a publication no longer needs `bodyMarkdown` when it only changes component impacts ([#20](https://github.com/fclairamb/solidping-typescript/issues/20))
* **api:** SolidPing API bumped from v0.62.1 to [v0.64.0](https://github.com/fclairamb/solidping-typescript/commit/bab8572dbfc75c56695401629224ef8478fc358e) ([#20](https://github.com/fclairamb/solidping-typescript/issues/20))

## [0.2.0](https://github.com/fclairamb/solidping-typescript/compare/v0.1.0...v0.2.0) (2026-12-03)

The client now follows the SolidPing API up to v0.62.1.

### Features

* **api:** incidents: declare an incident by hand (`declareIncident`), and write its postmortem (`draftIncidentPostmortem` drafts it, `updateIncidentPostmortem` saves it) ([#10](https://github.com/fclairamb/solidping-typescript/issues/10))
* **api:** status pages: set a page's theme (`theme` in its settings) ([#10](https://github.com/fclairamb/solidping-typescript/issues/10)), and add many resources to a section in one call (`bulkCreateStatusPageResources`) ([#12](https://github.com/fclairamb/solidping-typescript/issues/12))
* **api:** agents: download an agent release (`downloadAgentRelease`) ([#12](https://github.com/fclairamb/solidping-typescript/issues/12)), list the sealing recipients (`listSealingRecipients`) and rotate an agent's sealing key (`rotateAgentSealingKey`) ([#13](https://github.com/fclairamb/solidping-typescript/issues/13))
* **api:** `getCheckStats` takes a `with` query parameter to return only the counts or only the availability ([#19](https://github.com/fclairamb/solidping-typescript/issues/19))
* **api:** SolidPing API bumped from v0.59 to v0.62.1: [v0.60.0](https://github.com/fclairamb/solidping-typescript/commit/15b2c2c4cb52ef4c37b0a736211fedcfc1cb9be6) ([#10](https://github.com/fclairamb/solidping-typescript/issues/10)), [v0.61.0](https://github.com/fclairamb/solidping-typescript/commit/42e36a7cb8b1ea599bd4ac1d7063ee070d46d62e) ([#12](https://github.com/fclairamb/solidping-typescript/issues/12)), [v0.62.0](https://github.com/fclairamb/solidping-typescript/commit/1a2b3492b33841befe9c3a5b4345a7c7b2ee93e8) ([#13](https://github.com/fclairamb/solidping-typescript/issues/13)), [v0.62.1](https://github.com/fclairamb/solidping-typescript/commit/ac6ede443a4aa4afbf457d672b2c3059727246be) ([#19](https://github.com/fclairamb/solidping-typescript/issues/19))

## 0.1.0 (2026-11-29)


### Features

* TypeScript SDK generated from SolidPing's OpenAPI spec ([#5](https://github.com/fclairamb/solidping-typescript/issues/5)) ([3a3d6eb](https://github.com/fclairamb/solidping-typescript/commit/3a3d6eb333f0911a8192073175473b15faed1ef3))
