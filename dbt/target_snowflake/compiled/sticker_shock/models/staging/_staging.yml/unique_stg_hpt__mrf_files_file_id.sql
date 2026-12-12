
    
    

select
    file_id as unique_field,
    count(*) as n_records

from STICKER_SHOCK.staging.stg_hpt__mrf_files
where file_id is not null
group by file_id
having count(*) > 1


