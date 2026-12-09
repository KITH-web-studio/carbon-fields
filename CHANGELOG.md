# Changelog

[Русский](CHANGELOG.ru.md)

## 3.6.11.38

- List invalid fields and their settings sections, including nested entries, with links that reveal each field.

## 3.6.11.37

- Preserve the term query clause keys when building association choices, fixing WooCommerce PHP warnings in the editor.

## 3.6.11.36

- Show the Polylang language code before post and term labels in association fields, including search results and selected items.

## 3.6.11.35

- Create and select related posts or their Polylang translations directly in association and relationship fields.
- Search declared text fields from the WordPress post list with exact or prefix matching and container access checks.
- Synchronize localized linked IDs through Polylang, including links in complex rows with persistent IDs.
- Add Russian and Ukrainian dialog translations and English and Russian examples for the three APIs.

## 3.6.11.34

- Extend registered field definitions, including fields in nested complex groups, through PHP. Inserted fields inherit the anchor's tab or settings section and its access rules.
- Create or update posts by a unique external ID with `carbon_upsert_post()`. Concurrent calls for the same ID use the same record.
- Generate typed readers for PHPStan and IDEs with `wp carbon-fields generate-types`, including nested complex row types.
- Add English and Russian examples for all three APIs.

## 3.6.11.33

- Combine inclusive price bounds into a single `BETWEEN` condition when parsing filters or building a post query.
- Cache facet results and invalidate them after changes to posts, metadata or taxonomies.
- Document the facet cache and the benchmark with 20,000 posts in English and Russian.

## 3.6.11.32

- Calculate catalog facet counts and decimal ranges across matching posts.
- Parse declared URL filters into validated `WP_Query` conditions.
- Create posts with validated Carbon Fields values and apply the final status after the fields save.
- Cache template fragments and invalidate them when watched post fields or theme options change.
- Render escaped links with current permalinks and safe new-tab attributes. Add English and Russian PHP recipes for all five APIs.

## 3.6.11.31

- Filter and sort posts in `WP_Query` by declared field names. Numeric comparisons preserve decimal precision and distinguish a stored zero from a blank value.
- Resolve the selected label of a `select` from PHP, including dependent choices in complex rows.

## 3.6.11.30

- Add dependencies between post choices and sibling fields, with opt-in lookup by post meta.
- Add per-item captions and links for media galleries and an opt-in media picker scope for the current post.
- Add a calendar date range field and an inclusive PHP range check.
- Fix horizontal dragging in media galleries so captions and links move and save with their images.

## 3.6.11.29

- Source select options from shared theme-option rows using UUIDs.
- Let editors hide individual complex rows from site output while retaining their content.
- Pack large theme options forms into a validated payload.
- Add text template fields with declared variables, live previews and PHP rendering helpers.
- Add a compact text list with keyboard insertion, row actions and optional Media Library icons.

## 3.6.11.28

- Read selected fields for one or many posts in batches, with optional attachment preloading.

## 3.6.11.27

- Add PHP-declared editor actions with a preview in the post editor and WooCommerce Product data.
- Add opt-in persistent complex row IDs and allow PHP row updates and removals by UUID.

## 3.6.11.26

- Add native WooCommerce Product data tabs/panels with configurable priority, variation fields and permission-aware saving.
- Add business hours, tables, relationships with link data, trees, image hotspots, responsive images and regional geofences.
- Draw geofences with bundled Leaflet and OpenStreetMap tiles, without an API key.
- Use compact icons for removing field items and moving rows in tables and trees.
- Keep the add-interval action below business hours on both open and closed days, and align responsive image previews and controls.
- Add opt-in unique post values, committed field-change events, remote select search, input masks/normalization and validated container steps.
- Add atomic post-field updates, complex row helpers and same-row queries, field-set factories, complex templates and media metadata/output/validation helpers.
- Keep nested structured fields compatible with lazy complex rows and changed-only metadata saving; add English/Russian guides and regression coverage.

