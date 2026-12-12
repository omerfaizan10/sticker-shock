select
    hospital_id,
    address_published,
    matched_address,
    lat,
    lon,
    lat is not null as is_geocoded,
    error as geocode_error
from STICKER_SHOCK.bronze.hospital_geo