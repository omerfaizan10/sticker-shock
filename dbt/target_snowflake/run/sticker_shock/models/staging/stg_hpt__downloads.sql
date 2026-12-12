
  create or replace   view STICKER_SHOCK.staging.stg_hpt__downloads
  
    
    
(
  
    "HOSPITAL_ID" COMMENT $$$$, 
  
    "DOMAIN" COMMENT $$$$, 
  
    "LOCATION_NAME" COMMENT $$$$, 
  
    "MRF_URL" COMMENT $$$$, 
  
    "SOURCE_PAGE_URL" COMMENT $$$$, 
  
    "STARTED_AT" COMMENT $$$$, 
  
    "FINISHED_AT" COMMENT $$$$, 
  
    "DOWNLOAD_STATUS" COMMENT $$$$, 
  
    "HTTP_STATUS" COMMENT $$$$, 
  
    "CONTENT_TYPE" COMMENT $$$$, 
  
    "DECLARED_BYTES" COMMENT $$$$, 
  
    "DOWNLOADED_BYTES" COMMENT $$$$, 
  
    "SHA256" COMMENT $$$$, 
  
    "DETECTED_FORMAT" COMMENT $$$$, 
  
    "DOWNLOAD_ERROR" COMMENT $$$$, 
  
    "IS_DOWNLOADED" COMMENT $$$$
  
)

  
  
  
  as (
    select
    hospital_id,
    domain,
    location_name,
    mrf_url,
    source_page_url,
    started_at,
    finished_at,
    status as download_status,
    http_status,
    content_type,
    declared_bytes,
    bytes as downloaded_bytes,
    sha256,
    detected_format,
    error as download_error,
    status in ('ok', 'cached') as is_downloaded
from STICKER_SHOCK.bronze.download_log
  );

