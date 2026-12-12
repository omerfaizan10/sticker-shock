
    
    

select
    date_day as unique_field,
    count(*) as n_records

from STICKER_SHOCK.marts.time_spine_daily
where date_day is not null
group by date_day
having count(*) > 1


