



select
    *
from STICKER_SHOCK.intermediate.int_rate_lines_validated

where not(is_clean = (blocking_issue_count = 0))

