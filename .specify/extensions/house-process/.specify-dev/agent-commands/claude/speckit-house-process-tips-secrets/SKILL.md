---
name: speckit-house-process-tips-secrets
description: 'Agent tips for handling secrets: never printing a secrets file''s lines, taking secrets from a file, no PowerShell pipes into gh secret set, keeping throwaway probes to what they may print, wrangler secret bulk, wrangler dev printing --env-file values, and Cloudflare''s token prefixes; and a final newline before appending to a secrets file. Read before reading, checking or setting any token, key or credential.'
compatibility: Requires spec-kit project structure with .specify/ directory
metadata:
  author: Alex Webber
  source: house-process:commands/speckit.house-process.tips-secrets.md
  version: 0.35.0
user-invocable: true
disable-model-invocation: false
---

# Agent tips: Secrets

Technical lessons for the coding agent in this area, each naming the project that learned it.
Read them before working here. A new lesson in this area goes to the project's *Upstream
candidates* in the moment, and the lesson harvest adds it here.

- **Never print any part of a secrets file's lines.** A shape check that assumed `KEY=value`
  printed whole `Key: value` lines as "keys", leaking four credentials into the transcript.
  Print line numbers, a fixed label for known keys, and value lengths only. Treat a line you
  can't parse as unparsed, not as a key.
- **Secrets helpers accept a file path** as well as a hidden prompt (owners often prefer a temp
  file). Shape-check it without echoing, set the secrets, and remind the owner once to delete it.
- **Never pipe a secret from Windows PowerShell 5.1.** It adds a BOM to a native program's stdin,
  so `$key | gh secret set NAME` stored U+FEFF before the value. `gh` reports success and a
  secret can't be read back, so only its first real use showed it: a `UnicodeEncodeError` sending
  the header on Actions, while the local copy worked. Use `gh secret set NAME --body $value`, or
  a BOM-less file with Bash's `<`.
- **"Print only X" throwaway scripts drift.** A keys-only probe of a live API also printed value
  types and a status code. No value leaked, but write the print statement to exactly what the
  rule allows.
- **Set several Worker secrets from a file with `wrangler secret bulk <file.json>`,** the file
  gitignored and written by a script that never prints it. One command and nothing echoed;
  deleting the Worker deletes its secrets. (2026-12-06, wrangler 4.171.0.)
- **`wrangler dev --env-file <file>` prints the values in its bindings table.** A raw log of a
  run held them. Filter the output, never keep a raw `wrangler dev` log, and check the table of
  any other way of passing secrets before relying on it. (2026-12-06, wrangler 4.171.0.)
- **Cloudflare API tokens now carry prefixes** (`cfut_`, `cfat_`, `cfk_`, `cfoat_`), and older
  40-character tokens still work, so a secret scan matches both. (2026-12-09, family-admin.)
- **Check for a final newline before appending to a secrets or settings file.** An append
  (`Add-Content`, `>>`) joined the new entry onto the last key's line, because the file didn't end
  in a newline; a listing of names only caught it before anything read the key. Read the last
  byte first and add a newline if it's missing, then confirm the line count went up by one,
  listing names, never values.