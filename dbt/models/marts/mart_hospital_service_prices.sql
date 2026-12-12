-- Per hospital, service and setting: the spread of clean negotiated dollar rates
-- across payers and plans, plus gross charge and cash price as published.
with r as (
    select * from {{ ref('fct_negotiated_rates') }}
),

agg as (
    select
        hospital_id,
        service_id,
        setting,
        count(*) as rate_count,
        count(distinct payer_name) as payer_count,
        count(distinct payer_family) as payer_family_count,
        min(negotiated_dollar) as min_negotiated,
        {{ median_agg('negotiated_dollar') }} as median_negotiated,
        max(negotiated_dollar) as max_negotiated,
        {{ median_agg('gross_charge') }} as median_gross_charge,
        {{ median_agg('discounted_cash') }} as median_cash_price,
        max(mrf_last_updated_on) as mrf_last_updated_on
    from r
    group by 1, 2, 3
)

select
    agg.*,
    h.hospital_name,
    h.state,
    h.miles_from_newark,
    s.short_label,
    s.codes
from agg
inner join {{ ref('dim_hospitals') }} as h on agg.hospital_id = h.hospital_id
inner join {{ ref('dim_services') }} as s on agg.service_id = s.service_id
