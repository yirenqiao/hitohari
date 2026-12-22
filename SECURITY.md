# Security

**What this page can see.** Only what you type or drop into it. Files are read in the browser to compute a SHA-256 fingerprint and are then forgotten.

**What it stores.** After your first change, the desk is saved in this browser's local storage: evidence names, sizes, fingerprints, dates and your notes. "Start over" deletes it.

**What it sends.** Nothing. The Content-Security-Policy in `index.html` sets `default-src 'none'` and `connect-src 'none'`. There are no third-party scripts, fonts or analytics.

**What to know before using it with real data.** The page is a demonstration. It has no sign-in, no backup and no access control, and anyone who can use your browser profile can read the saved desk.

**Reporting a problem.** Please use "Report a vulnerability" in the Security tab of this repository.
