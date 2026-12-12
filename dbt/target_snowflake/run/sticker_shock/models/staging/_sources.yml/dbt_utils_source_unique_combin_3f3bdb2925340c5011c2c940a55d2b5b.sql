
    
    select
      count(*) as failures,
      count(*) != 0 as should_warn,
      count(*) != 0 as should_error
    from (
      
        select *
        from STICKER_SHOCK.test_failures.dbt_utils_source_unique_combin_3f3bdb2925340c5011c2c940a55d2b5b
    
      
    ) dbt_internal_test