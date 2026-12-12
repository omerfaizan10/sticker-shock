





with validation_errors as (

    select
        file_id, check_name
    from STICKER_SHOCK.intermediate.int_file_compliance_checks
    group by file_id, check_name
    having count(*) > 1

)

select *
from validation_errors


