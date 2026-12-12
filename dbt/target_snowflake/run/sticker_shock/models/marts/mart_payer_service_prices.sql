
  
    

create or replace transient table STICKER_SHOCK.marts.mart_payer_service_prices
    

    
    
    
    
    as (-- Per hospital, service, setting and payer family: the median clean negotiated
-- rate. This is the table behind "what does a knee MRI cost at X for Aetna".
select
    r.hospital_id,
    h.hospital_name,
    h.miles_from_newark,
    r.service_id,
    r.setting,
    r.payer_family,
    count(*) as rate_count,
    count(distinct r.plan_name) as plan_count,
    min(r.negotiated_dollar) as min_negotiated,
    median(r.negotiated_dollar) as median_negotiated,
    max(r.negotiated_dollar) as max_negotiated
from STICKER_SHOCK.marts.fct_negotiated_rates as r
inner join STICKER_SHOCK.marts.dim_hospitals as h on r.hospital_id = h.hospital_id
group by 1, 2, 3, 4, 5, 6
    )
;


  