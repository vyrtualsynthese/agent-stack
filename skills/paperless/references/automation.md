# Paperless automation and organisation

Load this when changing how documents are classified automatically, rather than fixing one document.

## Contents

- [Matching](#matching)
- [Workflows](#workflows)
- [OCR templates](#ocr-templates)
- [Custom fields](#custom-fields)
- [Saved views](#saved-views)
- [Mail consumption](#mail-consumption)
- [File names and storage paths](#file-names-and-storage-paths)

## Matching

Tags, correspondents, document types and storage paths each carry a `match` pattern and a
`matching_algorithm`:

| value | algorithm | behaviour |
|---|---|---|
| 1 | Any | any word in `match` appears; quote multi-word phrases |
| 2 | All | every word appears, any order |
| 3 | Exact / literal | `match` appears exactly as written |
| 4 | Regex | `match` is a regular expression |
| 5 | Fuzzy | partial-ratio match on the label text |
| 6 | Auto | neural classifier learned from existing documents |

Notes for `Auto`: the network retrains hourly, ignores documents carrying an inbox tag (so clear
the inbox tag before it can learn), needs enough positive and negative examples, and cannot learn
labels like `TODO` with no textual signal. Changes to documents are not reflected until the next
training pass.

## Workflows

A workflow has one or more triggers and sequential actions; order is by sort order. Assignment
actions override earlier ones, except tags, custom fields and permissions, which merge.

Triggers:

1. **Consumption started** — before consumption; filters can use source (mail, consumption folder,
   API), file path, filename, mail rule.
2. **Document added** — after consumption and matching; filters use content, type, tags, etc.
3. **Document updated** — on edits; same filters plus content matching.
4. **Scheduled** — runs hourly at :05 on a document date (added, created, updated or a date custom
   field) with a positive/negative day offset.
5. **Manual** — only when explicitly run against chosen documents (`run_workflow`).

Actions cover setting correspondent, document type, storage path, tags, custom fields, title,
created date, ASN, permissions/owner, and sending email or webhook calls. Workflows are currently
empty on this instance; create one with `create_workflow` only when the user wants a standing rule
and confirm the filters before enabling it. Test with a manual run on one document first.

## OCR templates

An OCR template reads fixed zones and writes them to a custom field, title, ASN or created date. It
runs automatically when its matching rule matches a new document, before `Document Added` workflows
run; a disabled or non-matching template can still be run manually (`run_zone_ocr`,
`run_zone_ocr_documents`). Manual and bulk zone OCR **overwrite** the fields they fill; an empty zone
leaves the field unchanged. Templates use the currently selected file version.

## Custom fields

Create with `create_custom_field`; the data type is fixed once set and one field name cannot be
assigned twice to the same document. Types: Text, Boolean, Date, URL, Integer, Number, Monetary
(ISO 4217 code + two decimals, e.g. `USD12.30`), Document Link (symmetrical link), Select.
Attach/remove through `update_document`'s `custom_fields` or bulk `modify_custom_fields`. Search
them only with `custom_fields.name:` / `custom_fields.value:`; custom date fields do not support
relative date ranges.

## Saved views

`create_saved_view` stores a named filter for the dashboard. The recommended set is an inbox view,
a TODO view and one view per recurring collection. Saved views are currently empty on this
instance; ask before creating new ones, and give them plain names the user will recognise.

## Mail consumption

Mail accounts and rules are managed in the Web UI or through `create_mail_account`,
`create_mail_rule`, `update_mail_rule`, `test_mail_account` and `process_mail_account` (trigger an
immediate fetch). A rule fetches matching messages, consumes matching attachments and runs its
post-action on messages that produced a document. Only matching messages are checked, once.

## File names and storage paths

Storage paths and filename formats are server settings, not document metadata; see `get_config` and
`update_config` before changing them. Paperless always keeps the original file; archived versions are
stored beside it. Changing a filename format or storage path affects future documents and, when
reprocessed, existing ones — confirm before a bulk reprocess.
