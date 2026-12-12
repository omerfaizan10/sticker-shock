
    
    select
      count(*) as failures,
      count(*) != 0 as should_warn,
      count(*) != 0 as should_error
    from (
      
        select *
        from STICKER_SHOCK.test_failures.dbt_expectations_expect_column_7bd23748d0a4322b7fbb2a2d86837d36
    
      
    ) dbt_internal_test