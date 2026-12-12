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
from {{ source('bronze', 'download_log') }}
