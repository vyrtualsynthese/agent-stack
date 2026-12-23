# Paperless tool index

Every tool is on the `paperless` MCP server unless noted. Signatures shown are the verified ones for
the common calls; a tool without a signature takes an id or a filter object matching the server's
schema and returns the API object(s). Prefer `update_document` over bulk for a single document, and
always verify a queued task with `list_tasks`.

## Contents

- [Find and read](#find-and-read)
- [Edit and bulk edit](#edit-and-bulk-edit)
- [Upload, actions and notes](#upload-actions-and-notes)
- [Versions and trash](#versions-and-trash)
- [Taxonomy](#taxonomy)
- [Automation and views](#automation-and-views)
- [Sharing and email](#sharing-and-email)
- [Tasks and background work](#tasks-and-background-work)
- [Administration and system](#administration-and-system)
- [REST fallback](#rest-fallback)

## Find and read

```ts
get_documents({ ids: number[], max_content_length?: number })
search_documents({ query: string, db_only?: boolean })
get_document({ id })
get_document_content({ id, max_length?: number })
get_document_metadata({ id })
get_document_root({ id })            // root document id for a version (Paperless-ngx 3.0+)
```

Related: `list_documents`, `get_documents_by_correspondent`, `get_document_thumbnail`,
`get_document_history`, `find_document_pages` (which pages contain a snippet), `get_document_share_links`,
`search_autocomplete`, `monthly_summary`, `yearly_document_check`, `get_statistics`, `get_selection_data`.

## Edit and bulk edit

```ts
update_document({
  id: number,
  title?: string,
  correspondent?: number | null,
  document_type?: number | null,
  storage_path?: number | null,
  tags?: number[],              // replaces the tag list
  archive_serial_number?: number | null,
  created?: string,
  custom_fields?: Array<{ field: number, value?: unknown }>,
})
bulk_edit_documents({
  documents: number[],
  method: string,
  parameters?: Record<string, unknown>,
})
bulk_tag_by_content({ query: string, tag_id: number, dry_run?: boolean })
```

Bulk methods and their `parameters`:

| method | parameters |
|---|---|
| `set_correspondent` | `{ correspondent: id }` |
| `set_document_type` | `{ document_type: id }` |
| `set_storage_path` | `{ storage_path: id }` |
| `add_tag` / `remove_tag` | `{ tag: id }` |
| `modify_tags` | `{ add_tags: number[], remove_tags: number[] }` |
| `modify_custom_fields` | `{ add_custom_fields: { field_id: value }, remove_custom_fields: number[] }` |
| `set_permissions` | `{ set_permissions?, owner?, merge? }` |
| `delete` | none |
| `reprocess` | `{ remote_ocr?: boolean }` |

Bulk operations run asynchronously and may return a `task_id`; check it with `list_tasks`.
`bulk_tag_by_content` tags every search hit, so run it with `dry_run: true` first and show the user
the count before tagging.

## Upload, actions and notes

```ts
upload_from_url({ url, title?, correspondent?, document_type?, storage_path?, tags? })
add_document_note({ id, note, format?: "plain" | "markdown" })
get_document_notes({ id })
reprocess_documents({ documents?: number[], all?: boolean, filters?, excluded_documents?, remote_ocr? })
merge_documents({ documents: number[], metadata_document_id?, delete_originals?, archive_fallback? })
auto_classify_document({ id, apply_correspondent?, apply_document_type?, apply_tags?, apply_storage_path? })
process_inbox({ limit? })             // returns proposals; applies nothing
```

Related: `upload_from_url`, `get_document_ai_suggestions`, `get_document_suggestions`,
`edit_pdf_document`, `rotate_documents`, `merge_documents_as_versions`, `remove_document_password`,
`delete_document`, `delete_document_note`, `run_zone_ocr`, `run_zone_ocr_documents`.

## Versions and trash

- `merge_documents_as_versions` — make documents file versions of a root (irreversible; root keeps
  metadata; absorbed documents lose their ASN).
- `delete_document_version` — delete a non-root version.
- `set_document_version_label` — label a version.
- `list_trash`, `restore_from_trash`, `empty_trash` (permanent, supports omitting `documents` to
  empty the whole trash).

## Taxonomy

Read: `list_tags`, `get_tag`, `list_correspondents`, `get_correspondent`, `list_document_types`,
`get_document_type`, `list_storage_paths`, `get_storage_path`, `list_custom_fields`, `get_custom_field`.
Write: `create_*`, `update_*`, `delete_*` for each.

```ts
create_correspondent({ name, match?, matching_algorithm?, is_insensitive? })
create_tag({ /* name, match?, matching_algorithm?, is_insensitive?, parent?, is_inbox_tag? */ })
```

`matching_algorithm`: 1 any, 2 all, 3 exact/literal, 4 regex, 5 fuzzy, 6 auto. Tags also support
`is_inbox_tag` and `parent` (nested tags, max depth 5). Bulk permission changes use
`bulk_set_object_permissions` for `tags`, `correspondents`, `document_types` or `storage_paths`.

## Automation and views

- Workflows: `list_workflows`, `get_workflow`, `create_workflow`, `update_workflow`,
  `delete_workflow`, `run_workflow`.
- Saved views: `list_saved_views`, `get_saved_view`, `create_saved_view`, `update_saved_view`.
- OCR templates: `list_ocr_templates`, `get_ocr_template`, `create_ocr_template`,
  `update_ocr_template`, `delete_ocr_template`, `test_ocr_zone`, `test_ocr_zone_image` variants,
  `run_zone_ocr`, `run_zone_ocr_documents`.
- Mail: `list_mail_accounts`, `get_mail_account`, `create_mail_account`, `update_mail_account`,
  `create_mail_rule`, `update_mail_rule`, `test_mail_account`, `process_mail_account`,
  `list_mail_rules`, `list_processed_mail`.

## Sharing and email

`create_share_link`, `list_share_links`, `get_share_link`, `list_share_link_bundles`,
`create_share_link_bundle`, `get_share_link_bundle`, `rebuild_share_link_bundle`,
`email_document`, `email_documents`. A share link or email sends the file outside Paperless; confirm
the recipient and expiry first.

## Tasks and background work

`list_tasks`, `get_active_tasks`, `get_task_status_counts`, `get_task_summary`, `acknowledge_tasks`,
`run_task`.

## Administration and system

`get_config`, `update_config`, `get_status`, `get_profile`, `get_release_notes`, `get_remote_version`,
`get_log`, `list_logs`, `get_ui_settings`, users/groups (`list_users`, `get_user`, `create_user`,
`update_user`, `list_groups`, `get_group`, `create_group`, `update_group`), `get_document_metadata`.

## REST fallback

If the MCP server is unavailable, the same operations exist on `/api/`:

- Search: `/api/documents/?query=<syntax>`, `/api/documents/?text=`, `?title_search=`,
  `?more_like_id=1234`, `?has_duplicates=true`.
- Bulk documents: `POST /api/documents/bulk_edit/` with `{ documents, method, parameters }`.
- Tasks: `/api/tasks/?task_id=<uuid>`.
- Auth: `Authorization: Token <token>` from My Profile in the Web UI.
