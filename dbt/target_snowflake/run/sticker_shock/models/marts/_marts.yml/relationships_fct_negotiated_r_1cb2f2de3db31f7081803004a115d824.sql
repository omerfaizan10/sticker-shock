
    
    select
      count(*) as failures,
      count(*) != 0 as should_warn,
      count(*) != 0 as should_error
    from (
      
        select *
        from STICKER_SHOCK.test_failures.relationships_fct_negotiated_r_1cb2f2de3db31f7081803004a115d824
    
      
    ) dbt_internal_test