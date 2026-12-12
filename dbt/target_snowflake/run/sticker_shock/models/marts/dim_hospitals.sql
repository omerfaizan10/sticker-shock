
  
    

create or replace transient table STICKER_SHOCK.marts.dim_hospitals
    

    
    
    
    
    as (-- One row per selected hospital, including the ones whose file could not be
-- fetched or parsed (they appear in the data-quality pages, not in prices).
with sel as (
    select * from STICKER_SHOCK.reference.hospitals
),

disc as (
    select domain, location_name, max(system_name) as system_name,
           max(source_page_url) as source_page_url, max(txt_url) as txt_url
    from STICKER_SHOCK.staging.stg_hpt__discovery_txt
    group by 1, 2
),

dl as (
    select * from STICKER_SHOCK.staging.stg_hpt__downloads
),

files as (
    select * from STICKER_SHOCK.intermediate.int_mrf_files_current
),

latest_attempt as (
    select hospital_id, parse_status, parse_error, layout as attempted_layout
    from STICKER_SHOCK.staging.stg_hpt__mrf_files
    qualify row_number() over (partition by hospital_id order by landed_at desc) = 1
),

geo as (
    select * from STICKER_SHOCK.staging.stg_hpt__hospital_geo
),

ref_point as (
    select lat, lon from geo where hospital_id = '__newark_city_hall__'
)

select
    sel.hospital_id,
    sel.display_name as hospital_name,
    sel.location_name as txt_location_name,
    sel.state,
    sel.domain,
    disc.system_name,
    disc.txt_url,
    coalesce(dl.source_page_url, disc.source_page_url) as source_page_url,
    dl.mrf_url,
    dl.download_status,
    dl.http_status as mrf_http_status,
    dl.downloaded_bytes,
    dl.detected_format,
    la.parse_status,
    la.parse_error,
    files.file_id as current_file_id,
    files.layout,
    files.template_version,
    files.last_updated_on as mrf_last_updated_on,
    files.hospital_name_published,
    files.hospital_address_published,
    geo.matched_address,
    geo.lat,
    geo.lon,
    case when geo.lat is not null and rp.lat is not null
         then round(
  (3958.8 * 2 * asin(sqrt(
      power(sin(radians(geo.lat - rp.lat) / 2), 2)
    + cos(radians(rp.lat)) * cos(radians(geo.lat))
    * power(sin(radians(geo.lon - rp.lon) / 2), 2))))
, 1) end as miles_from_newark,
    sel.note
from sel
left join disc on sel.domain = disc.domain and sel.location_name = disc.location_name
left join dl on sel.hospital_id = dl.hospital_id
left join files on sel.hospital_id = files.hospital_id
left join latest_attempt as la on sel.hospital_id = la.hospital_id
left join geo on sel.hospital_id = geo.hospital_id
cross join ref_point as rp
    )
;


  