





with validation_errors as (

    select
        hospital_id, service_id, setting, payer_family
    from STICKER_SHOCK.marts.mart_payer_service_prices
    group by hospital_id, service_id, setting, payer_family
    having count(*) > 1

)

select *
from validation_errors


