
  create or replace   view STICKER_SHOCK.staging.stg_hpt__hospital_geo
  
    
    
(
  
    "HOSPITAL_ID" COMMENT $$$$, 
  
    "ADDRESS_PUBLISHED" COMMENT $$$$, 
  
    "MATCHED_ADDRESS" COMMENT $$$$, 
  
    "LAT" COMMENT $$$$, 
  
    "LON" COMMENT $$$$, 
  
    "IS_GEOCODED" COMMENT $$$$, 
  
    "GEOCODE_ERROR" COMMENT $$$$
  
)

  
  
  
  as (
    select
    hospital_id,
    address_published,
    matched_address,
    lat,
    lon,
    lat is not null as is_geocoded,
    error as geocode_error
from STICKER_SHOCK.bronze.hospital_geo
  );

