
  
    

create or replace transient table STICKER_SHOCK.marts.mart_service_spread
    

    
    
    
    
    as (-- Across hospitals: how far apart are prices for the same service?
-- Uses one median per hospital: the setting (outpatient or both for CPT
-- services, inpatient or both for MS-DRGs) with the most rates, ties going to
-- the alphabetically first setting. The compare page picks the same row, so
-- the figures above the table match the table.
with hs as (
    select p.*
    from STICKER_SHOCK.marts.mart_hospital_service_prices as p
    inner join STICKER_SHOCK.marts.dim_services as s on p.service_id = s.service_id
    where (s.code_type = 'CPT' and p.setting in ('outpatient', 'both'))
       or (s.code_type = 'MS-DRG' and p.setting in ('inpatient', 'both'))
),

ranked as (
    select hospital_id, service_id, median_negotiated,
           row_number() over (
               partition by hospital_id, service_id
               order by rate_count desc, setting
           ) as setting_rank
    from hs
),

per_hospital as (
    select hospital_id, service_id, median_negotiated as hospital_median
    from ranked
    where setting_rank = 1
)

select
    s.service_id,
    s.short_label,
    s.codes,
    s.category,
    count(ph.hospital_id) as hospitals_with_rates,
    min(ph.hospital_median) as lowest_hospital_median,
    median(ph.hospital_median) as median_of_hospital_medians,
    max(ph.hospital_median) as highest_hospital_median,
    percentile_cont(0.25) within group (order by ph.hospital_median) as p25_hospital_median,
    percentile_cont(0.75) within group (order by ph.hospital_median) as p75_hospital_median,
    case when min(ph.hospital_median) > 0
         then round(max(ph.hospital_median) / min(ph.hospital_median), 2) end as high_to_low_ratio,
    -- the max/min ratio is sensitive to a single odd hospital; p75/p25 is the
    -- figure I quote
    case when percentile_cont(0.25) within group (order by ph.hospital_median) > 0
         then round(percentile_cont(0.75) within group (order by ph.hospital_median)
                    / percentile_cont(0.25) within group (order by ph.hospital_median), 2) end as p75_to_p25_ratio
from STICKER_SHOCK.marts.dim_services as s
left join per_hospital as ph on s.service_id = ph.service_id
group by 1, 2, 3, 4
    )
;


  