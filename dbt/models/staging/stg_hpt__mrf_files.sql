-- Typed view of each landed MRF version. Header fields differ between the CSV
-- template (row 1 / row 2 pairs) and JSON (top-level keys); both are read here.
with files as (
    select * from {{ source('bronze', 'mrf_files') }}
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
    {{ json_text('header_meta', 'hospital_name') }} as hospital_name_published,
    {{ json_text('header_meta', 'last_updated_on') }} as last_updated_on_raw,
    {{ parse_mrf_date(json_text('header_meta', 'last_updated_on')) }} as last_updated_on,
    {{ json_text('header_meta', 'version') }} as template_version,
    coalesce({{ json_text('header_meta', 'location_name') }},
             {{ json_text('header_meta', 'hospital_location') }}) as location_name_published,
    {{ json_text('header_meta', 'hospital_address') }} as hospital_address_published,
    row_number() over (partition by hospital_id, parse_status order by landed_at desc, file_id) = 1
        and parse_status = 'parsed' as is_latest_version
from files
