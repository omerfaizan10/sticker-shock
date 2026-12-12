
  
    

create or replace transient table STICKER_SHOCK.marts.dim_payers
    

    
    
    
    
    as (select * from STICKER_SHOCK.intermediate.int_payers
    )
;


  