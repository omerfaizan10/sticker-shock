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
from {{ source('bronze', 'discovery_txt') }}
