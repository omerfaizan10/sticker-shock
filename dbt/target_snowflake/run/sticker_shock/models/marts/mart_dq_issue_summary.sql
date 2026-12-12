
  
    

create or replace transient table STICKER_SHOCK.marts.mart_dq_issue_summary
    

    
    
    
    
    as (-- Issue counts by hospital, issue and severity (rate-line level).
select
    i.hospital_id,
    h.hospital_name,
    i.issue_code,
    i.severity,
    count(*) as rate_lines_affected,
    count(distinct i.service_id) as services_affected
from STICKER_SHOCK.intermediate.int_rate_line_issues as i
inner join STICKER_SHOCK.marts.dim_hospitals as h on i.hospital_id = h.hospital_id
group by 1, 2, 3, 4
    )
;


  