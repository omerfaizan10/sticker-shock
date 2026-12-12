
    
    

with all_values as (

    select
        record_type as value_field,
        count(*) as n_records

    from STICKER_SHOCK.bronze.mrf_records
    group by record_type

)

select *
from all_values
where value_field not in (
    'csv_row','json_item','json_modifier'
)


