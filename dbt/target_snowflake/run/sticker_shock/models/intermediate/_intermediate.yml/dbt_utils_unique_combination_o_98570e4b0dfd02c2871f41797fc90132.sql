
    
    select
      count(*) as failures,
      count(*) != 0 as should_warn,
      count(*) != 0 as should_error
    from (
      
        select *
        from STICKER_SHOCK.test_failures.dbt_utils_unique_combination_o_98570e4b0dfd02c2871f41797fc90132
    
      
    ) dbt_internal_test