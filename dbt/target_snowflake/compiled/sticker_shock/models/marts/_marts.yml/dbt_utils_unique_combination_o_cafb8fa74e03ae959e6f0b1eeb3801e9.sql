





with validation_errors as (

    select
        hospital_id, service_id, setting
    from STICKER_SHOCK.marts.mart_hospital_service_prices
    group by hospital_id, service_id, setting
    having count(*) > 1

)

select *
from validation_errors


