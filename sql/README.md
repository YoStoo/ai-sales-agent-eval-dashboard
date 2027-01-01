# SQL

The dashboard uses SQLite in local development and on published hosting. The schema lives in `sql/schema.sql`. Readable queries live in `sql/sqlite/queries/`.

On startup the app opens the SQLite file, applies the schema, and seeds the 30 scenarios plus the simulated Prompt A vs Prompt B runs if the database is empty. If `data/real-eval-results.json` is present, the app also loads that saved live Claude run. If the app directory is read-only, the SQLite file is created under the system temp directory.

Every dashboard number comes from these queries:

- `kpi_by_prompt.sql` builds the Prompt A vs Prompt B KPI cards.
- `scores_by_category.sql` feeds the category chart.
- `failure_root_causes.sql` feeds the failure chart.
- `conversation_list.sql` and `conversation_detail.sql` power the QA inspector.
- `pass_flags.sql` supplies the two-proportion winner test.
- `weekly_metrics.sql` supplies the weekly QA summary.
