
    
    

with all_values as (

    select
        layout as value_field,
        count(*) as n_records

    from (select * from STICKER_SHOCK.staging.stg_hpt__mrf_files where parse_status = 'parsed') dbt_subquery
    group by layout

)

select *
from all_values
where value_field not in (
    'cms_csv_tall','cms_csv_wide','cms_json','non_cms_csv'
)


