
    
    

select
    file_id as unique_field,
    count(*) as n_records

from STICKER_SHOCK.bronze.mrf_files
where file_id is not null
group by file_id
having count(*) > 1


