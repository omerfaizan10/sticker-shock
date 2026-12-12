-- Daily time spine required by the semantic layer (MetricFlow).
{{ config(materialized='table') }}
select cast(d.date_day as date) as date_day
from ({{ dbt.date_spine('day', "cast('2023-01-01' as date)", "cast('2028-12-31' as date)") }}) as d
