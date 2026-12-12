





with validation_errors as (

    select
        file_id, record_type, record_index
    from STICKER_SHOCK.bronze.mrf_records
    group by file_id, record_type, record_index
    having count(*) > 1

)

select *
from validation_errors


