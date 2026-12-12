select f.rate_line_id, f.service_id
from {{ ref('fct_negotiated_rates') }} as f
inner join {{ ref('int_rate_lines_validated') }} as v
    on f.rate_line_id = v.rate_line_id and f.service_id = v.service_id
where not v.is_clean
