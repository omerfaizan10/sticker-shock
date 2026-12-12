
  
    

create or replace transient table STICKER_SHOCK.marts.dim_services
    

    
    
    
    
    as (-- The 70 CMS-specified shoppable services (84 FR 65524, Table 3). Ranges such as
-- 81000 or 81001 share one service_id.
select
    service_id,
    max(category) as category,
    max(code_type) as code_type,
    
    listagg(
        code,
        ', '
        )
        within group (order by code) as codes,
    max(cms_description) as cms_description,
    max(short_label) as short_label
from STICKER_SHOCK.reference.shoppable_services
group by service_id
    )
;


  