





with validation_errors as (

    select
        rate_line_id, service_id
    from STICKER_SHOCK.marts.fct_negotiated_rates
    group by rate_line_id, service_id
    having count(*) > 1

)

select *
from validation_errors


