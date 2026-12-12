
  
    

create or replace transient table STICKER_SHOCK.intermediate.int_records_current
    

    
    
    
    
    as (-- Retained records of the current file version only.
select r.*, f.layout, f.template_version
from STICKER_SHOCK.staging.stg_hpt__mrf_records as r
inner join STICKER_SHOCK.intermediate.int_mrf_files_current as f
    on r.file_id = f.file_id
    )
;


  