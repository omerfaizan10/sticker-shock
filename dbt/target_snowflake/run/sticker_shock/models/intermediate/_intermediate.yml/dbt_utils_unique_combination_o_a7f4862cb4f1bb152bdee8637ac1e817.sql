
    
    select
      count(*) as failures,
      count(*) != 0 as should_warn,
      count(*) != 0 as should_error
    from (
      
        select *
        from STICKER_SHOCK.test_failures.dbt_utils_unique_combination_o_a7f4862cb4f1bb152bdee8637ac1e817
    
      
    ) dbt_internal_test