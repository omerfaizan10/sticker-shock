
    
    

with all_values as (

    select
        status as value_field,
        count(*) as n_records

    from STICKER_SHOCK.bronze.download_log
    group by status

)

select *
from all_values
where value_field not in (
    'ok','cached','http_error','network_error','not_in_txt','skipped_too_large','skipped_disk_budget','empty_body','html_instead_of_mrf'
)


