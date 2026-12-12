
    
    select
      count(*) as failures,
      count(*) != 0 as should_warn,
      count(*) != 0 as should_error
    from (
      
        select *
        from STICKER_SHOCK.test_failures.dbt_expectations_expect_column_e6443e784c9fcb41e369295c7337e669
    
      
    ) dbt_internal_test