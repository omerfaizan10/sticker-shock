
  create or replace   view STICKER_SHOCK.staging.stg_hpt__mrf_files
  
    
    
(
  
    "FILE_ID" COMMENT $$$$, 
  
    "HOSPITAL_ID" COMMENT $$$$, 
  
    "SHA256" COMMENT $$$$, 
  
    "MRF_URL" COMMENT $$$$, 
  
    "CONTAINER" COMMENT $$$$, 
  
    "INNER_NAME" COMMENT $$$$, 
  
    "DETECTED_FORMAT" COMMENT $$$$, 
  
    "LAYOUT" COMMENT $$$$, 
  
    "ENCODING" COMMENT $$$$, 
  
    "HEADER_META" COMMENT $$$$, 
  
    "COLUMN_HEADERS" COMMENT $$$$, 
  
    "DUPLICATE_HEADERS" COMMENT $$$$, 
  
    "RECORDS_TOTAL" COMMENT $$$$, 
  
    "RECORDS_MALFORMED" COMMENT $$$$, 
  
    "RECORDS_RETAINED" COMMENT $$$$, 
  
    "MODIFIERS_TOTAL" COMMENT $$$$, 
  
    "PARSE_NOTES" COMMENT $$$$, 
  
    "PARSE_STATUS" COMMENT $$$$, 
  
    "PARSE_ERROR" COMMENT $$$$, 
  
    "LANDED_AT" COMMENT $$$$, 
  
    "HOSPITAL_NAME_PUBLISHED" COMMENT $$$$, 
  
    "LAST_UPDATED_ON_RAW" COMMENT $$$$, 
  
    "LAST_UPDATED_ON" COMMENT $$$$, 
  
    "TEMPLATE_VERSION" COMMENT $$$$, 
  
    "LOCATION_NAME_PUBLISHED" COMMENT $$$$, 
  
    "HOSPITAL_ADDRESS_PUBLISHED" COMMENT $$$$, 
  
    "IS_LATEST_VERSION" COMMENT $$$$
  
)

  
  
  
  as (
    -- Typed view of each landed MRF version. Header fields differ between the CSV
-- template (row 1 / row 2 pairs) and JSON (top-level keys); both are read here.
with files as (
    select * from STICKER_SHOCK.bronze.mrf_files
)

select
    file_id,
    hospital_id,
    sha256,
    mrf_url,
    container,
    inner_name,
    detected_format,
    layout,
    encoding,
    header_meta,
    column_headers,
    duplicate_headers,
    records_total,
    records_malformed,
    records_retained,
    modifiers_total,
    parse_notes,
    parse_status,
    parse_error,
    landed_at,
    nullif(to_varchar(get(header_meta, 'hospital_name')), '') as hospital_name_published,
    nullif(to_varchar(get(header_meta, 'last_updated_on')), '') as last_updated_on_raw,
    
  coalesce(try_to_date(trim(nullif(to_varchar(get(header_meta, 'last_updated_on')), '')), 'YYYY-MM-DD'), try_to_date(trim(nullif(to_varchar(get(header_meta, 'last_updated_on')), '')), 'MM/DD/YYYY'))
 as last_updated_on,
    nullif(to_varchar(get(header_meta, 'version')), '') as template_version,
    coalesce(nullif(to_varchar(get(header_meta, 'location_name')), ''),
             nullif(to_varchar(get(header_meta, 'hospital_location')), '')) as location_name_published,
    nullif(to_varchar(get(header_meta, 'hospital_address')), '') as hospital_address_published,
    row_number() over (partition by hospital_id, parse_status order by landed_at desc, file_id) = 1
        and parse_status = 'parsed' as is_latest_version
from files
  );

