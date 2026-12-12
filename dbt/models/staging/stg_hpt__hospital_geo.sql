select
    hospital_id,
    address_published,
    matched_address,
    lat,
    lon,
    lat is not null as is_geocoded,
    error as geocode_error
from {{ source('bronze', 'hospital_geo') }}