## 3.6.11.25

- Add opt-in Quick Edit and Bulk Edit for text, numbers, and standalone select fields in the WordPress post list.
- Validate submitted values and check post and container permissions before saving. Bulk Edit reports updated and skipped posts.
- Document the PHP options and add Russian and Ukrainian translations for the editing controls and notices.

## 3.6.11.24

- Add PHP declarations for post list columns with numeric and text sorting, select filters, and container permission checks.
- Add a searchable taxonomy field that saves native WordPress term assignments.
- Document both features with PHP examples in English and Russian.

## 3.6.11.23

- Add a visual row picker for complex fields with searchable labels and descriptions, optional thumbnails, and an icon-only close control.
- Add the button group and range fields for single-choice settings and precise numeric input.
- Add opt-in bidirectional relationships between posts with permission checks, transactional writes, and revision support.

## 3.6.11.22

- Restore REST writes using legacy PHP field values, including numeric media IDs, structured associations, map coordinates, and complex rows with the legacy group key.
- Keep WordPress and container permissions, content filtering, and declared field validation in force for these requests.

## 3.6.11.21

- Enforce container permissions and validation for Carbon Fields REST requests, including fields registered on WordPress core routes.
- Restrict relationship lookups and revision comparisons and restores to data the current user can access.
- Require the WordPress permission to save unfiltered HTML for script settings and isolate oEmbed previews from the editor.
- Restrict the block preview route to matching Carbon Fields blocks and update the bundled Lodash to 4.18.1.

## 3.6.11.20

- Set WordPress capabilities for theme settings pages and individual sections, including inherited access for subsections.
- Declare server-side field validation in PHP for theme settings and post metadata. The editor opens the field that needs attention, including nested rows and tabs.
- Show theme settings sections conditionally while preserving values entered in hidden sections.
- Add a searchable icon field with support for Dashicons and developer-supplied SVG URLs.

## 3.6.11.19

- Add a link field for published site content or external HTTP and HTTPS URLs, with an optional label and new-tab setting.
- Search internal links in the active Polylang language and resolve current permalinks from stored post IDs.

## 3.6.11.18

- Add an opt-in theme settings panel with sections, permalinks, field search, a sticky save bar, and sidebar panels.
- Add code, typography, and CSS measurement fields, plus a searchable multiselect layout for association fields.
- Require permission and a valid nonce to create or delete widget areas.

## 3.6.11.17

- Enable keyboard-accessible option search on individual select fields, including dependent selects.

## 3.6.11.16

- Define dependent select options in PHP and update the choices independently within each complex row.

## 3.6.11.15

- Add optional tabs per complex row type and reveal the row and tabs containing a required field error.

## 3.6.11.14

- Move a row before or after a search result in vertical complex tabs and undo the last move.
- Load Russian and Ukrainian translations in the editor according to the WordPress profile language and translate the remaining interface messages.

## 3.6.11.13

- Search vertical complex tabs by row title or position and open a result with the keyboard.
- Show matches in a dropdown anchored to the search field.

## 3.6.11.12

- Restore the last removed complex row in place with all of its nested values.

## 3.6.11.11

- Add `copy_once`, `sync`, and `independent` policies for top-level post fields in Polylang translations.
- Allow individual theme options to use a shared value across all languages.
- Keep newer shared values when an older editor tab saves edits to other fields.
- Apply synchronized post field changes and revision restores across translations in a transaction.

## 3.6.11.10

- Add language-specific theme options and shared fallback values for Polylang.
- Allow PHP and REST callers to select the language of a theme option.

## 3.6.11.9

- Load complex editors on demand and submit large post field forms in a single payload.
- Improve media previews and the active tab indicator for vertical complex layouts.
- Check GitHub releases for standalone plugin updates.

See [GitHub Releases](https://github.com/KITH-web-studio/carbon-fields/releases) for published assets and earlier release notes.
