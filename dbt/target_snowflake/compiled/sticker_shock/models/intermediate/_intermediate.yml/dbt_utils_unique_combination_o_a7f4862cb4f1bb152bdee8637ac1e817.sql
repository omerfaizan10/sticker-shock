





with validation_errors as (

    select
        rate_line_id, service_id
    from STICKER_SHOCK.intermediate.int_rate_lines_validated
    group by rate_line_id, service_id
    having count(*) > 1

)

select *
from validation_errors


