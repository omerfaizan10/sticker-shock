
    
    select
      count(*) as failures,
      count(*) != 0 as should_warn,
      count(*) != 0 as should_error
    from (
      
        select *
        from STICKER_SHOCK.test_failures.source_accepted_values_bronze__faef66cc4276b7735941c7f4f44c544d
    
      
    ) dbt_internal_test