select f.rate_line_id, f.service_id
from STICKER_SHOCK.marts.fct_negotiated_rates as f
inner join STICKER_SHOCK.intermediate.int_rate_lines_validated as v
    on f.rate_line_id = v.rate_line_id and f.service_id = v.service_id
where not v.is_clean