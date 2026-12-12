
    
    select
      count(*) as failures,
      count(*) != 0 as should_warn,
      count(*) != 0 as should_error
    from (
      
        select *
        from STICKER_SHOCK.test_failures.dbt_utils_unique_combination_o_9ab38b1ab2ccee0f8c347eab204299a5
    
      
    ) dbt_internal_test