# Paperless search syntax

Pass the query string to `paperless:search_documents` (`query`) or to the REST fallback
`/api/documents/?query=...`. The syntax is Paperless-ngx's own, not a generic SQL/Lucene dialect.

## Contents

- [Combining terms](#combining-terms)
- [Field search](#field-search)
- [Wildcards](#wildcards)
- [Dates](#dates)
- [Custom fields, notes and barcodes](#custom-fields-notes-and-barcodes)
- [How matching behaves](#how-matching-behaves)
- [Worked recipes](#worked-recipes)

## Combining terms

```text
shopname AND (product1 OR product2)
invoice NOT draft
"quick brown fox"
```

- `AND`, `OR` and `NOT` must be uppercase. Parentheses group terms.
- Terms with no operator between them are combined with AND.
- Quotes match an exact phrase in that word order.
- A leading `-` does **not** exclude: `invoice -secret` finds documents containing both words.
  Always use `invoice NOT secret`.

## Field search

```text
type:invoice tag:unpaid
correspondent:"acme corp"
tag:bills,unpaid
asn:[50 to 150]
checksum:9f86d081*
```

| field | matches |
|---|---|
| `title` | title |
| `content` | OCR / extracted text |
| `correspondent` | correspondent name |
| `document_type` or `type` | document type name |
| `storage_path` or `path` | storage path |
| `tag` | tag name |
| `original_filename` | the filename the file was consumed with |
| `asn` | archive serial number |
| `page_count` | page count |
| `num_notes` | number of notes |
| `checksum` | original file checksum (lowercase; prefix with `*` for a partial match) |
| `created` | the document's own date |
| `added` | when it entered Paperless |
| `modified` | when it was last modified |

- A field applies only to the word immediately after it; quote multi-word values.
- `tag:a,b` requires **every** listed tag (AND, not OR).
- `asn`, `page_count` and `num_notes` are numeric and accept ranges, not wildcards.
- `checksum` matches the complete hash, unless a wildcard is added.

## Wildcards

```text
invoice*
title:Invoice*
20[12]?
20[!0]?
```

- `*` is any run of characters, `?` is exactly one.
- `[12]` is a character set/range, `[!...]` is the negation; brackets only act when the value also
  contains `*` or `?` (a single-character range like `title:200[1-9]` is rejected unless a wildcard
  is present: `title:200[1-9]*`).
- With a stemmer, prefixes can miss: try a shorter prefix (`organi*` instead of `organizat*`).

## Dates

```text
added:yesterday
modified:"previous month"
created:[2005 to 2009]
added:[-1 week to now]
```

- Keywords cover a whole period: `today`, `yesterday`, `tomorrow`, `previous week`, `this month`,
  `previous month`, `previous quarter`, `this year`, `previous year`.
- `created:2005`, `created:2005-01`, `created:2005-03-04` hit that year, month or day.
- `added:january` hits that month in the current year; `added:"12 december 2019"` and
  `added:"2005-01-01T00:00:00Z"` need quotes.
- Ranges take two bounds in square brackets; a bound is any form above or a relative time such as
  `-1 week`, `now-7d` or `now`. Quote a bound with single quotes if needed
  (`added:['-1 week' to now]`); double quotes are rejected.
- Relative times and `now`/`noon`/`midnight` work **only as range bounds**. `added:"-1 week"`
  means one instant and finds nothing. A bare weekday and `3 days ago` are not supported.

## Custom fields, notes and barcodes

```text
custom_fields.value:policy
custom_fields.name:"Contract Number"
custom_fields.name:Insurance custom_fields.value:policy
notes.user:alice
notes.note:reminder
barcodes.value:DE89370400440532013000
barcodes.format:qrcode
```

- `custom_fields.value` matches any custom field value; `custom_fields.name` matches the field
  name; `custom_fields:` is shorthand for `custom_fields.value:`.
- `notes.note` / `notes.user` search note content and author; bare `notes:` means `notes.note:`.
- `barcodes:` is shorthand for `barcodes.value:`.
- Custom date fields do not accept relative date syntax; use the Web UI filters for dates.

## How matching behaves

- Word-order independent; accent-insensitive; separators and punctuation are stripped, so a partial
  number like `1312` finds `A-1312/B`.
- Plain search covers title, content, correspondent, type and tags. Notes, custom fields and
  barcodes need their field prefix.
- An unknown field name is treated as ordinary text.
- Results are scored; fuzzy matching is optional server-side and ranks near misses below exact
  matches.

## Worked recipes

All EDF invoices dated in 2026:

```text
correspondent:EDF type:Facture created:[2026-01-01 to 2026-12-31]
```

Check the French/English type variants first (`type:Facture OR type:Invoice`) if the instance
mixes both. Documents added in the last week:

```text
added:[-1 week to now]
```

Documents with an inbox tag (when one exists):

```text
tag:inbox
```

Tagged invoices missing a correspondent:

```text
type:invoice tag:invoices NOT correspondent:*
```

Find a duplicate by checksum prefix (read the checksum from the document metadata):

```text
checksum:9f86d081*
```

Find a contract number stored in a custom field:

```text
custom_fields.name:"Contract Number" custom_fields.value:A-1312
```
