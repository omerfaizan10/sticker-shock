{{
  config(
    materialized='incremental',
    incremental_strategy='delete+insert',
    unique_key='hospital_id',
    on_schema_change='append_new_columns'
  )
}}
-- Clean payer-specific negotiated dollar rates for the shoppable services.
-- Incremental by hospital: when a hospital publishes a new file version, all of
-- its rows are replaced (delete+insert on hospital_id); other hospitals are untouched.
-- Price history across versions lives in the snap_negotiated_rates snapshot.
with v as (
    select * from {{ ref('int_rate_lines_validated') }}
    where is_mart_eligible
    {% if is_incremental() %}
      and file_id not in (select distinct file_id from {{ this }})
    {% endif %}
)

select
    v.rate_line_id,
    v.hospital_id,
    v.file_id,
    v.mrf_last_updated_on,
    v.service_id,
    v.service_code,
    v.service_code_type,
    v.code_type_published,
    v.description as item_description,
    lower(v.setting_norm) as setting,
    v.modifiers,
    v.payer_name,
    v.plan_name,
    p.payer_family,
    p.market_hint,
    lower(v.methodology_norm) as methodology,
    v.negotiated_dollar,
    v.negotiated_percentage,
    v.gross_charge,
    v.discounted_cash,
    v.deidentified_min,
    v.deidentified_max,
    v.warn_dollar_outside_file_minmax as flag_outside_file_minmax,
    v.source_format,
    v.layout
from v
left join {{ ref('int_payers') }} as p
    on v.payer_name = p.payer_name
