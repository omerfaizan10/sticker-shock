
    
    

select
    hospital_id as unique_field,
    count(*) as n_records

from STICKER_SHOCK.marts.mart_dq_hospital_scorecard
where hospital_id is not null
group by hospital_id
having count(*) > 1


