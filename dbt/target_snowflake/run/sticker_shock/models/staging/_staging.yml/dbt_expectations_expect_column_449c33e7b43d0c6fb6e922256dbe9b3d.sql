
    
    select
      count(*) as failures,
      count(*) != 0 as should_warn,
      count(*) != 0 as should_error
    from (
      
        select *
        from STICKER_SHOCK.test_failures.dbt_expectations_expect_column_449c33e7b43d0c6fb6e922256dbe9b3d
    
      
    ) dbt_internal_test