
    
    select
      count(*) as failures,
      count(*) != 0 as should_warn,
      count(*) != 0 as should_error
    from (
      
        select *
        from STICKER_SHOCK.test_failures.source_accepted_values_bronze__2ae0e9d2de37eedfbb433859ab2f4ef4
    
      
    ) dbt_internal_test