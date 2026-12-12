
  
    

create or replace transient table STICKER_SHOCK.intermediate.int_mrf_files_current
    

    
    
    
    
    as (-- The latest successfully parsed MRF version per hospital. Marts are built from
-- these; older versions live on in bronze and in the snapshots.
select *
from STICKER_SHOCK.staging.stg_hpt__mrf_files
where is_latest_version
    )
;


  