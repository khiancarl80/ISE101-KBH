# Week 17 Test Case Matrix

Status values: `Pass`, `Fail`, or `Blocked`.

| ID | Test scenario | Expected result | Actual result/status | Evidence / notes |
| --- | --- | --- | --- | --- |
| TC-01 | Register or sign in with a valid test account | User reaches the authorized app area | Blocked until credentials are provided | Requires the configured Supabase test account |
| TC-02 | Open a protected route while signed out | Protected route redirects or blocks access | Blocked until navigation test | Expo Router auth guards |
| TC-03 | Create and update a cloud task | Updated data appears after refresh or reopen | Blocked until Supabase test run | |
| TC-04 | Attempt cross-user access | Unauthorized record is not visible or editable | Blocked until a second test account is available | |
| TC-05 | Create a local SQLite task and restart | Local task remains available | Blocked until device run | |
| TC-06 | Create a pending change while offline | UI identifies the change as pending/local | Blocked until device run | |
| TC-07 | Reconnect and retry synchronization | Pending records become synced without duplicates | Blocked until device run | |
| TC-08 | Deny a device permission | No permission-based action is available because share uses no permission | Pass | The Week 15 share integration does not request a device permission |
| TC-09 | Cancel an image/notification action | No cancellation action in this app; share cancellation leaves no false success | Blocked until share-sheet test | |
| TC-09B | Cancel the announcement share sheet | App reports cancellation and does not claim success | Blocked until device run | |
| TC-10 | Use key screens at narrow and wide widths | Content remains readable and controls remain usable | Pass in static validation; blocked for device viewport evidence | Responsive layout and max-width containers are present |
| TC-11 | Log out and sign in as another user | Private local and cloud data are isolated | Blocked until two test accounts are available | |
| TC-12 | Trigger an invalid form submission | Validation explains how to correct input | Pass | Task and announcement forms retain field or action feedback |

## Highest-priority integration defects

1. **Manual device and service validation is blocked** - Credentials, network,
   permissions, and physical-device behavior are required for TC-01 through
   TC-07, TC-09B, and TC-11. Severity: High. Workaround: use the documented
   in-app states and two Supabase test accounts.
2. **No automatic connectivity detection or background sync** - Offline edits
   remain pending until **Sync Now** is pressed. Severity: Medium. This is a
   documented prototype limitation, not a silent data-loss state.
3. **Last-write-wins conflict limitation** - The cloud schema has no version
   column, so simultaneous offline edits can overwrite another pending or cloud
   update. Severity: Medium.
