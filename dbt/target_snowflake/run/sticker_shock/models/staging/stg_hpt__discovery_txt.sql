
  create or replace   view STICKER_SHOCK.staging.stg_hpt__discovery_txt
  
    
    
(
  
    "DOMAIN" COMMENT $$$$, 
  
    "SYSTEM_NAME" COMMENT $$$$, 
  
    "TXT_URL" COMMENT $$$$, 
  
    "HTTP_STATUS" COMMENT $$$$, 
  
    "TXT_ERROR" COMMENT $$$$, 
  
    "FETCHED_AT" COMMENT $$$$, 
  
    "ENTRY_INDEX" COMMENT $$$$, 
  
    "LOCATION_NAME" COMMENT $$$$, 
  
    "SOURCE_PAGE_URL" COMMENT $$$$, 
  
    "MRF_URL" COMMENT $$Direct MRF link as published. Null when the txt was missing or unreadable.$$, 
  
    "CONTACT_NAME" COMMENT $$$$, 
  
    "CONTACT_EMAIL" COMMENT $$$$, 
  
    "IS_TXT_FOUND" COMMENT $$$$
  
)

  
  
  
  as (
    -- One row per cms-hpt.txt entry; domains whose txt could not be read keep one row with nulls.
select
    domain,
    system_name,
    txt_url,
    http_status,
    error as txt_error,
    fetched_at,
    entry_index,
    location_name,
    source_page_url,
    mrf_url,
    contact_name,
    contact_email,
    entry_index is not null as is_txt_found
from STICKER_SHOCK.bronze.discovery_txt
  );

