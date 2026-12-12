-- COPY INTO statements run by `stickershock load-snowflake` after PUT.
-- {table} and {prefix} are filled in by the loader; COPY skips files it has
-- already loaded (load metadata), so re-running is safe.

-- MRF_RECORDS: the hospital payload lands as VARIANT, untouched.
copy into MRF_RECORDS (file_id, hospital_id, record_type, record_index, record, landed_at, _stage_file)
from (
  select $1:file_id::varchar, $1:hospital_id::varchar, $1:record_type::varchar,
         $1:record_index::number, $1:record, $1:landed_at::timestamp_tz, metadata$filename
  from @BRONZE_STAGE/records/
)
file_format = (format_name = NDJSON_FORMAT)
on_error = abort_statement;

copy into MRF_FILES (file_id, hospital_id, sha256, mrf_url, local_path, container, inner_name,
  detected_format, layout, encoding, header_meta, header_row_raw, column_headers,
  duplicate_headers, records_total, records_malformed, records_retained, modifiers_total, parse_notes,
  parse_status, parse_error, landed_at, _stage_file)
from (
  select $1:file_id::varchar, $1:hospital_id::varchar, $1:sha256::varchar, $1:mrf_url::varchar,
         $1:local_path::varchar, $1:container::varchar, $1:inner_name::varchar,
         $1:detected_format::varchar, $1:layout::varchar, $1:encoding::varchar,
         $1:header_meta, $1:header_row_raw, $1:column_headers, $1:duplicate_headers,
         $1:records_total::number, $1:records_malformed::number, $1:records_retained::number,
         $1:modifiers_total::number, $1:parse_notes, $1:parse_status::varchar, $1:parse_error::varchar,
         $1:landed_at::timestamp_tz, metadata$filename
  from @BRONZE_STAGE/meta/mrf_files.jsonl
)
file_format = (format_name = NDJSON_FORMAT)
force = true;

copy into DOWNLOAD_LOG (hospital_id, domain, location_name, mrf_url, source_page_url, started_at,
  finished_at, status, http_status, content_type, declared_bytes, bytes, sha256, local_path,
  detected_format, error, _stage_file)
from (
  select $1:hospital_id::varchar, $1:domain::varchar, $1:location_name::varchar,
         $1:mrf_url::varchar, $1:source_page_url::varchar, $1:started_at::timestamp_tz,
         $1:finished_at::timestamp_tz, $1:status::varchar, $1:http_status::integer,
         $1:content_type::varchar, $1:declared_bytes::number, $1:bytes::number,
         $1:sha256::varchar, $1:local_path::varchar, $1:detected_format::varchar,
         $1:error::varchar, metadata$filename
  from @BRONZE_STAGE/meta/downloads.jsonl
)
file_format = (format_name = NDJSON_FORMAT)
force = true;

copy into DISCOVERY_TXT (domain, system_name, txt_url, http_status, content_type, error,
  fetched_at, entry_index, location_name, source_page_url, mrf_url, contact_name,
  contact_email, unknown_keys, _stage_file)
from (
  select $1:domain::varchar, $1:system_name::varchar, $1:txt_url::varchar,
         $1:http_status::integer, $1:content_type::varchar, $1:error::varchar,
         $1:fetched_at::timestamp_tz, $1:entry_index::integer, $1:location_name::varchar,
         $1:source_page_url::varchar, $1:mrf_url::varchar, $1:contact_name::varchar,
         $1:contact_email::varchar, $1:unknown_keys, metadata$filename
  from @BRONZE_STAGE/meta/discovery_txt.ndjson
)
file_format = (format_name = NDJSON_FORMAT)
force = true;

copy into HOSPITAL_GEO (hospital_id, address_published, address_simplified, matched_address,
  lat, lon, geocoder, geocoded_at, error, _stage_file)
from (
  select $1:hospital_id::varchar, $1:address_published::varchar,
         $1:address_simplified::varchar, $1:matched_address::varchar, $1:lat::float,
         $1:lon::float, $1:geocoder::varchar, $1:geocoded_at::timestamp_tz,
         $1:error::varchar, metadata$filename
  from @BRONZE_STAGE/meta/hospital_geo.jsonl
)
file_format = (format_name = NDJSON_FORMAT)
force = true;
