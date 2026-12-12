
    
    select
      count(*) as failures,
      count(*) != 0 as should_warn,
      count(*) != 0 as should_error
    from (
      
        select *
        from STICKER_SHOCK.test_failures.dbt_utils_unique_combination_o_32318db3d8f0cc70f2dd7cdbf54d2075
    
      
    ) dbt_internal_test