
    
    select
      count(*) as failures,
      count(*) != 0 as should_warn,
      count(*) != 0 as should_error
    from (
      
        select *
        from STICKER_SHOCK.test_failures.relationships_fct_negotiated_r_184af06294a332c9a893fe4c1b8ac9ae
    
      
    ) dbt_internal_test