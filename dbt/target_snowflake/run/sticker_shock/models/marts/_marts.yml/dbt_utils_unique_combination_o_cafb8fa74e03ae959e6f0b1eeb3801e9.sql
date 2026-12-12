
    
    select
      count(*) as failures,
      count(*) != 0 as should_warn,
      count(*) != 0 as should_error
    from (
      
        select *
        from STICKER_SHOCK.test_failures.dbt_utils_unique_combination_o_cafb8fa74e03ae959e6f0b1eeb3801e9
    
      
    ) dbt_internal_test