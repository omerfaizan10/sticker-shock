
  
    

create or replace transient table STICKER_SHOCK.marts.mart_file_compliance_checks
    

    
    
    
    
    as (select
    c.hospital_id,
    h.hospital_name,
    c.file_id,
    c.check_name,
    c.passed
from STICKER_SHOCK.intermediate.int_file_compliance_checks as c
inner join STICKER_SHOCK.marts.dim_hospitals as h on c.hospital_id = h.hospital_id
    )
;


  