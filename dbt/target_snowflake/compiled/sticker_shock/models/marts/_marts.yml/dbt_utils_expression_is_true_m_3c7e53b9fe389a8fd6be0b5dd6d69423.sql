



select
    *
from STICKER_SHOCK.marts.mart_dq_hospital_scorecard

where not(rate_lines_in_scope = rate_lines_clean + rate_lines_quarantined)

