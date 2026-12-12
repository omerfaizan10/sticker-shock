



select
    *
from STICKER_SHOCK.marts.mart_hospital_service_prices

where not(min_negotiated <= median_negotiated and median_negotiated <= max_negotiated)

