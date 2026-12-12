
  
    

create or replace transient table STICKER_SHOCK.intermediate.int_rate_lines
    

    
    
    
    
    as (-- All rate lines from the current file of every hospital, CSV and JSON, in one shape.
with unioned as (
    select 'csv' as source_format, *, cast(null as varchar) as gross_nonstandard_raw
    from STICKER_SHOCK.intermediate.int_csv_rate_lines
    union all
    select 'json' as source_format,
        file_id, hospital_id, layout, record_index, charge_index, description, setting,
        modifiers, gross_raw, cash_raw, min_raw, max_raw, generic_notes, payer_index, payer_name,
        plan_name, dollar_raw, percentage_raw, algorithm_raw, methodology_raw, median_raw,
        p10_raw, p90_raw, count_raw, estimated_raw, payer_notes, gross_nonstandard_raw
    from STICKER_SHOCK.intermediate.int_json_rate_lines
)

select
    md5(cast(coalesce(cast(file_id as TEXT), '_dbt_utils_surrogate_key_null_') || '-' || coalesce(cast(record_index as TEXT), '_dbt_utils_surrogate_key_null_') || '-' || coalesce(cast(charge_index as TEXT), '_dbt_utils_surrogate_key_null_') || '-' || coalesce(cast(payer_index as TEXT), '_dbt_utils_surrogate_key_null_') || '-' || coalesce(cast(payer_name as TEXT), '_dbt_utils_surrogate_key_null_') || '-' || coalesce(cast(plan_name as TEXT), '_dbt_utils_surrogate_key_null_') as TEXT)) as rate_line_id,
    *
from unioned
    )
;


  