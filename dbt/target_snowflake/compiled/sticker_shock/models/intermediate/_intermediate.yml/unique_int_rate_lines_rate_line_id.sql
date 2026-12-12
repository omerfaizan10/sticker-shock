
    
    

select
    rate_line_id as unique_field,
    count(*) as n_records

from STICKER_SHOCK.intermediate.int_rate_lines
where rate_line_id is not null
group by rate_line_id
having count(*) > 1


