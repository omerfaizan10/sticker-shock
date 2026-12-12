
  create or replace   view STICKER_SHOCK.staging.stg_hpt__mrf_records
  
    
    
(
  
    "FILE_ID" COMMENT $$$$, 
  
    "HOSPITAL_ID" COMMENT $$$$, 
  
    "RECORD_TYPE" COMMENT $$$$, 
  
    "RECORD_INDEX" COMMENT $$$$, 
  
    "RECORD" COMMENT $$$$, 
  
    "LANDED_AT" COMMENT $$$$
  
)

  
  
  
  as (
    select
    file_id,
    hospital_id,
    record_type,
    record_index,
    record,
    landed_at
from STICKER_SHOCK.bronze.mrf_records
  );

