# Security Specification - ESTOQUE

## 1. Data Invariants
- A User must have a valid role ('employee' or 'admin').
- A Shipment must be associated with the authenticated user who started it (employeeId).
- A Shipment cannot be finished unless the status is 'in_progress'.
- Only Admins can modify DailyConfigs, Docks, and Trucks.
- Employees can only update their own assigned Shipment's status and volumes.
- Operational TV Data can be updated by admins, or by employees specifically for decrementing `trucksToLoad`.

## 2. The "Dirty Dozen" Payloads (Deny List)
1.  **Identity Spoofing**: Creating a User document with a UID that doesn't match `request.auth.uid`.
2.  **Privilege Escalation**: A regular 'employee' trying to update their own role to 'admin'.
3.  **Cross-User Shipment Creation**: Creating a shipment with an `employeeId` belonging to another user.
4.  **Shipment Hijacking**: Updating a shipment owned by someone else.
5.  **State Shortcut**: Finishing a shipment without providing `volumesCount`.
6.  **Ghost Field Injection**: Adding `isVerified: true` to a user profile update.
7.  **Resource Poisoning**: Using a 2KB string as a Shipment ID.
8.  **Unauthorized List**: A regular user trying to list all users in the system.
9.  **Relational Orphan**: Creating a shipment for a non-existent employee record (checked via `exists`).
10. **Admin Bypass**: A regular user trying to modify `dailyConfigs`.
11. **Negative Inventory**: Setting `trucksToLoad` to -1 in TV settings.
12. **PII Leak**: A user reading another user's private info.

## 3. Vulnerability Analysis
- Blanket `isSignedIn()` reads on the `users` collection allow user scraping.
- Lack of strict key check in updates allows injecting arbitrary fields.
- No ID size validation allows potential resource exhaustion attacks.

## 4. Test Runner Plan
I will verify the rules against these payloads.
