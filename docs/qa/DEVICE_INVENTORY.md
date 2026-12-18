# QA device inventory

The adjacent CSV is the structured source of record. It contains zero confirmed devices. Its `PENDING` template row is a placeholder.

## Rules

- Use a stable `inventory_id` free of personal information.
- `status=VERIFIED` requires physical inspection and records for hardware, OS, browser, GPU/WebGL, responsible role and verification date.
- Recheck the device after a major OS or browser upgrade.
- Measure WebGL capabilities in the browser. Device model alone is insufficient.
- Identify cloud devices in `location` and `notes`.
- Exclude serial numbers and advertising identifiers.

A performance profile becomes measurable when linked to a `VERIFIED` device. Product and QA then approve the support matrix separately from the technical device check.
