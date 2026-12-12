
  
    

create or replace transient table STICKER_SHOCK.intermediate.int_rate_history_source
    

    
    
    
    
    as (-- Input to the price-history snapshot: clean rates collapsed to a natural key
-- that is stable across file versions (record numbers are not).
select
    md5(cast(coalesce(cast(hospital_id as TEXT), '_dbt_utils_surrogate_key_null_') || '-' || coalesce(cast(service_id as TEXT), '_dbt_utils_surrogate_key_null_') || '-' || coalesce(cast(setting_norm as TEXT), '_dbt_utils_surrogate_key_null_') || '-' || coalesce(cast(payer_name as TEXT), '_dbt_utils_surrogate_key_null_') || '-' || coalesce(cast(plan_name as TEXT), '_dbt_utils_surrogate_key_null_') || '-' || coalesce(cast(description as TEXT), '_dbt_utils_surrogate_key_null_') || '-' || coalesce(cast(modifiers as TEXT), '_dbt_utils_surrogate_key_null_') as TEXT)) as rate_key,
    hospital_id,
    service_id,
    setting_norm as setting,
    payer_name,
    plan_name,
    description as item_description,
    modifiers,
    max(file_id) as file_id,
    max(mrf_last_updated_on) as mrf_last_updated_on,
    min(negotiated_dollar) as rate_min,
    max(negotiated_dollar) as rate_max,
    count(*) as line_count
from STICKER_SHOCK.intermediate.int_rate_lines_validated
where is_mart_eligible
group by 2, 3, 4, 5, 6, 7, 8
    )
;


  